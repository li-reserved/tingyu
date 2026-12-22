// Wallpaper viewports use normalized coordinates, independent of monitor scale.
let protectedAreas=[],press=null,hover=null
function fitDesktop(work,zones){
 const {left,top,width,height}=work
 protectedAreas=zones.map(([x,y,,kind,w,h])=>{
  const pad=kind<2?8:5
  return [innerWidth*(x-w/2)-pad,innerHeight*(y-h/2)-pad,
          innerWidth*(x+w/2)+pad,innerHeight*(y+h/2)+pad+(kind<2?18:0)]
 })
 // Fit the largest playable table into free desktop space. For each horizontal
 // span, merge the blocked vertical intervals and score the gaps between them.
 const X=left*innerWidth,Y=top*innerHeight,W=width*innerWidth,H=height*innerHeight
 const obstacles=protectedAreas.filter(([x,y,r,b])=>x<X+W&&r>X&&y<Y+H&&b>Y).sort((a,b)=>a[1]-b[1])
 const edges=[...new Set([X,X+W,...obstacles.flatMap(([x,,r])=>[Math.max(x,X),Math.min(r,X+W)])])].sort((a,b)=>a-b)
 let best={x:X,y:Y,w:W,h:H,score:0}
 function consider(x,y,w,h){
  if(w<470||h<285)return
  const span=Math.min(w,Math.max(0,h-120)*1.81)
  const score=span+.035*Math.min(h,w)-.015*Math.abs(2*x+w-2*X-W)
  if(score>best.score)best={x,y,w,h,score}
 }
 // Cap the grid for desktops with hundreds of icons.
 const xs=edges.length<=48?edges:Array.from({length:49},(_,i)=>X+i*W/48)
 for(let i=0;i<xs.length-1;i++)for(let j=xs.length-1;j>i;j--){
  const x=xs[i],w=xs[j]-x
  if(w<470)break
  let y=Y
  for(const [l,t,r,b] of obstacles){
   if(l>=xs[j]||r<=x||b<=y)continue
   consider(x,y,w,t-y)
   y=b
  }
  consider(x,y,w,Y+H-y)
 }
 const room=$('gameRoom')
 Object.assign(room.style,{left:best.x+'px',top:best.y+'px',width:best.w+'px',height:best.h+'px'})
 room.style.setProperty('--midX',(best.x+best.w/2)+'px')
 room.style.setProperty('--midY',(best.y+best.h/2)+'px')
 room.classList.toggle('narrow',best.w<850)
 room.classList.toggle('small',best.w<650)
}
// Native hosts send positions only over the actual desktop. Selection drags,
// transitions into other windows, and clicks on desktop items cancel a stroke.
function desktopPointer(kind,u,v){
 const x=u*innerWidth,y=v*innerHeight
 const hit=document.elementFromPoint(x,y)
 const blocked=kind==='cancel'||protectedAreas.some(([l,t,r,b])=>x>=l&&x<=r&&y>=t&&y<=b)
 function cancel(){
  if(press)document.dispatchEvent(new Event('cancelStroke'))
  press=null
 }
 const button=blocked?null:hit?.closest('button')
 if(button!==hover){
  hover?.classList.remove('deskHover')
  hover=button
  hover?.classList.add('deskHover')
 }
 if(blocked){cancel();return}
 const table=hit===$('poolLive')
 if(kind==='down'){
  cancel()
  if(!table&&!button)return
  press={x,y,button,table}
  if(table)hit.dispatchEvent(new MouseEvent('pointerdown',{clientX:x,clientY:y}))
 }else if(press){
  if(Math.hypot(x-press.x,y-press.y)>6||press.button!==button||press.table!==table){cancel();return}
  if(kind==='up'){
   const p=press;press=null
   if(p.button)p.button.click()
   else hit.dispatchEvent(new MouseEvent('pointerup',{clientX:x,clientY:y}))
  }
 }else if(kind==='move'&&table)hit.dispatchEvent(new MouseEvent('pointermove',{clientX:x,clientY:y}))
}
