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
            let result = Result { () -> (String, URL)? in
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
    private func present(_ result: Result<(String,URL)?,Error>, _ panel:NSWindow) {
        let alert = NSAlert()
        var target: URL?, skip: String?
        switch result {
        case .failure:
            retryAfter = Date().addingTimeInterval(3600)
            guard manual else {return}
            alert.messageText = "暂时无法检查更新"
            alert.informativeText = "请稍后重试，或前往 GitHub 查看最新版本。"
            target = URL(string:Release.project+"/latest")
            alert.addButton(withTitle:"查看发布页")
            alert.addButton(withTitle:"取消")
        case .success(let update):
            prefs.set(Date().timeIntervalSince1970, forKey:"lastUpdateCheck")
            if let (version,url) = update {
                guard manual || prefs.string(forKey:"skippedUpdate") != version else {return}
                target = url; skip = version
                alert.messageText = "发现新版汀屿 \(version)"
                alert.informativeText = "当前版本 \(Release.current)。浏览器将从 GitHub 下载 Mac 安装包。下载完成后退出汀屿，打开 DMG 并替换原应用。"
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
            if response == .alertFirstButtonReturn, let target {NSWorkspace.shared.open(target)}
            if response == .alertThirdButtonReturn, let skip {self.prefs.set(skip,forKey:"skippedUpdate")}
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
