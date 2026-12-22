import Cocoa
@preconcurrency import WebKit
import UniformTypeIdentifiers

final class Tingyu:NSObject,NSApplicationDelegate,NSWindowDelegate,WKScriptMessageHandler,WKNavigationDelegate {
    let updates = UpdateChecker()
    var state=Settings()
    var library=[String:[String:String]]()
    var game:DesktopGame?
    var panel:NSWindow!
    var ui:WKWebView!
    var status:NSStatusItem!
    var walls=[Wallpaper]()
    lazy var backdrop=MenuBackdrop(folder:storage.deletingLastPathComponent().appendingPathComponent("MenuBar"))
    var coords=[DesktopItem]()
    var widgets=[CGRect]()
    var lastLayout=""
    var uiLoaded=false
    var sleeping=false,querying=false
    var timer:Timer?
    var previousTime=Date.distantPast
    var finderFailures=0
    var storage=FileManager.default.urls(for:.applicationSupportDirectory,in:.userDomainMask)[0].appendingPathComponent("Tingyu/settings.json")
    var pending=""
    var themes=[String]()
    var growthIDs=Set<String>()
    var rotationStart=Date()
    var files:[[String:String]] {state.files.compactMap{library[$0.id]}}
    func applicationDidFinishLaunching(_ notification:Notification){
        #if !TESTING
        if let data=try? Data(contentsOf:storage),let saved=try? JSONDecoder().decode(Settings.self,from:data){
            state=saved
            let retired:Set<String>=["snow","dusk","zen","island"]
            if state.id=="island" {state.id="forest"}
            if retired.contains(state.id) {state.id=""}
            state.favs.removeAll { retired.contains($0) }
            for key in retired {state.options?[key]=nil}
            for f in state.files {library[f.id]=f.info()}
        }
        #endif
        backdrop.failure = {[weak self] text in self?.toast(text)}
        menus()
        #if !TESTING
        Timer.scheduledTimer(withTimeInterval:3600,repeats:true){[weak self] _ in
            guard let self else {return}
            self.updates.check(self.panel)
        }
        #endif
        panel=NSWindow(contentRect:NSRect(x:0,y:0,width:1100,height:762),styleMask:[.titled,.closable,.miniaturizable,.resizable,.fullSizeContentView],backing:.buffered,defer:false)
        panel.title="汀屿"
        panel.titleVisibility = .hidden;panel.titlebarAppearsTransparent=true
        panel.isReleasedWhenClosed=false
        panel.titlebarSeparatorStyle = .none
        panel.minSize=NSSize(width:840,height:590)
        panel.center();panel.delegate=self
        loadPanel()
        let savedScreen=NSScreen.screens.first{screenKey($0)==state.gameDisplay}
        let startScreen=CommandLine.arguments.contains("--desktop-game") ? NSScreen.screens.first:savedScreen
        #if !TESTING
        if startScreen==nil && !CommandLine.arguments.contains("--background"){show()}
        #endif
        NotificationCenter.default.addObserver(self,selector:#selector(screensChanged),name:NSApplication.didChangeScreenParametersNotification,object:nil)
        let nc=NSWorkspace.shared.notificationCenter
        nc.addObserver(self,selector:#selector(sleep),name:NSWorkspace.screensDidSleepNotification,object:nil)
        nc.addObserver(self,selector:#selector(wake),name:NSWorkspace.screensDidWakeNotification,object:nil)
        rebuild()
        if let screen=startScreen {game=DesktopGame(self,screen:screen)}
        timer=Timer.scheduledTimer(withTimeInterval:0.9,repeats:true){[weak self] _ in self?.refresh()}
        if CommandLine.arguments.contains("--check-layout"){
            for delay in [3.0,10.0,25.0] {
                DispatchQueue.main.asyncAfter(deadline:.now()+delay){ [weak self] in
                    guard let self else{return}
                    print("Layout counts: screens=\(self.walls.count) items=\(self.coords.count) folders=\(self.coords.filter(\.isFolder).count) widgets=\(self.widgets.count) grid=\(self.coords.filter{$0.gridSlot != nil}.count) finderEnabled=\(self.state.icons) checking=\(self.querying)")
                    fflush(stdout)
                    for wall in self.walls where wall.kind=="builtIn" {
                        wall.web?.evaluateJavaScript("""
                        (()=>{const e=glCache.get(wall)?.engine
                        const covered=e?config.icons.filter(([x,y])=>e.distance(x*900*wall.width/wall.height,y*900)<0).length:null
                        return {gpu:!!(draw?.gpu||draw?.grove),active:!!draw,seconds:tick,pixels:[wall.width,wall.height],regions:config.icons.length,inside:covered,hidden:document.hidden,paused:config.paused,progress:e?.progress??null,renderer:window.glError||'ok'}})()
                        """){v,e in print(v ?? "no render",e ?? "");fflush(stdout)}
                    }
                }
            }
        }
        #if TESTING
        smoke(self)
        #endif
    }
    func menus(){
        let menu=NSMenu(),a=NSMenu(),edit=NSMenu(title:"编辑")
        menu.addItem(withTitle:"",action:nil,keyEquivalent:"").submenu=a
        a.addItem(withTitle:"打开壁纸库",action:#selector(show),keyEquivalent:"0").target=self
        a.addItem(withTitle:"游戏模式 · 桌面台球",action:#selector(openGame),keyEquivalent:"g").target=self
        a.addItem(withTitle:"检查更新…",action:#selector(checkForUpdates),keyEquivalent:"").target=self
        a.addItem(withTitle:"关闭窗口",action:#selector(NSWindow.performClose(_:)),keyEquivalent:"w")
        a.addItem(.separator())
        a.addItem(withTitle:"退出汀屿",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"q")
        menu.addItem(withTitle:"",action:nil,keyEquivalent:"").submenu=edit
        for (t,k,sel) in [("拷贝","c","copy:"),("粘贴","v","paste:"),("全选","a","selectAll:")]{edit.addItem(withTitle:t,action:Selector(sel),keyEquivalent:k)}
        NSApp.mainMenu=menu
        status=NSStatusBar.system.statusItem(withLength:NSStatusItem.squareLength)
        if let url=Bundle.main.url(forResource:"status",withExtension:"svg",subdirectory:"Web"),
           let mark=NSImage(contentsOf:url) {
            mark.size=NSSize(width:18,height:18)
            mark.isTemplate=true
            status.button?.image=mark
        } else {
            status.button?.image=NSImage(systemSymbolName:"mountain.2",accessibilityDescription:"汀屿")
        }
        status.button?.setAccessibilityLabel("汀屿")
        status.button?.toolTip="汀屿"
        statusMenu()
    }
    func statusMenu(){
        let m=NSMenu()
        m.addItem(withTitle:"打开汀屿",action:#selector(show),keyEquivalent:"").target=self
        m.addItem(withTitle:game==nil ? "开启台球壁纸":"关闭游戏模式，恢复壁纸",action:#selector(openGame),keyEquivalent:"").target=self
        if game==nil && !state.id.isEmpty{
            let opts=state.options?[state.id]
            if !state.paused && growthIDs.contains(state.id) && opts?["growth"] != 0 {
                m.addItem(withTitle:"重播桌面生长动画",action:#selector(replayGrowth),keyEquivalent:"").target=self
            }
            m.addItem(withTitle:state.paused ? "继续播放":"暂停壁纸",action:#selector(togglePause),keyEquivalent:"").target=self
            m.addItem(withTitle:"恢复系统壁纸",action:#selector(restore),keyEquivalent:"").target=self
        }
        m.addItem(withTitle:"检查更新…",action:#selector(checkForUpdates),keyEquivalent:"").target=self
        m.addItem(.separator());m.addItem(withTitle:"退出汀屿",action:#selector(NSApplication.terminate(_:)),keyEquivalent:"")
        status.menu=m
    }
    @objc func replayGrowth(){
        for w in walls where w.kind=="builtIn" && w.ready {
            w.web?.evaluateJavaScript("replayDesktop()")
        }
    }
    @objc func openGame(){
        if let game {game.exitGame();return}
        let underPointer=NSScreen.screens.first{NSMouseInRect(NSEvent.mouseLocation,$0.frame,false)}
        guard let screen=(panel.isVisible ? panel.screen:underPointer) ?? NSScreen.main else{return}
        game=DesktopGame(self,screen:screen,dismissLibrary:panel.isVisible)
        statusMenu()
    }
    private var releasePanel:DispatchWorkItem?
    private func loadPanel(){
        releasePanel?.cancel();releasePanel=nil
        guard ui==nil else{return}
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.userContentController.add(self,name:"app")
        ui=WKWebView(frame:.zero,configuration:config)
        ui.navigationDelegate=self
        ui.allowsMagnification=false
        panel.contentView=ui
        ui.loadFileURL(assets.appendingPathComponent("index.html"),allowingReadAccessTo:assets)
    }
    func windowWillClose(_ notification:Notification){
        guard notification.object as? NSWindow === panel else{return}
        schedulePanelRelease()
    }
    func schedulePanelRelease(){
        releasePanel?.cancel()
        let task=DispatchWorkItem { [weak self] in
            guard let self,!self.panel.isVisible,let view=self.ui else{return}
            view.configuration.userContentController.removeScriptMessageHandler(forName:"app")
            view.navigationDelegate=nil;view.stopLoading()
            self.panel.contentView=nil;self.ui=nil
            self.uiLoaded=false;self.lastLayout=""
        }
        releasePanel=task
        DispatchQueue.main.asyncAfter(deadline:.now()+2,execute:task)
    }
    @objc func show(){
        loadPanel()
        NSApp.activate(ignoringOtherApps:true)
        panel.makeKeyAndOrderFront(nil)
        if uiLoaded { refresh() }
    }
    func applicationShouldHandleReopen(_ sender:NSApplication,hasVisibleWindows flag:Bool)->Bool{show();return true}
    @objc func togglePause(){state.paused.toggle();refresh();save();js("setDesktopPause("+json(state.paused)+")")}
    @objc func restore(){state.id="";state.paused=false;rebuild();js("applied('')")}
    @objc func screensChanged(){
        let key=game?.displayKey
        rebuild()
        if let key,let screen=NSScreen.screens.first(where:{screenKey($0)==key}){
            game=DesktopGame(self,screen:screen)
        }
        js("state.screens=\(NSScreen.screens.count);nav()")
    }
    @objc func sleep(){sleeping=true;refresh()}
    @objc func wake(){sleeping=false;refresh()}
    func save(){
        statusMenu()
        #if !TESTING
        do{
            try FileManager.default.createDirectory(at:storage.deletingLastPathComponent(),withIntermediateDirectories:true)
            try JSONEncoder().encode(state).write(to:storage,options:.atomic)
        }catch{toast("偏好设置未能保存。")}
        #endif
    }
    // Only the local built-in renderer can be reused. Never attach the
    // built-in bridge to a user-supplied HTML or media wallpaper.
    func switchWallpaper(){
        let screens = NSScreen.screens.prefix(state.multi ? NSScreen.screens.count:1)
        guard !state.id.isEmpty, state.current == nil, !walls.isEmpty,
              walls.count == screens.count,
              zip(walls,screens).allSatisfy({ wall,screen in
                  wall.kind == "builtIn" && wall.ready && wall.displayKey == screenKey(screen)
                    && wall.bounds == screenBounds(screen) && wall.screenScale == screen.backingScaleFactor
              }) else { rebuild(); return }
        for wall in walls { wall.id=state.id }
        refresh()
        save()
    }
    func rebuild(){
        game?.finish()
        for w in walls {w.close()}
        walls=[]
        if state.id.hasPrefix("file-") && !(state.current.map{ FileManager.default.isReadableFile(atPath:$0.path) } ?? false) {
            state.id="";pending="原文件已移动或不可读，请重新导入。"
            js("applied('')");toast(pending)
        }
        if !state.id.isEmpty {
            for screen in NSScreen.screens.prefix(state.multi ? NSScreen.screens.count:1) {
                let wall=Wallpaper(screen:screen,settings:state)
                wall.onBackdrop = {[weak self] wall in
                    guard let self,self.state.menuWallpaper==true,self.walls.contains(where:{$0===wall}) else{return}
                    self.backdrop.sync(wall,dim:self.state.wallpaperDim)
                }
                wall.onFailure = {[weak self] message in
                    self?.restore();self?.toast(message)
                }
                walls.append(wall)
            }
            refresh()
        }
        let enabled = state.menuWallpaper==true ? walls.filter{$0.kind=="builtIn"}.map(\.displayKey) : []
        backdrop.restore(except:Set(enabled))
        save()
    }
    func rotateIfNeeded(){
        let delays=[0,300,900,1800,3600,7200,21600]
        guard game==nil,let i=state.interval,delays.indices.contains(i),i>0,!sleeping,!state.paused,state.current==nil,
              Date().timeIntervalSince(rotationStart)>=Double(delays[i]),themes.count>1 else{return}
        let pool=state.rotationPool(themes)
        guard let id=pool.filter({$0 != state.id}).randomElement() else{return}
        rotationStart=Date()
        state.id=id;switchWallpaper();js("rotateTo("+json(id)+")")
    }
    func exportImage(_ string:String){
        guard let bytes=Data(base64Encoded:string),bytes.starts(with:[137,80,78,71]) else{toast("图片生成失败");return}
        let dialog=NSSavePanel()
        dialog.allowedContentTypes=[.png]
        dialog.nameFieldStringValue="汀屿.png"
        dialog.beginSheetModal(for:panel){[weak self] result in
            guard result == .OK,let url=dialog.url else{return}
            do{try bytes.write(to:url,options:.atomic);self?.toast("图片已保存")}
            catch{self?.toast("无法保存图片")}
        }
    }
    func layouts()->[[String:Any]]{
        NSScreen.screens.enumerated().map { index,screen in
            let bounds=screenBounds(screen),key=screenKey(screen)
            let zones=sceneGeometry(bounds,state.icons ? coords:[],widgets,state.margins?[key] ?? [],state.gridAdjust?[key] ?? [:])
            return ["key":key,"label":"显示器 " + String(index+1),"ratio":bounds.width/bounds.height,"zones":zones]
        }
    }
    func syncLayout(){
        if !sleeping { widgets=state.widgets==false ? []:desktopWidgets() }
        guard uiLoaded else{return}
        let bytes=try! JSONSerialization.data(withJSONObject:layouts(),options:.sortedKeys)
        let value=String(decoding:bytes,as:UTF8.self)
        if value != lastLayout {lastLayout=value;js("receiveLayout("+value+")")}
    }
    func refresh(){
        guard game != nil || !walls.isEmpty || panel.isVisible || (ui != nil && !uiLoaded) else{return}
        syncLayout();game?.layout()
        if state.icons && !sleeping && (!state.paused || panel.isVisible || game != nil) && (!walls.isEmpty || panel.isVisible || game != nil) && Date().timeIntervalSince(previousTime)>0.78 {readIcons()}
        guard !walls.isEmpty else{return}
        rotateIfNeeded()
        let frames=(state.auto || state.maximized==true) && !sleeping && !state.paused ? windowFrames():[]
        for w in walls{w.update(state,state.icons ? coords:[],frames,sleeping:sleeping || game?.displayKey==w.displayKey,widgets:widgets)}
        
    }
    func readIcons(){
        guard !querying else{return}
        querying=true;previousTime=Date()
        DispatchQueue.global(qos:.utility).async{
            let scan=desktopItems()
            DispatchQueue.main.async {
                self.querying=false
                guard self.state.icons else{return}
                switch scan {
                case .layout(let points):
                    self.finderFailures=0
                    guard let main=NSScreen.screens.first else{return}
                    let b=screenBounds(main),frame=main.frame,visible=main.visibleFrame
                    let work=CGRect(x:b.minX+visible.minX-frame.minX,y:b.minY+frame.maxY-visible.maxY,
                                    width:visible.width,height:visible.height)
                    let points=points.resolve(screens:NSScreen.screens.map(screenBounds),workArea:work,widgets:self.widgets)
                    if self.coords != points {
                        self.coords=points
                        self.refresh()
                    }
                case .unavailable:
                    self.finderFailures=min(5,self.finderFailures+1)
                    self.previousTime=Date(timeIntervalSinceNow:Double(1 << self.finderFailures)-1)
                    if self.finderFailures==2 {
                        self.toast("Finder 暂时没有响应，已保留桌面布局，稍后会自动重试。")
                    }
                case .denied:
                    self.state.icons=false;self.coords=[];self.save();self.refresh()
                    self.js("state.icons=false;if(tab===3)settings()")
                    self.toast("无法读取坐标。请在系统设置的「隐私与安全性 → 自动化」中允许汀屿控制 Finder。")
                }
            }
        }
    }
    func js(_ script:String){ui?.evaluateJavaScript(script,completionHandler:nil)}
    func toast(_ message:String){js("toast("+json(message)+")")}
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        let data=try! JSONEncoder().encode(state)
        var obj=try! JSONSerialization.jsonObject(with:data) as! [String:Any]
        obj["gameMode"]=game != nil
        obj["screens"]=NSScreen.screens.count
        obj["files"]=files
        obj["widgets"]=state.widgets ?? true
        obj["decorations"]=state.decorations ?? true
        obj["fluid"]=state.fluid ?? false
        obj["autoUpdates"]=updates.enabled
        obj["menuWallpaper"]=state.menuWallpaper ?? false
        obj["layouts"]=layouts()
        uiLoaded=true
        #if !TESTING
        if !panel.isVisible && (game != nil || CommandLine.arguments.contains("--background")){schedulePanelRelease()}
        #endif
        js("receive("+json(obj)+")")
        if !pending.isEmpty {toast(pending);pending=""}
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){webView.reload()}
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        let page=assets.appendingPathComponent("index.html").resolvingSymlinksInPath()
        #if TESTING
        print("NAV",action.request.url as Any,page)
        #endif
        decisionHandler(action.request.url?.isFileURL==true && action.request.url?.resolvingSymlinksInPath().path==page.path ? .allow:.cancel)
    }
    func choose(){
        let open=NSOpenPanel()
        open.title="导入本地壁纸"
        open.message="图片与视频请保留原文件。HTML 可读取同文件夹资源，请只选择可信的独立主题目录里的网页。"
        open.allowedContentTypes=["jpg","jpeg","png","heic","gif","webp","tiff","mp4","mov","m4v","htm","html"].compactMap{UTType(filenameExtension:$0)}
        open.beginSheetModal(for:panel){[weak self] r in
            guard let self,r == .OK,let url=open.url else{return}
            self.addFile(url)
        }
    }
    func addFile(_ url:URL){
        if let existing=state.files.first(where:{$0.path==url.path}){
            library[existing.id]=existing.info()
            js("imported("+json(files)+","+json(existing.id)+")")
            return
        }
        let f=LocalItem(id:"file-"+UUID().uuidString,path:url.path)
        let info=f.info()
        if f.kind != "html" && info["poster"]==nil {toast("无法解码此文件，请换用其他格式。");return}
        library[f.id]=info;state.files.insert(f,at:0);save()
        js("imported("+json(files)+","+json(f.id)+")")
    }
    func userContentController(_ userContentController:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.frameInfo.isMainFrame,message.webView===ui,let body=message.body as? [String:Any],let cmd=body["cmd"] as? String else{return}
        let v=body["value"],b=v as? Bool ?? false
        switch cmd{
        case "checkUpdate":checkForUpdates();return
        case "autoUpdates":updates.enabled=b;return
        case "drag":if let event=NSApp.currentEvent,event.type == .leftMouseDown{panel.performDrag(with:event)};return
        case "import":choose();return
        case "remove":
            if let id=v as? String{
                state.files.removeAll{$0.id==id};state.favs.removeAll{$0==id};library[id]=nil;state.options?[id]=nil
            }
        case "apply":
            guard let id=v as? String else{return}
            game?.finish()
            rotationStart=Date();state.id=id;state.paused=false;switchWallpaper();js("applied("+json(id)+")")
            if !state.id.isEmpty {toast("已应用到 \(walls.count) 台显示器")}
            return
        case "favs":state.favs=v as? [String] ?? []
        case "rotationIDs":state.rotationIDs=v as? [String]
        case "multi":game?.finish();state.multi=b;switchWallpaper();return
        case "auto":state.auto=b
        case "menuWallpaper":
            state.menuWallpaper=b
            if !b {
                walls.forEach{$0.window.refreshMenuMaterial()}
                backdrop.restore()
            }
        case "gameMode":if b != (game != nil){openGame()};return
        case "growthThemes":growthIDs=Set(v as? [String] ?? []);statusMenu();return
        case "catalog":themes=v as? [String] ?? [];return
        case "interval":state.interval=v as? Int;rotationStart=Date()
        case "maximized":state.maximized=b
        case "appearance":state.appearance=v as? Int
        case "options":
            guard let input=v as? [String:[String:Double]] else{return}
            state.options=input
        case "export":if let data=v as? String{exportImage(data)};return
        case "quality":state.quality=min(2,max(0,v as? Int ?? 0))
        case "eco":state.eco=b
        case "paused":state.paused=b
        case "widgets":state.widgets=b
        case "fluid":state.fluid=b
        case "decorations":state.decorations=b
        case "layoutEdits":
            guard let edits=v as? [String:Any],let margins=edits["margins"] as? [String:[[Double]]],
                  let grid=edits["gridAdjust"] as? [String:[String:[Double]]] else{return}
            state.gridAdjust=grid;state.margins=margins
        case "icons":state.icons=b;finderFailures=0;if b{readIcons()}else{coords=[]}
        case "dim":state.dim=min(0.75,max(0,v as? Double ?? 0))
        case "speed":state.speed=min(2,max(0.25,v as? Double ?? 1))
        default:return
        }
        refresh();save()
    }
    func applicationWillTerminate(_ notification:Notification){
        timer?.invalidate();walls.forEach{$0.close()}
        backdrop.restore()
    }
}
let app=NSApplication.shared
let delegate=Tingyu()
app.delegate=delegate
app.setActivationPolicy(.regular)
app.run()
