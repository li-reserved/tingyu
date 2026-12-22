// 汀屿 · original procedural scenes. Coordinates use a 900-unit-high artboard.
const catalog = [
 ['pond','荷塘','水景'],['atoll','马尔代夫','水景'],['pink','粉色森林','林野'],['space','宇宙','天空'],
 ['waves','大海','水景'],['lake','湖泊','水景'],['forest','森林','林野'],['sand','沙滩','水景'],
 ['field','草地','林野'],['sky','天空','天空'],
 ['metro','彩色城市','地图'],['ink','手绘城市','地图'],['atlas','老地图','地图'],['chart','航海地图','地图'],
 ['glass','液态玻璃','设计']
].map(([id,name,cat])=>({id,name,cat}))
const PI=Math.PI,TAU=2*PI,{sin,cos,abs,pow,sqrt,min,max,floor,round,hypot}=Math
function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
function surface(w,h){let c=document.createElement('canvas');c.width=round(w);c.height=round(h);return c}
function shade(g,...colors){colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
function lin(c,x,y,X,Y,...colors){return shade(c.createLinearGradient(x,y,X,Y),...colors)}
function rad(c,x,y,r,...colors){return shade(c.createRadialGradient(x,y,0,x,y,r),...colors)}
function box(c,f,x,y,w,h){c.fillStyle=f;c.fillRect(x,y,w,h)}
function oval(c,f,x,y,a,b=a,r=0){c.fillStyle=f;c.beginPath();c.ellipse(x,y,a,b,r,0,TAU);c.fill()}
function path(c,f,d,s,w=1){let p=typeof d==='string'?new Path2D(d):d;if(f){c.fillStyle=f;c.fill(p)}if(s){c.strokeStyle=s;c.lineWidth=w;c.stroke(p)}return p}
function lines(c,points,s,w=1,f=null){let p=new Path2D();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));return path(c,f,p,s,w)}
function place(c,x,y,a,scale,fn){c.save();c.translate(x,y);c.rotate(a);c.scale(scale,scale);fn();c.restore()}
function glow(c,x,y,r,color){oval(c,rad(c,x,y,r,color,color.slice(0,7)+'00'),x,y,r)}
function strokeOval(c,col,x,y,a,b,w){c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);c.strokeStyle=col;c.lineWidth=w;c.stroke()}
function noise(c,w,h,seed){
 const b=surface(190,190),ctx=b.getContext('2d'),d=ctx.createImageData(190,190),a=d.data,R=rng(seed)
 for(let i=0;i<a.length;i+=4){a[i]=a[i+1]=a[i+2]=R()<.5?255:0;a[i+3]=R()*13}
 ctx.putImageData(d,0,0);box(c,c.createPattern(b,'repeat'),0,0,w,h)
}
function sail(c,x,y,a,z){
 place(c,x,y,a,z,()=>{
 path(c,null,'M0 0 Q-25 -12 -120 -24 M0 0 Q-24 12 -120 24','#ffffff70',2)
 path(c,'#00394d66','M-28 -4 Q12 -12 26 4 Q10 17 -28 12Z')
 path(c,'#914d31','M-25 -8 Q8 -12 26 0 Q10 12 -25 8Z','#fff7d5',2)
 path(c,'#fff9de','M8 -1 Q-2 -23 -21 -14 L6 3Z')
 path(c,'#ffc175','M22 0 L9 -11 L9 3Z')
 })
}
function scene(canvas,id,w,h,icons=[],options={},flags={}){
 const o={...defaults(id),...options}
 // A season change updates the existing stand, even during an interrupted thaw.
 let forestKey
 if(id==='forest'&&!flags.still){
  const {season,seasonInterval,seasonShift,time,start,end,...shape}=o
  forestKey=JSON.stringify([w,h,icons,flags.decor,shape])
  const live=canopy.history?.get(canvas)?.live
  if((!flags.intro||flags.elapsed>0)&&live?.forestKey===forestKey&&(!live.grove||groves.has(canvas))){
   live.setSeason(forestSeason(o),phase(o))
   return live
  }
 }
 let grove=null
 if(canvas.id==='wall'&&(id==='forest'||id==='pink')&&!canvas.use2D){
  try{grove=groveRenderer(canvas,w,h)}catch(err){window.glError=String(err);canvas.use2D=true;releaseGrove(canvas)}
 }
 const W=900*w/h,scale=h/900,bgScale=grove?min(1.15,scale):scale
 const back=surface(W*bgScale,900*bgScale),b=back.getContext('2d'),c=grove?null:canvas.getContext('2d'),seed=13+(o.seed||0)+(catalog.findIndex(v=>v.id===id)+(['metro','ink','atlas','chart','glass'].includes(id)?2:0))*123
 // Only the terrain layer paints the GPU forest. Preserve logical
 // dimensions for layout without allocating an empty 2D backing store.
 if(canvas.id==='wall')canvas.style.display=grove?'none':'block'
 canvas.width=w;canvas.height=h
 b.scale(bgScale,bgScale);if(!grove)c.scale(scale,scale)
 let zones=normalizedZones(icons,W)
 let pts=zones.filter(z=>z.kind!=='widget').map(z=>[z.x,z.y,z.r*(o.radius||80)/80])
 let S={W,b,o,pts,id,zones,canvas,grove,pixelHeight:h,sampleCards:flags.sampleCards,decor:flags.decor!==false,still:flags.still,intro:!!flags.intro&&!flags.still,R:rng(seed),bg(...p){box(b,lin(b,0,0,0,900,...p),0,0,W,900)},
 free(x,y,r){return !zones.some(z=>zoneDistance(x,y,z)<r+(z.kind==='widget'?12:max(0,(o.radius||80)-70)*.45))},
 avoid(x,y,r){return steerZones(x,y,r,zones)},
 dust(c,t,col,n,fall=false){for(let i=1;i<=n;i++){let a=i*71.21,x=W*((i*.61803)%1)+12*cos(t+a),y=(i*347.61+(fall?1:-1)*t*(9+i%35)+90000)%900
 c.globalAlpha=.52+.43*sin(a+t*1.51);oval(c,col,x,y,fall?2+i%5:1+i%3,fall?2.5:1+i%3,t+a)}c.globalAlpha=1}}
 beginGrowth(S)
 if(id==='pond'||id==='space'){
  const margin=(o.radius-40)*.72
  S.free=(x,y,r)=>zones.every(z=>zoneDistance(x,y,z)>r+margin)
 }
 const fn={atoll:lagoon,sand:lagoon,lake:lagoon,waves:clouds3,sky:clouds3,field:openSky,forest:canopy,pink:canopy,metro:rooftops,ink:city3,space:universe,glass:glassLake,pond:pond3,atlas:chart3,chart:chart3,mist:rainWindow,ice:polarSea,aurora:celestial,stardust:celestial,flurry:alpine,blush:alpine,ski:alpine,village:holiday,pine:holiday,haze}[id]
 if(['atoll','sand','field'].includes(id)){
  try{makeReef(S)}catch(err){window.glError=String(err)+' '+err.stack;forgetGL(canvas);S.gl=null;fn(S,id)}
 }else fn(S,id)
 if(!S.gl)noise(b,W,900,seed)
 let veil=null
 // These scenes already draw a continuous cloud bank or a shoreline. Hard
 // placeholders would outline every widget and break the connected surface.
 if(zones.length&&['lake','space'].includes(id)){
  veil=surface(w,h);let v=veil.getContext('2d');v.scale(scale,scale)
  for(let z of zones){
   if(z.kind==='widget'){
    let rect=new Path2D()
    rect.roundRect(z.x-z.w/2-6,z.y-z.h/2-6,z.w+12,z.h+12,21)
    v.save();v.shadowColor='#19273459';v.shadowBlur=14*scale;v.shadowOffsetY=5*scale
    path(v,'#1e3e4829',rect,'#ffffff38',1.5);v.restore()
   }else if(id!=='glass'){
    v.save();v.translate(z.x,z.y+z.h*.32);v.scale(1,.47)
    glow(v,0,0,z.w*.8,'#122a3a50');v.restore()
   }
  }
 }
 // Keep high-resolution static paint on the compositor for busy scenes.
 const layered=canvas.id==='wall'&&['forest','pink','metro','ink'].includes(id)
 if(layered){
  const prior=document.getElementById('terrain')
  if(prior&&prior!==grove?.cv)prior.remove()
  if(grove){
   try{grove.init(back,S.sheet,S.fx,S.atlasKey)}
   catch(err){window.glError=String(err)
    canvas.use2D=true;releaseGrove(canvas)
    return scene(canvas,id,w,h,icons,options,flags)
   }
   back.width=back.height=S.fx.width=S.fx.height=1
   if(S.sheet)S.sheet.width=S.sheet.height=1
  }
  const terrain=grove?grove.cv:back
  terrain.id='terrain';if(!terrain.isConnected)canvas.before(terrain)
 }
 let draw=t=>{
  S.advance(t,flags.elapsed||0);draw.progress=S.progress;draw.elapsed=S.elapsed
  if(S.objects&&S.progress===1){
   for(const paint of S.objects)paint(b,true)
   S.objects=null
  }
  if(S.updateClimate)S.updateClimate(t)
  if(grove){S.move(c,t+2.7);return}
  if(S.gl||layered)c.clearRect(0,0,W,900)
  else{
   if(S.ground)box(c,S.ground,0,0,W,900)
   c.drawImage(back,0,0,W,900)
  }
  if(S.objects)for(const paint of S.objects)paint(c,false)
  c.save();S.move(c,t+2.7);c.restore()
  if(S.wash){if(S.progress<1)S.wash(c,S.progress);else S.wash=null}
  if(veil)c.drawImage(veil,0,0,W,900)
 }
 if(forestKey){
  draw.forestKey=forestKey
  draw.setSeason=(season,light)=>{S.setSeason(season,light);draw.season=season}
  canopy.history.get(canvas).live=draw
 }
 draw.season=S.season;draw.grove=!!grove;draw.sampleTerrain=S.sampleTerrain;draw.layered=layered;draw.gpu=!!S.gl;return draw
}
