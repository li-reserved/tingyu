import Cocoa
import WebKit
let app=NSApplication.shared
app.setActivationPolicy(.accessory)
let root=URL(fileURLWithPath:FileManager.default.currentDirectoryPath).appendingPathComponent("Source/Web")
let mode=CommandLine.arguments[1]
let size=mode=="gallery" ? NSSize(width:1200,height:1160) : NSSize(width:1100,height:760)
let web=WKWebView(frame:NSRect(origin:.zero,size:size))
let win=NSWindow(contentRect:web.frame,styleMask:.borderless,backing:.buffered,defer:false)
win.contentView=web
win.alphaValue=0.01
win.orderBack(nil)
class Driver:NSObject,WKNavigationDelegate{
 func webView(_ webView: WKWebView,didFinish navigation: WKNavigation!){
 let js=mode=="gallery" ? try! String(contentsOfFile:"Tests/gallery.js",encoding:.utf8) : (CommandLine.arguments.count>2 ? CommandLine.arguments[2] : "")
 web.evaluateJavaScript(js+";void 0"){_,error in
 if let e=error {print(e);exit(2)}
 DispatchQueue.main.asyncAfter(deadline:.now()+1.3){
 web.evaluateJavaScript("document.body.innerText.substring(0,260)"){r,e in print(r ?? "", e ?? "")}
 let opts=WKSnapshotConfiguration();opts.snapshotWidth=NSNumber(value:Int(size.width)/2)
 web.takeSnapshot(with:opts){ image,e in
 guard let data=image?.tiffRepresentation,let rep=NSBitmapImageRep(data:data) else {print(e ?? "");exit(3)}
 try! rep.representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:"/tmp/ting-"+mode+".png"))
 exit(0)
 }}
 }
 }
}
let driver=Driver()
web.navigationDelegate=driver
web.loadFileURL(root.appendingPathComponent(mode=="gallery" ? "index.html":mode+".html"),allowingReadAccessTo:root)
DispatchQueue.main.asyncAfter(deadline:.now()+15){exit(5)}
app.run()
