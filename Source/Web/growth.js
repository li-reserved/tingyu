// All clocks use scene time in seconds, including after a pause or preview seek.
function growthSeconds(o){return [0,1.05,2.35,3.8][o.growth??2]??2.35}
function growthEase(t){t=min(1,max(0,t));return t*t*(3-2*t)}
// Corresponds to growingField in the two shaders. Coast/sky distances can be
// hundreds of points outside the silhouette, so ease towards the closer edge
// first. This gives newly forming islands and sinking ones time to coexist.
function growingDistance(a,b,p){
 const d=abs(b-a),v=1-p
 return b<a ? b+d*v/(1+d*p/23) : a+d*p/(1+d*v/74)
}

// Non-WebGL scenes keep their moving artwork alive behind this mask. Keep
// one previous frame only while a layout changes, including during a drag.
const growthLayers=new WeakMap()
function growBanks(S,mode,paint){
 const {o,zones,W,canvas}=S
 let prev=growthLayers.get(canvas)
 const duration=growthSeconds(o)
 const points=mode?zones:[],key=JSON.stringify([S.id,mode,points])
 const match=prev&&prev.id===S.id&&abs(prev.W-W)<2&&!S.intro
 if(match&&prev.key===key&&duration&&!S.still){
  prev.paint=paint
  return prev.draw
 }
 let start=null,frames=null,mask=null,stage=null
 const state={id:S.id,W,key,points,paint,draw,last:0,mode,active:false}
 growthLayers.set(canvas,state)
 const base=match?prev.points:[]
 const same=(a,b)=>a.x===b.x&&a.y===b.y&&a.w===b.w&&a.h===b.h
 const keep=(a,list)=>match&&prev.mode===mode&&list.some(b=>same(a,b))
 const incoming=points.filter(a=>!keep(a,base)),outgoing=base.filter(a=>!keep(a,points))
 const fixed=new Set(points.filter(z=>!incoming.includes(z)))
 const seconds=duration*(match ? .72 : 1)
 if(!S.still&&duration&&(match||S.intro)&&(incoming.length||outgoing.length)){
  state.active=true
  if(match&&(base.length||prev.active)){
   frames=[false,true].map(shadow=>{
    const frame=surface(W,900)
    prev.draw(frame.getContext('2d'),prev.last,shadow)
    return frame
   })
  }
 }
 prev=null
 function draw(c,t,shadow=false){
  state.last=t
  if(start===null)start=t
  const u=state.active?(t-start)/seconds:1
  if(u>=1){
   frames=mask=stage=null;state.active=false
   state.paint(c,t,shadow);return
  }
  if(!stage){stage=surface(W,900);mask=surface(W/3,300)}
  const f=stage.getContext('2d'),m=mask.getContext('2d')
  // Each moving front starts at its own file, with a stagger along columns.
  function reveal(list,p,retreat){
   m.setTransform(mask.width/W,0,0,1/3,0,0);m.clearRect(0,0,W,900)
   const extra=mode===1?92+102*sqrt((o.radius||80)/80*(o.anchorSize||100)/100):160+85*(o.anchorSize||100)/100
   for(let z of list){
    const lag=.12*z.y/900+.055*z.x/W
    let a=fixed.has(z)?1:growthEase((p-lag)/.825)
    if(a<=0)continue
    m.save();m.translate(z.x,z.y)
    m.scale((z.w*.62+extra)*a,(z.h*.62+extra)*a)
    const fill=rad(m,0,0,1,'#fff','#fff','#fff','#fff','#fff0')
    oval(m,fill,0,0,1)
    if(mode===1)for(let i=0;i<14;i++){
     let r=.14+.06*sin(i*8+z.y)
     oval(m,fill,.76*cos(i*TAU/14),.76*sin(i*TAU/14),r)
    }
    m.restore()
   }
   f.globalCompositeOperation='destination-in'
   f.drawImage(mask,0,0,W,900)
   f.globalCompositeOperation='source-over'
   c.save()
   c.globalAlpha*=retreat?1-growthEase((u-.15)/.7):frames?growthEase(u/.64):1
   c.drawImage(stage,0,0,W,900);c.restore()
  }
  if(frames){
   f.clearRect(0,0,W,900);f.drawImage(frames[+shadow],0,0)
   reveal(base,1-u*.81,true)
  }
  if(!points.length)return
  f.clearRect(0,0,W,900);state.paint(f,t,shadow)
  reveal(points,u,false)
 }
 return draw
}

// The 2-D sea uses a coarser copy of its exact coast field during a move.
// Translate the whole sand / shoal / breaking wave profile across the water,
// then hand the last few points back to the full-resolution textured layer.
function growCoast(S,bank,night,dusk){
 const {W,zones,canvas,o}=S,w=round(W/3),h=300
 const key=JSON.stringify([S.id,2,zones,o.anchorSize,night,dusk])
 const old=growthLayers.get(canvas),seconds=growthSeconds(o)
 const match=!S.intro&&old?.mode===2&&old.id===S.id&&old.field?.length===w*h
 if(match&&old.key===key&&seconds&&!S.still){
  old.bank=bank
  return old.draw
 }
 const target=new Float32Array(w*h)
 if(bank){
  for(let j=0;j<h;j++)for(let i=0;i<w;i++)target[j*w+i]=bank.depth((i+.5)*W/w,3*j+1.5)
 }else target.fill(300)
 const active=!S.still&&seconds&&(match||S.intro)&&(bank||old?.bank||old?.active)
 let start=null,from=null,stage=null,ctx=null,img=null
 const state={id:S.id,mode:2,points:zones,W,key,bank,draw,active:!!active,last:0,field:target}
 if(active){
  from=match?old.field:new Float32Array(w*h).fill(300)
  state.field=from.slice()
  stage=surface(w,h);ctx=stage.getContext('2d');img=ctx.createImageData(w,h)
 }
 growthLayers.set(canvas,state)
 function draw(c,t,shadow=false){
  if(shadow)return
  state.last=t
  if(start===null)start=t
  const u=state.active?(t-start)/(seconds*(match?.72:1)):1
  if(u>=1){
   state.active=false;state.field=target
   stage=ctx=img=from=null
   state.bank?.coast(c,t);return
  }
  const p=growthEase(u),front=4+3*sin(t*1.36),pixels=img.data
  const crest=35-29*((t*.22)%1),shine=sin(t*.22*PI)**2
  for(let i=0;i<target.length;i++){
   const d=state.field[i]=growingDistance(from[i],target[i],p)
   const q=i*4
   if(d>=145){pixels[q+3]=0;continue}
   const col=coastRamp[max(0,round(d)+200)]
   const foam=max(0,1-abs(d-front)/4,shine*(1-abs(d-crest)/2.9))*.9
   for(let k=0;k<3;k++)pixels[q+k]=col[k+1]+(255-col[k+1])*foam
   pixels[q+3]=col[4]
  }
  ctx.putImageData(img,0,0)
  if(night||dusk){
   ctx.globalCompositeOperation='source-atop'
   box(ctx,night?'#15274eaf':'#ff796a42',0,0,w,h)
   ctx.globalCompositeOperation='source-over'
  }
  const fade=growthEase((u-.63)/.33)
  c.save();c.globalAlpha*=1-fade;c.drawImage(stage,0,0,W,900);c.restore()
  if(fade&&state.bank)state.bank.coast(c,t,fade)
 }
 return draw
}

// The preview and the wallpaper use the same scene clock and stable delays.
function beginGrowth(S){
 const {W,zones,o}=S
 const forest=S.id==='forest'||S.id==='pink'
 const duration=S.intro?(forest?[0,1.8,4.2,6.5][o.growth??2]??4.2:growthSeconds(o)):0
 let origin
 S.intro=duration>0
 S.progress=duration?0:1
 S.advance=(t,elapsed)=>{
  origin??=t-elapsed
  S.elapsed=t-origin
  S.progress=duration?max(0,min(1,S.elapsed/duration)):1
 }
 // Keep arrivals local to a neighbourhood, independent of reading direction.
 S.delay=(x,y,j=0)=>{
  const u=x/W,v=y/900
  const scatter=.5+.5*sin(j*17.2+x*.513+y*.731+(o.seed||0))
  if(S.id==='glass')return .028+.23*v+.06*scatter
  if(S.id==='space')return .035+.49*scatter
  if(S.id==='ice')return .43*scatter+.09*(1+sin(x*.008+y*.011))
  if(S.id==='pond')return .13*scatter+.5*min(1,abs(hypot((u-.52)*1.45,v-.51)-.58)*2.5)
  // Blocks form along several curving streets. Stagger houses within a block.
  const edge=min(hypot(u-.04,v-.81),hypot(u-.48,v-.04),hypot(u-.73,v-.51),hypot(u-.94,v-.98))
  const block=S.id==='metro'?floor(x/118)*1.6+floor(y/106)*2.3:x*.009+y*.011
  return max(0,min(.66,edge*1.07+.045*cos(block)+.106*scatter))
 }
 S.rise=(delay)=>growthEase((S.progress-delay)/.34)
 // Keep full-resolution art intact. Only the dissolving edge is sampled
 // on a smaller grid, then discarded on the last frame.
 if(!S.intro||!['atlas','chart','lake'].includes(S.id))return
 const lake=S.id==='lake',sea=S.id==='chart'
 const mask=surface(min(720,W*.36),324),g=mask.getContext('2d')
 const {width:w,height:h}=mask,im=g.createImageData(w,h),a=im.data,edge=new Float32Array(w*h)
 const rand=rng(8193),rgb=lake?[32,144,145]:sea?[237,222,180]:[230,205,163]
 for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k++){
  const u=x/w,v=y/h
  const n=sin(27*u+8*v)+cos(35*v+4*u)+.46*cos(90*u-63*v)+.27*sin(124*v+72*u)
  let dist=lake?u:1.2*hypot(u-.52,v-.45)
  for(const z of zones)dist=min(dist,.07+1.38*hypot(u-z.x/W,v-z.y/900))
  edge[k]=max(0,min(.79,.035+dist*.83+n*.043+rand()*.022))
  const grain=n*2.3+rand()*8-4+sin(9*v+7*u)*6
  for(let i=0;i<3;i++)a[k*4+i]=rgb[i]+grain
 }
 S.wash=(c,p)=>{
  for(let k=0;k<edge.length;k++)a[k*4+3]=255*(1-growthEase((p-edge[k])/.205))
  g.putImageData(im,0,0);c.drawImage(mask,0,0,W,900)
 }
}

// Crossfade only the previous artwork. The simulated icons stay stationary.
function dissolve(node,dispose){
 node.style.pointerEvents='none'
 const fade=node.animate([{opacity:1},{opacity:0}],{duration:460,easing:'ease-in-out',fill:'forwards'})
 let finished=false
 const finish=()=>{
  if(finished)return
  finished=true;node.remove();dispose?.()
 }
 fade.onfinish=fade.oncancel=finish
 node.retire=finish
}

// Paint each object once into a small transparent surface. While it grows,
// draw relative to its base. Bake it into the static layer after the arrival.
function stageObject(S,x,y,left,top,w,h,paint,vertical=false){
 if(!S.intro){paint(S.b);return}
 const scale=S.b.canvas.height/900
 const tile=surface(Math.ceil(w*scale),Math.ceil(h*scale)),g=tile.getContext('2d')
 g.scale(scale,scale);g.translate(left-x,top-y)
 g.lineCap=S.b.lineCap;g.lineJoin=S.b.lineJoin
 paint(g)
 const lag=S.delay(x,y)
 ;(S.objects??=[]).push((c,done)=>{
  const k=done?1:S.rise(lag)
  if(k===0)return
  const sx=vertical?sqrt(k):k
  c.drawImage(tile,x-left*sx,y-top*k,tile.width/scale*sx,tile.height/scale*k)
 })
}

// Preserve only the previous paint when the desktop layout changes. Clouds,
// coasts, branches and stems already interpolate their own geometry.
function softenLayout(canvas,id,layered){
 if(!growthThemes.includes(id)||anchorThemes.includes(id)||id==='forest'||id==='pink')return
 const parent=canvas.parentElement
 if(!parent)return
 const snapshot=surface(canvas.width,canvas.height),c=snapshot.getContext('2d')
 if(layered)c.drawImage(document.getElementById('terrain'),0,0)
 c.drawImage(canvas,0,0)
 snapshot.className='outgoing'
 parent.querySelector('.outgoing')?.retire?.()
 canvas.after(snapshot)
 dissolve(snapshot)
}
