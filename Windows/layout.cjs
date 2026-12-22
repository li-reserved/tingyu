// Explorer returns physical pixel rectangles. Normalise within the monitor,
// without rounding across negative origins or mixed display scales.
function describe(screen,display){
 const b=display.bounds,point=screen.dipToScreenPoint({x:b.x,y:b.y})
 const s=display.scaleFactor
 return {...point,width:Math.round(b.width*s),height:Math.round(b.height*s),scale:s,
  key:String(display.id),bounds:b,work:display.workArea}
}
function layout(display,items,state,index){
 const {x,y,width:w,height:h,key}=display
 const zones=[]
 if(state.icons)for(const [l,t,r,b] of items){
  const cx=((l+r)/2-x)/w,cy=((t+b)/2-y)/h
  if(cx<0||cx>=1||cy<0||cy>=1)continue
  const ew=Math.max(r-l,50*display.scale),eh=Math.max(b-t,55*display.scale)
  zones.push([cx,cy,Math.max(ew,eh)*.53/h,1,ew/w,eh/h])
 }
 for(const rect of state.margins?.[key]||[]){
  if(rect.length===4&&rect.every(v=>Number.isFinite(v)&&v>=0&&v<=1))
   zones.push([rect[0],rect[1],0,3,rect[2],rect[3]])
 }
 return {key,ratio:w/h,label:'显示器 '+(index+1),zones}
}
function obscured(d,front,state){
 const [l,t,r,b]=front
 const {x,y,width,height,bounds,work,scale}=d
 const covers=(x,y,w,h)=>l<=x+4&&t<=y+4&&r>=x+w-4&&b>=y+h-4
 if(covers(x,y,width,height))return !!state.auto
 return !!state.maximized&&covers(x+(work.x-bounds.x)*scale,y+(work.y-bounds.y)*scale,work.width*scale,work.height*scale)
}
module.exports={describe,layout,obscured}
