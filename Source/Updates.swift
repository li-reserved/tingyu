import Cocoa

final class UpdateChecker {
    private let prefs = UserDefaults.standard
    private var retryAfter = Date.distantPast
    private var checking = false, manual = false, showing = false
    var enabled: Bool {
        get { !prefs.bool(forKey:"disableUpdateCheck") }
        set { prefs.set(!newValue, forKey:"disableUpdateCheck") }
    }
    func check(_ panel: NSWindow, manual requested: Bool = false) {
        guard !showing, panel.attachedSheet == nil else {return}
        if checking {manual = manual || requested; return}
        let elapsed = Date().timeIntervalSince1970 - prefs.double(forKey:"lastUpdateCheck")
        if !requested && (Date() < retryAfter || !enabled || !panel.isKeyWindow || (elapsed >= 0 && elapsed < 86400)) {return}
        checking = true
        manual = requested
        var req = URLRequest(url:Release.endpoint, cachePolicy:.reloadIgnoringLocalCacheData, timeoutInterval:12)
        req.setValue("Tingyu",forHTTPHeaderField:"User-Agent")
        req.setValue("application/vnd.github+json",forHTTPHeaderField:"Accept")
        let session = URLSession(configuration:.ephemeral)
        session.dataTask(with:req) { [weak self, weak panel] data, response, _ in
            let result = Result { () -> UpdatePackage? in
                guard (response as? HTTPURLResponse)?.statusCode == 200, response?.url == Release.endpoint,
                      let data, data.count <= 1048576 else {throw Release.Invalid.metadata}
                return try JSONDecoder().decode(Release.self,from:data).update(from:Release.current)
            }
            DispatchQueue.main.async {
                guard let self else {return}
                self.checking = false
                guard let panel, panel.attachedSheet == nil, panel.isVisible,
                      self.manual || (self.enabled && panel.isKeyWindow) else {return}
                self.present(result, panel)
            }
        }.resume()
        session.finishTasksAndInvalidate()
    }
    private func present(_ result: Result<UpdatePackage?,Error>, _ panel:NSWindow) {
        let alert = NSAlert()
        var package: UpdatePackage?, retry = false
        switch result {
        case .failure:
            retryAfter = Date().addingTimeInterval(3600)
            guard manual else {return}
            alert.messageText = "暂时无法检查更新"
            alert.informativeText = "请检查网络连接，稍后重试。"
            retry = true
            alert.addButton(withTitle:"重新检查")
            alert.addButton(withTitle:"取消")
        case .success(let update):
            prefs.set(Date().timeIntervalSince1970, forKey:"lastUpdateCheck")
            if let update {
                let version = update.version
                guard manual || prefs.string(forKey:"skippedUpdate") != version else {return}
                package = update
                alert.messageText = "发现新版汀屿 \(version)"
                alert.informativeText = "当前版本 \(Release.current)。将下载 \(Self.mb(update.size)) MB，校验通过后将自动安装并重启汀屿。"
                alert.addButton(withTitle:"下载并安装")
                alert.addButton(withTitle:"稍后提醒")
                alert.addButton(withTitle:"跳过此版本")
            } else {
                guard manual else {return}
                alert.messageText = "汀屿 \(Release.current) 已是最新版本"
                alert.addButton(withTitle:"好")
            }
        }
        showing = true
        alert.beginSheetModal(for:panel) { response in
            self.showing = false
            if response == .alertThirdButtonReturn, let package {
                self.prefs.set(package.version,forKey:"skippedUpdate")
            }
            if response == .alertFirstButtonReturn {
                if let package {self.download(package, panel)}
                else if retry {self.check(panel,manual:true)}
            }
        }
    }
    private static func mb(_ bytes:Int) -> String {
        String(format:"%.1f",Double(bytes)/1_000_000)
    }
    private func download(_ item:UpdatePackage, _ panel:NSWindow) {
        showing = true
        let alert = NSAlert()
        alert.messageText = "正在下载汀屿 \(item.version)"
        alert.addButton(withTitle:"取消下载")
        let view = NSView(frame:NSRect(x:0,y:0,width:300,height:50))
        let bar = NSProgressIndicator(frame:NSRect(x:0,y:30,width:300,height:16))
        bar.isIndeterminate = false
        bar.maxValue = Double(item.size)
        let label = NSTextField(labelWithString:"正在连接 GitHub…")
        label.frame = NSRect(x:0,y:2,width:300,height:20)
        label.textColor = .secondaryLabelColor
        view.addSubview(bar);view.addSubview(label)
        alert.accessoryView = view
        let progress = Progress(totalUnitCount:Int64(item.size))
        let transfer = PackageTransfer(item) {progress.completedUnitCount = $0}
        let timer = Timer.scheduledTimer(withTimeInterval:0.15,repeats:true){_ in
            let n = Int(progress.completedUnitCount)
            if n == 0 {return}
            bar.doubleValue = Double(n)
            label.stringValue = n >= item.size ? "正在校验安装包…" :
                "\(100*n/item.size)%　\(Self.mb(n)) / \(Self.mb(item.size)) MB"
        }
        var completed = false
        let work = Task { @MainActor in
            let fm = FileManager.default
            let dir = fm.temporaryDirectory.appendingPathComponent("Tingyu-"+UUID().uuidString)
            do {
                try fm.createDirectory(at:dir,withIntermediateDirectories:false,attributes:[.posixPermissions:0o700])
                defer {try? fm.removeItem(at:dir)}
                let file = try await transfer.fetch(to:dir)
                try Task.checkCancellation()
                timer.invalidate()
                alert.buttons.first?.isEnabled = false
                bar.doubleValue = Double(item.size)
                label.stringValue = "正在安装，完成后将自动重启…"
                let app = Bundle.main.bundleURL
                let staged = try await Task.detached {
                    try AppInstall.stage(file,transfer:transfer,destination:app)
                }.value
                try await AppInstall.replace(app,with:staged,open:AppInstall.launch)
                completed = true
                panel.endSheet(alert.window,returnCode:.OK)
                try? fm.removeItem(at:dir)
                NSApp.terminate(nil)
            } catch {
                if Task.isCancelled {return}
                completed = true
                panel.endSheet(alert.window,returnCode:.OK)
                let problem = NSAlert()
                problem.messageText = "未能完成更新"
                switch error {
                case AppInstall.Failure.rollback:
                    problem.informativeText = "自动恢复失败。旧版仍保存在应用旁的 .Tingyu-Update- 文件夹内，请先不要删除它。"
                case AppInstall.Failure.location:
                    problem.informativeText = "无法替换当前应用。请将汀屿放在可写的应用程序文件夹中，再重新打开并检查更新。"
                case AppInstall.Failure.launch:
                    problem.informativeText = "系统未能启动新版，已恢复原版本。请检查系统安全提示。"
                case DownloadError.invalid, AppInstall.Failure.package:
                    problem.informativeText = "安装包未通过检查，原版本保留。请稍后重新检查更新。"
                default:
                    problem.informativeText = "请检查网络、磁盘空间和应用所在目录的写入权限。"
                }
                problem.addButton(withTitle:"重新检查")
                problem.addButton(withTitle:"取消")
                let response = await problem.beginSheetModal(for:panel)
                self.showing = false
                if response == .alertFirstButtonReturn {self.check(panel,manual:true)}
            }
        }
        alert.beginSheetModal(for:panel) { _ in
            timer.invalidate()
            if !completed {work.cancel();self.showing = false}
        }
    }
}

extension Tingyu {
    @objc func checkForUpdates() {
        show()
        updates.check(panel,manual:true)
    }
    func windowDidBecomeKey(_ notification: Notification) {
        #if !TESTING
        guard notification.object as? NSWindow === panel else {return}
        DispatchQueue.main.asyncAfter(deadline:.now()+2){[weak self] in
            guard let self else {return}
            self.updates.check(self.panel)
        }
        #endif
    }
}
