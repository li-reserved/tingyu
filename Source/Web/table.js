// Two canvases keep the wood, baize and cast shadows out of the motion pass.
function poolArtist(board,layer){
 const {W,H,R,pockets}=Billiards
 const palette=['#fffbea','#ffb414','#164ada','#e83023','#8133b7','#ff7010','#088c56','#9d1d39','#161927']
 const full=Math.PI*2
 function rng(seed){return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)}
 let g,ratio=1
 function disk(x,y,r,color,stroke,width=1){
  g.beginPath();g.arc(x,y,r,0,full)
  paint(color,stroke,width)
 }
 function paint(col,edge,w=1){
  if(col){g.fillStyle=col;g.fill()}
  if(edge){g.strokeStyle=edge;g.lineWidth=w;g.stroke()}
 }
 function rect(x,y,w,h,r,col,edge,size=1){
  g.beginPath();g.roundRect(x,y,w,h,r);paint(col,edge,size)
 }
 function stops(gradient,colors){
  colors.forEach((v,i)=>gradient.addColorStop(i/(colors.length-1),v))
  return gradient
 }
 const line=(x,y,u,v,...colors)=>stops(g.createLinearGradient(x,y,u,v),colors)
 const spot=(x,y,r,...colors)=>stops(g.createRadialGradient(x,y,0,x,y,r),colors)
 function path(points,col,edge,w,closed=true){
  g.beginPath();points.forEach(([x,y])=>g.lineTo(x,y))
  if(closed)g.closePath()
  paint(col,edge,w)
 }
 function rails(){
  // Inlaid rosewood, narrow brass pinstripes and mother-of-pearl sights.
  const rand=rng(2888)
  rect(-55,-53,1110,612,52,'#140c0a','#090807',2)
  rect(-55,-55,1110,610,52,line(0,-55,0,555,'#d4a473','#7b4223','#3c211a','#9a6741','#402519'),'#b68553',1)
  rect(-52,-52,1104,604,49,line(0,-52,0,552,'#54301f','#9b5731','#573020','#603521','#77422e','#492419'))
  g.save();g.clip()
  for(let rot=0;rot<4;rot++){
   g.save();g.translate(500,250);g.rotate(rot*Math.PI/2)
   const x=rot%2?300:550,y=rot%2?550:300
   g.beginPath();g.rect(-x,-y,2*x,46);g.clip()
   g.translate(0,-y)
   g.fillStyle=line(-x,0,x,0,'#45211a','#995737','#5d2a1b','#8f5233','#452417')
   g.fillRect(-x,0,2*x,46)
   for(let i=0;i<360;i++){
    const a=rand()*50,b=rand()*5,c=rand()*360
    g.beginPath();g.moveTo(-x,a)
    for(let t=-x;t<=x+10;t+=10)g.lineTo(t,a+Math.sin(t*.015+c)*b*.38+Math.sin(t*.033+c)*.24+rand()*.3)
    g.lineWidth=.25+rand()*.85;g.strokeStyle=i%3?'#250d061c':'#ffc99324';g.stroke()
   }
   g.fillStyle=line(0,0,0,30,'#160e0b85','#ffcd793b','#ffffff12','#1707034a')
   g.fillRect(-x,0,2*x,30)
   for(let a=-x+175;a<x-65;a+=125){
    if(!a&&rot%2===0)continue
    path([[a,9],[a+3.1,15],[a,21],[a-3.1,15]],'#f7e1b2','#291510',.9)
   }
   g.restore()
  }
  g.restore()
  rect(-49,-49,1098,598,46,null,'#efbc7066',1.2)
  rect(-30,-30,1060,560,27,'#123730','#241311',4)
  rect(-30,-30,1060,560,27,null,'#eac082',1.4)
 }
 function cloth(){
  g.save()
  rect(-27,-27,1054,554,22,spot(470,205,611,'#148e79','#0b806e','#056459','#044438'))
  g.clip()
  // Seeded fibre grain stays fixed as the balls move.
  const noise=document.createElement('canvas')
  noise.width=noise.height=224
  const n=noise.getContext('2d'),data=n.createImageData(224,224),rand=rng(4538)
  for(let i=0;i<data.data.length;i+=4){
   data.data[i]=data.data[i+1]=data.data[i+2]=rand()>.53?255:0
   data.data[i+3]=rand()*15
  }
  n.putImageData(data,0,0)
  g.save();g.scale(.62,.62)
  g.fillStyle=g.createPattern(noise,'repeat');g.fillRect(-100,-100,1900,1050)
  g.restore()
  // Foot spot, baulk line and a barely visible maker's stamp.
  path([[250,0],[250,500]],null,'#dcffeb38',1,false)
  g.beginPath();g.arc(250,250,88,Math.PI/2,Math.PI*1.5);paint(null,'#dcffeb38',1)
  for(const x of [250,750])disk(x,250,3,'#f5ffea99')
  g.save();g.translate(500,250);g.globalAlpha=.13
  g.fillStyle='#deffeb';g.textAlign='center';g.font='bold 22px Georgia'
  g.fillText('T I N G Y U',0,-45)
  g.font='10px Georgia';g.fillText('B I L L I A R D S',0,-27)
  g.restore();g.restore()
  for(let i=0;i<4;i++){
   g.save();g.translate(500,250);g.rotate(Math.PI/2*i)
   const x=i%2?250:500
   g.translate(-x,i%2?-500:-250)
   for(const [l,r] of (i%2?[[34,466]]:[[34,469],[531,966]])){
    const a=l===34?9:l+12,b=r===469?r-12:r+25
    g.save();g.shadowColor='#001912a0';g.shadowOffsetY=4*ratio;g.shadowBlur=9*ratio
    path([[a,-27],[b,-27],[r,0],[l,0]],line(0,-27,0,0,'#012d27','#128574','#116353','#063d32'))
    g.restore()
    path([[a+4,-23],[b-4,-23],[r,-4],[l,-4]],line(0,-24,0,0,'#045346','#107564','#1d9a82'))
    path([[l,-3],[r,-3]],null,'#7edde0a1',.9,false)
    path([[l,0],[r,0]],null,'#033b31',1.5,false)
   }
   g.restore()
  }
  for(const [x,y] of pockets){
   g.save();g.translate(x,y)
   if(y>250)g.rotate(Math.PI)
   if(x===500){
    rect(-39,-49,78,28,7,line(0,-49,0,-21,'#b89055','#efd8a2','#85602d','#e0b56b','#73512b'),'#4a331b')
    rect(-36,-45,72,28,6,'#292223')
   }else{
    if((x===1000)!==(y>250))g.scale(-1,1)
    g.beginPath();g.moveTo(21,-54);g.lineTo(21,-29);g.lineTo(-28,21);g.lineTo(-54,21)
    g.arcTo(-54,-54,21,-54,52);g.closePath()
    paint(line(-51,-46,12,14,'#73512c','#e1bf7c','#ffeeaf','#aa8146','#614529'),'#66381e',1.8)
    for(let j=0;j<2;j++){
     g.save();if(j)g.transform(0,1,1,0,0,0)
     path([[17,-53],[17,-26]],null,'#271513b3',2,false)
     disk(8,-40,3.6,'#8d6436','#f1d494');path([[6,-40],[10,-40]],null,'#53361c',1,false)
     g.restore()
    }
   }
   disk(0,0,30,'#131815','#4e3822',1)
   disk(0,0,27,spot(0,5,29,'#020404','#040505','#121311','#302c25'),'#080c0b',2)
   disk(0,1,23,'#030706')
   g.beginPath();g.arc(0,0,26,.35,2.76);paint(null,'#ab957249',1.8)
   g.restore()
  }
 }
 function resize(){
  const bounds=board.getBoundingClientRect()
  const w=Math.max(1,Math.round(bounds.width*Math.min(2.5,devicePixelRatio)))
  if(board.width===w&&board.dataset.drawn)return
  board.dataset.drawn='1'
  ratio=w/1120
  for(const cv of [board,layer]){
   cv.width=w;cv.height=Math.round(620*ratio)
   cv.getContext('2d').setTransform(ratio,0,0,ratio,60*ratio,60*ratio)
  }
  g=board.getContext('2d');rails();cloth()
 }
 function ball(b,scale=1){
  const n=b.n,r=R,color=palette[n>8?n-8:n]
  g.save();g.translate(b.x,b.y);g.scale(scale,scale)
  disk(0,0,r,n>8?'#fffae6':color);g.clip()
  g.save();g.rotate(n?Math.sin(b.roll)*.52+b.angle*.24:0)
  if(n>8){
   const offset=Math.sin(b.roll)*6
   g.fillStyle=color;g.fillRect(-r,-8.7+offset,2*r,17.4)
  }
  if(n){
   g.translate(1.6*Math.sin(b.roll),n>8?Math.sin(b.roll)*6:Math.sin(b.roll)*4)
   disk(0,0,6.9,'#fff9e9')
   g.fillStyle='#131315';g.textAlign='center';g.textBaseline='middle'
   g.font='bold '+(n>=10?9:11)+'px Arial';g.fillText(n,0,.6)
  }else if(b.roll)disk(Math.sin(b.roll)*10,1,1.4,'#ba3529')
  g.restore()
  disk(0,0,r,spot(-4,-6,22,'#ffffff2b','#0000','#02071c13','#00031574','#000212a8'))
  disk(-5,-7,5,spot(-5,-7,5,'#ffffffe6','#ffffff4d','#ffffff00'))
  g.beginPath();g.ellipse(-5,-8,4.1,1.7,-.37,0,full);paint('#ffffffae')
  g.beginPath();g.arc(0,0,r-1.2,.4,1.49);paint(null,'#f1ffed41',1)
  g.restore()
 }
 function cue(c,theta,power){
  g.save();g.translate(c.x,c.y);g.rotate(theta);g.translate(-21-power*92,0)
  g.shadowColor='#061a16a1';g.shadowBlur=4*ratio;g.shadowOffsetY=6*ratio
  path([[-505,-6.8],[-6,-3.5],[-6,3.5],[-505,6.8]],line(0,-6,0,6,'#472718','#ffdda2','#fff2be','#d39850','#4e2814'))
  g.shadowColor='transparent'
  path([[-505,-6.8],[-295,-5.4],[-228,0],[-295,5.4],[-505,6.8]],line(0,-7,0,7,'#0b141d','#41625e','#152329','#090e13'))
  for(const k of [-327,-322,-304,-299])rect(k,-5.8,2,11.6,0,'#deb778')
  rect(-17,-3.5,13,7,1,line(0,-3,0,3,'#a99884','#fffce9','#bcaa8f'))
  rect(-4,-3.5,4,7,1,'#4ac5dd');g.restore()
 }
 function draw(gm,theta,power,hand,drops,kick=0){
  g=layer.getContext('2d');g.clearRect(-60,-60,1120,620)
  const white=gm.balls.find(b=>!b.n)
  const aiming=white&&!gm.hand&&!gm.shot&&gm.winner===null
  if(aiming){
   const a=Billiards.aim(gm,theta)
   g.save();g.setLineDash([6,7]);path([[white.x,white.y],[a.x,a.y]],null,'#fffff5b8',1.7,false);g.restore()
   disk(a.x,a.y,R,'#f7fff329','#ffffffe0',1.6)
   if(a.target){
    const b=a.target,dx=(b.x-a.x)/(R*2),dy=(b.y-a.y)/(R*2)
    path([[b.x,b.y],[b.x+dx*76,b.y+dy*76]],null,'#ffdc89cd',2,false)
    const deflect=a.dx*dy-a.dy*dx
    path([[a.x,a.y],[a.x+dy*deflect*110,a.y-dx*deflect*110]],null,'#ffffff92',1.6,false)
   }
  }
  for(const b of gm.balls){
   if(gm.hand&&!b.n)continue
   disk(b.x+3,b.y+6,19,spot(b.x+3,b.y+6,19,'#00130dda','#02120cc9','#071a1200'))
  }
  for(const b of gm.balls)if(!gm.hand||b.n)ball(b)
  if(gm.hand&&white){
   const p=hand||white
   disk(p.x,p.y,R+5,null,Billiards.free(gm,p.x,p.y)?'#ffdf97':'#ff8178',2)
   g.save();g.globalAlpha=.72;ball({...white,...p});g.restore()
  }
  for(const d of drops){
   const u=d.age/.19
   ball({...d.b,x:d.b.x+(d.x-d.b.x)*u,y:d.b.y+(d.y-d.b.y)*u},1-u*u)
  }
  if(aiming)cue(white,theta,power-kick)
 }
 return {resize,draw}
}
