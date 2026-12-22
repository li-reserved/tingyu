// Supply origin-clean image data under WKWebView's local file restrictions.
const tingSprites={},tingPending={}
function tingImage(image,name){
 let group=name.split('-')[0]
 if(!tingPending[group]){
  tingPending[group]=new Promise((done,fail)=>{
   const script=document.createElement('script')
   script.src='open/'+group+'Data.js';script.onload=done;script.onerror=fail
   document.head.appendChild(script)
  })
 }
 tingPending[group].then(()=>{
  image.src=tingSprites[name]
  image.addEventListener('load',()=>window.dispatchEvent(new Event('spriteLoaded')),{once:true})
 })
}
