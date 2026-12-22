// Wind in a cosmos meadow. The mist uses the colours of the hills behind
// each item. Downsample the art once, then feather the blur over each group.
function frostLayer(S){
 const {W,b,o,zones}=S
 if(!o.blur||!zones.length)return ()=>{}
 const layer=surface(W,900),c=layer.getContext('2d')
 const low=surface(W/(4+o.blur*.36),900/(4+o.blur*.36))
 const sample=low.getContext('2d')
 sample.imageSmoothingQuality='high'
 sample.drawImage(b.canvas,0,0,low.width,low.height)
 c.imageSmoothingQuality='high'
 c.drawImage(low,0,0,W,900)
 box(c,lin(c,0,0,W,900,'#ffffff60','#c6efff44','#ffffff72'),0,0,W,900)
 noise(c,W,900,985)
 const mask=surface(W*.5,450),m=mask.getContext('2d')
 m.scale(.5,.5)
 for(const z of zones){
  const spread=o.radius
  for(let i=20;i>=0;i--){
   const r=spread*(.12+i*.054),w=z.w+2*r,h=z.h+2*r
   const shape=new Path2D()
   shape.roundRect(z.x-w/2,z.y-h/2,w,h,min(w*.5,h*.5,r+22))
   m.globalAlpha=.2*(1-i/21)
   path(m,'white',shape)
  }
 }
 c.globalCompositeOperation='destination-in'
 c.drawImage(mask,0,0,W,900)
 return (ctx,t)=>{
  ctx.save();ctx.globalAlpha=o.blur*.01*(o.breathe?.9+.1*sin(t*.83):1);ctx.drawImage(layer,0,0,W,900);ctx.restore()
 }
}
function haze(S){
 const {b:c,W,o,R}=S
 const k=o.palette===3?(o.seed||0)%3:o.palette
 if(k===0){
  S.bg('#edf2f3','#faf7ed','#e8ede8')
  const sprites=Array.from({length:12},(_,i)=>{
   const cv=surface(286,540),g=cv.getContext('2d')
   g.translate(145,532)
   const x=R()*116-58,h=340+R()*102
   path(g,null,'M0 0Q'+(-x)+' -188 '+x+' '+(-h),'#bcaa46b6',2)
   for(let j=0;j<4;j++){
    const p=.15+j*.18
    place(g,x*(3*p*p-2*p),-p*h,(j%2?1:-1)*(.29+.6*R()),.75,()=>{
     path(g,lin(g,0,0,0,-80,'#c8ad28','#f3e081'),'M0 0Q-17 -24 0 -89Q14 -49 0 0')
    })
   }
   g.translate(x,-h);g.rotate((R()-.5)*1.5);g.scale(1,.62+R()*.39)
   for(let j=0;j<8;j++){
    g.rotate(PI/4)
    path(g,lin(g,0,-80,0,0,'#ffffffed','#fff8e6e9','#fff0a0ed','#f4ba01'),'M0 2C-5 -36 -55 -47 -17 -81Q-5 -87 1 -78Q29 -87 26 -56Q6 -29 0 2')
    for(let l=0;l<5;l++)lines(g,[[0,0],[l*3-6,-33-R()*28]],'#f1d0355a',1.2)
   }
   glow(g,0,0,35,'#ffce19');oval(g,'#ffc713',0,0,11)
   return cv
  })
  const buds=Array.from({length:floor(W/29)},(_,j)=>[R()*W,R()*1040+102,.43+R()*.82,(R()-.5)*1.65,j])
  const paint=(ctx,t,a)=>{const [x,y,z,angle,j]=a;place(ctx,x,y,angle+.112*sin(t*.9-x*.006+j),z,()=>ctx.drawImage(sprites[j%12],-145,-532))}
  for(let a of buds.slice(0,24))paint(c,0,a)
  const soft=surface(W/12,75),s=soft.getContext('2d')
  s.drawImage(c.canvas,0,0,soft.width,soft.height);c.drawImage(soft,0,0,W,900)
  const frost=growBanks(S,3,frostLayer(S))
  S.move=(ctx,time)=>{
   const t=time*o.wind*.01
   for(let a of buds.slice(24))paint(ctx,t,a)
   if(o.veil){ctx.save();ctx.globalAlpha=o.veilPower*.009;ctx.drawImage(soft,0,0,W,900);ctx.restore()}
   frost(ctx,time)
  }
  return
 }
 const [sky,horizon,light,ridges,meadow,flowers,leaf]=[
  ['#498fc1','#ffefce','#ffeea8',['#b9ccc3','#91babb','#719f9e','#487f86'],['#afbe59','#41775d','#0d4246'],['#ff7764','#ffc151','#fff4d7','#f596ab','#fffcf1'],'#92b956'],
  ['#8265a3','#ffbd82','#ffda98',['#de9996','#b37791','#845e84','#544370'],['#cc7966','#753960','#2c224d'],['#ffc87b','#fe5c75','#ffdfbf','#db92f8','#e45373'],'#bb655f'],
  ['#0b183b','#639bbb','#bfedff',['#577baa','#375e95','#213d77','#152758'],['#4c6998','#16405e','#071835'],['#91b7ff','#cab5ff','#ddf5fc','#5f8bde','#cce5fa'],'#478694']
 ][k]
 S.bg(sky,horizon,horizon)
 const sx=W*(.52+R()*.13),sy=275
 glow(c,sx,sy,490,light+'c0')
 glow(c,sx,sy,180,light)
 oval(c,'#fffeea',sx,sy,43)
 // Thin illuminated cirrus, fading into the space over the valley.
 for(let i=0;i<W/9;i++){
  let x=R()*W,y=62+R()*292
  if(k===2){oval(c,'#fffceb99',x,y,R()*1.55);continue}
  place(c,x,y,.032,1,()=>{
   c.scale(1,.015+R()*.07)
   glow(c,0,0,50+R()*180,'#fffdf475')
  })
 }
 for(let j=0;j<4;j++){
  let p=new Path2D(),ph=R()*TAU
  p.moveTo(-3,910)
  for(let x=-3;x<W+5;x+=3){
   let y=390+j*49+41*cos(x*.007+ph)+36*cos(x*.014-j)+11*sin(x*.03+j)+3*sin(x*.11)
   y-=123*abs(x-sx)/W
   p.lineTo(x,y)
  }
  p.lineTo(W+5,910);p.closePath()
  path(c,lin(c,0,322+j*48,0,535+j*53,ridges[j],horizon),p)
 }
 glow(c,sx,381,355,light+'83')
 const hill=x=>510+58*cos((x-sx)*.005)+25*sin(x*.009)
 const ground=new Path2D();ground.moveTo(-5,920)
 for(let x=-5;x<W+8;x+=5)ground.lineTo(x,hill(x))
 ground.lineTo(W+8,920)
 path(c,lin(c,0,461,0,900,...meadow),ground)
 for(let i=0;i<W*5;i++){
  let x=R()*W,y=hill(x)+260*R(),r=(y-395)/120
  c.globalAlpha=.34+R()*.48
  if(i%3)oval(c,leaf,x,y,.62*r,r*(2+R()*4),R()-.15)
  else oval(c,flowers[i%5],x,y,1.7*r,r)
 }
 c.globalAlpha=1
 // Each stalk is painted on a small clear sprite; its base stays planted
 // while the flower head tilts as successive gusts pass.
 function stem(index){
  const cv=surface(172,320),g=cv.getContext('2d'),h=185+R()*75
  g.translate(86,320)
  let x=R()*62-31
  path(g,null,'M0 4Q'+(-x)+' -120 '+x+' '+(-h),leaf,3.4)
  for(let i=0;i<8;i++){
   let v=i*.083+.085,l=R()*25+30
   place(g,x*(3*v*v-2*v),-v*h,(i%2?-1:1)*(.45+R()*.85),l/60,()=>{
    path(g,lin(g,0,0,0,-70,meadow[1],leaf),'M0 1Q-20 -24 0 -65Q13 -29 0 1')
    path(g,null,'M0 0Q-6 -35 0 -65','#f9f78355',1)
   })
  }
  g.translate(x,-h);g.rotate(R()-.5);g.scale(1,.54+R()*.45)
  const color=flowers[index%5],N=index%5===2?14:8
  for(let i=0;i<N;i++){
   g.rotate(TAU/N);g.save();g.scale(8/N,.84+.26*R())
   path(g,lin(g,0,-44,0,1,'#fff9df',color,color,'#d66042'),'M0 2C-4 -4 -24 -37 -11 -41Q-7 -44 0 -39Q11 -46 15 -37Q18 -25 0 2')
   path(g,null,'M0 0Q-8 -24 -6 -32M1 -2L6 -27','#fff5d96e',1.2);g.restore()
  }
  oval(g,rad(g,0,0,10,'#a85128','#ffb838','#904123'),0,0,10)
  for(let i=0;i<22;i++){
   let r=R()*10;oval(g,'#fff7a1',cos(i)*r,sin(i)*r,1.2)
  }
  return cv
 }
 const sprites=Array.from({length:18},(_,i)=>stem(i)),front=[]
 for(let i=0;i<W*.33;i++){
  let x=R()*W,u=R(),y=hill(x)+u*480
  front.push({x,y,s:.08+(u**1.6)*(.74+R()*.64),a:R()-.55,i:i%18})
 }
 front.sort((a,b)=>a.y-b.y)
 function paint(c,p,t){
  const wind=sin(t*1.46-p.x*.008)+.44*sin(t*2.6-p.x*.014+p.y*.008)
  place(c,p.x,p.y,p.a*.72+wind*.09,p.s,()=>c.drawImage(sprites[p.i],-86,-320))
 }
 const moving=[]
 for(let p of front){
  if(p.y<713||p.s<.5)paint(c,p,0)
  else moving.push(p)
 }
 glow(c,sx,522,330,light+'58')
 const frost=growBanks(S,3,frostLayer(S))
 S.move=(c,time)=>{
  const t=time*o.wind*.01
  for(let p of moving)paint(c,p,t)
  for(let i=0;i<80;i++){
   let x=(i*W*.618+t*16)%(W+28)-14,y=475+i*277%443+24*sin(t*.71+i*1.6)
   let s=1+sin(i+t*1.16)
   glow(c,x,y,2+3*s,light+'90');oval(c,'#fffac7ed',x,y,s*.84)
  }
  if(o.veil){
   c.save();c.globalAlpha=o.veilPower*.008;box(c,'#fffcf1',0,0,W,900);c.restore()
  }
  frost(c,time)
 }
}
