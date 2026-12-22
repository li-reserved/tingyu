import Cocoa
import AVFoundation
@preconcurrency import WebKit

let assets = Bundle.main.resourceURL!.appendingPathComponent("Web",isDirectory:true)
func json(_ object: Any) -> String {
    guard let d = try? JSONSerialization.data(withJSONObject: object, options:[.fragmentsAllowed]) else {return "null"}
    return String(decoding:d,as:UTF8.self)
}

struct LocalItem: Codable {
    let id: String
    let path: String
    var url: URL { URL(fileURLWithPath:path) }
    var kind: String {
        switch url.pathExtension.lowercased(){
        case "html","htm": return "html"
        case "mp4","m4v","mov": return "video"
        default: return "image"
        }
    }
    func image() -> NSImage? {
        if kind == "html" { return nil }
        if kind == "image" { return NSImage(contentsOf:url) }
        let maker = AVAssetImageGenerator(asset:AVURLAsset(url:url))
        maker.appliesPreferredTrackTransform = true
        maker.maximumSize = CGSize(width:1400,height:1000)
        guard let frame = try? maker.copyCGImage(at:.zero,actualTime:nil) else {return nil}
        return NSImage(cgImage:frame,size:.zero)
    }
    func info() -> [String:String] {
        var data = ["id":id,"name":url.deletingPathExtension().lastPathComponent]
        if let im=image(), im.size.width>0, im.size.height>0 {
            let f = min(1,1100/im.size.width,730/im.size.height)
            let size=NSSize(width:max(1,im.size.width*f),height:max(1,im.size.height*f))
            if let rep=NSBitmapImageRep(bitmapDataPlanes:nil,pixelsWide:Int(size.width),pixelsHigh:Int(size.height),bitsPerSample:8,samplesPerPixel:4,hasAlpha:true,isPlanar:false,colorSpaceName:.deviceRGB,bytesPerRow:0,bitsPerPixel:0) {
                NSGraphicsContext.saveGraphicsState()
                NSGraphicsContext.current=NSGraphicsContext(bitmapImageRep:rep)
                im.draw(in:NSRect(origin:.zero,size:size))
                NSGraphicsContext.restoreGraphicsState()
                if let d=rep.representation(using:.jpeg,properties:[.compressionFactor:0.8]){
                    data["poster"]="data:image/jpeg;base64,"+d.base64EncodedString()
                }
            }
        }
        return data
    }
}
struct IslandSave:Codable {
    var level:Int
    var shell:Int
    var wood:Int
    var total:Int
    var rares:Int
    var trips:Int
    var sound:Bool
    var cooldowns:[Double]
}
struct Settings:Codable {
    var game:IslandSave? // Legacy saves are preserved when rewriting preferences.
    var arcade:String?
    var gameDisplay:String?
    var id = "", multi = true, eco = false, auto = true, icons = false, paused = false
    var speed = 1.0, dim = 0.0
    var favs = [String]()
    var rotationIDs:[String]?
    func rotationPool(_ themes:[String])->[String] {
        let selected=themes.filter{rotationIDs?.contains($0)==true}
        if selected.count>=2{return selected}
        let favorites=themes.filter{favs.contains($0)}
        return favorites.count>=2 ? favorites:themes
    }
    var options:[String:[String:Double]]?
    var wallpaperDim:Double {
        guard let brightness=options?[id]?["brightness"] else{return dim}
        return min(0.75,max(0,1-brightness/100))
    }
    var interval:Int?
    var maximized:Bool?
    var widgets:Bool?
    var decorations:Bool?
    var margins:[String:[[Double]]]?
    var gridAdjust:[String:[String:[Double]]]?
    var fluid:Bool?
    var quality:Int?
    var appearance:Int?
    var menuWallpaper:Bool?
    var files = [LocalItem]()
    var current:LocalItem? {files.first{$0.id==id}}
}
func screenBounds(_ screen:NSScreen)->CGRect {
    guard let n=screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber else{return screen.frame}
    return CGDisplayBounds(n.uint32Value)
}
func windowFrames() -> [CGRect] {
    // Window geometry only. No screenshots or accessibility permissions.
    guard let list=CGWindowListCopyWindowInfo([.optionOnScreenOnly,.excludeDesktopElements],kCGNullWindowID) as? [[String:Any]] else{return []}
    return list.compactMap { d in
        guard (d[kCGWindowLayer as String] as? Int)==0,
              (d[kCGWindowAlpha as String] as? Double ?? 1)>0.96,
              let b=d[kCGWindowBounds as String] as? [String:CGFloat],
              let x=b["X"],let y=b["Y"],let w=b["Width"],let h=b["Height"] else{return nil}
        return CGRect(x:x,y:y,width:w,height:h)
    }
}
// An entry contains normalized center, nominal clearance, kind and exact width/height.
// 0 = file, 1 = folder, 2 = system widget, 3 = manually protected rectangle.
func sceneGeometry(_ bounds:CGRect,_ items:[DesktopItem],_ widgets:[CGRect],_ manual:[[Double]],_ corrections:[String:[Double]] = [:]) -> [[CGFloat]] {
    func unit(x:CGFloat,y:CGFloat,r:CGFloat,kind:CGFloat,w:CGFloat,h:CGFloat)->[CGFloat] {
        [(x-bounds.minX)/bounds.width,(y-bounds.minY)/bounds.height,r/bounds.height,kind,w/bounds.width,h/bounds.height]
    }
    var list=items.filter{bounds.contains($0.point)}.map { entry -> [CGFloat] in
        let size=entry.iconSize
        var point=unit(x:entry.point.x,y:entry.point.y,r:max(39,size/2+22),kind:entry.isFolder ? 1:0,w:max(82,size+26),h:size+32)
        if let slot=entry.gridSlot {
            point += [CGFloat(slot),point[0],point[1]]
            if let v=corrections[String(slot)],v.count==2,v.allSatisfy({$0>=0 && $0<=1}) {
                point[0]=CGFloat(v[0]);point[1]=CGFloat(v[1])
            }
        }
        return point
    }
    for widget in widgets {
        let r=bounds.intersection(widget)
        guard !r.isNull && r.width>5 && r.height>5 else{continue}
        list.append(unit(x:r.midX,y:r.midY,r:0,kind:2,w:r.width,h:r.height))
    }
    for r in manual.prefix(32) where r.count==4 && r.allSatisfy({$0>=0 && $0<=1}) {
        list.append([CGFloat(r[0]),CGFloat(r[1]),0,3,CGFloat(r[2]),CGFloat(r[3])])
    }
    return list
}
func screenKey(_ screen:NSScreen)->String {
    (screen.deviceDescription[NSDeviceDescriptionKey("NSScreenNumber")] as? NSNumber)?.stringValue ?? "0"
}

final class DesktopWindow:NSWindow {
    override var canBecomeKey:Bool {false}
    override var canBecomeMain:Bool {false}
    private var coverAgain: DispatchWorkItem?
    // Keep the system desktop composited while macOS refreshes its menu material.
    // An entirely opaque window can otherwise leave a stale menu on both displays.
    func refreshMenuMaterial(){
        coverAgain?.cancel()
        isOpaque=false
        alphaValue=0.995
        let task=DispatchWorkItem{[weak self] in
            self?.alphaValue=1
            self?.isOpaque=true
        }
        coverAgain=task
        DispatchQueue.main.asyncAfter(deadline:.now()+2.5,execute:task)
    }
}
final class Wallpaper:NSObject,WKNavigationDelegate,WKScriptMessageHandler {
    let window:DesktopWindow
    let bounds:CGRect
    let workArea:CGRect
    let displayKey:String
    let screenScale:CGFloat
    let root:NSView
    let shade=NSView()
    var id:String
    let kind:String
    var web:WKWebView?
    var player:AVQueuePlayer?
    var loop:AVPlayerLooper?
    var photo:NSImageView?
    var ready=false
    var cfg=""
    var stopped:Bool?
    var rate:Float=1
    var onFailure:((String)->Void)?
    var onBackdrop:((Wallpaper)->Void)?
    init(screen:NSScreen,settings:Settings,blank:Bool=false){
        id=settings.id
        displayKey=screenKey(screen)
        screenScale=screen.backingScaleFactor
        kind=settings.current?.kind ?? "builtIn"
        bounds=screenBounds(screen)
        let area=screen.visibleFrame
        workArea=CGRect(x:bounds.minX+area.minX-screen.frame.minX,y:bounds.minY+screen.frame.maxY-area.maxY,width:area.width,height:area.height)
        window=DesktopWindow(contentRect:screen.frame,styleMask:.borderless,backing:.buffered,defer:false,screen:nil)
        window.setFrame(screen.frame,display:false)
        window.isReleasedWhenClosed=false
        window.level=NSWindow.Level(rawValue:Int(CGWindowLevelForKey(.desktopIconWindow))-1)
        window.collectionBehavior=[.canJoinAllSpaces,.stationary,.ignoresCycle,.fullScreenNone]
        window.ignoresMouseEvents=true
        window.hasShadow=false
        window.animationBehavior = .none
        window.backgroundColor=NSColor(calibratedRed:0.09,green:0.19,blue:0.18,alpha:1)
        root=NSView(frame:NSRect(origin:.zero,size:screen.frame.size))
        window.contentView=root
        root.wantsLayer=true
        root.layer?.masksToBounds=true
        super.init()
        if let item=settings.current {
            switch item.kind {
            case "image":
                if let im=NSImage(contentsOf:item.url) {
                    let scale=max(root.bounds.width/max(im.size.width,1),root.bounds.height/max(im.size.height,1))
                    let w=im.size.width*scale,h=im.size.height*scale
                    let view=NSImageView(frame:NSRect(x:(root.bounds.width-w)/2,y:(root.bounds.height-h)/2,width:w,height:h))
                    view.imageScaling = .scaleAxesIndependently
                    view.image=im
                    root.addSubview(view);photo=view
                }
            case "video":
                let p=AVQueuePlayer()
                p.isMuted=true
                player=p
                loop=AVPlayerLooper(player:p,templateItem:AVPlayerItem(url:item.url))
                let layer=AVPlayerLayer(player:p)
                layer.frame=root.bounds
                layer.videoGravity = .resizeAspectFill
                root.layer?.addSublayer(layer)
            default:loadWeb(item.url,local:true)
            }
        } else if !blank {loadWeb(assets.appendingPathComponent("wall.html"),local:false)}
        shade.frame=root.bounds;shade.wantsLayer=true;shade.layer?.backgroundColor=NSColor.black.cgColor
        root.addSubview(shade)
        window.orderFrontRegardless()
    }
    func loadWeb(_ url:URL,local:Bool){
        let config=WKWebViewConfiguration()
        config.websiteDataStore = .nonPersistent()
        config.preferences.javaScriptCanOpenWindowsAutomatically=false
        if !local && kind=="builtIn" {
            config.userContentController.add(self,name:"menuBackdrop")
        }
        let view=WKWebView(frame:root.bounds,configuration:config)
        view.navigationDelegate=self
        view.setValue(false,forKey:"drawsBackground")
        root.addSubview(view)
        web=view
        if local {
            // Untrusted local pages never receive the app's script message bridge.
            let rules = json(["^https?://","^wss?://","^ftp://"].map { ["trigger":["url-filter":$0],"action":["type":"block"]] })
            WKContentRuleListStore.default().compileContentRuleList(forIdentifier:"TingyuLocal1",encodedContentRuleList:rules){[weak self] rules,_ in
                guard let self else{return}
                guard let rules else{self.onFailure?("无法加载离线规则，已取消打开。");return}
                self.web?.configuration.userContentController.add(rules)
                self.web?.loadFileURL(url,allowingReadAccessTo:url.deletingLastPathComponent())
            }
        } else {view.loadFileURL(url,allowingReadAccessTo:assets)}
    }
    func webView(_ webView:WKWebView,decidePolicyFor action:WKNavigationAction,decisionHandler:@escaping (WKNavigationActionPolicy)->Void){
        let u=action.request.url
        decisionHandler(u?.isFileURL==true || u?.absoluteString=="about:blank" ? .allow:.cancel)
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        ready=true;sync()
    }
    func userContentController(_ controller:WKUserContentController,didReceive message:WKScriptMessage){
        guard message.frameInfo.isMainFrame,message.webView===web,kind=="builtIn",
              message.body as? String == id,ready else{return}
        onBackdrop?(self)
    }
    func webViewWebContentProcessDidTerminate(_ webView:WKWebView){ready=false;webView.reload()}
    func webView(_ webView:WKWebView,didFailProvisionalNavigation navigation:WKNavigation!,withError error:Error){
        if (error as NSError).code != NSURLErrorCancelled {onFailure?("载入壁纸失败，请检查文件。")}
    }
    func sync(){
        guard ready else{return}
        if kind != "html" && !cfg.isEmpty {
            web?.evaluateJavaScript("configure("+cfg+")"){[weak self] _,err in if let err {self?.onFailure?(err.localizedDescription)}}
        }else if kind=="html" {
            let stop=stopped==true
            web?.setAllMediaPlaybackSuspended(stop,completionHandler:nil)
            web?.evaluateJavaScript("document.getAnimations().forEach(a=>a."+((stop) ? "pause":"play")+"())")
        }
    }
    func update(_ s:Settings,_ coords:[DesktopItem],_ frames:[CGRect],sleeping:Bool,widgets:[CGRect]=[]){
        let overlap=frames.contains { rect in
            if rect.contains(bounds.insetBy(dx:3,dy:3)){return s.auto}
            return s.maximized==true && rect.contains(workArea.insetBy(dx:7,dy:7))
        }
        let pause=s.paused || sleeping || overlap
        let points=sceneGeometry(bounds,coords,widgets,s.margins?[displayKey] ?? [],s.gridAdjust?[displayKey] ?? [:])
        let media=kind=="video" || kind=="image"
        let useLayer=(s.options?[id]?["layer"] ?? 0)>0
        if media && web==nil && useLayer {
            loadWeb(assets.appendingPathComponent("wall.html"),local:false)
            root.addSubview(shade,positioned:.above,relativeTo:web)
        }else if media && web != nil && !useLayer{
            web?.navigationDelegate=nil;web?.stopLoading();web?.removeFromSuperview();web=nil;ready=false
        }
        // Brightness belongs to the shade layer, not the scene generation key.
        var options=s.options?[id] ?? [:]
        options.removeValue(forKey:"brightness")
        let dim=s.wallpaperDim
        var msg:[String:Any]=["scale":screenScale,"quality":s.quality ?? 0,"decor":s.decorations ?? true,"fluid":s.fluid ?? false,"id":media ? "overlay":id,"speed":s.speed,"eco":s.eco,"paused":pause,"icons":points,"options":options]
        if kind=="builtIn" && s.menuWallpaper==true {msg["menuDim"]=dim}
        let newCfg=String(decoding:try! JSONSerialization.data(withJSONObject:msg,options:.sortedKeys),as:UTF8.self)
        if newCfg==cfg && shade.alphaValue==dim{return}
        cfg=newCfg;shade.alphaValue=dim
        if stopped != pause || rate != Float(s.speed){
            rate=Float(s.speed);stopped=pause
            player?.rate=pause ? 0:rate;photo?.animates = !pause
        }
        sync()
    }
    func close(){
        onFailure=nil;onBackdrop=nil;ready=false
        web?.configuration.userContentController.removeScriptMessageHandler(forName:"menuBackdrop")
        player?.pause();loop?.disableLooping();photo?.animates=false
        web?.navigationDelegate=nil;web?.stopLoading();window.orderOut(nil);window.close()
    }
}
