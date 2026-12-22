// 拾贝岛 — a hand-built seaside diorama. Static layers are repainted only
// after construction. Water, birds, palms and machinery share one clock.
function islandScene(canvas,w,h,icons=[]){
 const {PI,sin,cos,abs,sqrt,floor,min,max,round,atan2}=Math,T=PI*2
 const W=1600,H=900,X=w/W,Y=h/H
 canvas.width=w;canvas.height=h
 let c,seed=0x232323,level=-1,palms=[],flags=[]
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const pick=arr=>arr[floor(rnd()*arr.length)]
 const layer=(x=w,y=h)=>{let a=document.createElement('canvas');a.width=round(x);a.height=round(y);return a}
 const base=layer(),sea=layer(),rockInk='#385566',ink='#574038',wine='#933f30'
 function init(a){c=a.getContext('2d');c.setTransform(X,0,0,Y,0,0);c.lineCap=c.lineJoin='round'}
 function paint(p,col,line,size=1){
  if(col){c.fillStyle=col;c.fill(p)}
  if(line){c.lineWidth=size;c.strokeStyle=line;c.stroke(p)}
 }
 function path(d,col,line,size){let p=typeof d==='string'?new Path2D(d):d;paint(p,col,line,size);return p}
 function poly(points,col,line,size=1){
  let p=new Path2D()
  for(let i=0;i<points.length;i+=2)p.lineTo(points[i],points[i+1])
  if(col)p.closePath()
  paint(p,col,line,size)
 }
 const segment=(x,y,u,v,col,size=1)=>poly([x,y,u,v],null,col,size)
 function rect(x,y,w,h,col,border,sz,r=0){
  if(!border&&!r){c.fillStyle=col;c.fillRect(x,y,w,h);return}
  let p=new Path2D();p.roundRect(x,y,w,h,r);paint(p,col,border,sz)
 }
 function oval(x,y,rx,ry,col,a=0,line,size=1){
  c.beginPath();c.ellipse(x,y,rx,ry,a,0,T)
  if(col){c.fillStyle=col;c.fill()}
  if(line){c.lineWidth=size;c.strokeStyle=line;c.stroke()}
 }
 function shade(g,pal){pal.forEach((v,i)=>g.addColorStop(i/(pal.length-1),v));return g}
 function grad(x,y,u,v,...pal){return shade(c.createLinearGradient(x,y,u,v),pal)}
 function sun(x,y,r,...pal){return shade(c.createRadialGradient(x,y,0,x,y,r),pal)}
 function glow(x,y,r,col){oval(x,y,r,r,sun(x,y,r,col,col.slice(0,7)+'00'))}
 function at(x,y,s,a,draw){c.save();c.translate(x,y);c.rotate(a);c.scale(s,s);draw();c.restore()}
 // Compensate prop proportions on portrait-ish and ultrawide displays
 // while keeping the beach and all game coordinates in normalized space.
 const sx=max(.8,min(1.06,(Y/X)**.8)),sy=max(.78,min(1.065,(X/Y)**.8))
 function project(x,y,fn){c.save();c.translate(x,y);c.scale(sx,sy);c.translate(-x,-y);fn();c.restore()}
 function offset(x,y,fn){c.save();c.translate(x,y);fn();c.restore()}
 function clip(p,draw){c.save();c.clip(p);draw();c.restore()}
 // Bézier shoreline shared by the beach, reef shelf and breaking waves.
 const sand=new Path2D('M263 432 C251 402 278 389 281 359 Q285 323 340 303 C381 285 365 260 433 247 C520 236 479 197 610 199 C653 205 703 159 779 180 Q827 192 882 175 C941 160 965 202 1030 200 Q1126 197 1178 237 C1197 263 1262 253 1277 326 C1281 360 1337 354 1328 427 C1321 475 1362 506 1294 554 Q1257 560 1237 596 C1192 633 1138 628 1083 679 C1061 704 1010 695 972 713 Q923 733 862 725 C812 725 767 758 698 731 Q645 721 612 723 C537 719 561 692 481 681 Q411 663 387 624 C347 592 335 616 306 548 Q298 507 261 490 Q243 459 263 432Z')
 const lawn=new Path2D('M358 391 Q345 345 401 328 Q424 297 461 287 Q507 235 570 260 Q645 199 738 236 Q834 201 876 232 Q953 216 1024 257 Q1092 227 1132 285 Q1193 284 1198 332 C1215 353 1248 394 1212 431 Q1222 481 1180 486 Q1165 552 1080 558 Q1052 619 963 587 Q917 604 857 591 C793 640 750 589 675 614 Q610 619 579 581 Q518 588 503 569 Q405 559 418 504 Q361 493 376 448 Q345 426 358 391Z')
 const coast=new Path2D();coast.rect(-10,-10,W+20,H+20);coast.addPath(sand)
 const drops=Array.from({length:425},()=>[rnd()*W,rnd()*H,rnd(),rnd()*T])
 const foam=[]
 // Keep the moving wave edge organic even though the shoreline is cached.
 function earth(){
  seed=3031;init(sea)
  rect(0,0,W,H,grad(0,0,1250,873,'#0a6198','#119fc3','#31c8d2','#1484b6','#0f6e9b'))
  for(let i=0;i<85;i++)glow(rnd()*W,rnd()*H,45+225*rnd(),pick(['#39e5e540','#02458b36','#0071a451']))
  // Shallow bands and water depth.
  for(let j=34;j>=0;j--)path(sand,null,j>14?'#2dfce623':'#acfcd63c',14+j*13)
  for(let i=0;i<23;i++){
   let a=rnd()*T,x=800+(572+rnd()*190)*cos(a),y=451+(327+rnd()*132)*sin(a)
   c.save();c.globalAlpha=.76;reef(x,y,.41+.69*rnd());c.restore()
  }
  for(let i=0;i<2010;i++){
   let x=rnd()*W,y=rnd()*H,rx=6+rnd()*43
   path('M'+x+' '+y+'q'+rx*.35+' -6 '+rx+' 0t'+rx*.64+' 0',null,i%4?'#f2fff91e':'#00517814',.6+2*rnd())
  }
  const sky=layer(199,203),u=sky.getContext('2d'),g=u.createImageData(199,203)
  for(let k=0;k<g.data.length;k+=4){
   let v=rnd()>.54?255:0
   g.data[k]=g.data[k+1]=g.data[k+2]=v;g.data[k+3]=rnd()*9
  }
  u.putImageData(g,0,0);rect(0,0,W,H,c.createPattern(sky,'repeat'))
  for(let j=0;j<2;j++){
   let lx=j?1368:142,ly=j?789:220
   at(lx,ly,j?.94:.81,j?-.1:.08,()=>{
    let cay='M-80 1Q-72 -27 -44 -27Q-32 -46 -3 -37Q12 -41 33 -32Q68 -31 78 -9Q89 3 71 16Q59 30 33 30Q19 48 -16 38Q-67 41 -80 10Z'
    for(let i=3;i>0;i--)at(0,5+i*2,1+i*.16,0,()=>path(cay,'#99f6da54','#dcfff6ba',1.5))
    offset(0,5,()=>path(cay,'#ffcf8f','#fffdee',5))
    path(cay,'#fff0b3','#fff9cc',3)
    for(let k=0;k<32;k++)oval(118*rnd()-59,rnd()*42-16,2,.9,'#d2944581')
    for(let i=0;i<6;i++)boulder(82*rnd()-36,-17+rnd()*17,10+rnd()*12)
    for(let i=0;i<6;i++)bush(-37+i*13,-14+rnd()*18,10+rnd()*13)
    palm(-1,-6,.83,j?1:-1,false)
    palm(14,-8,.56,j?-1:1,false)
   })
  }
  // Downsample the same path into a lookup mask to avoid thousands of
  // curve hit tests while resizing a screen or rebuilding a thumbnail.
  const stencil=layer(320,180).getContext('2d')
  stencil.scale(.2,.2);stencil.lineWidth=55;stencil.stroke(sand)
  const pixels=stencil.getImageData(0,0,320,180).data
  for(let i=0;i<2920;i++){
   let x=200+1202*rnd(),y=115+rnd()*684
   if(pixels[(floor(y/5)*320+floor(x/5))*4+3])foam.push([x,y,rnd(),rnd()*T])
  }
 }
 // A separate foreground pass keeps swimming fish underneath item islets.
 function shoals(){
  let saved=seed
  for(let icon of icons){
   let [x,y,r,kind=1,u,v]=icon;x*=W;y*=H
   if(c.isPointInPath(sand,x*X,y*Y))continue
   let rw=kind>=2?max(55,u*W*.52||65):min(98,max(31,r*980))
   let rh=kind>=2?max(42,v*H*.5||51):rw*.76
   if(kind>=2){
    rect(x-rw-14,y-rh-12,rw*2+28,rh*2+26,'#8dfce294','#e8fffb99',2,39)
    rect(x-rw,y-rh,rw*2,rh*2,grad(x,y-rh,x,y+rh,'#ffffda','#fbe7ac','#e8c389'),'#f9fee7',5,29)
   }else{
    oval(x,y+8,rw*1.37,rh*1.32,'#85efd851',0,'#d8fff163',2)
    oval(x,y+3,rw*1.13,rh*1.14,'#e8fff4ad')
    oval(x,y,rw,rh,grad(x,y-rh,x,y+rh,'#fff7cb','#fbd9a0','#ebb57d'))
   }
   for(let j=0;j<20;j++)oval(x+(rnd()-.5)*rw*1.61,y+(rnd()-.5)*rh*1.05,1.2+rnd()*1.6,1.1,'#af80423a')
   bush(x-rw*.82,y-rh*.33,min(19,rw*.29),kind===1)
   boulder(x+rw*.79,y+rh*.51,min(8,rw*.15))
  }
  seed=saved
 }
 function reef(x,y,s){
  at(x,y,s,rnd()*T,()=>{
   glow(0,0,156,'#0053886f')
   for(let k=0;k<33;k++){
    let a=rnd()*T,r=sqrt(rnd()),X=115*r*cos(a),Y=57*r*sin(a),z=8+rnd()*17
    oval(X+3,Y+6,z,z*.77,'#024e6c38')
    oval(X,Y,z,z*.78,pick(['#06797993','#085a757d','#009d9399','#1c87a488','#3e967ba4']),a)
    for(let j=0;j<6;j++)oval(X+cos(j)*z*.57,Y+sin(j)*z*.53,z*.49,z*.37,j%3?'#8ed99740':'#00acac5c',j)
    if(k%8===0){
     let color=k%3?'#ff937a96':'#ffdf91b0'
     for(let j=-2;j<=2;j++){
      let u=X+j*6,v=Y-14-4*cos(j*1.6)
      path('M'+X+' '+Y+'Q'+u+' '+(Y-5)+' '+u+' '+v,null,color,3.4)
      segment(u,v+5,u+4,v-3,color,2.8);oval(u,v,2,2,color)
     }
    }
   }
  })
 }
 function boulder(x,y,s){
  at(x,y,s/27,0,()=>{
   oval(3,4,32,11,'#27414042')
   path('M-27 3L-27 -13L-16 -29L9 -31L25 -15L29 3L8 9L-9 9Z','#6d7772','#515e5f',1.3)
   path('M-23 -13L-15 -28L9 -30L21 -18L2 -13Z','#c8c5a6')
   path('M-25 3L-26 -13L1 -13L-8 8Z','#9b9e86')
   path('M-18 -26L-15 -29L7 -30L-9 -25Z','#e8e2bd')
   path('M7 8L22 -17L29 3Z','#4e6163')
  })
 }
 function flower(x,y,s,col){
  for(let i=0;i<5;i++)oval(x+cos(i*T/5)*s*.8,y+sin(i*T/5)*s*.8,s*.76,s*.67,col,i)
  oval(x,y,s*.53,s*.53,'#f18a38')
 }
 function bush(x,y,s,bloom=false){
  let hue=pick([['#1f7253','#40a15c','#96c946'],['#0d6256','#228f67','#63bc62'],['#397a40','#77b135','#b8de51']])
  oval(x+s*.25,y+s*.09,s*1.31,s*.47,'#22534147')
  for(let i=0;i<9;i++){
   let a=i*PI/8,d=s*(.83+rnd()*.15)
   oval(x+cos(a)*d*.72,y-sin(a)*d*.58-s*.27,d*.47,d*.53,hue[0])
  }
  oval(x,y-s*.5,s,s*.78,hue[1])
  for(let j=0;j<23;j++){
   let a=j*2.4,l=sqrt(rnd()),dx=s*l*cos(a),dy=s*l*sin(a)*.73
   oval(x+dx,y-s*.68+dy,s*(.14+rnd()*.18),s*.18,dy<0?hue[2]:j%3?hue[1]:hue[0],a)
  }
  for(let i=0;i<7;i++)oval(x+(rnd()-.5)*s*1.36,y-s*(.95+rnd()*.4),s*.13,s*.065,'#e6ed7b9e',rnd()-.5)
  if(bloom)for(let j=0;j<4;j++)flower(x+(rnd()-.5)*s*1.4,y-s*(.43+rnd()*.76),min(4,s*.12),pick(['#fff5e5','#ff8875','#ffe551']))
 }
 function frond(x,y,a,s,col,light){
  at(x,y,s,a,()=>{
   path('M0 0 Q45 -55 108 2 L94 -2 L81 -9 L85 2 L66 -11 L68 -3 L53 -13 L54 -6 L36 -13 L36 -7 L25 -11Z',col,'#196849',.9)
   path('M0 0 Q45 -55 108 2 Q50 -28 0 0',light)
   path('M1 0Q44 -33 98 -3',null,'#28513f95',1.6)
  })
 }
 function palm(x,y,s,side,animate=true){
  project(x,y,()=>at(x,y,s,0,()=>{
   c.scale(side,1)
   oval(9,2,29,12,'#87682f52')
   path('M-10 2Q-5 -72 35 -118L47 -114Q11 -65 9 2Z','#875236','#644a32',2)
   path('M-8 1Q-5 -70 36 -116L41 -115Q4 -66 0 0Z','#cd8b4c')
   for(let i=1;i<10;i++)at(i*i*.42,-11*i,1,.045*i,()=>path('M-8 -2Q0 3 8 -2',null,'#6c472e',1.75))
  }))
  const leaf=(g,angle)=>project(x,y,()=>{
   at(x+side*40*s,y-117*s,s,angle,()=>{
    c.scale(side,1)
    const pal=[['#15794e','#4aae44'],['#318d3f','#78bf37'],['#187453','#46a942'],['#41912e','#a3d341']]
    for(let [v,a,z,k] of [[1,.64,.87,0],[-1,.66,.79,0],[-1,-.43,.74,1],[1,-.34,.84,1],[-1,.04,.94,2],[1,.14,.98,2],[-1,.42,.75,3],[1,.48,.66,3]]){
     c.save();c.scale(v,1);frond(0,0,a,z,...pal[k]);c.restore()
    }
    for(let j=0;j<3;j++)oval(j*9-8,j%2*7+3,6,8,j%2?'#be7438':'#9b512d',.4,'#713d27',1.3)
   })
  })
  if(animate)palms.push(leaf);else leaf(c,0)
 }
 function shrubLine(x,y,n,height,radius){
  for(let i=0;i<n;i++)bush(x+i*radius*1.03,y+rnd()*height,radius*(.72+rnd()*.55),i%4===1)
 }
 function sandAndGrass(){
  offset(0,11,()=>path(sand,'#dca46c','#fff7d8',8))
  offset(0,5,()=>path(sand,'#efc27f','#f7e4b0',3))
  path(sand,grad(0,190,0,724,'#ffedb3','#fff2c0','#fff1bf','#ffdfa0'),'#fffbd7',5)
  clip(sand,()=>{
   path(sand,null,'#e8ab6050',26)
   for(let i=0;i<5500;i++){
    let x=244+rnd()*1092,y=169+580*rnd()
    oval(x,y,.7+rnd()**2*3.4,.4+rnd()*1.23,i%3?'#aa6c3529':'#fffdee99',-.2)
   }
   for(let i=0;i<62;i++){
    let x=281+990*rnd(),y=216+475*rnd()
    for(let j=0;j<6;j++)oval(x+rnd()*30,y+rnd()*15,.76+rnd()*2.5,.6+rnd(),j%2?'#d59752a1':'#ffffffd1')
   }
  })
  offset(7,13,()=>path(lawn,'#c88342','#e7b15e',13))
  offset(3,7,()=>path(lawn,'#738e34','#9da345',4))
  path(lawn,grad(670,234,820,617,'#70b949','#a6d341','#c0dc55','#a5ca47'),'#d4e775',4)
  clip(lawn,()=>{
   for(let i=0;i<176;i++)glow(366+rnd()*866,218+rnd()*389,38+rnd()*75,pick(['#ffe67553','#458f391f','#80d25867']))
   for(let i=0;i<1560;i++){
    let x=351+rnd()*876,y=203+rnd()*419
    oval(x,y,rnd()*6+.8,rnd()*2+.3,i%2?'#3d8b342f':'#eaff9e71',-.26)
    if(i%7===0)path('M'+x+' '+y+'l-6 -5l8 4l2 -7l1 6l7 -3l-5 6Z','#418b364d')
   }
   for(let i=0;i<29;i++){
    let x=400+756*rnd(),y=287+rnd()*309
    for(let j=0;j<7;j++)flower(x+rnd()*47,y+rnd()*22,1.5+rnd()*2,pick(['#ffffe4','#fff0ad','#fffdd3','#fc9172']))
   }
  })
 }
 function trail(d,width){
  path(d,null,'#8ea64085',width+7)
  path(d,null,'#d4b16a',width+3)
  path(d,null,'#f7de97',width)
  c.save();c.setLineDash([.5,12,3,14])
  path(d,null,'#c3965d7a',2);c.restore()
 }
 // The little harbor is projected with a receding deck and mooring posts.
 function pier(){
  const pt=(u,v)=>[871+v*158+u*(1+.29*v),638+v*184-u*.19]
  function slab(x,y,u,v,col,line,sz){
   poly([...pt(x,y),...pt(u,y),...pt(u,v),...pt(x,v)],col,line,sz)
  }
  offset(15,12,()=>slab(-37,.33,40,1.09,'#1c6e6a87'))
  offset(0,8,()=>slab(-34,0,34,1.04,'#734f34',ink,2))
  for(let k of [-1,1])for(let i=0;i<=4;i++){
   const [x,y]=pt(33*k,i*.25)
   rect(x-5,y-4,10,28,'#795737',ink,2)
   oval(x,y+22,14,5,null,0,'#fffdebb0',1.9)
  }
  for(let j=0;j<16;j++){
   let y=j/16,w=33+rnd()*4
   slab(-w,y,w,y+.061,pick(['#d29752','#ecad63','#db924a','#d99a59']),'#855533',1.45)
   segment(...pt(-w+1,y+.006),...pt(w-1,y+.006),'#fff49eaf',1.6)
   segment(...pt(-26,y+.029),...pt(4+rnd()*22,y+.029),'#9a532e73',1.2)
   for(let k of [-1,1])oval(...pt(k*(w-8),y+.03),1.3,1.3,ink)
  }
  for(let side of [-1,1])for(let j=0;j<=4;j++){
   const [x,y]=pt(side*34,j/4)
   if(j&&!(j===4&&side===1)){
    let [u,v]=pt(side*34,(j-1)/4)
    path('M'+u+' '+(v-13)+'Q'+((u+x)*.5)+' '+(y+2)+' '+x+' '+(y-13),null,'#75462a',3)
   }
   rect(x-5,y-25,11,28,'#75472c',ink,1.4)
   rect(x-4,y-23,5,24,'#c78746')
   oval(x+.4,y-25,5.8,3.3,'#f2c973',0,ink,1.3)
   for(let k=0;k<2;k++)segment(x-5,y-13-k*3,x+6,y-13-k*3,'#e8c480',2)
  }
  let [x,y]=pt(-32,.76)
  lifeRing(x-5,y-9,11)
 }
 function lifeRing(x,y,r){
  oval(x,y,r,r,null,0,'#9a3d25',r*.55)
  oval(x,y,r,r,null,0,'#f0502e',r*.46)
  for(let i=0;i<4;i++){
   c.beginPath();c.arc(x,y,r,PI*i*.5-.25,PI*i*.5+.25);c.strokeStyle='#fffbe8';c.lineWidth=r*.48;c.stroke()
  }
 }
 function dinghy(cycle){
  let x=1122+sin(cycle*.47)*7,y=743+sin(cycle*1.19)*3
  path('M980 747Q1041 779 '+x+' '+y,null,'#77563e',2)
  for(let i=0;i<4;i++)oval(x,y+8,74+i*7,28+i*3,null,-.33,'#e6fffc65',1.7)
  at(x,y,.96,-.35+sin(cycle*.72)*.05,()=>{
   const hull='M-58 -18Q-74 0 -58 18 Q3 33 67 0 Q20 -33 -58 -18Z'
   offset(5,14,()=>path(hull,'#0b5d7966'))
   offset(0,9,()=>path(hull,'#b34530','#60372b',2))
   offset(0,5,()=>path(hull,'#e6562f','#f7aa5b',1.8))
   path(hull,'#f7cb86','#fffbdf',5)
   at(0,0,.87,0,()=>path(hull,'#855339','#612e22',2))
   for(let i=0;i<5;i++)segment(-48,-10+5*i,30-abs(2-i)*7,-10+5*i,'#c78953',3.8)
   for(let x of [-32,-3,24])poly([x-4,-16,x+5,-16,x+5,16,x-4,16],'#ffe7a8','#69422f',1.4)
   for(let j of [-1,1]){segment(-20,j*6,26,-j*17,'#483633',4);segment(-20,j*6,26,-j*17,'#efc884',2.5)}
   oval(53,-.8,3,3,'#fbf1d8')
  })
 }
 function banner(x,y,s,color,reverse=false){
  flags.push({x,y,s,color,dir:reverse?-1:1,mat:c.getTransform()})
  segment(x,y-3,x,y+37*s,'#584039',3*s)
  oval(x,y-4,3*s,3*s,'#ffdc87',0,ink,1.2)
 }
 function pennants(x1,y1,x2,y2,n,sag){
  let atPoint=t=>[x1+(x2-x1)*t,y1+(y2-y1)*t+sin(t*PI)*sag]
  const tints=['#f65235','#ffe677','#46b3c0','#fffed4']
  let chain=[]
  for(let i=0;i<=n;i++)chain.push(...atPoint(i/n))
  poly(chain,null,'#593e2c',1.7)
  for(let i=0;i<n;i++){
   let a=atPoint((i+.05)/n),b=atPoint((i+.86)/n)
   poly([...a,...b,(a[0]+b[0])*.5,(a[1]+b[1])*.5+12],tints[i%4],'#89503477',1)
  }
 }
 function tent(){
  at(524,526,1,0,()=>{
   oval(3,1,120,34,'#53793059')
   path('M-116 6L-21 26L121 13L70 -31L-58 -48Z','#6050264e')
   for(let x of [-116,103]){segment(x,6,x,19,ink,5);segment(x,7,-18,-112,ink,1.5)}
   poly([-124,-13,-72,-116,-13,-111,48,19,-48,13],'#dd622d',wine,3)
   poly([-125,-11,-73,-113,-18,-111,20,2,-43,7],'#ed8432')
   poly([-128,-8,-72,-116,-14,-110,-70,-106,-121,-3],'#ffdb76')
   for(let j=0;j<2;j++){
    let u=j*23
    segment(-56+u,-105,-105+u,-7,'#b24c2d',2)
    segment(-53+u,-105,-102+u,-7,'#ffb64a',2)
   }
   poly([-24,-119,88,14,-74,17],'#ffd574',wine,3.5)
   path('M-20 -98L44 13L-54 14Z','#452e2d')
   path('M-21 -94Q-8 -43 4 12H44Z','#925339')
   path('M-21 -105Q-29 -56 -63 10L-38 20Q-57 10 -21 -105Z','#fff0aa',wine,1.5)
   path('M-21 -103Q-3 -29 24 16L43 16L32 -17Z','#ffbc52',wine,1.5)
   for(let i of [-1,1])segment(-20-7*i,-124,5+80*i,20,'#9d5a2d',5)
   segment(-26,-123,85,20,'#ffda8d',2)
   oval(-26,-56,6,8,'#ffca59')
   glow(-26,-56,34,'#ffad4987')
   pennants(-69,-116,-15,-110,5,13)
   segment(94,-81,94,13,ink,4)
   pennants(-22,-118,94,-80,8,26)
   banner(94,-99,.73,'#e84d33')
   // Weathered folding stool and blanket.
   poly([-79,19,-10,21,10,37,-63,36],'#d85037','#a45d31',1)
   for(let j of [0,5,46,51])segment(-72+j,20,-57+j,35,'#ffecc3',2)
  })
  // A small ring of stones surrounds the campfire.
  oval(645,537,34,13,'#75492e55')
  for(let i=0;i<10;i++)boulder(643+24*cos(i*.628),534+9*sin(i*.628),5.4+rnd()*2.8)
  for(let j of [-1,1])segment(628,533-j*5,658,533+j*5,'#77412a',6)
 }
 function fire(t){
  at(644,534,1,0,()=>{
   glow(0,-10,51+4*cos(t*7),'#ffb120aa')
   for(let j=0;j<4;j++){
    at((j-1.5)*5,0,1.1-.13*j,.15*sin(t*7+j),()=>{
     path('M0 0Q-10 -6 -4 -18L-1 -13Q5 -20 -2 -36Q18 -14 8 -5Q5 1 0 0',j===0?'#ec5532':j===1?'#ff772d':'#ffc431')
    })
   }
   oval(2,-6,6,7,'#fff47b')
   for(let j=0;j<6;j++){let u=(t*.64+j*.34)%1;c.globalAlpha=1-u;oval(6*sin(j+u*6)+u*8,-23-u*43,1.5,1.9,'#fff492')}
  })
 }
 function windowPane(x,y,w,h,arched=false){
  let r=arched?w*.47:1
  if(arched)oval(x,y,r,r,'#274955',0,'#fff9d5',4)
  rect(x-w*.5,y,w,h,grad(x,y,x+w*.16,y+h,'#244858','#407078','#87c6c0'),'#6d4736',2,1)
  poly([x-w*.5+1,y+1,x+w*.3,y+1,x-w*.5+1,y+h*.61],'#74b4c0a8')
  rect(x-w*.5-2,y+h,w+4,3,'#fdfbd3')
  segment(x,y-r,x,y+h,'#fff8cb',2)
  segment(x-w*.5,y+h*.43,x+w*.5,y+h*.43,'#fff9ca',2)
 }
 function picket(x,y){
  for(let i of [0,10])segment(x,y-16+i,x+72,y-19+i,'#fbe7b9',4)
  for(let j=0;j<6;j++){
   let X=x+j*14,Y=y-j*.5
   poly([X-4,Y,X-4,Y-23,X,Y-30,X+4,Y-23,X+4,Y],'#fffacd','#b28652',1.2)
  }
 }
 function cottage(){
  // Whitewashed island house. Broad tiled eaves and a shaded sandy porch.
  oval(801,488,167,37,'#47712d66')
  picket(865,449);picket(611,454)
  at(780,468,1,0,()=>{
   poly([-131,-12,-51,44,166,20,97,-40],'#4b562654')
   poly([-112,-94,4,-94,4,19,-112,8],'#db9d6f',ink,3)
   for(let i=0;i<10;i++)segment(-110,3-10*i,-1,12-10*i,'#b16a43',1)
   poly([-19,-88,49,-158,116,-87,116,8,-19,21],'#fff1c6',ink,3)
   for(let i=0;i<9;i++)segment(-16,13-10*i,114,1-10*i,'#d49a63a6',1)
   path('M-14 -87L54 -150L117 -81V-71L56 -125L-14 -60Z','#b570443f')
   // chimney
   poly([-69,-143,-67,-198,-48,-200,-48,-141],'#e5794d',ink,2)
   poly([-48,-200,-38,-193,-38,-143,-48,-144],'#ac4737',ink,2)
   rect(-73,-205,37,12,'#934636',ink,2,2)
   for(let i=0;i<3;i++)rect(-67+(i%2)*7,-189+i*8,10,3,'#ffae6e')
   // Surface follows the roof pitch in rows of rounded ceramic tiles.
   let roof=path('M-139 -92L-73 -178L48 -168L-20 -72Z',grad(-35,-179,-62,-72,'#ff9054','#df5530','#af3429'),ink,3)
   clip(roof,()=>{
    for(let j=0;j<10;j++)for(let i=0;i<13;i++){
     let X=-107+i*13-j*7+(j%2)*6,Y=-181+j*10+1.82*i
     poly([X,Y,X+13,Y+1.8,X+7,Y+12,X-6,Y+10],pick(['#ee522f','#df4726','#ff7740','#f25e30']),wine,1.4)
     segment(X+1,Y+1,X-4,Y+9,'#ffb762ad',1.9)
    }
   })
   path('M-140 -93L-20 -75L48 -169L128 -85L116 -80L49 -150L-13 -63L-136 -82Z','#843729',ink,2)
   path('M-133 -90L-18 -73L48 -165L128 -84',null,'#ffdf99',4.5)
   segment(-75,-179,46,-169,'#ff9e55',7)
   segment(48,-168,128,-86,'#d64828',9)
   // Gable ventilator and shutters.
   oval(49,-94,16,16,'#508493',0,'#c77746',4)
   for(let i of [0,1])segment(37+i*12,-94-i*12,61-i*12,-94+i*12,'#ffe9b2',2.2)
   for(let x of [-88,-47]){
    rect(x-15,-56,30,43,'#77523c',ink,1.2,2)
    windowPane(x,-53,20,31)
    rect(x-17,-17,34,8,'#954535',ink,1)
    for(let j=0;j<7;j++)flower(x+4*j-12,-20-rnd()*6,2.8,j%2?'#ff8558':'#fff5b7')
   }
   for(let x of [6,94]){
    for(let k of [-1,1])rect(x+16*k-4,-44,9,34,'#4f9a99',ink,1.25)
    windowPane(x,-44,21,33)
   }
   rect(31,-39,37,54,'#29474d',ink,2)
   oval(49.5,-39,18.5,17,'#29474d',0,ink,2)
   for(let x=0;x<6;x++)rect(34+x*5.2,-38,4.6,52,'#3d8589')
   windowPane(49,-38,21,17)
   oval(60,-7,2.6,2.6,'#f9cf5d',0,ink,1)
   poly([25,12,75,9,83,16,26,21],'#ffc57b',ink,1.4)
   poly([20,21,80,16,91,24,20,30],'#d9ab72',ink,1.5)
   for(let i of [-1,1]){segment(49+30*i,-54,49+30*i,16,ink,6);segment(48+30*i,-54,48+30*i,16,'#fbecc3',3)}
   poly([22,-63,76,-65,95,-49,11,-46],'#4f9e98',ink,2)
   for(let j=0;j<5;j++)segment(25+j*12,-61,17+j*17,-48,'#77b5a1',4)
   segment(10,-45,96,-49,'#fff0af',3)
  })
  shrubLine(644,475,5,12,22);shrubLine(890,480,4,8,19)
  for(let i=0;i<12;i++)flower(637+i*10,478-rnd()*17,3.3,i%2?'#fff9e9':'#f26d65')
 }
 function smoke(t){
  for(let i=0;i<10;i++){
   const u=(t*.138+i*.1)%1
   c.globalAlpha=.74*(1-u)
   oval(725+108*u*u+5*sin(u*9),258-u*113,5+u*24,5+u*18,'#fffef3')
  }c.globalAlpha=1
 }
 function windmill(){
  oval(556,367,97,26,'#1c533751')
  at(555,364,1,0,()=>{
   path('M-56 -5L-37 -129L36 -129L57 -5Q6 17 -56 -5',grad(-59,-55,48,-56,'#e5aa6d','#fff7d0','#ffefb3','#cf9056'),ink,2.5)
   path('M-42 -116Q1 -105 42 -116L40 -100Q-2 -90 -40 -100Z','#c08156')
   path('M-51 -24 Q0 -11 51 -24L56 -6Q0 16 -56 -6Z','#cc5732',ink,1.5)
   rect(-13,-33,28,37,'#865337',ink,2,4)
   for(let i=0;i<4;i++)segment(-9+i*6,-26,-9+i*6,0,'#c88c57',1.5)
   windowPane(0,-76,17,21,true)
   path('M-49 -119 Q-48 -149 0 -174 Q44 -151 49 -119 Q15 -102 -49 -119Z',grad(-44,-154,40,-120,'#ff9f46','#e3522e','#ac3025'),wine,3)
   path('M-46 -120 Q0 -107 47 -120',null,'#ffdda2',3)
   lifeRing(-35,-35,8)
  })
  shrubLine(476,369,3,8,20)
  shrubLine(607,367,3,7,16)
 }
 function rotor(t){
  at(555,235,1,.33+t*.46,()=>{
   for(let i=0;i<4;i++){
    c.rotate(T*.25)
    poly([-4,-30,-6,-123,25,-118,15,-33],'#fff8d8',ink,2)
    poly([-5,-121,25,-117,23,-99,-5,-101],'#e96338')
    for(let j=0;j<7;j++)segment(-2,-40-12*j,16+j*1.38,-37-12*j,'#bc8b61',1.5)
    segment(1,0,-5,-124,ink,6)
    segment(0,-7,-6,-122,'#be8852',2.6)
   }
   oval(0,0,13,13,'#9e5731',0,ink,2.2)
   oval(-2,-2,8,8,'#ffdb90')
   oval(0,0,4,4,'#4e443d')
  })
 }
 function lighthouse(){
  // Granite headland with a broad striped beacon.
  for(let i=0;i<14;i++)boulder(964+18*i,393+18*sin(i*.66),22+42*rnd())
  oval(1088,398,81,17,'#2b474054')
  at(1088,395,1,0,()=>{
   const stone=path('M-52 0L-30 -205L31 -205L53 0Q5 18 -52 0',grad(-51,-100,45,-100,'#edbf89','#fff7d9','#fffae7','#d3d8ce','#879da1'),ink,2.6)
   clip(stone,()=>{
    for(let y of [-52,-145,-226]){
     let ring=new Path2D()
     ring.moveTo(-60,y);ring.quadraticCurveTo(0,y+20,60,y)
     ring.lineTo(60,y+39);ring.quadraticCurveTo(0,y+62,-60,y+39);ring.closePath()
     path(ring,grad(-48,y,43,y,'#c63f2a','#ff7544','#f04431','#ae3631','#833638'))
    }
   })
   path('M-57 -3Q0 16 57 -3L59 7Q0 27 -59 7Z','#605e55','#3c4543',2)
   rect(-15,-29,29,37,'#334451','#754537',2)
   oval(-.5,-29,14.5,11,'#334451')
   for(let i=0;i<6;i++)segment(-11+4*i,-27,-11+4*i,6,'#516871',2)
   oval(8,-8,2,2,'#f3b44b')
   windowPane(-8,-82,13,17,true)
   windowPane(9,-161,13,17,true)
   path('M-46 -207Q0 -193 46 -207L38 -191Q0 -176 -38 -191Z','#334455',ink,2)
   oval(0,-206,48,10,'#4e5c60',0,ink,2)
   rect(-24,-251,48,48,grad(-24,-251,19,-207,'#497888','#ffec97','#ffae3f'),'#334455',4)
   for(let j of [-1,1])segment(j*13,-250,j*13,-204,'#37475a',4)
   path('M-47 -225Q0 -210 47 -225 M-47 -216Q0 -201 47 -216',null,'#35404b',2)
   for(let j=-4;j<=4;j++)segment(j*11,-217-j*j*.45,j*11,-200-j*j*.45,'#2f4051',2.1)
   path('M-33 -252Q-23 -271 0 -278Q20 -273 33 -252Q0 -242 -33 -252Z',grad(-25,-270,29,-253,'#ff9550','#fc5734','#922b2d'),ink,2.5)
   oval(0,-277,5,5,'#fcbd5b',0,ink,1.6)
  })
  banner(1088,87,.81,'#f9653c')
  shrubLine(1147,420,3,8,17)
  shrubLine(966,411,4,12,16)
 }
 const pools=[]
 function spring(x,y,s){
  pools.length=0;pools.push([x,y,s])
  at(x,y,s,0,()=>{
   for(let i=0;i<12;i++)boulder(-110+21*i,-42+rnd()*33,23+rnd()*42)
   for(let i=0;i<6;i++)boulder(-91+31*i,-87+rnd()*31,41+rnd()*33)
   path('M-56 -122L48 -117L57 -27L-68 -25Z','#45636a')
   path('M-45 -110Q-40 -57 -70 -2L58 -3Q33 -43 44 -111Z',grad(0,-110,0,-1,'#7ff7ec','#45c6d9','#b7ffff'))
   oval(0,-111,45,6,'#adfff3')
   for(let j=0;j<2;j++){
    const a=j===0?1:-1
    boulder(65*a,-47,33)
    boulder(97*a,-14,34)
    boulder(42*a,-109,20)
    bush(66*a,-92,30)
    bush(114*a,-29,36,true)
    bush(88*a,-19,24)
   }
   for(let i=0;i<24;i++){
    let a=i*T/24
    boulder(143*cos(a),24+56*sin(a),8+15*rnd())
   }
   path('M-43 -107Q-37 -54 -64 -1L54 1Q37 -45 40 -108Z',grad(-53,-21,51,-37,'#57bdbf','#bdfcf9','#52c8e5','#70e6f1','#3da6bc'))
   let pool=path('M-129 19Q-109 -17 -44 -20Q17 -30 97 -7Q146 7 131 42Q80 86 -9 71Q-134 68 -129 19Z',grad(0,-30,0,78,'#0b8d9f','#10becc','#6bedd8'),'#ffebac',7)
   path(pool,null,'#edfff4',2)
   for(let i=0;i<17;i++)oval(-58+i*7,4+11*rnd(),7+9*rnd(),6+6*rnd(),'#ecffff')
   for(let i=0;i<6;i++){
    const x=-94+rnd()*190,y=30+rnd()*19
    oval(x,y,6+4*rnd(),4,'#409f60')
    if(i%2)flower(x+3,y-3,2.4,'#ffc1bb')
   }
   for(let k=0;k<5;k++)bush(-130+rnd()*55,41+rnd()*27,13+rnd()*12,true)
   for(let k=0;k<6;k++)bush(67+rnd()*69,46+rnd()*18,12+rnd()*15,true)
  })
 }
 function cascades(t){
  for(let [x,y,s] of pools)at(x,y,s,0,()=>{
   // Surface sheets draw a continuous fall behind the moving highlights.
   path('M-38 -102 Q-36 -73 -45 -39 Q-51 -12 -57 3 L55 5 Q37 -21 36 -108Z',grad(-45,-50,52,-50,'#4bc6df','#aeffff','#60e8ee','#d4ffff','#50b6da'))
   for(let k=0;k<27;k++){
    let u=((k*.61+t*(.6+k%3*.13))%1)**1.8
    let X=k*2.83-37,Y=-107+u*92
    segment(X*(1+u*u*.31),Y,X*(1+u*u*.32)+X*.092,Y+11+u*9,k%3?'#e4ffffcc':'#effffed1',1.5+k%4)
   }
   for(let j=0;j<39;j++){
    let u=(t*1.42+j*.327)%1
    oval(-62+j*3.2+5*sin(j+u*3),10-sin(u*PI)*(13+j%8),1.5+j%4,2+j%4,'#ffffffad')
   }
   for(let j of [0,.35,.7]){
    let v=(t*.52+j)%1
    c.globalAlpha=1-v
    oval(0,16,48+49*v,5+25*v,null,0,'#fff',1.8)
   }
  })
 }
 function pathToPier(){
  const steps=[[864,634,38],[859,627,35],[853,620,31],[845,613,34],[837,606,30]]
  for(let [x,y,r] of steps){
   oval(x,y+3,r,7,'#a76c44')
   oval(x,y,r,7,'#edd4a0',0,'#805d4582',1.1)
   segment(x-r*.6,y-4,x+r*.35,y-4,'#fff8cb',2)
  }
 }
 function compose(l){
  level=l;seed=442213;flags=[];palms=[]
  init(base);c.clearRect(0,0,W,H)
  shoals()
  sandAndGrass()
  // Trails and footprints develop as the village grows.
  if(l>=1)trail('M836 604Q824 565 855 535Q881 508 847 465',28)
  if(l>=2)trail('M838 566 Q764 593 673 560 Q573 532 503 538',19)
  if(l>=4)trail('M707 571 Q567 482 573 356',20)
  if(l>=5)trail('M872 513 Q1012 437 1095 402',20)
  if(l>=1)pathToPier()
  // A distant grove crowns the back of the island.
  seed=8374
  for(let j=0;j<55;j++){
   let x=417+rnd()*743,y=238+((x-789)/392)**2*77+rnd()*33
   bush(x,y,24+31*rnd(),rnd()>.84)
  }
  for(let j=0;j<21;j++){
   let x=407+rnd()*750,y=249+((x-789)/380)**2*88+rnd()*29
   palm(x,y,.5+rnd()*.72,j%2?-1:1,false)
  }
  for(let j=0;j<31;j++){
   let x=415+rnd()*756,y=283+((x-789)/391)**2*61+rnd()*35
   bush(x,y,22+20*rnd(),rnd()>.68)
  }
  for(let j=0;j<12;j++)boulder(481+rnd()*612,286+rnd()*34,11+rnd()*22)
  for(let j=0;j<11;j++){
   let x=j<6?430:1138
   bush(x+rnd()*42,327+rnd()*90,18+rnd()*24,j%3===1)
  }
  if(l<4){
   boulder(562,367,63);boulder(530,360,44)
   palm(566,340,1.13,-1,false)
   palm(608,361,.87,1,false)
   shrubLine(476,378,6,14,30)
  }else project(555,364,windmill)
  seed=66831
  if(l<5){
   for(let j=0;j<8;j++)boulder(973+j*24,363+rnd()*46,28+rnd()*43)
   palm(1025,346,1.04,-1,false);palm(1097,374,1.3,1,false)
   palm(1130,387,.88,-1,false)
   shrubLine(962,388,9,30,26)
  }else project(1088,395,lighthouse)
  // Crops on the west bank and palms that sway in the nearer wind.
  seed=987
  for(let i=0;i<9;i++)boulder(391+25*rnd(),342+i*14,11+rnd()*11)
  palm(406,403,1.09,-1);palm(401,441,.74,1)
  shrubLine(367,446,3,13,24)
  for(let i=0;i<8;i++)bush(1154+rnd()*36,379+i*12,18+rnd()*13,i%2===1)
  palm(1183,476,.91,1)
  shrubLine(1131,484,4,11,20)
  seed=32012
  if(l<3){
   palm(706,359,1.27,-1,false)
   palm(838,372,1.27,1,false)
   spring(782,430,1.07)
   for(let j=0;j<8;j++)flower(682+rnd()*183,517+rnd()*15,3+rnd()*3,'#ff844d')
  }else{
   spring(1080,511,.49)
   project(780,468,cottage)
  }
  seed=4098
  if(l<2){
   palm(516,511,1.1,-1,false);palm(537,533,1.2,1,false)
   shrubLine(457,522,6,14,24)
   shrubLine(498,547,5,12,19)
  }else project(524,526,tent)
  for(let i=0;i<8;i++){
   let x=624+i*20
   bush(x,587+13*sin(i*.62),10+rnd()*13,i%2===0)
  }
  shrubLine(909,584,7,12,17)
  shrubLine(1050,572,5,5,14)
  for(let i of [-1,1]){
   let x=i<0?363:1225
   for(let j=0;j<4;j++)boulder(x+rnd()*36-12,489+rnd()*25,6+rnd()*10)
  }
  for(let j=0;j<14;j++){
   let x=j<7?453+j*12:1018+(j-7)*11
   bush(x,560+9*sin(j*.6),7+rnd()*7,j%2===0)
  }
  if(l>=1)pier()
  // Paper tooth, cached into the finished illustration.
  const sheet=layer(223,199),v=sheet.getContext('2d'),img=v.createImageData(223,199)
  for(let i=0;i<img.data.length;i+=4){
   let n=rnd()>.53?255:0
   img.data[i]=img.data[i+1]=img.data[i+2]=n;img.data[i+3]=rnd()*12
  }
  v.putImageData(img,0,0)
  c.save();c.globalCompositeOperation='source-atop';rect(0,0,W,H,c.createPattern(sheet,'repeat'));c.restore()
 }
 function fish(t){
  for(let i=0;i<5;i++){
   let u=t*(.125+.014*i)+i*2.2
   let x=[127,1459,431,1263,813][i]+[61,75,153,98,243][i]*cos(u)
   let y=[486,389,792,102,70][i]+[123,169,42,52,31][i]*sin(u)
   let a=atan2([123,169,42,52,31][i]*cos(u),-[61,75,153,98,243][i]*sin(u))
   at(x,y,.82,a,()=>{
    c.globalAlpha=.42
    for(let n=0;n<9+i;n++){
     let dx=n*7-38,dy=cos(n*91)*23
     at(dx+sin(t+n)*7,dy+4*cos(t*2+n),.66+.38*abs(sin(n)),.21*sin(t*5+n),()=>{
      let col=n%5?'#004863':'#fcdf6a'
      oval(0,0,8.5,3.4,col)
      poly([-6,0,-12,-4,-12,4],col)
      oval(4,-1,1,1,'#f1ffdc')
     })
    }
   })
  }
 }
 function water(t){
  c.save();c.clip(coast,'evenodd')
  fish(t)
  for(let [x,y,k,a] of drops){
   const s=sin(t*(1+k)+a)
   if(s<-.45)continue
   c.globalAlpha=.67*(.44+.56*s)
   x+=11*sin(t*.54+a);y+=4*sin(t*1.4+k)
   oval(x,y,1+k*10,1+.8*k,'#e1fff7')
   if(k>.85&&s>.69){
    const z=(s-.69)*25
    path('M'+(x-z)+' '+y+'l'+(z*.88)+' '+(-z*.16)+'l'+(z*.12)+' '+(-z*1.21)+'l'+(z*.12)+' '+(z*1.21)+'l'+(z*.88)+' '+(z*.16)+'l'+(-z*.88)+' '+(z*.16)+'l'+(-z*.12)+' '+(z*1.21)+'l'+(-z*.12)+' '+(-z*1.21)+'Z','#fff')
   }
  }
  c.globalAlpha=1
  for(let j of [0,.5]){
   const u=(t*.117+j)%1
   c.save()
   c.translate(800,450)
   c.scale(1.008+u*.159,1.016+u*.237)
   c.translate(-800,-450)
   c.globalAlpha=.83*sin(PI*u)**1.45
   path(sand,null,'#e6fff657',8+u*4)
   c.setLineDash([20,12,62,5,4,12,13,22,72,7]);c.lineDashOffset=t*20
   path(sand,null,'#fcfff3',1.4+1.6*u)
   c.restore()
  }
  c.restore()
  // A swash zone is visible on wet sand; scattered foam breaks its edge.
  c.save()
  c.translate(800,450)
  let k=.5+.5*sin(t*1.09)
  c.scale(1.008+k*.012,1.024+k*.019)
  c.translate(-800,-450)
  path(sand,null,'#ffffff81',9)
  c.setLineDash([20,1,8,3,5,7,12,3]);c.lineDashOffset=t*14
  path(sand,null,'#fffff4',4)
  c.restore()
  for(let [x,y,q,a] of foam){
   let m=(t*.31+q)%1
   c.globalAlpha=.89*sin(m*PI)
   oval(x+(x-800)*m*.02,y+(y-450)*m*.05+4*sin(a+t),1.2+q*3,1+q,'#fff')
  }
  c.globalAlpha=1
 }
 function gulls(t){
  for(let i=0;i<8;i++){
   let u=i%4,group=floor(i/4),dir=group?-1:1
   let x=((t*(group?52:44)+45+group*1116+u*55)%1980)-190
   if(group)x=W-x
   let y=(group?774:111)+49*sin(t*.23+i*.29)+u*(i%2?14:-15)
   if(icons.some(([a,b,r])=>abs(x-a*W)<r*H+28&&abs(y-b*H)<r*H+23))continue
   at(x,y,(group?.59:.46)+u*.07,.18*cos(t*.23+i*.29),()=>{
    let beat=sin(3.6*t+i*1.64)*(.58+.42*cos(t*.73+i))
    c.scale(dir,1)
    oval(-3,31,16,5,'#16526530',.1)
    for(let d of [-1,1]){
     let v=d*(.74+beat*.25)
     c.save();c.scale(1,v)
     path('M7 0Q20 20 -14 39L-3 22L-8 12L-5 1Z',grad(0,0,1,27,'#d0e4e2','#ffffff'),'#51829c8e',1)
     path('M-14 39L-6 27L-2 30Z','#2a4655')
     c.restore()
    }
    path('M-15 1Q9 -11 18 0Q8 7 -15 3L-21 6L-21 -4Z','#fff','#90adc3',1)
    oval(12,0,1.2,1.2,'#17455d')
    poly([16,-2,25,0,16,2],'#e28827')
   })
  }
 }
 function draw(t,n=0){
  n=min(5,max(0,floor(n)))
  if(level!==n)compose(n)
  init(canvas)
  c.drawImage(sea,0,0,W,H)
  water(t)
  c.drawImage(base,0,0,W,H)
  if(level>=1)dinghy(t)
  if(level>=2)project(524,526,()=>fire(t))
  if(level>=3)project(780,468,()=>smoke(t))
  if(level>=4)project(555,364,()=>rotor(t))
  if(level>=5)project(1088,395,()=>{
   glow(1088,167,77+12*cos(t*1.6),'#fffac090')
   oval(1088,167,8+cos(t),11,'#fff7bd')
   let v=sin(t*.69)
   if(abs(v)>.23){
    let dx=391*v,dy=-33+42*cos(t*.69)
    poly([1088,164,1088+dx,167+dy-33,1088+dx,167+dy+33,1088,171],grad(1088,167,1088+dx,167+dy,'#fffcbea1','#fffdd200'))
   }
  })
  cascades(t)
  for(let j=0;j<palms.length;j++)palms[j](c,.025*sin(t*1.34+j)+.014*cos(t*2.14-j))
  for(let {x,y,s,color,dir,mat} of flags){
   c.save();c.setTransform(mat)
   at(x,y,s,0,()=>{
   c.scale(dir,1)
   const end=6*sin(t*3)
   let p=new Path2D();p.moveTo(0,0);p.bezierCurveTo(16,7,25,-2,48,7+end)
   p.lineTo(32,14+end);p.lineTo(46,24+end);p.bezierCurveTo(19,16,12,30,0,19);p.closePath()
   path(p,color,wine,1.4)
   path('M5 5Q15 12 29 7',null,'#fff6dca8',2)
   });c.restore()
  }
  for(let k=0;k<5;k++){
   let x=[442,675,896,1152,940][k]+26*cos(k*8+1.14*t)+8*sin(t*1.8)
   let y=[472,549,484,473,552][k]+17*sin(k*6+t*1.4)+9*cos(t*2.15)
   oval(x-6,y+11,5,2,'#3f65374a')
   at(x,y,.85,.58*sin(t*2.2+k),()=>{
    c.scale(.58+.37*sin(t*17+13*k),1)
    for(let i of [-1,1]){
     oval(5*i,-2,5,7,k%2?'#ffb032':'#75dadb',.65*i,'#533e27',1)
     oval(4*i,3,4,4,k%2?'#f67e28':'#1a9dbf',.15*i,'#533e27',1)
     oval(6*i,-5,1.7,1.7,'#fff8b2')
    }
    oval(0,0,1.5,5,ink)
   })
  }
  gulls(t)
 }
 earth()
 return draw
}
