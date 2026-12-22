// Scene-independent geometry. Width and height are kept separate for widgets.
function normalizedZones(points,W){
 return points.map(([x,y,r,k=1,w,h])=>({
  x:x*W,y:y*900+(k<2?11:0),r:r*900,
  w:w?w*W:r*1420,h:h?h*900:r*1530,kind:k>=2?'widget':k?'folder':'icon'
 }))
}
function zoneDistance(x,y,z){
 let dx=abs(x-z.x)-z.w*.5,dy=abs(y-z.y)-z.h*.5
 return hypot(max(0,dx),max(0,dy))+min(0,max(dx,dy))
}
function steerZones(x,y,r,zones){
 for(let z of zones){
  let dx=x-z.x,dy=y-z.y,ax=abs(dx)-z.w*.5,ay=abs(dy)-z.h*.5
  if(ax>=r||ay>=r)continue
  let q=hypot(max(0,ax),max(0,ay))
  if(q>0&&q<r){x+=Math.sign(dx)*max(0,ax)*(r-q)/q;y+=Math.sign(dy)*max(0,ay)*(r-q)/q}
  else if(!q){if(ax>ay)x+=(dx<0?-1:1)*(r-ax);else y+=(dy<0?-1:1)*(r-ay)}
 }
 return [x,y]
}
const glCache=new WeakMap()
function forgetGL(canvas){
 if(typeof releaseGrove==='function')releaseGrove(canvas)
 let old=glCache.get(canvas)
 if(old){old.engine.cv.remove();old.engine.dispose();glCache.delete(canvas)}
}
function makeReef(S){
 let {canvas,W,o,id,zones}=S,beach=id!=='field',reef=id==='atoll',w=canvas.width,h=canvas.height
 let cache=glCache.get(canvas),seed=Number(o.seed||473)
 if(!cache||cache.id!==id||cache.w!==w||cache.h!==h||cache.seed!==seed||cache.engine.gl.isContextLost()){
  forgetGL(canvas)
  const engine=(beach?createBeachGL:createMeadowGL)(surface(w,h),W,seed)
  cache={id,engine,w,h,seed,life:[]}
  glCache.set(canvas,cache)
 }
 let e=cache.engine
 // The desktop composites two GPU layers directly. Exports and previews use the same shader.
 let live=canvas.id==='wall'
 if(live&&!e.cv.isConnected){e.cv.id='water';canvas.before(e.cv)}
 e.update(S,S.still)
 S.gl=e
 const depths=e.distance
 const extra=beach&&S.decor&&o.anchor!==0?shoreProps(S,e):()=>{}
 if(reef)makeWildlife(S,cache)
 S.move=(c,t)=>{
  e.tick(t)
  if(!live)c.drawImage(e.cv,0,0,W,900)
  if(reef)cache.step(c,t)
  if(beach)extra(c,t)
  if(beach&&phase(o)!==1){
   if(live){
    e.cv.style.filter=phase(o)===3?'brightness(.56) saturate(1.2) hue-rotate(16deg)':'sepia(.25) brightness(.92)'
    box(c,phase(o)===3?'#091d566e':'#ff6f5e38',0,0,W,900)
   }else tone(c,W,o)
   if(phase(o)===3){
    for(let i=0;i<173;i++){
     let x=(i*.618%1)*W,y=i*691%900
     if(depths(x,y)<8)continue
     let f=max(0,sin(t*1.25+i*17))
     if(f>.04){c.globalAlpha=f*.86;glow(c,x,y,7+7*f,'#27f6ffcc');oval(c,'#d6fff7',x,y,1+f*1.4,1.5)}
    }c.globalAlpha=1
   }
  }else if(live)e.cv.style.filter=''
 }
}
function shoreProps(S,e){
 const {zones,W,o}=S,props=[],depth=e.target||e.distance
 function clear(z,x,y,r){return x>r&&x<W-r&&y>r&&y<900-r&&zones.every(a=>zoneDistance(x,y,a)>r-3)&&!props.some(p=>hypot(p.x-x,p.y-y)<r+p.r+6)}
 for(let z of zones){
  let k=z.kind==='icon'?0:z.kind==='widget'?2:1
  for(let a of [0,-PI/2,PI/2,PI]){
   let r=k?24:13,X=z.x-sin(a)*(z.w*.5+r+3),Y=z.y+cos(a)*(z.h*.5+r+5)
   if(!clear(z,X,Y,r))continue
   let type=k
   // A single strip of sand should not be crowded with a pier per icon.
   if(props.some(p=>hypot(p.x-X,p.y-Y)<(k===1?156:114)))continue
   if(k===1){
    let out=0
    for(let d=0;d<167;d+=5){
     let x=X-d*sin(a),y=Y+d*cos(a)
     if(!clear(z,x,y,19))break
     if(depth(x,y)>22){out=d;break}
    }
    if(out&&out<124&&!props.some(p=>p.type===3&&hypot(p.x-X,p.y-Y)<390))props.push({x:X,y:Y,a,r,type:3,len:out+18})
    else props.push({x:X,y:Y,a,r,type:1})
   }else props.push({x:X,y:Y,a,r,type})
   break
  }
 }
 return (c,t)=>{
  for(let p of props){
   const land=e.progress===undefined||e.progress===1?1:growthEase((4-e.distance(p.x,p.y))/23)
   if(!land)continue
   place(c,p.x,p.y,p.a,land,()=>{
   if(p.type===3){
    let L=p.len
    box(c,'#19474244',-7,4,26,L+4)
    for(let i=0;i<L;i+=6){box(c,i%12?'#c38956':'#dca469',-11,i,22,5.6);box(c,'#fae0a3',-11,i,22,1)}
    for(let y of [0,L*.5,L])for(let x of [-10,10]){oval(c,'#583a28',x,y,3.1);oval(c,'#ffde96',x-.7,y-.9,2)}
    let X=26+sin(t)*2
    lines(c,[[10,L],[X,L-17]],'#534934',1.3)
    place(c,X,L-3,.12*sin(t*.9),1,()=>{
     oval(c,'#004d6366',4,6,9,20)
     path(c,'#fff5da','M0 -23Q15 -7 7 17H-7Q-15 -7 0 -23','#a8432c',2)
     box(c,'#70b3b8',-5,-12,10,25)
     for(let y of [-9,4])box(c,'#bc753f',-7,y,14,3)
    })
   }else if(p.type){
    place(c,12,2,.27,1,()=>{box(c,'#a6745044',-6,-13,17,36);box(c,'#fffcde',-8,-16,16,35);for(let y=-15;y<18;y+=6)box(c,'#55b6b1',-8,y,16,3)})
    oval(c,'#6c483548',-6,7,16)
    for(let i=0;i<10;i++){
     c.beginPath();c.moveTo(-10,-2);c.arc(-10,-2,16,i*TAU/10,(i+1)*TAU/10);c.fillStyle=i%2?'#fff7d9':p.type===1?'#ed674c':'#eeaa38';c.fill()
    }
    oval(c,'#f8c085',-10,-2,2.4)
   }else{
    let pts=[];for(let i=0;i<10;i++){let r=i%2?4:10;pts.push([cos(i*PI/5)*r,sin(i*PI/5)*r])}
    lines(c,pts,'#d67546',.8,'#ff9662');oval(c,'#ffdb9b',0,0,2)
   }
  })
  }
 }
}
function makeWildlife(S,cache){
 const {W,o}=S,depth=cache.engine.distance,R=rng(cache.seed*457)
 const count=o.turtles+o.school
 let life=cache.life
 life.length=min(life.length,count)
 for(let i=life.length;i<count;i++){
  let best=-1,pos
  for(let k=0;k<75;k++){
   let x=80+R()*(W-160),y=220+600*R(),score=min(depth(x,y),380,...life.map(q=>hypot(q.x-x,q.y-y)))
   if(score>best){best=score;pos={x,y,a:TAU*R(),phase:TAU*R(),turn:0}}
  }
  life.push(pos)
 }
 cache.step=(c,t)=>{
  let dt=min(.09,max(0,t-(cache.last??t)));cache.last=t
  for(let [i,p] of life.entries()){
   let school=i>=o.turtles,u=t+13*i,dx=cos(p.a),dy=sin(p.a),l=school?108:80
   let value=(x,y)=>min(depth(x,y),x,W-x,900-y,y)
   let x=p.x+l*dx,y=p.y+l*dy,b=value(x,y),turn=.22*sin(u*.47)+.1*sin(u*.84+p.phase)
   if(b<95){
    let left=value(x+dy*58,y-dx*58),right=value(x-dy*58,y+dx*58)
    turn+=(right>left?1:-1)*min(1.6,(95-b)*.018)
   }
   for(let other of life)if(other!==p&&hypot(other.x-p.x,other.y-p.y)<108)turn+=((other.x-p.x)*dy-(other.y-p.y)*dx)*.008
   p.turn+=(turn-p.turn)*(1-Math.exp(-dt*3.8));p.a+=p.turn*dt
   let v=school?39+9*sin(u*.34):17+5*sin(u*2.1)
   p.x+=cos(p.a)*v*dt;p.y+=sin(p.a)*v*dt
   let d=depth(p.x,p.y)
   if(d<6||p.x<0||p.x>W||p.y<0||p.y>900){
    let best=-1
    for(let j=0;j<30;j++){let X=R()*W,Y=R()*900,m=value(X,Y);if(m>best){p.x=X;p.y=Y;best=m}}
    p.born=t
   }
   c.save();c.globalAlpha=max(0,min(1,(t-(p.born??-9))*.62,(d-9)/65))
   if(school){
    for(let j=0;j<29;j++){
     let off=sin(j*311)*52-15,side=cos(j*73)*27+sin(2.4*u+j)*5
     let X=p.x+dx*off-dy*side,Y=p.y+dy*off+dx*side
     if(depth(X,Y)<23)continue
     place(c,X,Y,p.a+.18*sin(u*3+j),.67+.32*(j%4)/3,()=>{
      let tip=sin(10*u+j)*2
      oval(c,'#023d5744',3,5,7,2.1)
      oval(c,j%6?'#064a57ba':'#ffc55dea',0,0,6.9,2.2)
      path(c,'#02495bb8','M-5 0 L-10 '+(tip+2)+'v-4Z');oval(c,'#d6ffffaa',2,-.9,2.7,.57)
     })
    }
   }else place(c,p.x,p.y,p.a,.68+(i%3)*.11,()=>{
    let phase=u*2.12
    oval(c,'#00304135',9,18,31,22)
    for(let s of [-1,1]){
     c.save();c.scale(1,s)
     place(c,13,11,.54*sin(phase)+.24,1,()=>{
      path(c,'#447561','M-6 1Q12 -5 13 12Q11 28 -7 39Q-1 23 -6 1Z','#215c55',1.1)
      for(let j=1;j<6;j++)oval(c,'#97b678',6-j*.28,j*5,2.3,1.6)
     })
     path(c,'#3a725a','M-17 6Q-37 9 -32 25Q-19 22 -17 6Z','#2a5d54',1)
     c.restore()
    }
    oval(c,'#819b55',29,0,10,7.6)
    for(let s of [-1,1])oval(c,'#163f45',33,5*s,1.8)
    oval(c,lin(c,0,-23,0,22,'#c5c071','#7b984f','#376559'),0,0,30,22)
    for(let j=-2;j<=2;j++)for(let k=-1;k<=1;k++){
     let X=j*10,Y=k*12+(j%2)*2
     if((X/28)**2+(Y/19)**2>.94)continue
     place(c,X,Y,.12*j*k,.93,()=>path(c,j%2?'#466645':'#395f45','M-6 -3L0 -6L6 -3L5 4L0 6L-5 4Z','#b1b76e',1.35))
    }
    oval(c,'#fdffc326',1,-5,22,10)
   })
   c.restore()
  }
 }
}
function lakeGarden(S,D){
 const {W,b:c,o,R,zones}=S
 // Broken reflections, limestone shoals and clumps of water lilies.
 for(let i=0;i<950;i++){
  let x=R()*W,y=R()*900,d=D(x,y)
  if(d<22)continue
  if(i%11===0)glow(c,x,y,42+R()*115,i%2?'#00646233':'#cbffcb2b')
  oval(c,i%3?'#90e3d52b':'#14685f27',x,y,5+R()*26,.4+R())
 }
 for(let i=0;i<780;i++){
  let x=R()*W,y=R()*900,v=D(x,y),r=5+R()*17
  if(v>18&&v<142){
   oval(c,'#075e6557',x+6,y+7,r,r*.8)
   oval(c,lin(c,x-r,y-r,x+r,y+r,'#b0d99999','#386f5f78','#126267aa'),x,y,r,r*.85)
  }
  if(v< -6&&S.free(x,y,12)){
   if(i%5===1)for(let k=0;k<6;k++){
    let a=k*TAU/6;oval(c,'#fff6db',x+cos(a)*3,y+sin(a)*3,2.4,1.6,a)
   }
   oval(c,i%5===1?'#e5a838':'#48844096',x,y,2.2)
  }
 }
 for(let i=0;i<350;i++){
  let x=R()*W,y=R()*900
  if(D(x,y)<24||D(x,y)>122)continue
  for(let j=0;j<9;j++){
   let a=R()*TAU,u=x+cos(a)*R()*66,v=y+sin(a)*R()*66,r=5+R()*12
   if(D(u,v)<r+4)continue
   place(c,u,v,R()*TAU,1,()=>{
    oval(c,'#11585077',2,3,r)
    let p=new Path2D();p.arc(0,0,r,.21,TAU-.19);p.lineTo(0,0);p.closePath()
    path(c,lin(c,-r,-r,r,r,j%3?'#bcdc59':'#75bc5c','#458c56'),p,'#296847',.9)
    if(j%7===2){for(let a=0;a<TAU;a+=.8)oval(c,'#ffdbdd',cos(a)*5,sin(a)*5,6,2.7,a);oval(c,'#ffaa69',0,0,3)}
   })
  }
 }
 let extra=S.decor?shoreProps(S,{distance:D}):()=>{}
 let flock=[]
 for(let i=0;i<o.ducks;i++){
  let x=W*(.4+.43*R()),y=150+600*R(),score=0
  for(let j=0;j<24;j++){let X=R()*W,Y=R()*900,d=min(D(X,Y),X,W-X,Y,900-Y,...flock.map(a=>hypot(a.x-X,a.y-Y)))
   if(d>score){score=d;x=X;y=Y}}
  flock.push({x,y,r:min(215,score*.73),a:R()*TAU})
 }
 return (c,t)=>{
  extra(c,t)
  for(let f of flock)for(let i=0;i<5;i++){
   let a=f.a+t*.18-i*.19,x=f.x+cos(a)*f.r,y=f.y+sin(a)*f.r*.72+(i%2?9:0)
   if(D(x,y)<24)continue
   place(c,x,y,Math.atan2(.72*cos(a),-sin(a)),i?.48:1,()=>{
    path(c,null,'M-5 -6 Q-24 -13 -47 -18 M-5 6 Q-24 13 -47 18','#eafff3a6',1.5)
    strokeOval(c,'#ebffff82',0,0,24+2*sin(t*3),14,1.25)
    oval(c,'#00626d8c',4,6,18,10)
    oval(c,i?'#ffe292':'#faf5ed',0,0,18,10);oval(c,i?'#eabb52':'#dcdad1',-5,0,11,7)
    oval(c,'#e68238',23,0,5,3);oval(c,i?'#ffda79':'#1d624e',14,0,8)
    for(let s of [-1,1])oval(c,'#172230',16,s*4,1.35)
   })
  }
 }
}
