// Original procedural night skies. Coordinates are on a 900-unit-high board.
function celestial(S,id){
 const {W,b,o,R,zones}=S, tree=id==='stardust'
 const H=900,mid=W*.5,mod=(v,n)=>v-Math.floor(v/n)*n,unit=x=>max(0,min(1,x))
 const ease=x=>(x=unit(x),x*x*(3-2*x))
 const clearance=(x,y)=>{
  let d=1e5
  for(const z of zones){
   let a=abs(x-z.x)-z.w/2,f=abs(y-z.y)-z.h/2
   if(a<d&&f<d)d=min(d,sqrt(max(a,0)**2+max(f,0)**2)+min(0,max(a,f)))
  }
  return d
 }
 const margin=o.radius||80
 function halo(c,x,y,rx,ry,color){
  c.save();c.translate(x,y);c.scale(rx,ry)
  const g=rad(c,0,0,1,color,color.slice(0,7)+'00')
  g.addColorStop(.48,color.slice(0,7)+floor(parseInt(color.slice(-2),16)*.31).toString(16).padStart(2,'0'))
  c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore()
 }
 function flare(c,x,y,r,col){
  c.save();c.translate(x,y);c.scale(r,r)
  path(c,col,'M0 -1C.03 -.06 .05 -.035 .75 0C.05 .035 .03 .06 0 1C-.03 .06 -.05 .035 -.75 0C-.05 -.035 -.03 -.06 0 -1Z')
  c.restore()
 }
 // Feather light around icon labels. The stars themselves are omitted there.
 const shadeLayer=zones.length?surface(W,H):null
 if(shadeLayer){
  let c=shadeLayer.getContext('2d')
  for(let z of zones){
   halo(c,z.x,z.y,z.w*.74+margin,z.h*.74+margin,'#050c29ba')
  }
 }
 const stars=[]
 function firmament(limit,density){
  const R=rng(floor(S.R()*1e7))
  for(let i=0;i<density*W*.93;i++){
   let x=R()*W,y=R()*limit,size=pow(R(),6),r=.34+size*1.08
   let hue=R(),a=.18+R()*.68,k=R()*TAU
   if(clearance(x,y)<margin*.43)continue
   b.globalAlpha=a
   if(size>.72){
    halo(b,x,y,10*r,10*r,hue>.89?'#ffe5a666':'#71ccff66')
    stars.push([x,y,r,k])
   }
   oval(b,hue>.89?'#fff5d8':hue<.2?'#b5dbff':'#eefbff',x,y,r)
  }
  b.globalAlpha=1
 }
 function twinkle(c,t){
  for(let i=0;i<stars.length;i++){
   const [x,y,r,k]=stars[i]
   let flash=.5+.5*cos(k+t*(1.2+.08*k)),size=r*(2.1+flash*4)
   c.globalAlpha=flash*.87
   if(i%3===0)flare(c,x,y,size,'#fff7e2')
   else c.fillRect(x-r*.8,y-r*.8,r*1.6,r*1.6)
  }
  c.globalAlpha=1
 }
 // Cache pre-baked points so that the inner loops make no gradients or paths.
 function sprite(col,core){
  let a=surface(56,56),c=a.getContext('2d')
  let g=c.createRadialGradient(28,28,0,28,28,28)
  for(let [k,v] of [[0,core],[.1,core],[.17,col+'ed'],[.25,col+'88'],[.45,col+'37'],[.72,col+'12'],[1,col+'00']])g.addColorStop(k,v)
  c.fillStyle=g;c.fillRect(0,0,56,56);return a
 }
 if(tree)festive()
 else polar()
 function festive(){
  // Pick a centre where the crown, branches and star are most legible.
  let cx=mid,score=-1e12,sc=min(1,W/650)
  for(let j=-12;j<=12;j++){
   let x=mid+j*(W-490*sc)/28,s=-abs(x-mid)*.43
   for(let z of zones){
    let v=unit((z.y-115)/510)
    let intrusion=margin+v*202*sc+z.w*.5-abs(x-z.x)
    s-=max(0,intrusion)*unit((718+z.h/2-z.y)/110)*1.32
   }
   if(s>score){score=s;cx=x}
  }
  const base=639,top=base-506*sc,L=base-top,light=o.light*.01,n=o.density*.01
  S.bg('#050b24','#0a1840','#101f4c','#233965','#0a1641','#030b20')
  halo(b,cx,top+240,585,474,'#4145926a')
  halo(b,cx,base,690,190,'#ff854a57')
  halo(b,cx,base-20,280,185,'#ffa4675a')
  halo(b,cx,top+220,230,345,'#fbb35a21')
  for(let k=0;k<66;k++){
   let x=R()*W,y=264+185*sin(x*.004)+98*cos(x*.008)+R()*125
   halo(b,x,y,50+R()*135,27+R()*103,k%3?'#508bfa19':'#a17bfa1e')
  }
  firmament(base,1.32)
  for(let i=0;i<2160;i++){
   let x=W*R(),y=251+167*sin(x*.004)+109*cos(x*.008)+R()*180
   if(clearance(x,y)>35)box(b,'#e6f7ff51',x,y,.3+R(),.3+R())
  }
  const hue=['#9ad8ff','#89afff','#e2f2ff','#bdc8ff','#62ddff']
  const grain=[sprite('#ffb557','#fffbc2'),sprite('#ff7132','#fff5ad'),sprite('#fbeabc','#ffffff'),sprite('#ff3c4f','#fff7da'),sprite('#68dbff','#eeffff')]
  // Make a three-dimensional evergreen. Drooping radial shoots attach
  // to a spiral trunk, with decreasing gaps and reach towards the crown.
  const dots=[],garland=[],spray=[]
  function particle(r,a,y,s,color){
   dots.push([r*cos(a),r*sin(a),y,s,color,R()*TAU])
  }
  for(let j=0;j<150;j++){
   const v=(j+1)/155,az=j*2.39996+R()*.1,reach=(19+182*v)*(.82+.22*R()),height=L*v*.91
   for(let k=0;k<(18+29*v)*n;k++){
    const f=pow(R(),.67),r=reach*f
    let y=height+sc*(f*(36+v*24)-8*f*f*f)+sc*(R()-.5)*(13+f*11)
    const clr=R()
    particle(r,az+(R()-.5)*.2,y,(.7+R()**4*1.85)*(1-.25*f),clr<.24?1:clr>.84?2:0)
   }
   if(R()<.61*n)particle(reach,az,height+sc*(34+v*21),2+R()*1.3,j%4===0?3:j%3===0?4:2)
  }
  for(let j=0;j<1530*n;j++){
   let v=R(),r=(196*v+22)*(.78+.22*R()),a=v*TAU*5.2+R()*.42
   particle(r,a,L*v,1+R()*.67,R()>.52?0:2)
  }
  for(let k=0;k<3;k++){
   const points=[]
   for(let j=0;j<=340;j++){
    let v=j/340,a=v*TAU*3.45+k*.051,r=26+v*209+k*4
    points.push([r*cos(a),r*sin(a),L*(v*.965+.014)+sc*(k-1)*3])
   }
   garland.push(points)
  }
  for(let j=0;j<320*n;j++){
   let v=R(),a=v*TAU*3.45+R()*.21,r=23+v*216+R()*39
   spray.push([r*cos(a),r*sin(a),L*v+R()*23,R(),R()*TAU])
  }
  // Layered sea of pinpricks in perspective. Distant rows are smaller
  // and closer together, each crest lit in alternating cobalt and cyan.
  const rows=[]
  for(let j=0;j<45*n;j++){
   const z=j/(45*n),sep=(5+z*9)/max(.75,sqrt(n))
   rows.push([z,sep,R()*TAU,R()*TAU])
  }
  const motes=Array.from({length:round(W*.12*n)},()=>[R()*W,R()*900,R()*TAU,R()**3])
  S.move=(c,time)=>{
   const t=time*o.rhythm*.01,A=.195*t,C=cos(A),D=sin(A),starY=top-24*sc
   c.globalCompositeOperation='lighter';c.fillStyle='#fff'
   twinkle(c,t)
   // Moving horizon and broad glints under the crown.
   const glowAmt=unit(light*.75)
   c.globalAlpha=glowAmt
   halo(c,cx,base+45,320,35,'#6484e06a')
   halo(c,cx,base+78,116,151,'#4774d16c')
   c.globalAlpha=1
   for(let j=0;j<rows.length;j++){
    const [z,step,q,l]=rows[j],f=pow(z,1.75),h=base-33+342*f
    c.fillStyle=['#2ebfef','#589efa','#7785ff','#dbb2ff'][j%4]
    for(let x=step*(.5+.5*cos(q+t*.2));x<W;x+=step){
     let v=x-cx,p=.006*v+z*5.5+t*.34,r=.017*v-z*7.6-t*.43
     let wave=sin(p)*51+cos(r)*13+18*sin(z*11+t*.45+v*.011)
     let y=h+(wave-40*abs(v)/W)*(.23+.86*unit(abs(v)/420))+.5*cos(l)
     let sparkle=.5+.5*sin(q+x*.146+t*.83),d=.54+f*1.18+sparkle*.68
     let a=.16+sparkle*.36+.11*cos(r)
     c.globalAlpha=a
     c.fillRect(x,y,d*1.35,d)
     if(sparkle>.96&&j%3===1){
      const size=d*4.8
      c.drawImage(grain[4],x-size,y-size,size*2,size*2)
     }
    }
   }
   if(light>0){
    for(let j=0;j<dots.length;j++){
     const [a,d,h,r,k,ph]=dots[j],x=a*C-d*D,z=a*D+d*C
     if(S.progress<1&&h<L*(1-S.progress)-10)continue
     const P=1060/(1060-z),y=top+L*.5+(h-L*.5+z*.036)*P
     const X=cx+sc*x*P,blip=pow(.5+.5*sin(t*1.9+ph*3),5)
     const brightness=light*(.43+.45*blip)*unit(.69+z*.0034)*(.70+.3*unit(h/175))
     c.globalAlpha=unit(brightness)
     const rr=r*sc*(3.6+blip*1.25)*P
     if(r<1.34&&blip<.77){
      c.fillStyle=hue[k];c.fillRect(X-rr*.195,y-rr*.195,rr*.39,rr*.39)
     }else c.drawImage(grain[k],X-rr,y-rr,rr*2,rr*2)
     if(k>=2&&blip>.75&&j%4===0)flare(c,X,y,rr*1.3,'#fff4cf')
     if(j%4===0&&y>base-316&&y<base+17){
      const Y=base+56+(base-y)*.62,Xr=X+sin(t*2+Y*.27)*14+6*sin(Y*.07-t)
      c.globalAlpha=unit(brightness*.55)
      c.fillStyle=hue[k];c.fillRect(Xr-rr,Y-rr*.067,rr*2,rr*.134)
     }
    }
    // Ribbons orbit on the same axis as the branches. Fade their rear
    // arcs, so the silhouette reads as a solid volume.
    for(let k=0;k<garland.length;k++){
     let pts=garland[k]
     for(let i=0;i<340;i+=5){
      let p=new Path2D(),z=0,X=0,Y=0
      for(let j=0;j<=5;j++){
       const [a,d,h]=pts[i+j]
       z=a*D+d*C
       let P=1060/(1060-z)
       X=cx+(a*C-d*D)*P*sc;Y=top+L*.5+(h-L*.5+z*.036)*P
       if(j)p.lineTo(X,Y);else p.moveTo(X,Y)
      }
      c.globalAlpha=unit(light*(k===1?.78:.22)*(.17+.83*ease((z+35)/71)))
      path(c,null,p,k===1?'#fff4a5':'#ffd791',k===1?1.65:.88)
      if(k===1)c.drawImage(grain[0],X-8,Y-8,16,16)
     }
    }
    for(let [a,d,h,s,g] of spray){
     let z=a*D+d*C,P=1060/(1060-z),r=4+s*7
     let X=cx+(a*C-d*D)*P*sc+cos(g+t)*5,Y=top+L*.5+(h-L*.5+z*.036)*P+sin(g+t)*6
     c.globalAlpha=unit(light*(.36+.32*sin(g+t*2))*(1+z*.003))
     c.drawImage(grain[0],X-r,Y-r,r*2,r*2)
    }
    for(let [x,y,g,s] of motes){
     let X=x+22*cos(t*.27+g),Y=mod(y+t*(5+s*18),900),r=3+s*13
     c.globalAlpha=unit((.45+.32*sin(g*8+t*.7))*light)
     c.drawImage(grain[g>3?4:2],X-r,Y-r,2*r,2*r)
    }
    c.globalAlpha=unit(light)
    const pulse=1+.065*sin(t*2.1)
    halo(c,cx,starY,160*sc,184*sc,'#609aff7b')
    halo(c,cx,starY,66*sc,66*sc,'#bbdcffcc')
    halo(c,cx,starY,202*sc,4*sc,'#ffc76cae')
    place(c,cx,starY,0,pulse*sc,()=>{
     let star=[]
     for(let k=0;k<10;k++){
      let d=k%2?11:26,a=k*PI/5-PI/2
      star.push([d*cos(a),d*sin(a)])
     }
     star.push(star[0])
     lines(c,star,'#fff2ae',2,'#ffd060')
     flare(c,0,0,58,'#fff9d7')
     c.rotate(t*.16);flare(c,0,0,38,'#ffe692')
    })
   }
   c.globalAlpha=1;c.globalCompositeOperation='source-over'
   if(shadeLayer)c.drawImage(shadeLayer,0,0,W,H)
  }
 }
 function polar(){
  const random=floor(R()*3),pi=o.palette===3?random:o.palette
  const [lo,hi,core,skyline]=[
   ['#22f789','#098563','#71ffd0','#12564b'],
   ['#179af9','#634bff','#3af6ff','#316b94'],
   ['#ed5582','#843fff','#ffabab','#99557e']][pi]
  const horizon=634,starsN=o.stars*.01
  S.bg('#050b19','#09162a','#142436',skyline,'#07101f')
  halo(b,mid,570,W*.78,310,skyline+'cc')
  for(let i=0;i<120;i++){
   const x=R()*W,y=327-160*sin(x*.003)+R()*139
   halo(b,x,y,24+R()*90,18+R()*78,'#bb93da13')
  }
  firmament(horizon,starsN)
  let moonX=W*.76
  if(clearance(moonX,168)<margin+42)moonX=W*.29
  if(clearance(moonX,168)>margin+28){
   halo(b,moonX,168,116,116,'#c3d8ff55')
   place(b,moonX,168,-.48,1,()=>path(b,'#e7faff','M0 -23A23 23 0 1 0 23 0Q-1 4 0 -23'))
  }
  const m=surface(b.canvas.width,Math.ceil(horizon*b.canvas.height/900)),mc=m.getContext('2d')
  mc.scale(m.width/W,m.height/horizon)
  function peaks(center,height,rock,cap){
   let ridge=[],x=-210
   while(x<W+200){
    let w=170+R()*223
    const top=center-height*(.45+R()*.53),py=center+R()*42
    ridge.push([x,py],[x+w*.26,top+height*.28],[x+w*.43,top],[x+w*.64,top+height*.51],[x+w*.71,top+height*.41])
    x+=w
   }
   ridge.push([x,center])
   function cut(a,b,l){
    if(l===0)return [a]
    let mid=[(a[0]+b[0])*.5,(a[1]+b[1])*.5+(R()-.5)*pow(1.71,l)*1.1]
    return [...cut(a,mid,l-1),...cut(mid,b,l-1)]
   }
   let points=[]
   for(let k=1;k<ridge.length;k++)points.push(...cut(ridge[k-1],ridge[k],5))
   lines(mc,[...points,[W+300,horizon],[-300,horizon]],null,0,rock)
   for(let k=1;k<points.length-1;k++){
    let [x,y]=points[k],e=points[k+1],h=unit((center-y)/height)
    if(h<.18)continue
    let r=(.06+.7*R())*h*height,lit=e[1]<y
    mc.globalAlpha=lit?.8:.26
    lines(mc,[[x,y],e,[x-r*.58,y+r],[x-r*.42,y+r*.47]],null,0,cap)
    if(lit&&R()>.5)lines(mc,[[x,y],[x+.81,y],[x-r,y+r*.86]],null,0,cap)
   }
   mc.globalAlpha=1
  }
  peaks(570,158,'#3b5482','#92add5')
  peaks(602,171,'#202f54','#81b0ce')
  peaks(657,130,'#111d39','#425782')
  function fir(x,y,h,col){
   let p=[[x,y-h]]
   for(let k=1;k<11;k++){
    let v=k/10,w=(.11+.08*R())*h*v
    p.push([x+w,y-h+h*v],[x+w*.47,y-h+h*(v-.035)])
    p.unshift([x-w,y-h+h*v],[x-w*.47,y-h+h*(v-.035)])
   }
   lines(mc,p,null,0,col)
  }
  for(let layer=0;layer<2;layer++){
   let color=['#101e37','#080e24'][layer]
   for(let x=0;x<W+4;x+=3){
    let side=pow(abs(x-mid)/mid,2.1),y=617+layer*14-56*side-4*sin(x*.018+layer)
    box(mc,color,x,y,4,120)
    fir(x,y+5,(6+R()*(13+side*70))*(layer*.72+.72),color)
   }
  }
  let lights=[]
  for(let i=0;i<45;i++){
   let x=mid+W*.154+R()*W*.073,y=621-abs(x-mid)*.03+R()*5
   lights.push([x,y,R()])
   halo(mc,x,y,9,7,'#ff873853');oval(mc,'#ffd890',x,y,1.56)
  }
  const sheets=surface(round(W*.61),round(horizon*.61)),cc=sheets.getContext('2d')
  const colors=[lo,core,hi]
  const makeBeam=(color)=>{
   let cv=surface(5,256),q=cv.getContext('2d')
   let g=q.createLinearGradient(0,0,0,256)
   for(let [d,a] of [[0,'00'],[.2,'0c'],[.43,'30'],[.66,'89'],[.82,'e9'],[.85,'ff'],[.86,'bf'],[.88,'42'],[.96,'0a'],[1,'00']])g.addColorStop(d,color+a)
   box(q,g,0,0,5,256);return cv
  }
  const rays=colors.map(makeBeam)
  let profiles=[]
  for(let i=-50;i<sheets.width+50;i++){
   let x=i/.61,v=1
   for(let z of zones)if(z.y-z.h/2<790)v=min(v,.32+.68*ease((abs(x-z.x)-z.w*.36)/(margin*1.9)))
   profiles.push([i,x,v,.68+.32*R(),R()])
  }
  function drapes(t){
   cc.clearRect(0,0,sheets.width,sheets.height)
   if(!o.strength||!o.peak)return
   cc.globalCompositeOperation='lighter'
   for(let n=0;n<3;n++){
    for(let [i,x,v,s,f] of profiles){
     let p=x/W,q=p*7.45+.6*sin(t*.21+n)+.58*sin(9*p-t*.21+n)
     let a=q+n*2.53,y=337+99*sin(a)+35*sin(a*2.65+t*.37)+20*sin(a*5+t*.35)+6*cos(x*.051+t*.3)-n*45
     let l=322+105*sin(q*1.53+n+t*.34)+67*cos(x*.024-t*.5)+43*s
     let k=(.31+.43*(.5+.5*sin(a*1.95+t*.52))+(.22+.12*sin(x*.375+t))*(.5+.5*cos(x*.042+t)))*v
     let brightness=min((o.ceiling??100)*.01,k*o.strength*.0066)
     let slant=sin(a*1.73+t*.34)*min(18,W*.011)
     let shift=(.5+.5*sin(a*1.62+t*.37+n))
     let X=i+slant
     let Y=y*.61,H=l*.61*o.peak/90
     cc.globalAlpha=unit(brightness*(n===0?.65:n===1?.34:.25)*s)
     cc.drawImage(rays[2],X,Y-H*1.33,2.6,H*1.27)
     cc.globalAlpha=unit(brightness*(n===0?.67:n===1?.38:.29)*s)
     cc.drawImage(rays[n===1?1:0],X,Y-H*.85,2.45,H)
     if(f>.32){
      cc.globalAlpha=unit(brightness*(n===0?.75:.44)*shift)
      cc.drawImage(rays[1],X,Y-H*.49,1,H*.58)
     }
    }
   }
   cc.globalAlpha=1
  }
  function flight(c,t){
   let x=mod(t*48+W*.22,W+450)-200,y=144+53*sin(t*.29)
   let alpha=ease((min(clearance(x,y),clearance(x+96,y-16))-25)/margin)
   if(alpha===0)return
   place(c,x,y,0,1,()=>{
    c.globalAlpha=alpha
    for(let j=0;j<36;j++)oval(c,'#ffdd907d',-j*4,3+sin(t*3+j)*j*.43,.6+j*.02)
    path(c,'#8f2738','M0 -13L24 -6Q33 -2 39 -10Q39 11 12 6Z','#ffcd6c',1.6)
    path(c,null,'M6 8Q44 18 44 2M34 2L37 12M13 5L14 9','#ffe290',1.6)
    oval(c,'#d44939',21,-12,7,7);oval(c,'#fbe5be',23,-18,4.7)
    path(c,'#e65643','M16 -20L27 -20L17 -27Z')
    for(let k=0;k<2;k++){
     const j=58+k*34,Y=-4-k*9+2*sin(t*4+k)
     lines(c,[[38,-2],[j,Y]],'#ffd076',.9)
     place(c,j,Y,-.12,1,()=>{
      oval(c,'#4d2c25',0,0,10,4)
      path(c,'#583025','M5 1L10 -10L17 -6L12 -5L8 3')
      path(c,null,'M10 -9L7 -15L8 -18M7 -14L3 -16','#ffcf89',1.5)
      let a=sin(t*6+k)*4
      lines(c,[[-7,0],[-13+a,6],[-17+a,10]],'#42242d',2)
      lines(c,[[5,0],[8-a,5],[12-a,7]],'#42242d',2)
      oval(c,'#ff683e',17,-6,1.7);halo(c,17,-6,6,6,'#ffab46ad')
     })
    }
   })
  }
  const sky=surface(round(W*.85),round(horizon*.85)),q=sky.getContext('2d')
  q.scale(sky.width/W,sky.height/horizon)
  S.move=(c,time)=>{
   let t=time*o.flow*.01
   drapes(t)
   q.globalCompositeOperation='source-over'
   q.drawImage(b.canvas,0,0,b.canvas.width,b.canvas.height*horizon/H,0,0,W,horizon)
   q.globalCompositeOperation='lighter';q.fillStyle='#fff';twinkle(q,t)
   q.globalAlpha=growthEase(S.progress);q.drawImage(sheets,0,0,W,horizon);q.globalAlpha=1
   q.globalCompositeOperation='source-over'
   if(o.sleigh)flight(q,time)
   if(pi!==0)q.drawImage(m,0,0,W,horizon)
   if(pi!==0)for(let [x,y,v] of lights){
    q.globalAlpha=.54+.45*cos(v*TAU+t)
    halo(q,x,y,4,4,'#ffb8576f')
   }
   q.globalAlpha=1
   if(pi===0){
    box(c,'#060e13',0,0,W,H)
    c.save()
    c.globalAlpha=.84
    c.drawImage(sky,0,0,W,H)
    c.restore()
    box(c,lin(c,0,H*.47,0,H,'#02100800','#07150ebc','#040c0af4'),0,H*.47,W,H*.53)
    if(shadeLayer)c.drawImage(shadeLayer,0,0,W,H)
    return
   }
   c.drawImage(sky,0,0,W,horizon)
   c.save();c.translate(0,horizon);c.scale(1,-1)
   for(let j=0;j<267;j+=2){
    let wave=(1+j*.047)*(sin(j*.71+t*1.74)+.66*cos(j*1.34-t*1.32)+.32*sin(j*3.43+t*2.6))
    let y=sky.height-(j+2)*1.14+wave*.38
    c.drawImage(sky,0,y,sky.width,3.04,wave-23,-j-2,W+46,2.25)
   }
   c.restore()
   box(c,lin(c,0,horizon,0,H,'#05162e77','#020e26a1','#010719ab'),0,horizon,W,H-horizon)
   for(let j=0;j<184;j++){
    let x=W*(j*.618033%1),y=637+(j*67.143%262)
    let w=(2+25*(y-horizon)/267)*(.62+.37*sin(t*.71+j))
    box(c,j%3?'#aaf2ff22':'#03091365',x+9*sin(t+j),y,w,.68)
   }
   if(shadeLayer)c.drawImage(shadeLayer,0,0,W,H)
  }
 }
}
