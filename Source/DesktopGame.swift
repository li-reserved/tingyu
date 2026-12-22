import Cocoa
@preconcurrency import WebKit

// The active game receives keyboard input. On app switch it sits immediately
// above desktop icons, below ordinary windows. Never modify Finder preferences.
final class TableWindow:NSWindow {
    override var canBecomeKey:Bool {true}
    override var canBecomeMain:Bool {true}
}
final class DesktopGame:NSObject,NSWindowDelegate,WKScriptMessageHandler,WKNavigationDelegate {
    let window:TableWindow
    let web:WKWebView
    let displayKey:String
    private let page=assets.appendingPathComponent("game.html")
    private weak var owner:Tingyu?
    private var closing=false,loaded=false
    init(_ app:Tingyu,screen:NSScreen){
        owner=app
        displayKey=screenKey(screen)
        window=TableWindow(contentRect:screen.frame,styleMask:.borderless,backing:.buffered,defer:false)
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        web=WKWebView(frame:.zero,configuration:config)
        super.init()
        window.isReleasedWhenClosed=false
        window.hasShadow=false
        window.title="汀屿 · 桌面台球"
        window.backgroundColor=NSColor(calibratedRed:0.063,green:0.114,blue:0.125,alpha:1)
        window.animationBehavior = .none
        window.collectionBehavior=[.moveToActiveSpace,.stationary,.fullScreenNone]
        window.delegate=self
        window.contentView=NSView()
        window.contentView?.addSubview(web)
        resize(screen)
        web.navigationDelegate=self
        web.configuration.userContentController.add(self,name:"app")
        web.loadFileURL(page,allowingReadAccessTo:assets)
    }
    func resize(_ screen:NSScreen){
        window.setFrame(screen.frame,display:true)
        web.frame=screen.visibleFrame.offsetBy(dx:-screen.frame.minX,dy:-screen.frame.minY)
    }
    func present(){
        guard !closing && loaded else{return}
        window.level = .normal
        NSApp.activate(ignoringOtherApps:true)
        window.makeKeyAndOrderFront(nil)
        window.makeFirstResponder(web)
    }
    func windowDidResignKey(_ notification:Notification){
        if !closing {window.level=NSWindow.Level(rawValue:Int(CGWindowLevelForKey(.desktopIconWindow))+1)}
    }
    func windowShouldClose(_ sender:NSWindow)->Bool {exitGame();return false}
    func exitGame(){
        guard !closing else{return}
        closing=true
        web.evaluateJavaScript("leaveGame()"){[weak self] _,error in
            if error != nil {self?.finish()}
        }
        DispatchQueue.main.asyncAfter(deadline:.now()+1){[weak self] in self?.finish()}
    }
    func finish(failed:Bool=false){
        guard let app=owner,app.game===self else{return}
        closing=true
        web.configuration.userContentController.removeScriptMessageHandler(forName:"app")
        web.navigationDelegate=nil;web.stopLoading()
        window.delegate=nil;window.orderOut(nil);window.close()
        app.game=nil
        app.rotationStart=Date()
        app.statusMenu();app.refresh()
        if failed {app.show();app.toast("桌面游戏未能启动，已恢复壁纸。")}
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard let app=owner,app.game===self,message.frameInfo.isMainFrame,message.webView===web,
              let data=message.body as? [String:Any],let cmd=data["cmd"] as? String else{return}
        if cmd=="leaveGame"{finish()}
        if cmd=="arcade",let value=data["value"] as? String,value.utf8.count<=65536{
            app.state.arcade=value;app.save()
        }
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        decisionHandler(action.request.url?.resolvingSymlinksInPath()==page.resolvingSymlinksInPath() ? .allow:.cancel)
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        guard let app=owner else{return}
        web.callAsyncJavaScript("startGame(save);return true",
          arguments:["save":app.state.arcade ?? ""],in:nil,in:.page){[weak self] result in
            guard let self,app.game===self,!self.closing else{return}
            guard case .success(let ready)=result,ready as? Bool==true else{self.finish(failed:true);return}
            app.panel.orderOut(nil)
            app.schedulePanelRelease()
            self.loaded=true
            self.present()
            app.refresh()
        }
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){finish(failed:true)}
    func webView(_ webView:WKWebView,didFail navigation:WKNavigation!,withError error:Error){finish(failed:true)}
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){finish(failed:true)}
}
