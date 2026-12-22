import Cocoa
import WebKit
let app=NSApplication.shared
app.setActivationPolicy(.accessory)
let root=URL(fileURLWithPath:FileManager.default.currentDirectoryPath).appendingPathComponent("Source/Web")
let out=root.appendingPathComponent("cards")
try! FileManager.default.createDirectory(at:out,withIntermediateDirectories:true)
let web=WKWebView(frame:NSRect(x:0,y:0,width:1100,height:760))
let win=NSWindow(contentRect:web.frame,styleMask:.borderless,backing:.buffered,defer:false)
win.contentView=web;win.alphaValue=0.01;win.orderBack(nil)
class Driver:NSObject,WKNavigationDelegate{
 func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
  web.evaluateJavaScript("""
   var cards=catalog.map(({id})=>{
     let v=surface(552,320)
     return {id,v,draw:scene(v,id,552,320,[],id==='island'?{level:5}:{},{still:true,sampleCards:true})}
   });for(let q of cards)q.draw(1.1);void 0
  """){_,err in
    if let err {print(err);exit(2)}
    DispatchQueue.main.asyncAfter(deadline:.now()+1.2){
     web.evaluateJavaScript("""
      if(window.glError)throw Error(window.glError)
      Object.fromEntries(cards.map(({id,v,draw})=>{draw(1.6);return [id,v.toDataURL('image/jpeg',.93).split(',')[1]]}))
     """){r,e in
       if let e {print(e);exit(3)}
       guard let dict=r as? [String:String] else {exit(4)}
       for (k,v) in dict {try! Data(base64Encoded:v)!.write(to:out.appendingPathComponent(k+".jpg"))}
       print(dict.count,"cards");exit(0)
     }
    }
  }
 }
}
let driver=Driver()
web.navigationDelegate=driver
web.loadFileURL(root.appendingPathComponent("index.html"),allowingReadAccessTo:root)
DispatchQueue.main.asyncAfter(deadline:.now()+24){exit(5)}
app.run()
