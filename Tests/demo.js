// Render only generated artwork and a fictitious desktop. Keep the canvas
// for the lifetime of each shader, including the change of desktop layout.
window.demoFrame=(()=>{
 endPreview()
 document.body.innerHTML=''
 const width=window.tour||window.grove?1920:1280,height=window.tour||window.grove?1080:720,output=surface(width,height),ctx=output.getContext('2d')
 const icons=[[1496,106,'照片'],[1496,244,'文稿'],[1496,382,'收藏']]
 const widgets=[[127,123],[326,123]],positions=[[609,544],[1031,296]]
 const iconZone=([x,y])=>[x/1600,y/900,.055,1,86/1600,109/900]
 const layout=(pos)=>[
  ...widgets.map(([x,y])=>[x/1600,y/900,.096,2,172/1600,172/900]),
  ...icons.map(iconZone),iconZone(pos)]
 const clips=window.allScenes||window.grove?[]:(window.tour?['forest','field','sand','metro','atlas']:['field','atoll']).map((id,j)=>{
  const cv=surface(width,height),settings=id==='field'?
    {growth:2,radius:93,cover:19}:{growth:2,anchor:2,radius:93}
  if(window.tour){
   const draw=scene(cv,id,width,height,layout([1496,520]),{growth:id==='forest'?1:2},{intro:true})
   draw(0)
   return {cv,draw}
  }
  const create=intro=>{
   const draw=scene(cv,id,width,height,layout(positions[intro?j:1-j]),settings,{intro})
   if(!draw.gpu)throw Error(window.glError||'WebGL not available')
   return draw
  }
  const draw=create(true)
  draw(0) // Queue lazy character and palm uploads before the first encoded frame.
  return {cv,create,draw}
 })
 const rounded=(x,y,w,h,r,fill,stroke=null)=>{
  const p=new Path2D();p.roundRect(x,y,w,h,r);path(ctx,fill,p,stroke,1.2)
 }
 const ink='#142331',white='#fff'
 const text=(s,x,y,size,color=white,weight=600)=>{
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font=weight+' '+size+'px -apple-system, "PingFang SC", sans-serif'
  ctx.fillStyle=color;ctx.fillText(s,x,y)
 }
 const shadow=(blur=0,y=0,color='#15233950')=>{
  ctx.shadowColor=blur?color:'transparent';ctx.shadowBlur=blur;ctx.shadowOffsetY=y
 }
 function widget([x,y],clock,t){
  place(ctx,x,y,0,1,()=>{
   shadow(14,4)
   rounded(-86,-86,172,172,32,clock?'#33404a99':'#19222cf2','#ffffff41')
   shadow()
   if(clock){
    oval(ctx,'#fffffd',0,0,78)
    for(let j=0;j<60;j++){
     let a=j*TAU/60,r=j%5?70:68
     const at=r=>[sin(a)*r,-cos(a)*r]
     lines(ctx,[at(r),at(74)],j%5?'#919aa0':ink,j%5?1.6:2.2)
     if(j%5===0)text(j/5||12,...at(57),18,ink)
    }
    ctx.lineCap='round'
    for(let [s,r,d,w,col] of [[10.15/12,38,7,6,ink],[9.5/60,54,8,4.5,ink],[(32+t)/60,65,12,1.8,'#ff6814']]){
     const a=s*TAU
     lines(ctx,[[-sin(a)*d,cos(a)*d],[sin(a)*r,-cos(a)*r]],col,w)
    }
    oval(ctx,'#ff6814',0,0,4);oval(ctx,white,0,0,1.6)
   }else{
    text('六月',-55,-61,14,'#ff7369',700)
    const weekdays='日一二三四五六'
    for(let j=0;j<7;j++) text(weekdays[j],(j-3)*22,-39,11.5,'#b9c2c8')
    for(let j=1;j<=30;j++){
     let x=(j%7-3)*22,y=-18+floor(j/7)*21
     if(j===18)oval(ctx,'#ff5349',x,y-1,10.3)
     text(j,x,y,12.2,[0,6].includes(j%7)?'#abb4ba':white)
    }
   }
  })
 }
 function folder(x,y,label,drag=0){
  place(ctx,x,y,0,1+drag*.07,()=>{
   shadow(5+drag*13,3+drag*8)
   path(ctx,lin(ctx,0,-33,0,27,'#6ed4ff','#0887ca'),
    'M-33 -23Q-33 -31 -25 -31H-11C-5 -31 -5 -26 1 -26H25Q33 -26 33 -19V20Q33 27 26 27H-26Q-33 27 -33 20Z','#0d86ca',.85)
   shadow()
   rounded(-32,-22,64,47,5,'#1987ba')
   rounded(-30,-20,60,40,4,'#bfedff')
   rounded(-33,-18,66,45,6,lin(ctx,0,-18,0,27,'#7bdeff','#60cefe','#39b8f2'),'#26acf1')
   lines(ctx,[[-28,-17],[28,-17]],'#acffffba',1.2)
   shadow(3,1,'#000000d0')
   text(label,0,47,16)
   shadow()
  })
 }
 let current,prior
 const allIds=window.grove?['forest','pink']:[...homeThemes,...extraThemes]
 function walk(frame,count,fps){
  const j=floor(frame/count),n=frame%count,t=n/fps,id=allIds[j]
  const from=[1496,520],to=[824,408],endWidget=[530,677]
  const pause=window.grove?2:0
  const p=growthEase((t-pause-2.4)/.63),q=growthEase((t-pause-3.48)/.66)
  const mix=(a,b,k)=>[a[0]*(1-k)+b[0]*k,a[1]*(1-k)+b[1]*k-44*sin(PI*k)]
  const folderAt=mix(from,to,p),calendar=mix(widgets[1],endWidget,q)
  const phase=p<1?0:q<1?1:2
  if(n===0){
   if(current)forgetGL(current.cv)
   current={cv:surface(width,height),phase:-1}
   prior=null
  }
  if(phase!==current.phase){
   if(phase&&!anchorThemes.includes(id)&&!['forest','pink'].includes(id)){
    prior={cv:surface(width,height),start:t}
    prior.cv.getContext('2d').drawImage(current.cv,0,0)
   }
   const points=layout(phase?to:from)
   if(phase===2)points[1]=[endWidget[0]/1600,endWidget[1]/900,0,2,172/1600,172/900]
   current.draw=scene(current.cv,id,width,height,points,(!window.grove&&['forest','pink'].includes(id))?{growth:1}:{}, {intro:phase===0})
   current.phase=phase
  }
  current.draw(t)
  ctx.drawImage(current.cv,0,0)
  if(prior){
   ctx.globalAlpha=1-growthEase((t-prior.start)/.46)
   ctx.drawImage(prior.cv,0,0);ctx.globalAlpha=1
   if(t-prior.start>.46)prior=null
  }
  ctx.save();ctx.scale(width/1600,height/900)
  widget(widgets[0],true,t);widget(calendar,false)
  for(const point of icons)folder(...point)
  folder(...folderAt,'旅行',sin(PI*p))
  const title=catalog.find(a=>a.id===id).name
  rounded(36,805,258,62,20,'#0d1b27cc','#ffffff22')
  text(String(j+1).padStart(2,'0')+' / '+allIds.length,93,838,22,'#bcdfef')
  text(title,211,838,26)
  ctx.restore()
  return output.toDataURL('image/jpeg',.96).split(',')[1]
 }
 if(window.allScenes||window.grove)return walk
 return (frame,count,fps)=>{
  const j=floor(frame/count),local=frame%count,t=local/fps,clip=clips[j]
  const pick=2.875,drop=3.75
  if(!window.tour&&local===round(drop*fps))clip.draw=clip.create(false)
  clip.draw(t)
  ctx.drawImage(clip.cv,0,0)
  if(window.tour&&j>0&&t<.46){
   ctx.globalAlpha=1-growthEase(t/.46)
   ctx.drawImage(clips[j-1].cv,0,0);ctx.globalAlpha=1
  }
  ctx.save();ctx.scale(width/1600,height/900)
  widget(widgets[0],true,frame/fps);widget(widgets[1],false)
  for(let p of icons)folder(...p)
  if(window.tour){
   folder(1496,520,'旅行')
   ctx.restore()
   return output.toDataURL('image/jpeg',.982).split(',')[1]
  }
  const progress=growthEase((t-pick)/(drop-pick)),a=positions[j],b=positions[1-j]
  const x=a[0]+(b[0]-a[0])*progress,y=a[1]+(b[1]-a[1])*progress-109*sin(PI*progress)
  const held=growthEase((t-pick+.13)/.12)*(1-growthEase((t-drop)/.15))
  folder(x,y,'旅行',held)
  const offset=1-growthEase((t-2.08)/.62)+growthEase((t-drop-.17)/.75)
  place(ctx,x+5+125*offset,y+1+92*offset,0,1-.14*held,()=>{
   ctx.globalAlpha=growthEase((t-2.04)/.25)*(1-growthEase((t-drop-.4)/.5))
   shadow(3,2)
   ctx.lineJoin='round'
   path(ctx,'#151920','M0 0L0 26L7 20L12 31L17 29L12 18L21 18Z',white,2)
  })
  ctx.restore()
  return output.toDataURL('image/jpeg',.978).split(',')[1]
 }
})()
void 0
