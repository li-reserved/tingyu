import Cocoa
@preconcurrency import WebKit

// Render inside the wallpaper's existing view hierarchy. Finder remains above
// the entire surface, including the controls. No foreground window or key focus.
final class DesktopGame:NSObject,WKScriptMessageHandler,WKNavigationDelegate {
    let wall:Wallpaper
    let web:WKWebView
    let displayKey:String
    private let temporary:Bool
    private let dismissLibrary:Bool
    private let page=assets.appendingPathComponent("game.html")
    private weak var owner:Tingyu?
    private var timer:Timer?
    private var lastLayout=""
    private var lastPoint:CGPoint?
    private var pressed=false,tracking=false,ready=false,closing=false,onDesktop=false
    private var lastWindow=0,desktopHit=false
    init(_ app:Tingyu,screen:NSScreen,dismissLibrary:Bool=false){
        self.dismissLibrary=dismissLibrary
        owner=app
        let key=screenKey(screen)
        displayKey=key
        let existing=app.walls.first{$0.displayKey==key}
        temporary=existing==nil
        wall=existing ?? Wallpaper(screen:screen,settings:Settings(),blank:true)
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.mediaTypesRequiringUserActionForPlayback=[]
        web=WKWebView(frame:wall.root.bounds,configuration:config)
        super.init()
        wall.root.addSubview(web)
        web.navigationDelegate=self
        web.configuration.userContentController.add(self,name:"app")
        web.loadFileURL(page,allowingReadAccessTo:assets)
    }
    func layout(){
        guard let app=owner,ready else{return}
        let b=wall.bounds,a=wall.workArea
        let work=["left":(a.minX-b.minX)/b.width,"top":(a.minY-b.minY)/b.height,"width":a.width/b.width,"height":a.height/b.height]
        let s=app.state
        let zones=sceneGeometry(b,s.icons ? app.coords:[],app.widgets,s.margins?[displayKey] ?? [],s.gridAdjust?[displayKey] ?? [:])
        let signature=json(zones)
        if lastLayout != signature {
            lastLayout=signature
            web.evaluateJavaScript("fitDesktop("+json(work)+","+signature+")")
        }
    }
    // Only sample the left button over this display's exposed desktop. Never
    // install global event hooks or read keyboard input from other apps.
    private func sample(){
        guard let app=owner,!closing,!app.sleeping else{return}
        let p=NSEvent.mouseLocation
        let down=NSEvent.pressedMouseButtons & 1 != 0
        let changed=pressed != down
        guard changed || p != lastPoint else{return}
        lastPoint=p;pressed=down
        if down && !changed && !tracking{return}
        let frame=wall.window.frame
        let n=frame.contains(p) ? NSWindow.windowNumber(at:p,belowWindowWithWindowNumber:0):0
        if n != lastWindow || changed {
            lastWindow=n;desktopHit=false
            if n>0,let list=CGWindowListCopyWindowInfo(.optionIncludingWindow,CGWindowID(n)) as? [[String:Any]],
               let win=list.first,let level=win[kCGWindowLayer as String] as? Int,
               level==Int(CGWindowLevelForKey(.desktopIconWindow)),
               let pid=win[kCGWindowOwnerPID as String] as? pid_t {
                desktopHit=NSRunningApplication(processIdentifier:pid)?.bundleIdentifier=="com.apple.finder"
            }
        }
        guard desktopHit else{
            if onDesktop{web.evaluateJavaScript("desktopPointer('cancel',0,0)");tracking=false;onDesktop=false}
            return
        }
        onDesktop=true
        if changed && !down && !tracking{return}
        if changed{tracking=down}
        let kind=changed ? (down ? "down":"up"):"move"
        let x=(p.x-frame.minX)/frame.width,y=(frame.maxY-p.y)/frame.height
        web.evaluateJavaScript("desktopPointer('\(kind)',\(x),\(y))")
    }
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
        closing=true;timer?.invalidate()
        web.configuration.userContentController.removeScriptMessageHandler(forName:"app")
        web.navigationDelegate=nil;web.stopLoading();web.removeFromSuperview()
        if temporary{wall.close()}
        app.game=nil;app.state.gameDisplay=nil
        app.rotationStart=Date()
        app.js("gameMode(false)")
        app.save();app.refresh()
        if failed {app.show();app.toast("未能载入台球壁纸，已恢复原壁纸。")}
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
        web.callAsyncJavaScript("startGame(save);return true",arguments:["save":app.state.arcade ?? ""],in:nil,in:.page){[weak self] result in
            guard let self,app.game===self,!self.closing else{return}
            guard case .success=result else{self.finish(failed:true);return}
            self.ready=true
            self.layout()
            self.pressed=NSEvent.pressedMouseButtons & 1 != 0
            self.timer=Timer.scheduledTimer(withTimeInterval:1.0/40,repeats:true){[weak self] _ in self?.sample()}
            app.state.gameDisplay=self.displayKey;app.save()
            app.js("gameMode(true)");app.refresh()
            if self.dismissLibrary && app.panel.isVisible && app.panel.attachedSheet==nil {
                app.panel.orderOut(nil)
                app.schedulePanelRelease()
            }
            #if LOCAL_DEVELOPMENT
            if CommandLine.arguments.contains("--check-desktop-game"){
                DispatchQueue.main.asyncAfter(deadline:.now()+3){ [weak self] in
                    guard let self,app.game===self else{return}
                    let w=self.wall.window
                    print("On wallpaper:",self.web.window===w,"below icons:",w.level.rawValue<Int(CGWindowLevelForKey(.desktopIconWindow)),"click-through:",w.ignoresMouseEvents,"visible:",w.isVisible,"library:",app.panel.isVisible,"primary:",w.screen==NSScreen.screens.first)
                    self.web.evaluateJavaScript("""
                        (()=>{const c=$('poolLive'),b=c.getBoundingClientRect(),g=$('gameRoom').getBoundingClientRect()
                        return [c.width,c.height,b.width>300&&b.left>=g.left&&b.right<=g.right+1,document.hidden,protectedAreas.length]})()
                        """){v,e in print("Canvas pixels, fit, hidden, exclusions:",v ?? "nil",e ?? "");fflush(stdout)}
                }
            }
            #endif
        }
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){finish(failed:true)}
    func webView(_ webView:WKWebView,didFail navigation:WKNavigation!,withError error:Error){finish(failed:true)}
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){finish(failed:true)}
}
