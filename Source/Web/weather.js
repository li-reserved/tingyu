// Rain on a city window. The pane and the reflected skyline are cached at
// display scale. Foreground drops refract a small sample of that skyline.
function rainWindow(S){
 const {b,W,o,zones}=S,rand=rng(9301+(o.seed||0)),H=900
 S.bg('#030915','#0d223b','#465172','#283e54','#050c19')
 const neon=['#73ecff','#e1b1ec','#ffcb8d','#89bbfa','#fd7cb0']
 for(let i=0;i<85;i++){
  const x=rand()*W,y=610-rand()*290
  glow(b,x,y,rand()*240+37,neon[i%5]+'22')
 }
 for(let layer=0;layer<4;layer++){
  for(let x=-40;x<W;){
   const w=29+rand()*(36+19*layer),h=(60+rand()*345)*(1.3-.23*layer)
   const base=659+layer*23,y=base-h,light=neon[floor(rand()*5)]
   const ink=['#1e3046','#142538','#0a1829','#08101b'][layer]
   box(b,lin(b,x,y,x+w,y,ink,'#192739',ink),x,y,w+1,h)
   box(b,'#040c1c88',x+w*.62,y,w*.38,h)
   if(rand()<.48){
    box(b,ink,x+w*.18,y-14,w*.62,14)
    box(b,ink,x+w*.43,y-56,1.6,44)
    glow(b,x+w*.43,y-55,6,'#ff6378ba')
   }
   if(h>185){
    lines(b,[[x+4,base],[x+4,y],[x+w-3,y],[x+w-3,base]],light+'ac',1.4)
    if(rand()<.36)for(let j=y+3;j<base-65;j+=61)
     lines(b,[[x+3,j],[x+w-4,j+32],[x+3,j+61]],light+'a4',1.4)
   }
   for(let k=6;k<h-6;k+=9)for(let j=5;j<w-5;j+=7){
    if(rand()<.45)continue
    box(b,rand()<.22?'#fcb2788c':light+(rand()<.71?'35':'aa'),x+j,y+k,4,2+rand()*2.5)
   }
   glow(b,x+w*.41,base-12,w*.67,light+'4d')
   x+=w+rand()*5
  }
 }
 for(let j=0;j<W*.76;j++){
  let x=rand()*W,r=rand(),color=neon[j%5]
  box(b,color+'8b',x,717+rand()*9,2+rand()*4,2)
  box(b,color+'45',x,730+r*168,(1-r)*23+3,1.5)
 }
 for(let i=0;i<52;i++)glow(b,rand()*W,610+rand()*263,5+rand()*29,neon[i%5]+'61')
 const low=surface(W/7,H/7),g=low.getContext('2d')
 g.drawImage(b.canvas,0,0,low.width,low.height)
 b.save();b.globalAlpha=o.background*.009;b.drawImage(low,0,0,W,H);b.restore()
 const vapor=surface(W,H),m=vapor.getContext('2d')
 m.drawImage(low,0,0,W,H);box(m,'#aecbe854',0,0,W,H);noise(m,W,H,871)
 const mask=surface(W,H),k=mask.getContext('2d')
 for(const z of zones)for(let i=15;i>0;i--){
  const r=12+i*o.radius/15,p=new Path2D()
  p.roundRect(z.x-z.w/2-r,z.y-z.h/2-r,z.w+2*r,z.h+2*r,r)
  path(k,'#ffffff2b',p)
 }
 m.globalCompositeOperation='destination-in';m.drawImage(mask,0,0)
 const drops=Array.from({length:floor(W*o.density*.009)},()=>[rand()*W,rand()*H,.58+rand()**4*3.5,rand()*TAU])
 function bead(c,x,y,r,fall){
  if(r>2.3){
   c.save();c.beginPath();c.ellipse(x,y,r,r*(fall?1.44:1.09),0,0,TAU);c.clip()
   c.translate(x,y);c.scale(-1,-1)
   c.drawImage(low,x/7-r,y/7-r,r*2,r*2,-r,-1.5*r,r*2,3*r)
   c.restore()
  }
  oval(c,'#06172e5c',x,y+.42*r,r,r*.88)
  oval(c,'#e8faffaf',x-.32*r,y-.56*r,r*.35,r*.16,-.45)
  oval(c,'#9bdfff7a',x+.18*r,y+.69*r,r*.57,r*.13,-.12)
 }
 S.move=(c,t)=>{
  const p=growthEase(S.progress)
  if(o.rain){
   c.strokeStyle='#aad8ff45';c.lineWidth=1;c.beginPath()
   for(let i=0;i<o.streaks*3;i++){
    const x=(i*431.74-45*t+W*1e3)%W,y=(i*223.7+t*(590+i%17*32))%1050-85
    c.moveTo(x,y);c.lineTo(x-2,y+9+i%29)
   }
   c.stroke()
  }
  c.globalAlpha=o.fog*.01*p*(.94+.06*sin(t*.47));c.drawImage(vapor,0,0,W,H)
  c.globalAlpha=p*.78
  for(const [x,y,r,a] of drops)bead(c,x,y,r*(.88+.12*sin(t*.4+a)),false)
  if(!o.rain)return
  for(let i=0;i<o.drops*.66;i++){
   const u=(i*.618+t*(.043+.005*(i%14)))%1,y=1080*(.42*u+.58*u*u)-70
   const at=v=>(i*.371%1)*W+sin(v*.044+i)*1.4+sin(v*.009+i)*4
   let x=at(y),r=2.6+(i%8)*.45
   const fade=min(1,max(0,min(60,...zones.map(z=>zoneDistance(x,y,z)))/60))
   c.globalAlpha=p*(.28+.72*fade)
   for(let j=1;j<20;j++){
    const yy=y-j*6
    oval(c,'#b4ddff18',at(yy),yy,r*(1-j*.046),6)
   }
   bead(c,x,y,r,true)
  }
 }
}

function polarSea(S){
 const {W,b,o,zones}=S,R=rng(718+(o.seed||0)),light=phase(o),night=light===3
 S.bg(...(night?['#102443','#062034','#214e64']:light===2?['#a28191','#5d7c91','#374c69']:['#427f8d','#386571','#54858c']))
 for(let i=0;i<132;i++)glow(b,R()*W,R()*900,30+R()*180,i%3?'#8fe9ff1e':'#05204722')
 for(let i=0;i<2500;i++)oval(b,'#c0eff92c',R()*W,R()*900,1+R()*5,.6)
 const floes=[],safe=(x,y,r)=>zones.every(z=>zoneDistance(x,y,z)>r+o.radius*.55)
 const fits=(x,y,r)=>safe(x,y,r)&&floes.every(a=>hypot(a.x-x,(a.y-y)*1.38)>a.r+r+24)
 function floe(x,y,r,tower=false){
  const shape=new Path2D(),tilt=(R()-.5)*.43
  const points=Array.from({length:17},(_,i)=>{
   const v=i*TAU/17,k=.84+.23*R()
   return [cos(v)*k*r,sin(v)*k*r*.52]
  })
  points.forEach(([x,y],i)=>{
   const [X,Y]=points[(i+1)%points.length]
   if(!i)shape.moveTo(x,y)
   shape.quadraticCurveTo(x,y,(X+x)/2,(Y+y)/2)
  });shape.closePath()
  floes.push({x,y,r,tower,shape,tilt,phase:R()*TAU,lag:S.delay(x,y)})
 }
 if(o.beacon)for(let i=0;i<140;i++){
  const x=W/2+sin(i*2.4)*i*4,y=460+cos(i*2.4)*i*2.65
  if(x>93&&x<W-93&&y>165&&y<825&&fits(x,y,91)){floe(x,y,91,true);break}
 }
 for(let i=0;i<o.density*.34;i++){
  let r=(i<10?105:24)+R()*(i<10?93:45),x=R()*W,y=R()*900
  if(fits(x,y,r))floe(x,y,r)
 }
 // Route the boat through an open channel, clear of the new ice and widgets.
 const navigable=(x,y)=>safe(x,y,14)&&floes.every(a=>hypot(a.x-x,(a.y-y)*1.4)>a.r+19)
 let course=[],longest=[]
 for(let i=0;i<19;i++){
  course=[]
  for(let x=0;x<=W;x+=9){
   const y=42+i*44+34*sin(x*.009+i)
   if(navigable(x,y))course.push([x,y]);else course=[]
   if(course.length>longest.length)longest=course
  }
 }
 S.move=(c,t)=>{
  const tide=t*o.tide*.01
  for(let j=0;j<182;j++){
   const x=j*.618%1*W,y=(j*173.5+tide*3)%900,a=max(0,sin(j+tide))
   if(a)oval(c,'#ecffff77',x,y,3*a,1*a)
  }
  for(const a of floes){
   let k=S.rise(a.lag)
   if(!k)continue
   let {x,y,r,shape,tilt,phase}=a
   y+=sin(tide*.98+phase)*4
   place(c,x,y,tilt+.016*cos(tide+phase),k,()=>{
    for(const [dy,col] of [[.26,'#9eeaff30'],[.2,'#7fd8e558'],[.1,'#83c5d4'],[.06,'#bae7ed'],[0,night?'#a3cce2':'#e1f7fc']]){
     c.save();c.translate(0,r*dy);path(c,col,shape);c.restore()
    }
    c.save();c.scale(.88,.83);path(c,night?'#bad9ff':'#f6feff',shape);c.restore()
    if(a.tower){
     c.rotate(-tilt)
     oval(c,'#6895a96a',19,3,35,7,.19)
     path(c,'#fdf2e3','M-17 0L-10 -94H10L17 0Z')
     path(c,'#c84837','M-14 -32L-12 -60H12L14 -32Z')
     box(c,'#8c615f',-17,-96,34,6);box(c,'#453f49',-11,-116,22,20)
     box(c,'#ffc960',-7,-112,14,12);path(c,'#e4452d','M-16 -116L0 -130L16 -116Z')
     glow(c,0,-106,night?103:42,'#ffe48ac2')
     if(night)place(c,0,-107,t*.52,1,()=>path(c,lin(c,0,0,340,0,'#ffec9ca3','#fff7c900'),'M0 0L340 -42V42Z'))
    }else if(r>58)for(let j=0;j<3;j++){
     let u=(j-1)*17,v=-5+sin(j*5)*8+abs(sin(t*2+j))*.9
     oval(c,'#93becc',u+3,v,6,2);oval(c,'#263545',u,v-9,4.6,10,.14*sin(t+j))
     oval(c,'#fff9ea',u-1,v-7,3,6);oval(c,'#f19939',u-4,v-14,2.5,1.3)
    }
   })
  }
  if(longest.length>14){
   const a=t*.17,loc=v=>longest[round((longest.length-1)*(.5+.48*sin(v)))]
   const [x,y]=loc(a),[X,Y]=loc(a+.095)
   place(c,x,y,Math.atan2(Y-y,X-x),1,()=>{
    path(c,null,'M-12 0L-65 12M-12 0L-65 -12','#d7fbff90',1.2)
    oval(c,'#fefbf0',0,0,19,6);oval(c,'#df5836',-5,0,9,5);box(c,'#184359',4,-4,5,8)
   })
  }
 }
}
