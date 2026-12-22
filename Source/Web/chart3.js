// Two original engraved maps. The signed coastline grid is also the navigator
// for shipping lanes and overland routes, so changing the desktop changes both.
function chart3(S,id){
 const {b:c,W,R,o}=S, sea=id==='chart', H=900, zones=S.zones||[]
 const ink='#563d2b', red=sea?'#785941':'#8b5737', paper='#fff0c6', seaInk=sea?'#765e47':'#73664b'
 const q=max(.58,min(1.5,900/c.canvas.height)), nx=Math.ceil(W/q),ny=Math.ceil(H/q)
 const field=new Float32Array(nx*ny).fill(-520)
 // Merge local elliptical landforms or carve bays. Limit the footprint of
 // each calculation so that a desktop full of icons stays inexpensive.
 function sculpt(cx,cy,a,b,sign=1,soft=47){
  const x0=max(0,floor((cx-a-130)/q)), x1=min(nx,Math.ceil((cx+a+130)/q))
  const y0=max(0,floor((cy-b-130)/q)), y1=min(ny,Math.ceil((cy+b+130)/q))
  for(let j=y0;j<y1;j++){
   let yy=(j*q-cy)/b
   for(let i=x0;i<x1;i++){
    let xx=(i*q-cx)/a,k=i+j*nx
    let d=(1-sqrt(xx*xx+yy*yy))*min(a,b),old=sign*field[k]
    let h=max(0,soft-abs(d-old))
    field[k]=sign*(max(d,old)+h*h/(4*soft))
   }
  }
 }
 const regions=sea?
 [[.06,90,.245,178],[.09,286,.105,106],[.25,760,.23,192],[.5,395,.148,123],[.65,353,.078,72],[.93,110,.21,200],[.97,626,.142,168],[.77,813,.12,124]]:
 [[.03,70,.18,238],[.28,642,.29,308],[.38,327,.135,218],[.56,421,.24,251],[.69,323,.116,219],[.89,830,.15,141],[1.01,94,.174,203]]
 // Once there are desktop items, let their footprints set the continent.
 // A sparse set of reefs keeps large open expanses from looking empty.
 if(zones.length)field.fill(sea?-290:310)
 for(let [x,y,a,b] of zones.length?[]:regions){
  x*=W;a*=W*(sea?.86:1);b*=sea?.92:1;sculpt(x,y,a,b)
  for(let j=0;j<9;j++){let u=TAU*R(),r=(24+R()*59)*(sea?.86:1);sculpt(x+a*cos(u),y+b*sin(u),r*1.22,r,1,22)}
 }
 for(let i=0;i<W/(zones.length?274:67);i++){
  let r=11+R()*(zones.length?28:39)
  sculpt(W*R(),R()*H,r*1.3,r,!zones.length||sea?1:-1,18)
 }
 // A seeded, multi-octave displacement gives the coast peninsulas at several scales.
 for(let stride of [127,64,31,13,5,2]){
  let cols=Math.ceil(W/stride)+3, rows=Math.ceil(H/stride)+3, ar=new Float32Array(cols*rows)
  for(let i=0;i<ar.length;i++)ar[i]=(R()-.5)*stride*(stride>100?1.06:1.39)
  for(let j=0;j<ny;j++){
   let y=j*q/stride,l=floor(y),v=y-l;v=v*v*(3-2*v)
   for(let i=0;i<nx;i++){
    let x=i*q/stride,k=floor(x),u=x-k,n=l*cols+k;u=u*u*(3-2*u)
    field[j*nx+i]+=(ar[n]*(1-u)+ar[n+1]*u)*(1-v)+(ar[n+cols]*(1-u)+ar[n+cols+1]*u)*v
   }
  }
 }
 // On the atlas icons are sheltered harbours; on the chart they're islands.
 for(let z of zones){
  const pad=o.radius*.68,dir=sea?1:-1
  const ya=max(0,floor((z.y-z.h/2-pad-130)/q)),yb=min(ny,Math.ceil((z.y+z.h/2+pad+130)/q))
  const xa=max(0,floor((z.x-z.w/2-pad-130)/q)),xb=min(nx,Math.ceil((z.x+z.w/2+pad+130)/q))
  for(let j=ya;j<yb;j++)for(let i=xa;i<xb;i++){
   const x=i*q,y=j*q,k=j*nx+i
   const coast=pad-zoneDistance(x,y,z)+11*cos(y*.042+x*.017)+6*sin(y*.093-x*.1)+3*cos(x*.28+y*.19)
   const prior=dir*field[k],join=max(0,57-abs(prior-coast))
   field[k]=dir*(max(prior,coast)+join*join/228)
  }
 }
 const elevation=(x,y)=>field[max(0,min(ny-1,round(y/q)))*nx+max(0,min(nx-1,round(x/q)))]
 S.sampleTerrain=elevation
 const free=(x,y,r)=>!zones.some(z=>abs(x-z.x)<r+z.w*.5&&abs(y-z.y)<r+z.h*.5)
 let tile=surface(nx,ny),ctx=tile.getContext('2d'),im=ctx.createImageData(nx,ny),A=im.data
 const ocean=sea?[237,222,180]:[237,218,178],land=sea?[207,188,147]:[219,191,147]
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  let x=i*q,y=j*q,k=i+nx*j
  let d=field[k]+1.6*sin(x*.17+y*.37)+1.1*sin(y*.23-x*.39)+1.25*(R()-.5)
  let base=d>0?land:ocean
  let inkLine=abs(d)<1.9?1:abs(d+7)<1.1?.48:abs(d+15)<.88?.29:abs(d+26)<.72?.17:0
  let patina=9*sin(x*.008-y*.011)+5*sin(y*.036+x*.021)+(R()-.5)*16
  let rim=min(x,y,W-x,H-y),wear=19*max(0,1-rim/60)
  let n=patina-wear+(d>0?10-25*max(0,1-d/23):36*max(0,1+d/52))
  A[k*4]=(base[0]+n)*(1-inkLine)+88*inkLine
  A[k*4+1]=(base[1]+n*.92)*(1-inkLine)+68*inkLine
  A[k*4+2]=(base[2]+n*.72)*(1-inkLine)+43*inkLine
  A[k*4+3]=255
 }
 ctx.putImageData(im,0,0);c.drawImage(tile,0,0,nx*q,ny*q)
 for(let i=0;i<100;i++)glow(c,R()*W,R()*H,20+R()*152,i%3?'#85511c16':'#ffffea29')
 c.lineCap='round';c.lineJoin='round'
 for(let x=28;x<W;x+=94)box(c,'#5a4a381c',x,0,1,900)
 for(let y=39;y<H;y+=94)box(c,'#5a4a381c',0,y,W,1)
 for(let i=0;i<W*1.2;i++){
  let x=R()*W,y=R()*H,d=elevation(x,y)
  if(!free(x,y,8))continue
  if(d< -29)path(c,null,'M'+x+' '+y+'q4 -3 8 0t8 0',sea?'#34575d53':'#72654b55',1.05)
  else if(d>14){oval(c,'#9b71385c',x,y,1.1);oval(c,'#9b713848',x+4,y+1,.8)}
 }
 // Reserve open water for a wind rose.
 let occupied=[],ports=[],roads=[],lanes=[]
 function clear(x,y,r){return free(x,y,r)&&!occupied.some(a=>hypot(a.x-x,a.y-y)<a.r+r)}
 function reserve(x,y,r){occupied.push({x,y,r})}
 let rose
 if(!sea||o.compass){
  let best=-Infinity
  for(let i=0;i<150;i++){
   let x=132+R()*(W-264),y=141+R()*606
   if(!clear(x,y,111))continue
   let score=min(-elevation(x,y),150)-hypot(x-W*.77,y-194)*.11
   if(score>best){rose={x,y};best=score}
  }
  if(rose){
   let {x,y}=rose;reserve(x,y,110)
   for(let i=0;i<32;i++){let a=i*PI/16;lines(c,[[x,y],[x+cos(a)*W*1.4,y+sin(a)*W*1.4]],'#664c3030',i%4?.77:1.37)}
  }
 }
 // Place small settlements near water and link them with curved, validated routes.
 for(let i=0;i<W*.25;i++){
  let x=55+R()*(W-110),y=72+R()*790,d=elevation(x,y)
  if(d<28||d>(sea?70:152)||!clear(x,y,69))continue
  reserve(x,y,sea?66:80);ports.push({x,y})
  if(ports.length>=W/(sea?112:95))break
 }
 function route(x,y,X,Y,sign){
  const L=hypot(X-x,Y-y),bend=(R()-.5)*min(155,L*.37)
  let knots=[]
  for(let j=0;j<=36;j++){
   let t=j/36,b=sin(t*PI)*bend
   let u=x+t*(X-x)-(Y-y)*b/L,v=y+t*(Y-y)+(X-x)*b/L
   if(elevation(u,v)*sign<(sign>0?6:33)||!free(u,v,sign>0?24:46)||rose&&hypot(rose.x-u,rose.y-v)<100)return null
   knots.push([u,v])
  }
  return {knots,L}
 }
 for(let a of ports){
  let near=ports.filter(b=>b.x>a.x).sort((u,v)=>hypot(u.x-a.x,u.y-a.y)-hypot(v.x-a.x,v.y-a.y))
  for(let b of near.slice(0,6)){
   let r=route(a.x,a.y,b.x,b.y,1)
   if(r){roads.push(r);break}
  }
 }
 for(let i=0;i<1000&&lanes.length<max(3,o.boats);i++){
  let x=85+R()*(W-170),y=90+R()*735,u=R()*TAU,l=max(118,(i<500?265:136)+R()*267)
  let X=x+l*cos(u),Y=y+l*sin(u)
  if(X<66||Y<95||X>W-65||Y>842||lanes.some(a=>hypot(a.knots[18][0]-(x+X)*.5,a.knots[18][1]-(y+Y)*.5)<215))continue
  let r=route(x,y,X,Y,-1);if(r)lanes.push(r)
 }
 // A short sheltered anchorage also fits small, broken up seas.
 for(let i=0;i<1800&&lanes.length<o.boats;i++){
  let x=72+R()*(W-144),y=112+R()*670
  if(elevation(x,y)>-43||!clear(x,y,49)||lanes.some(a=>hypot(a.knots[18][0]-x,a.knots[18][1]-y)<160))continue
  let r=route(x-23,y+4,x+23,y-4,-1)
  if(r)lanes.push(r)
 }
 if(!roads.length&&o.wagons)for(let i=0;i<480;i++){
  let x=102+R()*(W-392),y=70+R()*740,r=route(x,y,x+190,y+66,1)
  if(r){roads.push(r);break}
 }
 for(let r of [...roads,...lanes]){
  let road=roads.includes(r)
  lines(c,r.knots,road?'#f8e7b7bc':'#fff7d465',road?5.1:3)
  c.setLineDash(road?[3,5]:[8,6]);lines(c,r.knots,road?'#974626':seaInk,road?1.75:1.4);c.setLineDash([])
  if(road)for(let i=0;i<37;i+=3)reserve(...r.knots[i],12)
  else for(let i of [0,36]){oval(c,paper,...r.knots[i],4);strokeOval(c,red,...r.knots[i],4,4,1.7)}
 }
 // Engraved relief and forest strips, laid along wandering spines.
 let terrain=[]
 for(let i=0;i<W*(sea?.014:.054);i++){
  let x=R()*W,y=R()*H,theta=R()*TAU,mountain=i%3===0
  for(let j=0;j<13;j++){
   theta+=(R()-.5)*.91;x+=cos(theta)*23;y+=sin(theta)*23
   let h=(mountain?28:12)+R()*(mountain?42:13)
   if(x<14||x>W-14||y<26||y>888||elevation(x,y)<h*.62||!clear(x,y-h*.47,h*.38))continue
   terrain.push({x,y,h,mountain})
  }
 }
 terrain.sort((a,b)=>a.y-b.y)
 for(let {x,y,h,mountain} of terrain){
  if(mountain)place(c,x,y,0,h/60,()=>{
   path(c,'#eed8a6','M-44 1L-26 -22L-19 -27L-3 -60L9 -44L14 -39L29 -15L45 1','#58462e',1.7)
   path(c,'#aa8353','M-3 -59L6 -29L1 -21L12 -9L11 -3L43 1L14 -39L9 -44Z')
   for(let j=0;j<8;j++)lines(c,[[j*2.1+6,-35+j*4.4],[j*3.4+17,-28+j*4]],'#69482f',1)
   path(c,'#fff4d3','M-14 -35L-3 -58L11 -38L3 -42L-1 -34L-6 -42Z')
   path(c,null,'M-28 -13L-11 -26L-3 -42M-26 -1L-15 -15L-14 -9L-6 -18M-37 6l23 -2m17 4l17 -4','#856139',1.1)
  })
  else for(let k=0;k<3;k++)place(c,x+k*10-10,y+R()*8,0,h/22,()=>{
   box(c,ink,-1,-8,2,9)
   path(c,k%2?'#64724c':'#889158','M-8 -4L-3 -11L-6 -11L0 -23L6 -11L3 -11L8 -4Z','#514a2d',1.1)
   lines(c,[[0,-16],[0,-5],[5,-5]],'#445234',1)
  })
 }
 function town(x,y,s,special){
  place(c,x,y,0,s,()=>{
   oval(c,'#86593344',0,1,46,7)
   let variant=round(x+y)%3
   for(let j=variant===1&&!special?1:0;j<(variant===1&&!special?4:5);j++){
    let X=(j-2)*15,Y=j===2?-38:-15-(j%2)*9
    box(c,j%2?'#dec48c':'#ffedbe',X-8,Y,16,-Y)
    lines(c,[[X-8,0],[X-8,Y],[X+8,Y],[X+8,0]],ink,1.3)
    if(variant===2&&j===2){
     path(c,'#577a70','M-11 -38Q-12 -49 0 -56Q12 -49 11 -38Z',ink,1.6)
     path(c,null,'M-6 -38L0 -55L6 -38',paper,1)
    }else lines(c,[[X-11,Y],[X,Y-(j===2?20:11)],[X+11,Y],[X-11,Y]],ink,1.4,j%2?'#8c4931':'#be5b34')
    box(c,ink,X-2,-8,4,8);box(c,ink,X-4,Y+2,2,4);box(c,ink,X+2,Y+2,2,4)
   }
   path(c,null,'M-43 0H44M-33 4H20M-19 8H30M0 -56V-73',ink,1.4)
   path(c,special?'#d73429':red,'M0 -73L21 -68L0 -64Z')
  })
 }
 for(let p of ports)town(p.x,p.y,.7+R()*.33,false)
 // A folder gets a tiny flagged port and quay. A tightly packed column can
 // share the island, with the port moved to a clear side of the label.
 if(S.decor!==false)for(let z of zones){
  if(z.kind==='widget')continue
  const x=z.x,y=z.y+z.h*.5
  let anchor=[[x,y+51],[x-z.w*.5-44,y],[x+z.w*.5+44,y],[x,z.y-z.h*.5-33]].find(([X,Y])=>X>30&&Y>51&&X<W-30&&Y<H-22&&free(X,Y,32))
  if(!anchor)continue
  let [a,b]=anchor
  oval(c,'#8a6c44',a,b,38,12)
  oval(c,'#e1bf79',a,b-2,37,11)
  if(z.kind==='folder')town(a,b,.66,true)
  else place(c,a,b,0,.79,()=>{
   path(c,paper,'M-10 0L-6 -39H6L10 0Z',ink,1.7)
   path(c,red,'M-7 -25L7 -31L7 -21L-8 -14Z')
   path(c,red,'M-10 -39L0 -52L10 -39Z',ink,1.5)
   oval(c,'#ffdd62',0,-36,4)
  })
 }
 if(rose)place(c,rose.x,rose.y,0,1,()=>{
  oval(c,'#f6e3b29a',0,0,78)
  for(let r of [58,62,73,78])strokeOval(c,ink,0,0,r,r,1.4)
  for(let i=0;i<64;i++)place(c,0,0,i*PI/32,1,()=>lines(c,[[0,73],[0,i%4?68:62]],ink,1))
  for(let i=0;i<16;i++)place(c,0,0,i*PI/8,1,()=>{
   let s=i%2?43:i%4?65:94
   path(c,i%4?seaInk:red,'M0 0L-11 -11L0 -'+s+'Z',ink,1)
   path(c,paper,'M0 0L11 -11L0 -'+s+'Z',ink,1)
  })
  oval(c,ink,0,0,12);oval(c,'#d1a14e',0,0,9);oval(c,red,0,0,5)
  c.fillStyle=ink;c.font='bold 18px Georgia';c.textAlign='center';c.fillText('N',0,-103)
 })
 let labels=sea?['Mare Sericum','Porto Corallo','Isole d’Oro','Bassa Luna']:['Valdora','Monti Alti','Terra di Lume','Silva Verde']
 c.textAlign='center';c.font='italic 19px Georgia';c.fillStyle='#5c4738ca'
 for(let name of labels)for(let i=0;i<92;i++){
  let x=122+R()*(W-244),y=62+R()*805
  if(!clear(x,y,65)||lanes.some(l=>l.knots.some(([a,b])=>abs(x-a)<107&&abs(y-b+32)<61))||elevation(x,y)*(sea?-1:1)<51||terrain.some(a=>abs(a.x-x)<70&&abs(a.y-y-a.h*.38)<27))continue
  place(c,x,y,-.09,1,()=>c.fillText(name,0,0));reserve(x,y,60);break
 }
 // Worn double-rule margin.
 for(let s of [11,17]){c.strokeStyle='#5c422a8c';c.lineWidth=s===11?2:1;c.strokeRect(s,s,W-2*s,H-2*s)}
 function travel(ctx,tracks,count,t,ship){
  if(!tracks.length)return
  for(let i=0;i<count;i++){
   let route=tracks[i%tracks.length],phase=t*(ship?12:19)/max(110,route.L)+i*2.397+.62
   let u=(1-cos(phase))*18,j=min(35,floor(u)),p=route.knots[j],n=route.knots[j+1]
   let x=p[0]+(n[0]-p[0])*(u-j),y=p[1]+(n[1]-p[1])*(u-j)
   if(!free(x,y,ship?33:17))continue
   place(ctx,x,y,ship?.047*sin(t*2+i):0,ship?.9:.8,()=>{
    if(sin(phase)*(n[0]-p[0])<0)ctx.scale(-1,1)
    if(ship){
     for(let j=0;j<4;j++)lines(ctx,[[-65-j*7+5*sin(t*2+j),12+j*4],[42-j*7,10+j*4]],seaInk,1)
     path(ctx,'#8d472d','M-56 -5Q0 6 55 -9L35 13L-39 13Z',ink,2)
     lines(ctx,[[-45,6],[43,3]],paper,1.5)
     for(let k=-1;k<=1;k++){
      let h=k===0?91:k<0?57:69
      place(ctx,k*27,-3,0,1,()=>{
       lines(ctx,[[0,0],[0,-h],[-29,0]],ink,1.4)
       path(ctx,red,'M0 '+(-h)+'q-9 -5 -21 4l21 2Z')
       for(let j=0;j<2;j++){
        let v=(-h+9)*(1-j*.47),a=h*.4-2
        path(ctx,lin(ctx,-5,0,22,0,'#d9bb85','#ffefcb','#fbf2d4'),'M-2 '+v+'q18 '+(a*.12)+' 29 -3q-9 '+a*.49+' -1 '+a+'q-18 -5 -30 3Z',ink,1.3)
        lines(ctx,[[2,v+4],[1,v+a-5]],'#937550',.9)
       }
      })
     }
    }else{
     ctx.translate(0,1.1*sin(8*t))
     path(ctx,'#8a4e2e','M-18 -12H14V-5H-18ZM18 -11Q23 -17 32 -12L38 -24L43 -19L40 -16L37 -16L33 -6H19Z',ink,1.3)
     for(let k=0;k<4;k++){let x=19+k%2*11;lines(ctx,[[x,-8],[x+5*sin(8*t+k*2),0]],ink,1.9)}
     path(ctx,paper,'M-17 -12Q-20 -33 3 -31Q14 -31 13 -12Z',ink,1.5)
     for(let j=-1;j<=1;j++)lines(ctx,[[j*7,-12],[j*7-3,-27]],'#ab764e',1.2)
     for(let x of [-11,9]){oval(ctx,ink,x,-4,6);oval(ctx,'#cc9760',x,-4,3.5);lines(ctx,[[x,-4],[x+4*cos(t*5),-4+4*sin(t*5)]],ink,1.3)}
     lines(ctx,[[9,-10],[20,-9]],ink,2)
    }
   })
  }
 }
 let serpent
 if(sea)for(let i=0;i<120;i++){
  const x=92+R()*(W-184),y=74+R()*750
  if(elevation(x,y)<-95&&clear(x,y,75)&&lanes.every(l=>l.knots.every(([u,v])=>hypot(x-u,y-v)>98))){serpent=[x,y];break}
 }
 S.move=(ctx,t)=>{
  travel(ctx,lanes,o.boats,t,true);travel(ctx,roads,o.wagons||0,t,false)
  if(serpent)place(ctx,...serpent,0,.79,()=>{
   for(let i=0;i<3;i++)place(ctx,i*25-31,sin(t*1.3+i)*3,0,1,()=>{
    path(ctx,paper,'M-13 1Q0 -36 15 0H9Q0 -21 -7 1Z',ink,1.2)
    lines(ctx,[[-18,4],[8,6],[14,5]],ink,.75)
   })
   path(ctx,paper,'M24 0Q39 -15 24 -32L21 -44L33 -39Q47 -46 56 -33L42 -28Q50 -13 36 0',ink,1.4)
   oval(ctx,ink,40,-36,2)
  })
 }
}
