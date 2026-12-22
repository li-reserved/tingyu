// A miniature book of two towns. Streets, banks and tram routes all use the
// same map coordinates so the transport follows the bends in the illustration.
function city3(S,id){
 let c=S.b
 const {W,o,R,zones=[]}=S,ink=id==='ink',u=o.size/100*(ink?.69:1),pen=ink?'#574d3d':'#783e30',line=ink?1.65:1
 const stone=ink?'#f5efd3':'#fff2d7',wall=ink?['#fffae8','#f6eed0','#faf3dc','#fffbef','#f4e7ca']:['#ef9771','#f9c249','#77b5aa','#f29c8a','#ffdba1','#eb8050','#b0c8be']
 const tiles=ink?['#b7ac92','#c7bc9e','#b7ac92','#ac8569']:['#b53b2c','#da4132','#ed6741','#476276','#ec5837']
 const leaves=ink?['#839064','#a5b476','#b1b580']:['#68a066','#7bb677','#99c75c','#6caa7c']
 const water=ink?'#b1c894':'#54b5c2',wash=ink?'#dfd3ae':'#f1cc9d',shadow=ink?'#71603d35':'#92533238',road=ink?'#e0d4b5':'#d6be9c'
 const take=a=>a[floor(R()*a.length)],pulse=R()*TAU,span=365*u,row=239*u
 const rX=(i,y)=>span*(i+.57)+21*sin(y*.009+pulse+i)
 const rY=(i,x)=>row*(i+.45)+23*cos(x*.005+pulse+i)
 const river=(i,x)=>450+(o.canals>1?(i?204:-200):0)+88*cos(x*.0052+i+pulse)+27*sin(x*.009+i)
 const safe=(x,y,r)=>S.free(x,y,r)&&zones.every(z=>z.kind==='widget'||hypot(x-z.x,y-z.y)>r+o.radius*.75)
 const smoke=[],flags=[],floors=[],crossings=[],fountains=[],paths=[],clocktowers=[]
 function curve(f,n,vertical=false){
  const p=[];for(let x=-24;x<n+30;x+=9)p.push(vertical?[f(x),x]:[x,f(x)])
  return p
 }
 function roadPaint(p,w){
  for(let [k,col] of [[w+15,wash],[w+12,stone],[w+3,ink?'#b4a789':'#bb9a79'],[w,road]])lines(c,p,col,k)
  c.setLineDash([8,8]);lines(c,p,'#fffce8ae',1.8);c.setLineDash([])
 }
 box(c,stone,0,0,W,900);c.lineJoin='round';c.lineCap='round'
 for(let j=-1;j*row<960;j++){
  let f=x=>rY(j,x)
  roadPaint(curve(f,W),max(15,26*u))
  paths.push({f,v:false,dir:j%2?-1:1,n:W,seed:R(),color:take(tiles)})
 }
 for(let i=0;i<o.canals;i++){
  let pts=curve(x=>river(i,x),W)
  let canalWidth=ink?34:o.canals===1?116:81
  for(let [offset,col] of [[30,wash],[26,stone],[8,pen],[5,ink?'#b89f74':'#da9c68'],[0,water],[-18,ink?'#aac491':'#369eaf']])lines(c,pts,col,canalWidth+offset)
  for(let side of [-1,1]){
   const verge=curve(x=>river(i,x)+side*(canalWidth/2+11),W)
   c.setLineDash([3,5]);lines(c,verge,ink?'#7863399c':'#ac69459c',3);c.setLineDash([])
   lines(c,curve(x=>river(i,x)+side*(canalWidth/2-4),W),side<0?'#123a485c':'#f9ffdb88',5)
  }
  for(let k=0;k<W*.22;k++){
   let x=R()*W,y=river(i,x)+(R()-.5)*canalWidth*.9
   lines(c,[[x,y],[x+R()*11,y]],'#fffad985',1+R())
  }
  for(let k=0;k<W;k+=20){
   let y=river(i,k)
   for(let s of [-1,1]){oval(c,pen,k,y+s*(canalWidth*.5+4),2.1,2.8)}
  }
 }
 for(let i=-1;i*span<W+20;i++){
  let f=y=>rX(i,y)
  roadPaint(curve(f,900,true),30)
  paths.push({f,v:true,dir:i%2?-1:1,n:900,seed:R(),color:take(tiles)})
  for(let j=0;j<o.canals;j++){
   let y=river(j,f(420))
   for(let k=0;k<6;k++)y=river(j,f(y))
   let x=f(y),d=o.canals===1?77:59
   crossings.push([x,y,d,j])
   let p=[]
   for(let h=-d;h<=d;h+=3)p.push([f(y+h),y+h])
   lines(c,p,'#304b523b',54);lines(c,p,pen,44);lines(c,p,ink?'#ccb394':'#bc7757',41);lines(c,p,stone,36);lines(c,p,road,29)
   for(let k of [-1,1])for(let z of [-1,1]){
    let q=f(y+k*d)+z*20
    oval(c,pen,q,y+k*d,5);oval(c,'#ffcb70',q-1,y+k*d-1,3)
   }
  }
 }
 function tree(x,y,r){
  oval(c,shadow,x+r*.45,y+r*.18,r*1.12,r*.53)
  box(c,pen,x-1.6,y-r,3.2,r+2)
  oval(c,ink?'#767652':'#347762',x,y-r*1.45,r,r*1.23)
  oval(c,take(leaves),x-r*.13,y-r*1.62,r*.92,r*1.06)
  for(let j=0;j<6;j++)oval(c,j%2?'#fffed782':'#20473548',x+(R()-.5)*r*1.3,y-(1+R()*1.3)*r,r*.13,r*.17)
  if(ink)path(c,null,'M'+x+' '+(y-2)+'v-'+r*1.65+'m0 '+r*.75+'l'+r*.46+' -5',pen,1.2)
 }
 function block(x,y,w,h,kind){
  place(c,x,y,0,u,()=>{
   let a=w*.5,b=-h,roof=take(tiles),plaster=take(wall)
   const rect=(x,y,w,h,f)=>{box(c,f,x,y,w,h);c.strokeStyle=pen;c.lineWidth=line;c.strokeRect(x,y,w,h)}
   const poly=(ps,col)=>lines(c,[...ps,ps[0]],pen,line,col)
   if(kind===2){
    tree(0,0,11+R()*9);if(R()<.4)tree(14,-11,9);return
   }
   let bell=kind===1
   if(bell){b=-116;a=20;roof=ink?'#9a9b72':'#3c7978';plaster=ink?'#f0d09e':'#edbb65'}
   poly([[a,b],[a+12,b+4],[a+12,4],[a,0]],ink?'#ccbe9a':'#bc7656')
   rect(-a,b,a*2,-b,plaster)
   box(c,'#63311c27',-a,b,w,5)
   if(bell){
    poly([[-a-4,b],[0,b-59],[a+5,b]],roof)
    poly([[0,b-59],[a+13,b+2],[a+5,b]],'#285358')
    lines(c,[[0,b-59],[0,b-73]],pen,2)
    flags.push([x,y+(b-73)*u])
    rect(-a-3,b+2,2*a+6,6,stone)
    oval(c,pen,0,b+28,15);oval(c,'#fff6d4',0,b+28,13)
    for(let i=0;i<12;i++)oval(c,pen,11*sin(PI*i/6),b+28+11*cos(PI*i/6),.9)
    for(let d of [-11,0,11]){oval(c,pen,d,b+59,3,6);box(c,pen,d-3,b+59,6,12)}
    clocktowers.push([x,y])
   }else{
    let steep=R()<.49
    if(steep){
     poly([[-a-3,b],[0,b-28],[a+4,b]],plaster)
     poly([[0,b-28],[11,b-27],[a+16,b+4],[a+4,b]],roof)
     lines(c,[[-a-4,b],[0,b-28],[a+5,b]],pen,3)
     oval(c,pen,0,b-10,4);oval(c,ink?'#f5edd3':'#84c1cf',0,b-10,2)
    }else{
     poly([[-a-3,b],[-a+7,b-25],[a+6,b-25],[a+15,b+4],[a,b]],roof)
     for(let z=-a+9;z<a;z+=5)lines(c,[[z,b-23],[z-6,b-3]],ink?'#594a3b75':'#853a3045',1)
     lines(c,[[-a+7,b-25],[a+6,b-25]],ink?pen:'#ffd392',2.3)
     if(R()<.54){
      rect(a-11,b-32,6,15,plaster);rect(a-12,b-33,8,3,roof)
      smoke.push([x+(a-8)*u,y+(b-33)*u])
     }
     for(let l=0;l<3;l++)lines(c,[[-a+5-2*l,b-18+l*6],[a+8+2*l,b-18+l*6]],'#ffe8bc55',.85)
    }
    for(let j=b+9;j<-28;j+=18)for(let k=-a+7;k<a-5;k+=13){
     box(c,ink?'#554d3c':'#3c5759',k,j,6.5,10)
     box(c,ink?'#87764f':'#8fd5d3',k+1,j+1,4.5,5)
     box(c,stone,k-1,j+10,8.5,1.7)
     box(c,'#fff7da',k+2.8,j+1,.8,8)
     if(j===b+9&&sin(x*.482+k*38)>.32){
      box(c,ink?'#7d7554':'#356854',k-1,j+9,9,2.5)
      for(let q=0;q<4;q++)oval(c,ink?'#a77859':q%2?'#ffd169':'#c24342',k+2*q,j+8+sin(q*8),1.45)
     }
    }
   }
   box(c,pen,-5,-16,10,16);oval(c,pen,0,-16,5)
   if(!bell){
    for(let d of [-1,1]){
     rect(d*13-4,-14,8,10,ink?'#c8b794':'#355b69')
     lines(c,[[d*13-3,-8],[d*13+2,-13]],'#fff9d4a0',1.5)
    }
    oval(c,stone,2,-7,1)
   }
   if(!bell&&R()<.52){
    let cloth=R()<.5?'#da4c3c':'#428977'
    for(let i=0;i<7;i++){
     let X=i*6-21,col=i%2?'#fff4d9':cloth
     box(c,col,X,-22,6,7);oval(c,col,X+3,-15,3)
    }
   }
  })
 }
 // Use separate lanes inside each block. Rooftops are sorted by their ground
 // positions to get the occlusion of a small, tilted architectural model.
 for(let i=-1;i*span<W;i++)for(let j=-1;j*row<930;j++){
  let tower=R()<.33
  for(let lane=0;lane<2;lane++)for(let k=0;k<5;k++){
   let x=rX(i,(j+.94)*row)+(66+57*k)*u, y=rY(j,x)+(lane?207:109)*u
   let h=36+R()*32,w=42+R()*8
   let kind=R()*100>o.density||R()<.11?2:tower&&k===2&&lane===1?1:0
   if(x< -74||y<0||x>W+70||y>1100||abs(x-rX(i+1,y))<49*u||abs(x-rX(i,y))<49*u)continue
   let height=u*(kind===1?184:kind===0?h+29:40)
   if(!safe(x,y-height*.5,max(31*u,height*.52)))continue
   let ok=true
   for(let k=0;k<o.canals;k++)if(abs(y-height*.5-river(k,x))<height*.35+(o.canals===1?63:47))ok=false
   if(!ok)continue
   if(kind!==2)oval(c,shadow,x+8*u,y+5*u,w*.91*u,8*u)
   floors.push([x,y,w,h,kind])
  }
 }
 // Cobbled river walks, with a row of poplars beside the quays.
 for(let i=0;i<o.canals;i++)for(let x=8;x<W;x+=29)for(let d of [-1,1]){
  let y=river(i,x)+d*((o.canals===1?58:40)+32)
  if(!safe(x,y,15)||floors.some(([a,b])=>abs(x-a)<38&&abs(y-b)<42)||paths.some(p=>abs(p.v?p.f(y)-x:p.f(x)-y)<30))continue
  if(sin(x*17+d)>.2)tree(x,y,7+3*cos(x))
  else{
   oval(c,shadow,x+4,y+2,7,2)
   lines(c,[[x,y],[x,y-15]],pen,1.9)
   oval(c,pen,x,y-16,3.3);oval(c,'#fff3ba',x,y-16,2.4)
  }
 }
 floors.sort((a,b)=>a[1]-b[1]).forEach(a=>{
  const [x,y,,,kind]=a,top=(kind===1?195:112)*u
  stageObject(S,x,y,42*u,top,91*u,top+17*u,g=>{
   c=g;block(...a);c=S.b
  },true)
 })
 // Icon footprints are plazas around the activity, not labels over buildings.
 for(let z of zones){
  let {x,y,w,h}=z
  if(z.kind==='widget'){
   let p=new Path2D();p.roundRect(x-w/2-11,y-h/2-11,w+22,h+22,21);path(c,stone,p,wash,4);continue
  }
  let r=max(w*.62,h*.53,o.radius*.75)
  oval(c,wash,x,y,r*1.14,r*1.04)
  oval(c,stone,x,y,r*1.08,r*.98)
  strokeOval(c,ink?'#bdae85':'#e4c495',x,y,r*.96,r*.87,1.6)
  if(S.decor===false)continue
  let edge=y+h*.5+8
  const open=(X,Y,d)=>zones.every(a=>a===z||abs(X-a.x)>a.w*.5+d||abs(Y-a.y)>a.h*.5+d)
  for(let side of [-1,1])if(open(x+side*r*.77,edge,12))tree(x+side*r*.77,edge,12)
  if(!open(x,edge,12))continue
  if(z.kind==='folder'){
   oval(c,pen,x,edge+1,19,8);oval(c,stone,x,edge-1,18,7);oval(c,water,x,edge-1,15,5)
   box(c,pen,x-2,edge-11,4,10);oval(c,pen,x,edge-11,7,3);oval(c,stone,x,edge-12,6,2)
   fountains.push([x,edge])
  }else{
   box(c,pen,x-10,edge-8,20,8)
   for(let i=-2;i<3;i++){oval(c,i%2?'#ea6149':'#fcaf52',x+i*4,edge-10,3)}
  }
 }
 // Measure the route both ahead and behind the vehicle. Discontinuous
 // streets end at the quay. The vertical streets continue over bridges.
 function lane(c,p,t,k,foot){
  const {f,dir,v,n,color}=p,period=n+180
  const d=foot&&k%2?-dir:dir
  const speed=foot?11+k%5:42+18*p.seed
  let u=(p.seed*period+t*speed+period*k*(foot?.382:.5))%period-90
  if(d<0)u=n-u
  const off=foot?20:6
  const x=v?f(u)-d*off:u,y=v?u:f(u)+d*off
  const gap=foot?7:22
  if(!safe(x,y,gap))return
  let alpha=1
  if(!v)for(let i=0;i<o.canals;i++){
   const clear=abs(y-river(i,x))-(o.canals===1?76:59)
   if(clear<gap)return
   alpha=min(alpha,(clear-gap)/18)
  }
  if(foot){
   let step=sin(6*t+k)
   c.save();c.globalAlpha=alpha
   oval(c,shadow,x+2,y+2,5,1.8)
   for(let a of [-1,1])lines(c,[[x,y-4],[x+a*2.2*step,y]],pen,1.5)
   oval(c,ink?'#74604c':['#e05339','#517993','#258275','#e69434','#815170'][k%5],x,y-6,3,4)
   oval(c,'#f6bd8a',x,y-10,2.7);oval(c,pen,x-.6,y-11,2.7,1.55)
   c.restore();return
  }
  let angle=Math.atan((f(u+2)-f(u-2))*.25)
  place(c,x,y,(v?PI/2-angle:angle)+(dir<0?PI:0),.82,()=>{
   c.globalAlpha=alpha
   const tram=k===0&&v,l=tram?23:13
   oval(c,shadow,2,3,l+3,9)
   for(let j of [-l+5,l-5])for(let s of [-1,1])oval(c,pen,j,s*6,3.6,2.1)
   const body=new Path2D();body.roundRect(-l,-6.7,l*2,13.4,4.2)
   path(c,ink?'#bf865d':tram?'#e24c35':color,body,pen,1.1)
   for(let j=-l+3;j<l-5;j+=6)box(c,'#264756',j,-5.8,4.9,11.6)
   box(c,tram?'#fff1cd':'#faf9ec',-l+5,-4,2*l-11,8)
   box(c,'#295362',l-6,-4.8,3,9.6)
   for(let d of [-4,4]){
    oval(c,'#fff4c5',l-1,d,1.7)
    oval(c,'#942c23',-l+1,d,1.3)
   }
   if(tram)for(let x of [-9,0,9])box(c,'#c8b896',x-3,-2,6,4)
  })
 }
 function riverTraffic(c,t,i){
  const width=o.canals===1?58:40
  c.save()
  // Clip waves and wakes to the water. Bridge decks stay above boats.
  const wet=new Path2D()
  for(let x=-10;x<W+12;x+=8)wet.lineTo(x,river(i,x)-width+3)
  for(let x=W+12;x>=-10;x-=8)wet.lineTo(x,river(i,x)+width-3)
  wet.closePath();c.clip(wet)
  const holes=new Path2D();holes.rect(0,0,W,900)
  for(let [a,b,h,j] of crossings)if(i===j){
   const road=paths.find(p=>p.v&&abs(p.f(b)-a)<4)
   if(road){
    holes.moveTo(road.f(b-h)-23,b-h)
    for(let s=-h;s<=h;s+=4)holes.lineTo(road.f(b+s)-23,b+s)
    for(let s=h;s>=-h;s-=4)holes.lineTo(road.f(b+s)+23,b+s)
    holes.closePath()
   }
  }
  c.clip(holes,'evenodd')
  for(let j=0;j<W*.16;j++){
   const x=(j*79.54+8*t)%(W+36)-18,y=river(i,x)+sin(j*4.15)*(width-7)
   if(!safe(x,y,4))continue
   c.globalAlpha=.24+.23*sin(j+t*2.3);oval(c,'#e6fff8',x,y,6+5*sin(j+t),.8)
  }
  c.globalAlpha=1
  for(let k=0;k<5;k++){
   const d=k%2?1:-1,v=23+(k%2)*5,x0=(k*.204*(W+200)+t*v)%(W+200)-100
   const x=d<0?W-x0:x0,y=river(i,x)+d*width*.43
   if(!safe(x,y,19))continue
   const a=Math.atan((river(i,x+1)-river(i,x-1))*.5)+(d<0?PI:0)
   place(c,x,y,a,.84,()=>{
    for(let side of [-1,1])for(let j=0;j<13;j++){
     let q=(j/13+t*.67)%1
     c.globalAlpha=.84*(1-q)
     oval(c,'#f3ffff',-14-70*q,side*(6+13*q+1.3*sin(q*21+t)),4+q*5,1.15)
    }
    c.globalAlpha=1
    oval(c,'#16374455',-2,3,27,9)
    path(c,'#fff9db','M-23 -7Q13 -12 30 0Q14 12 -23 7Z',pen,1.4)
    box(c,ink?'#92634a':'#e2583d',-14,-6,23,12)
    box(c,'#305965',9,-5,6,10)
    for(let j of [-10,-5,0,5])box(c,'#fff4d9',j,-5,1.6,10)
   })
  }
  c.restore()
 }
 S.move=(c,t)=>{
  const now=new Date(),minutes=now.getMinutes(),minute=minutes*PI/30,hour=(now.getHours()+minutes/60)*PI/6
  if(S.progress===1)for(let [x,y] of clocktowers){
   place(c,x,y-88*u,0,u,()=>{
    lines(c,[[7*sin(hour),-7*cos(hour)],[0,0],[9.5*sin(minute),-9.5*cos(minute)]],pen,1.8)
    oval(c,pen,0,0,1.35)
   })
  }
  const motion=t*o.traffic*.01
  if(S.progress===1)for(let [x,y] of flags)place(c,x,y,0,u,()=>{
   let h=3*sin(4*t+x)
   path(c,ink?'#a45430':'#de3423','M0 0Q9 '+h+' 20 '+(h+3)+'L18 '+(h+10)+'Q10 '+(6+h)+' 0 10Z')
  })
  if(S.progress===1)for(let [x,y] of smoke)for(let j=0;j<5;j++){
   const q=(j*.2+t*.24+abs(x)*.045)%1
   c.globalAlpha=.35*(1-q)
   oval(c,'#fff8e6',x+q*(12+7*sin(q*5+t)),y-q*42,2+q*6)
  }
  c.globalAlpha=1
  for(let i=0;i<o.canals;i++)riverTraffic(c,motion,i)
  for(let p of paths){lane(c,p,motion,0,false);lane(c,p,motion,1,false)}
  for(let k=0;k<o.walkers;k++)lane(c,paths[k%paths.length],motion,k,true)
  for(let [x,y] of fountains)for(let d of [-1,1]){
   path(c,null,'M'+x+' '+(y-12)+'q'+d*8+' '+(-9+sin(t*3))+' '+d*12+' 10','#71c6cd',1.8)
   let v=(t*1.24)%1;oval(c,'#fff',x+d*12*v,y-12-29*v*(1-v)+10*v,1.8)
  }
 }
}

// A second city plan. The three boroughs meet along two diagonal boulevards.
// Each has its own building grid, linked courtyards and two-way traffic.
function rooftops(S){
 const {b,W,o,zones}=S,seed=3892+(o.seed||0),R=rng(seed),unit=o.size*.01
 const roofs=['#c93832','#e24e36','#dc452d','#f07345','#c5342e','#ed6652','#b93743','#e6984e','#c34835','#dc5736']
 const paint=['#59ada9','#4186aa','#f4bd37','#ded3b7','#e6929b','#efac40','#f1dfb4','#ee875c','#88bcb2','#cc5d59']
 const roads=[],trees=[],windows=[],districts=[]
 const free=(x,y,r)=>zones.every(z=>zoneDistance(x,y,z)>r+o.radius*.54)
 const plan=(x,f)=>x+f*(W*.025)
 const boundary=(i,y)=>i===0?-50:i===3?W+50:i===1?plan(W*.31,(y-450)/162):plan(W*.69,(450-y)/205)
 box(b,'#f5f1e8',0,0,W,900)
 for(let d=0;d<3;d++){
  const angle=[-.31,0,.235][d]+.06*(R()-.5),cx=(d+.5)*W/3,cy=450
  const cosA=cos(angle),sinA=sin(angle)
  const coord=(x,y)=>[cx+cosA*x-sinA*y,cy+sinA*x+cosA*y]
  const region=(x,y,r=0)=>x>boundary(d,y)+r&&x<boundary(d+1,y)-r
  const clip=new Path2D()
  for(const [i,y,s] of [[d,0,1],[d+1,0,-1],[d+1,900,-1],[d,900,1]])clip.lineTo(boundary(i,y)+8*s,y)
  clip.closePath()
  const sector={clip,cx,cy,angle,lots:[]};districts.push(sector)
  b.save();b.clip(clip);b.translate(cx,cy);b.rotate(angle)
  const span=unit*(d===1?192:159),row=unit*(d===0?157:183)
  const nx=Math.ceil((W*.24+250)/span),ny=Math.ceil((560+W*.09)/row)
  function plot(x,y,w,h){
   // A clearing must not change the colours or dimensions of other blocks.
   const R=rng(seed+round(x*2317+y*137+d*71)),pick=a=>a[floor(R()*a.length)]
   const [X,Y]=coord(x+w/2,y+h/2)
   const tone=pick(paint),color=pick(roofs),height=h*(.28+R()*.4)
   const active=R()*100<o.density
   if(!free(X,Y,max(w,h)*.43)||!region(X,Y,0)||Y>960||Y< -64)return
   if(!active){
    box(b,'#c9ddb5',x,y,w,h)
    trees.push([X,Y,7]);return
   }
   if(S.intro)sector.lots.push([x,y,w,h,S.delay(X,Y),color])
   const top=y+h-height
   box(b,'#a0553926',x+2.4,y+3,w,h)
   box(b,tone,x,y,w,h)
   box(b,'#4a23262d',x,top,w,2.6)
   for(let v=top+5;v<y+h-2;v+=6)for(let u=x+4;u<x+w-2;u+=6){
    box(b,'#fff1cdd9',u,v,2.6,3.3)
    box(b,'#66313249',u,v,2.6,.9)
    if(R()<.013)windows.push([sector,u,v,R()*TAU])
   }
   box(b,color,x,y,w,top-y)
   box(b,'#ffe5aa44',x,y,w,1.2)
   box(b,'#8f292829',x+w*.59,y,w*.41,top-y)
   if(w>26&&R()<.45){
    box(b,'#902e2f69',x+8,y+5,7,6);box(b,'#ffd7ae99',x+6,y+4,6,5)
   }
  }
  for(let i=-nx;i<=nx;i++)for(let j=-ny;j<=ny;j++){
   const x=i*span+9,y=j*row+9,w=span-18,h=row-18
   const [X,Y]=coord(x+w*.5,y+h*.5)
   if(!region(X,Y,-span)||Y< -row||Y>900+row)continue
   const yard=R()<.53
   const inner=w*.23
   if(yard){
    const R=rng(seed+round(X*531+Y*871))
    if(free(X,Y,29))box(b,'#d5e5b7',x+inner,y+h*.32,w-inner*2,h*.36)
    for(let k=0;k<5;k++){
     const [a,m]=coord(x+w*(.34+R()*.29),y+h*(.38+R()*.26))
     if(free(a,m,10)&&region(a,m,12))trees.push([a,m,(6+2*sin(a+m))*unit])
    }
   }
   for(let side of [0,1]){
    let v=side?y+h*.665:y,at=x
    while(at<x+w-.5){
     const len=min(x+w-at,(28+R()*28)*unit)
     const width=x+w-at-len<unit*17?x+w-at:len
     plot(at,v,width-.38,h*.335-.38)
     at+=width
    }
   }
   const n=yard?2:4
   for(let k=0;k<n;k++){
    let l=yard?(k?x+w-inner:x):x+w*k/n
    plot(l,y+h*.335,(yard?inner:w/n)-.38,h*.33-.38)
   }
  }
  for(let i=-nx;i<=nx;i++)roads.push({coord,region,angle,x:i*span,period:ny*row*2,phase:R(),speed:33+R()*25})
  b.restore()
 }
 for(let [x,y,r] of trees){
  oval(b,'#476e5540',x+3,y+3,r)
  oval(b,lin(b,x-r,y-r,x+r,y+r,'#b8d883','#61b595','#388779'),x,y,r)
 }
 S.move=(c,t)=>{
  if(S.progress<1)for(const s of districts){
   c.save();c.clip(s.clip);c.translate(s.cx,s.cy);c.rotate(s.angle)
   for(const [x,y,w,h,lag,color] of s.lots){
    const k=S.rise(lag)
    if(k>=1)continue
    const v=y+h*(1-k)
    box(c,'#f5f1e8',x-.4,y-.4,w+.8,v-y+.6)
    if(k>0)box(c,color,x,v,w,min(h*k*.52,h*.19)*(1-growthEase((k-.78)/.22)))
   }
   c.restore()
  }
  const clock=t*o.traffic*.01
  for(let {coord,region,angle,x,period,phase,speed} of roads)for(let j=0;j<6;j++){
   const dir=j%2?1:-1,y=dir*((phase*period+j*period*.17+clock*speed)%period-period/2)
   let [X,Y]=coord(x-dir*4,y)
   if(Y< -12||Y>912||!region(X,Y,17)||!free(X,Y,7))continue
   place(c,X,Y,angle+(dir<0?PI:0),1,()=>{
    box(c,'#95755052',-1,-6,6.5,15)
    let body=new Path2D();body.roundRect(-3,-7,6,14,2)
    path(c,['#376884','#cf5b3e','#e9b442','#42887e'][j%4],body)
    box(c,'#dbf4f6',-2,2,4,2);box(c,'#fff4df',-2,-5,4,2)
   })
  }
  for(let s of districts){
   c.save();c.clip(s.clip);c.translate(s.cx,s.cy);c.rotate(s.angle)
   if(S.progress===1)for(let [district,x,y,a] of windows)if(district===s){
    c.globalAlpha=max(0,sin(t*.8+a))**6
    glow(c,x+1,y+1,6,'#fffcb2d3')
   }
   c.restore()
  }
 }
}
