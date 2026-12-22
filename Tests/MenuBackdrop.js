// Run in a standalone wall.html WKWebView with no native handler. Never sets a system image.
{
 let received=[],jobs=new Map(),index=0
 const check=(ok,label)=>{if(!ok)throw Error(label)}
 const timeout=window.setTimeout,cancel=window.clearTimeout
 const postMessage=x=>received.push(x)
 Object.defineProperty(window,'webkit',{configurable:true,value:{messageHandlers:{menuBackdrop:{postMessage}}}})
 window.setTimeout=fn=>{jobs.set(--index,fn);return index}
 window.clearTimeout=id=>jobs.delete(id)
 const run=()=>{const f=jobs.get(backdropTimer);jobs.delete(backdropTimer);f?.()}
 const configFor=(season,menuDim=0)=>({id:'forest',paused:false,options:{season,growth:2},icons:[],scale:1,menuDim})
 try{
  configure(configFor(1));run()
  check(!received.length,'unsettled')
  tick=10;draw(tick);run()
  check(received.join()==='forest','on load')
  configure(configFor(1));run();check(received.length===1,'duplicate')
  configure(configFor(2));run()
  check(received.length===1,'midseason')
  tick+=seasonSeconds(config.options)+.1;draw(tick);run()
  check(received.length===2,'changed season')
  configure(configFor(2,.25));run()
  check(received.length===3,'dim')
  configure(configFor(2,null));run()
  check(received.length===3,'disabled')
  configure(configFor(2));run()
  check(received.length===4,'enabled')
 }finally{window.setTimeout=timeout;window.clearTimeout=cancel;delete window.webkit}
}
