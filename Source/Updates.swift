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
                alert.informativeText = "当前版本 \(Release.current)。将下载 \(Self.mb(update.size)) MB 到「下载」文件夹，校验完成后再由你确认打开。"
                alert.addButton(withTitle:"下载新版")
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
        var finished: Result<URL,Error>?
        let work = Task { @MainActor in
            do {
                let folder = try FileManager.default.url(for:.downloadsDirectory,in:.userDomainMask,appropriateFor:nil,create:true)
                let file = try await transfer.fetch(to:folder)
                if Task.isCancelled {try? FileManager.default.removeItem(at:file);return}
                finished = .success(file)
            } catch {
                if Task.isCancelled {return}
                finished = .failure(error)
            }
            panel.endSheet(alert.window,returnCode:.OK)
        }
        alert.beginSheetModal(for:panel) { _ in
            timer.invalidate()
            guard let finished else {work.cancel();self.showing = false;return}
            self.downloadResult(finished, transfer, panel)
        }
    }
    private func downloadResult(_ result: Result<URL,Error>, _ transfer:PackageTransfer, _ panel:NSWindow) {
        let alert = NSAlert()
        switch result {
        case .failure(let error):
            alert.messageText = "未能下载更新"
            alert.informativeText = error is DownloadError ? "安装包未通过校验，请重新下载。" :
                "请检查网络、磁盘空间和「下载」文件夹权限后重试。"
            alert.addButton(withTitle:"重试")
            alert.addButton(withTitle:"取消")
        case .success(let file):
            alert.messageText = "下载完成，校验通过"
            alert.informativeText = "已保存至「下载」文件夹：\(file.lastPathComponent)\n打开后，将汀屿拖到「应用程序」替换旧版。"
            alert.addButton(withTitle:"打开安装包并退出")
            alert.addButton(withTitle:"稍后安装")
            alert.addButton(withTitle:"在访达中显示")
        }
        alert.beginSheetModal(for:panel) { response in
            self.showing = false
            switch result {
            case .failure:
                if response == .alertFirstButtonReturn {self.check(panel,manual:true)}
            case .success(let file):
                if response == .alertThirdButtonReturn {NSWorkspace.shared.activateFileViewerSelecting([file])}
                guard response == .alertFirstButtonReturn else {return}
                self.showing = true
                Task { @MainActor in
                    defer {self.showing = false}
                    do {
                        try await Task.detached {try transfer.verify(file)}.value
                        guard NSWorkspace.shared.open(file) else {throw CocoaError(.fileReadUnknown)}
                        NSApp.terminate(nil)
                    } catch {
                        let problem = NSAlert()
                        problem.messageText = "无法打开安装包"
                        problem.informativeText = "文件可能已移动、被修改或被系统阻止。请重新检查更新。"
                        _ = await problem.beginSheetModal(for:panel)
                    }
                }
            }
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
