// Loaded only by the built-in local wallpaper host, never by imported pages.
let mediaElement
async function backgroundFile(url,video,paused,speed){
 if(!mediaElement){
  const el=document.createElement(video?'video':'img')
  mediaElement=el
  el.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover'
  el.muted=true;el.loop=true
  document.body.prepend(el)
  await new Promise((resolve,reject)=>{
   el.onerror=()=>reject(Error('无法解码媒体文件'))
   el[video?'onloadeddata':'onload']=resolve
   el.src=url
  })
 }
 if(video){
  mediaElement.playbackRate=speed
  if(paused)mediaElement.pause();else await mediaElement.play()
 }
}
