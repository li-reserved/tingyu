// Winter illustrations. Work in a 900-point world and paint the detailed
// scenery once. Only the lights, snow, smoke and suspended objects move.
const pineGrowth = new WeakMap()
function holiday(S,id){
 const {b:g,W,o,zones}=S, village=id==='village',time=village?phase(o):3
 const night=time===3,dusk=time===2,seed=(o.seed||0)+28117,R=rng(seed)
 const pick=(arr,r=R)=>arr[floor(r()*arr.length)],span=(a,b,r=R)=>a+(b-a)*r()
 const ice=night?'#a0c2ee':dusk?'#d8cbec':'#ecf9ff',white=night?'#daedff':dusk?'#fff1e8':'#fffefa'
 const ink=night?'#203259':'#484465',flame=night?'#ffea83':'#ffda79',fir=night?'#112b4c':'#15465b'
 const clear=(x,y,r=0)=>zones.every(z=>zoneDistance(x,y,z)>r)
 const glyph=(c,x,y,r,n,f,inner=.41,ang=0)=>{
  const p=new Path2D()
  for(let k=0;k<n*2;k++){
   let a=k*PI/n+ang,d=r*(k%2?inner:1)
   if(k)p.lineTo(x+d*sin(a),y-d*cos(a));else p.moveTo(x+d*sin(a),y-d*cos(a))
  }
  p.closePath();path(c,f,p)
 }
 const rings=(c,x,y,rx,ry,fill,stroke,l=1)=>{
  oval(c,fill,x,y,rx,ry)
  if(stroke)strokeOval(c,stroke,x,y,rx,ry,l)
 }
 const pen=(c,d,col,w=1)=>path(c,null,d,col,w)
 const dotGlow=(c,x,y,r,col,alpha=1)=>{
  c.save();c.globalAlpha*=alpha
  glow(c,x,y,r,col);c.restore()
 }
 g.lineCap='round';g.lineJoin='round'
 // Capture light positions through the drawing transform to keep the
 // animated lamps attached to their façades when a scene is mirrored.
 const lamps=[],smoke=[]
 function site(x,y){
  const m=g.getTransform(),s=g.canvas.height/900
  return [(m.a*x+m.c*y+m.e)/s,(m.b*x+m.d*y+m.f)/s,hypot(m.a,m.b)/s]
 }
 function light(x,y,r,color='#ffbf52',mode=0){
  const [X,Y,k]=site(x,y)
  lamps.push({x:X,y:Y,r:r*k,color,mode,t:lamps.length*2.731})
 }
 function shadows(x,y,w,h){
  oval(g,night?'#1d407f45':'#5779a648',x+w*.25,y+4,w*1.05,h,-.12)
  oval(g,'#19336240',x,y,w*.75,h*.69)
 }
 function firTree(x,y,h,rand,festival=false){
  place(g,x,y,0,h/100,()=>{
   shadows(2,-2,32,11)
   box(g,'#613946',-3,-26,6,25)
   box(g,'#402838',1,-22,3,20)
   let tone=pick(night?['#114763','#12516a','#175f70']:['#316e76','#377a74','#43918a'],rand)
   for(let i=0;i<6;i++){
    const w=32-4.6*i,top=-39-i*10.8,depth=29-i*1.6
    const gap=rand()*.06
    place(g,0,top,gap-.03,1,()=>{
     const p=new Path2D()
     p.moveTo(0,-10)
     p.bezierCurveTo(w*.15,3,w*.61,depth*.84,w,depth-2)
     for(let j=0;j<7;j++){
      const a=(j+.5)/7
      p.quadraticCurveTo(w*(1-2*a),depth+2+rand()*5,w*(1-2*(j+1)/7),depth-2+4*sin(a*PI))
     }
     p.quadraticCurveTo(-w*.18,6,0,-10)
     p.closePath()
     path(g,lin(g,-w,0,w,0,tone,fir,night?'#0d2848':'#21526a'),p,fir,.8)
     for(let j=0;j<14;j++){
      let side=j<7?-1:1,off=j%7/7,d=w*off*side
      lines(g,[[d*.54,depth*.64],[d,depth-2+3*rand()]],j%3?'#c6edf227':'#c6edf246',.78)
     }
     const snow=new Path2D(),v=festival?.49:.74
     snow.moveTo(0,-11)
     snow.quadraticCurveTo(w*.26,5,w*.94,depth*v)
     for(let j=0;j<6;j++){
      let f=(j+.5)/6
      snow.quadraticCurveTo(w*(.94-1.88*f),depth*v+2+rand()*6,w*(.94-1.88*(j+1)/6),depth*v-1+2.5*sin(f*PI))
     }
     snow.quadraticCurveTo(-w*.21,3,0,-11)
     snow.closePath()
     path(g,lin(g,-w*.7,0,w,0,white,ice,night?'#648dcb':'#b6d2e9'),snow)
     if(festival){
      const ribbon=new Path2D()
      ribbon.moveTo(-w,depth-3);ribbon.quadraticCurveTo(-w*.29,depth+4,w*.97,depth-4)
      path(g,null,ribbon,'#df8b37',.68)
      for(let j=0;j<=6-i*.7;j++){
       let f=j/(6-i*.7),X=(f*2-1)*w*.93,Y=depth-3+12*f*(1-f)-f
       const col=pick(['#ff5360','#ffb734','#ffe97d','#7aece7'],rand)
       light(X,Y,1.23,col,1)
       oval(g,col,X,Y,1.2);oval(g,'#fff8c7',X-.25,Y-.35,.58)
      }
     }
    })
   }
   if(festival){
    light(0,-104,3,'#ffb236',1)
    glow(g,0,-104,16,'#ffc45599')
    glyph(g,0,-104,6.4,5,'#ffbe35');glyph(g,0,-104,4.8,5,'#fff9b1')
   }
  })
 }
 function falling(c,t,n,wind){
  for(let i=0;i<n;i++){
   let z=(i*.7639)%1,a=i*16.231,f=t*(.4+.6*z)
   let y=((i*721+f*(25+z*47))%960)-28
   let x=(i*437.9+(sin(a+f*.81)*28+f*13)*wind+2*W)%(W+60)-30
   if(z>.7&&!clear(x,y,5))continue
   c.globalAlpha=.36+.5*z
   if(z>.91)glow(c,x,y,5.7,'#ffffffba')
   oval(c,'#fffefb',x,y,.7+z*z*2.3)
  }
  c.globalAlpha=1
 }
 function twinkle(c,t,amount,bulbs=lamps){
  if(amount===0)return
  c.save()
  c.globalCompositeOperation='lighter'
  for(const l of bulbs){
   let pulse=.66+.24*sin(t*1.35+l.t)+.10*sin(t*2.6-l.t*3.22)
   c.globalAlpha=min(1,pulse*amount)
   glow(c,l.x,l.y,l.r*(l.mode?5.5:4.3),l.color+'ae')
   oval(c,'#fff5c7',l.x,l.y,.48*l.r)
   if(l.mode&&pulse>.87){
    c.globalAlpha*=min(1,(pulse-.87)*9)
    glyph(c,l.x,l.y,l.r*3.7,4,'#fff8c5',.15,.095)
   }
  }
  c.restore()
 }

 function town(){
  const area=max(0,o.density/100),m=R()*TAU
  // Shift the market square with the user's widget layout.
  let sx=W*.50,sy=510
  const pad=(o.radius||80)*.53
  let market=-Infinity
  for(let ix=-5;ix<=5;ix++)for(let iy=-3;iy<=3;iy++){
   let x=W*(.50+.054*ix),y=510+57*iy
   let margin=min(185,x,W-x,...zones.map(z=>zoneDistance(x,y-75,z)))
   let score=margin-abs(ix)*17-abs(iy)*14
   if(score>market){market=score;sx=x;sy=y}
  }
  const mainRoad=x=>sy+61*sin((x-sx)*.009)+30*sin((x-sx)*.004)
  const sideRoad=y=>sx+113*sin((y-sy)*.0064)+23*sin((y-sy)*.015)
  const R0=rng(seed+5656)
  let snow=night?['#344e82','#5676a6','#6c94be']:dusk?['#b6a7d4','#f2d3d6','#d6c8e1']:['#bfdaef','#e6f2fb','#d1e6fb']
  box(g,lin(g,0,0,0,900,...snow),0,0,W,900)
  const groundShade=night?'#233c7142':'#7389ae45'
  for(let i=0;i<W*.14;i++)glow(g,R()*W,R()*900,40+R()*155,i%3===0?groundShade:'#effcff3b')
  for(let i=0;i<W*2.6;i++)oval(g,i%4?'#ffffff44':'#13397923',W*R(),900*R(),1+R()*3,.45+R()*.85)
  // Two snowy avenues with runners' tracks and individual footprints.
  const paving=night?'#849ec2':dusk?'#e7bdaf':'#c6d8e1'
  function street(point,L,w){
   const pts=[]
   for(let d=-18;d<=L+18;d+=6)pts.push(point(d,0))
   for(let [k,col] of [[1.32,groundShade],[1.26,ice],[1.13,white],[1,paving]])lines(g,pts,col,w*k)
   for(let i=0;i<=L;i+=4){
    for(let off of [-15,14]){
     const a=point(i,off),b=point(i+4,off)
     lines(g,[a,b],night?'#b9d8ff6b':'#f3fcffac',2)
    }
    for(let j=0;j<3;j++){
     let [X,Y]=point(i+R()*4,w*(R()-.5))
     oval(g,'#f7fdff99',X,Y,2.1+R()*1.3,1)
    }
    if(sin(i*.014+m)>.13&&i%8===0){
     let [X,Y]=point(i,w*.32*sin(i*.017)+(i%16===0?2:-2))
     oval(g,'#33346077',X,Y,1.7,2.8,-.27)
    }
   }
  }
  street((x,d)=>[x,mainRoad(x)+d],W,66)
  street((y,d)=>[sideRoad(y)+d,y],900,56)
  function plaza(x,y,w,h){
   let p=new Path2D()
   p.roundRect(x-w/2,y-h/2,w,h,min(w,h)*.37)
   for(let [s,col] of [[18,groundShade],[13,white],[9,ice],[3,white]])path(g,paving,p,col,s)
   for(let i=0;i<w*h*.003;i++)oval(g,'#fff4',x+w*(R0()-.5)*.9,y+h*(R0()-.5)*.86,1.9,1.1)
  }
  for(let z of zones)plaza(z.x,z.y,z.w+pad*1.65,z.h+pad*1.38)
  if(market>105){
   rings(g,sx,sy,175,101,paving,white,8)
   strokeOval(g,ice,sx,sy,157,88,3)
   for(let i=0;i<62;i++)oval(g,'#ffffff87',sx+143*cos(i*TAU/62),sy+79*sin(i*TAU/62),3.7,2.2)
   rings(g,sx,sy,83,43,ice,white,5)
  }
  const foreground=[],footprints=[]
  function push(x,y,draw){foreground.push({x,y,draw})}
  function reserve(x,y,r,d){
   if(!clear(x,y-d/2,max(r,d*.47)+pad*.6))return false
   if(hypot((x-sx)/1.5,y-sy)<100+r||abs(y-mainRoad(x))<40+r*.5||abs(x-sideRoad(y))<40+r)return false
   if(footprints.some(f=>hypot(x-f.x,(y-f.y)*1.52)<r+f.r))return false
   footprints.push({x,y,r})
   return true
  }
  function windowPane(x,y,w,h,r){
   let lit=r()<(night?.90:dusk?.74:.43),wood=night?'#432a41':'#683c40'
   box(g,wood,x-1.7,y-1.6,w+3.4,h+3.8)
   box(g,lit?lin(g,x,y,x,y+h,'#fff2a2','#ffac36'):'#455a7b',x,y,w,h)
   box(g,wood,x+w*.5-.6,y,1.25,h);box(g,wood,x,y+h*.44,w,1.2)
   box(g,ice,x-3,y+h+1,w+6,3.2)
   box(g,white,x-2,y+h+.4,w+4,1.5)
   if(lit&&night)glow(g,x+w/2,y+h/2,20,'#ffad504f')
   if(lit&&r()<.75)light(x+w*.5,y+h*.5,3.8)
  }
  function wreath(x,y,r){
   strokeOval(g,'#0f5848',x,y,r,r,3.3)
   for(let j=0;j<7;j++)oval(g,j%2?'#ff5450':'#ffc248',x+r*sin(j*.897),y+r*cos(j*.897),.97)
   path(g,'#c93138','M'+x+' '+(y+r)+'l-4 5h2l2-3 2 3h2Z')
  }
  function chalet(x,y,s,r){
   const [a,b,c]=pick([
    ['#d1564c','#9f363e','#762942'],['#da8954','#a45245','#693444'],
    ['#568c95','#2e546a','#333650'],['#f0c787','#c68155','#693949'],
    ['#ab6575','#854456','#552c43'],['#739d95','#3c6763','#384052']
   ],r)
   const mirror=r()<.52, h=r()<.56?55:81,wood='#633345'
   place(g,x,y,0,s,()=>{
    if(mirror)g.scale(-1,1)
    shadows(5,-4,87,22)
    path(g,'#193c6750','M-68 -17L27 16L80 -5L145 26L63 52L-15 26Z')
    g.translate(-20,0)
    // Shadowed side and the sloping gable wall.
    g.save();g.transform(1,-.44,0,1,46,13)
    box(g,b,0,-h,53,h);box(g,c,0,-h,53,9)
    box(g,c,0,-5,53,5)
    for(let j=0;j<2;j++){
     windowPane(9+j*22,-h+16,11,16,r)
     if(h>60)windowPane(9+j*22,-31,11,16,r)
    }
    g.restore()
    g.save();g.transform(1,.28,0,1,0,0)
    path(g,a,'M-46 0V-'+h+'L0 -'+(h+48)+'L46 -'+h+'V0Z',wood,1.5)
    for(let k=0;k<h;k+=6.5)box(g,'#fff8cc25',-45,-h+k,90,.87)
    for(let i of [-45,45])box(g,c,i-2,-h,4,h)
    box(g,b,-45,-7,90,6)
    if(h>60){
     box(g,c,-46,-41,92,4)
     for(let j of [-29,0,29])windowPane(j-6,-h+10,12,20,r)
    }
    box(g,wood,-13,-32,26,32)
    box(g,'#365664',-10,-30,20,30)
    box(g,flame,-8,-27,16,8);box(g,'#563748',-1,-27,2,8)
    oval(g,'#f9b14c',6,-10,1.8)
    box(g,ice,-17,-1,34,4);box(g,white,-20,3,40,4)
    for(let j of [-1,1])windowPane(j*29-6.5,-31,13,18,r)
    for(let i=-4;i<=4;i++){
     let dx=i*10,dy=8*(1-(i/4)**2)-h-1
     oval(g,'#174c48',dx,dy,7.2,2.8,-.12*i)
     oval(g,i%2?'#ffbf3d':'#e3393d',dx,dy+2,1.75)
     if(i%2)light(dx,dy+2,1.7,'#ffd975')
    }
    rings(g,0,-h-18,9,9,flame,wood,3)
    box(g,wood,-.8,-h-26,1.6,16);box(g,wood,-8,-h-19,16,1.6)
    wreath(0,-10,4.8)
    g.restore()
    // Folded snowdrifts with exposed copper ends and a square brick chimney.
    g.save();g.translate(0,-h)
    path(g,wood,'M-54 -9L0 -52L56 17V25L0 -43L-54 -1Z')
    path(g,c,'M54 16L109 -7L109 3L54 27Z')
    path(g,lin(g,2,-51,51,9,white,ice,night?'#668bcd':'#adc9e3'),'M-1 -53L52 -77L109 -9L54 16Z',white,2.5)
    pen(g,'M-55 -9L-1 -53L52 -77',white,7)
    pen(g,'M54 17L109 -8',white,5.2)
    for(let i=0;i<11;i++){
     const X=55+i*5
     oval(g,white,X,16-i*2.25,4.6,2+r()*4)
    }
    for(let i=0;i<17;i++)oval(g,'#faffff78',40+r()*24,-46+r()*25,1+r(),1)
    if(r()<.79){
     path(g,wood,'M66 -37L78 -43V-72L66 -66Z')
     path(g,a,'M54 -41L66 -37V-66L54 -70Z')
     box(g,c,51,-73,29,7);box(g,white,50,-76,31,4.6)
     smoke.push([...site(65,-76),r()*12])
    }
    g.restore()
    for(let j of [-1,1]){
     oval(g,ice,j*47,j*13,12,4)
     oval(g,white,j*47,j*13-2,8,2.4)
    }
   })
  }
  function lamp(x,y){
   if(!clear(x,y-23,28))return
   push(x,y,()=>{
    shadows(x,y,10,4)
    if(night||dusk)glow(g,x,y,50,'#ffdc748a')
    place(g,x,y,0,1,()=>{
     box(g,ink,-2,-40,4,40);box(g,ink,-4,-7,8,7)
     path(g,flame,'M-5 -40L-7 -56H7L5 -40Z',ink,2)
     path(g,ink,'M-10 -56L0 -65L10 -56Z')
     pen(g,'M-9 -57L0 -63L8 -58',white,2)
     glow(g,0,-48,33,'#ffc048a7');light(0,-48,6,'#ffb23c',1)
    })
   })
  }
  for(let x=50;x<W;x+=164)if(abs(x-sx)>187)lamp(x,mainRoad(x)+36)
  if(market>105){
   push(sx,sy,()=>firTree(sx,sy,240,rng(seed+5),true))
   for(let j of [-1,1]){lamp(sx+j*118,sy+34);lamp(sx+j*104,sy-58)}
  }
  if(S.decor)for(let z of zones)lamp(z.x-z.w/2-26,z.y+z.h/2+30)
  for(let j=0;j<6;j++)for(let i=-1;i<W/168+1;i++){
   let x=i*168+(j%2)*83+R()*28,y=78+j*164+R()*26
   let s=.74+.24*R()
   if(R()>=area||!reserve(x,y,77*s,131*s))continue
   let r=rng(floor(R()*65536))
   push(x,y,()=>chalet(x,y,s,r))
  }
  for(let i=0;i<W*area*.65;i++){
   let x=W*R(),y=R()*1000,h=47+R()*98
   if(!reserve(x,y,h*.29,h*.84))continue
   let r=rng(floor(R()*65536))
   push(x,y,()=>firTree(x,y,h,r,r()<.09))
  }
  foreground.sort((a,b)=>a.y-b.y).forEach(p=>p.draw())
  S.move=(c,t)=>{
   if(S.progress<1)box(c,'rgba(207,226,250,'+(.88*(1-growthEase(S.progress)))+')',0,0,W,900)
   twinkle(c,t,night?1:.6)
   for(let [x,y,k,off] of smoke)for(let i=0;i<7;i++){
    let u=(t*.26+off+i/7)%1
    c.globalAlpha=.53*(1-u)
    oval(c,'#fffdf0',x+k*(u*25+6*sin(t+off+u*7)),y-u*65*k,k*(4+u*10))
   }
   c.globalAlpha=1;falling(c,t,o.snowfall,.62)
  }
 }

 function forest(){
  const reach=o.reach*.01
  S.bg('#06102e','#102e59','#24607c','#6da6ab')
  glow(g,W*.5,380,533,'#2d98b44f')
  const moonX=W*.59
  glow(g,moonX,312,200,'#ffe5a486')
  oval(g,rad(g,moonX-18,291,96,'#fffed5','#ffe2a1','#fbc29d'),moonX,312,78)
  const stars=[]
  for(let i=0;i<o.stars*6;i++){
   let x=R()*W,y=R()*811,r=R()*1.8
   if(hypot(x-moonX,y-312)<80)continue
   oval(g,'#fffadaaa',x,y,r)
   if(i%7===0)stars.push([x,y,r*3])
  }
  for(let j=0;j<3;j++){
   let base=x=>635+j*76+70*cos(x*.008+j)+27*sin(x*.015-j)
   let p=[[0,900]]
   for(let x=0;x<=W+4;x+=4)p.push([x,base(x)])
   p.push([W,900])
   let col=['#235176','#19395c','#0e2642'][j]
   lines(g,p,null,0,col)
   for(let x=0;x<W;x+=12)pine(g,x,base(x)+18,32+R()*63,col)
  }
  // Fit the centrepiece to the open ground between desktop items.
  const drift=[[0,900],[0,678]]
  for(let x=0;x<W+9;x+=8)drift.push([x,672+23*cos(x*.008)+8*sin(x*.025)])
  drift.push([W,900]);lines(g,drift,null,0,lin(g,0,650,0,900,'#b8b6aa','#f2dfbb','#cdc5ad'))
  let centre=W*.5,room=0
  for(let x=112;x<W-90;x+=27){
   let d=min(205,...zones.map(z=>zoneDistance(x,502,z)))-abs(x-W*.5)*.12
   if(d>room){centre=x;room=d}
  }
  if(room>48){
   const tall=min(494,room*2.9)
   glow(g,centre,570,tall*.8,'#ebc76561')
   firTree(centre,741,tall,rng(seed+71),true)
   const dx=centre-tall*.48
   if(clear(dx,712,55))place(g,dx,733,-.054,1,()=>{
    oval(g,'#5b676952',12,3,52,11)
    oval(g,'#fff9db',0,-28,33,34);oval(g,'#ede9e0',0,-76,26)
    box(g,'#3c2631',-29,-104,58,7);box(g,'#382c36',-18,-124,37,21)
    box(g,'#b5483e',-27,-61,54,9);box(g,'#b5483e',14,-59,10,35)
    for(let x of [-9,9])oval(g,'#352827',x,-82,2.8)
    path(g,'#f57e31','M1 -77L22 -71L0 -71Z')
   })
  }
  const balls=[]
  function branch(x,y,a,len,ctx=g,lit=light,ornaments=balls,rand=R,check=clear){
   let end=[x+len*cos(a),y+len*sin(a)]
   lines(ctx,[[x,y],end],'#092932',len*.04)
   for(let i=0;i<22;i++){
    let k=i/22,b=a+(i%2?1:-1)*(.47+rand()*.63),u=x+(end[0]-x)*k,v=y+(end[1]-y)*k
    let d=(.16+rand()*.26)*len*(1-.57*k)
    for(let j=0;j<52;j++){
     let f=j/52,t=b+(j%2?1:-1)*(.48+rand()*.68),l=len*(.028+.075*rand())*(1-.44*f)
     let h=u+d*f*cos(b),m=v+d*f*sin(b)
     lines(ctx,[[h,m],[h+l*cos(t),m+l*sin(t)]],pick(['#092737','#103e46','#16645b','#2d7964','#719867'],rand),len*.0078)
    }
    if(i%4===0){
     let X=u+cos(b)*d*.55,Y=v+sin(b)*d*.55
     dotGlow(ctx,X,Y,28,'#ffad3266',min(1,o.warmth/100))
     if(o.warmth)lit(X,Y,3.8,'#ffb538',1)
    }
   }
   let X=x+.78*len*cos(a),Y=y+.78*len*sin(a),h=55+rand()*110,r=18+rand()*14
   const color=pick(['#c82d37','#ffc557','#278da0','#fc7b41'],rand)
   if(check(X,Y+h,r*1.6)&&ornaments.every(([u,v,l,q])=>hypot(X-u,Y+h-v-l)>q+r+16))ornaments.push([X,Y,h,r,color])
  }
  if(reach>0){
   for(let s of [-1,1])for(let y=-20;y<1000;y+=107)branch(s===1?-37:W+37,y,(s===1?0:PI)+span(-.49,.49),span(146,315)*reach)
   for(let x=-10;x<W+80;x+=128){
    branch(x,-37,PI/2+span(-.76,.76),span(112,230)*reach)
    branch(x,941,-PI/2+span(-.76,.76),span(133,294)*reach)
   }
  }
  function baubles(c,t,ornaments){
   for(let [x,y,h,r,col] of ornaments)place(c,x,y,.074*sin(t*.75+x)*o.wind*.01,1,()=>{
    box(c,'#ffda85',0,0,1.15,h)
    box(c,'#fabc42',-r*.22,h-r-6,r*.44,12)
    dotGlow(c,0,h,r*2.3,col+'80',min(1,o.glow*.01))
    rings(c,0,h,r,r,rad(c,-r*.38,h-r*.5,r*1.58,'#fffbda',col,'#54132f'),'#eec184',1.6)
    oval(c,'#ffffffe0',-r*.5,h-r*.53,.18*r,.08*r,-.63)
    for(let j=-1;j<=1;j++)glyph(c,r*.62*j,h+r*.09,r*(j?.14:.27),6,'#fff0bc',.48)
   })
  }
  // Linked sprigs keep local coordinates. A shared transform moves each
  // needle, lamp, wire and ornament together, even on a mid-growth drag.
  const cv=S.canvas||g.canvas, old=pineGrowth.get(cv)
  const seconds=S.still?0:growthSeconds(o), live=!!seconds&&(S.intro||!!old)
  const prior=!S.intro&&old&&abs(old.W-W)<2?old.items:[]
  const items=[],keys=new Set()
  if(S.decor&&reach>0)for(const z of zones){
   const key=[z.x,z.y,z.w,z.h].join(',')
   if(keys.has(key))continue
   keys.add(key)
   const previous=prior.find(a=>a.key===key)
   const x=z.x-z.w*.6,y=z.y+z.h*.5+30,len=min(360,z.w+64)*min(1.2,reach)
   const w=Math.ceil(len*1.24+64),h=Math.ceil(len*.88+64),scale=min(2,g.canvas.height/900)
   const sheet=surface(w*scale,h*scale),ctx=sheet.getContext('2d')
   ctx.scale(sheet.width/w,sheet.height/h);ctx.translate(32,h*.5)
   ctx.lineCap='round'
   const bulbs=[],ornaments=[]
   const bulb=(x,y,r,color,mode)=>bulbs.push({x,y,r,color,mode,t:bulbs.length*2.731})
   branch(0,0,0,len,ctx,bulb,ornaments,rng(seed+floor(x*11+y*13)),(u,v,r)=>clear(x+u,y+v,r))
   const from=live?(previous?.p??0):1
   items.push({x,y,key,w,h,sheet,bulbs,ornaments,from,p:from,to:1})
  }
  if(live)for(let a of prior)if(!keys.has(a.key)&&a.p>0)items.push({...a,from:a.p,to:0})
  pineGrowth.set(cv,{W,items})
  let began=null
  function sprigs(c,t){
   if(began===null)began=t
   for(let i=items.length-1;i>=0;i--){
    let a=items[i]
    if(a.from!==a.to){
     const lag=a.to?.1*a.y/900+.04*a.x/W:0
     const u=growthEase(((t-began)/seconds-lag)/(a.to?.85:.54))
     a.p=a.from+(a.to-a.from)*u
     if(!a.to&&u>=1){items.splice(i,1);continue}
    }
    if(a.p<.001)continue
    c.save();c.translate(a.x,a.y)
    c.scale(a.p,Math.sqrt(a.p))
    c.drawImage(a.sheet,-32,-a.h*.5,a.w,a.h)
    twinkle(c,t,o.warmth*.01,a.bulbs)
    baubles(c,t,a.ornaments)
    c.restore()
   }
  }
  S.move=(c,t)=>{
   twinkle(c,t,o.warmth*.01)
   for(let [x,y,r] of stars){
    c.globalAlpha=.5+.5*sin(t+x);glyph(c,x,y,r,4,'#fff4c4',.2)
   }
   c.globalAlpha=1
   let q=t%13
   if(o.stars&&q<1.6){
    let x=W*.73-q*457,y=107+q*154
    lines(c,[[x+128,y-43],[x,y]],lin(c,x,y,x+128,y-43,'#fffae6','#fff8df00'),2.5)
    glow(c,x,y,14,'#ffe49e');oval(c,'#ffffff',x,y,2.6)
   }
   if(o.sleigh){
    let x=(t*90+W*.09)%((W+410)*(o.sleigh===1?1.85:1.08))-190,y=355+23*sin(t*.5)
    place(c,x,y,-.05,1,()=>{
     path(c,'#291d34','M-53 -25Q-30 -18 0 -18L20 -24Q15 3 -28 0Z')
     pen(c,'M-54 7H14Q30 6 23 -7M-30 -6V6M6 -6V6','#f3bf65',2)
     oval(c,'#ce322d',-12,-27,12,15);oval(c,white,-11,-41,8)
     path(c,'#df4133','M-19 -45L-30 -58Q-15 -62 -4 -46Z')
     pen(c,'M15 -16Q69 8 142 -22','#ffde93',1)
     for(let i=0;i<2;i++)place(c,66+64*i,-21+4*sin(t*4+i),0,1,()=>{
      oval(c,'#502c30',0,0,17,7);oval(c,'#623439',15,-12,6,10,.48)
      oval(c,'#ff5936',22,-13,3)
      pen(c,'M15 -20L9 -29V-34M11 -26L4 -29M16 -18L21 -30','#5a3635',2)
      for(let k of [-1,1])lines(c,[[k*10,2],[k*17+5*sin(t*6+i),15]],'#472433',3)
     })
    })
   }
   baubles(c,t,balls)
   sprigs(c,t)
   falling(c,t,o.snowfall,o.wind*.01)
  }
 }
 if(village)town();else forest()
}
function pine(c,x,y,h,col,snow=false){
 place(c,x,y,0,h/100,()=>{
 box(c,col,-2,-83,4,83)
 for(let j=0;j<6;j++){
 let w=8+j*3,y=-100+j*12
 lines(c,[[0,y],[w,y+34],[0,y+29],[-w,y+34]],null,0,col)
 if(snow)lines(c,[[0,y],[w*.77,y+25],[2,y+20],[-w*.77,y+25]],null,0,'#e8f7ffcd')
 }
 })
}
