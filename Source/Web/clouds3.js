// Cloud banks are painted once into small lit sprites, then drift in depth.
// Vessel and plane wakes sample earlier positions along the actual course.
function clouds3(S,id){
 const {W,b,o,R,zones=[]}=S,sea=id==='waves',p=sea?1:phase(o),night=p===3,dusk=p===2
 const weather=sea?['#427ad4','#295ab5','#477cda']:night?['#09142e','#203469','#73649a']:dusk?['#735c9c','#eb8387','#ffdda1']:['#457eca','#639fd5','#95c8e7']
 const colors=night?['#bbd6ff','#7588be','#495c94','#303d75']:dusk?['#fff7b9','#ffce97','#e99599','#a86e98']:['#fffefa','#f3f9ff','#c4dff9','#84add8']
 S.bg(...weather)
 const sun=W*.68,sz=night?64:72
 if(!sea){
  if((night&&o.moon)||dusk){
   const y=dusk?561:198
   glow(b,sun,y,393,night?'#9abbff68':'#fff8cba9')
   oval(b,night?'#fff8dc':'#fffae5',sun,y,sz)
   if(night)for(let i=0;i<14;i++){let a=R()*TAU,d=R()*51;oval(b,'#bcb1b439',sun+d*cos(a),y+d*sin(a),3+9*R())}
   glow(b,sun,y,133,'#fffde166')
  }
  if(night){for(let i=0;i<W*.42;i++)oval(b,'#edf5ffcb',R()*W,R()*765,R()**3*o.stars*.019)}
  else for(let i=0;i<93;i++){let x=R()*W,y=R()*888;path(b,null,'M'+x+' '+y+'q90 -13 199 -7','#fffef424',R()*4.6)}
 }else{
  for(let i=0;i<63;i++)glow(b,R()*W,R()*900,60+R()*250,i%3?'#13279521':'#bacafc33')
  for(let i=0;i<W*1.22;i++){
   let x=R()*W,y=R()*900
   path(b,null,'M'+x+' '+y+'q14 -7 26 -3t29 -1',i%3?'#7ae5ff23':'#093c712d',.7+2*R())
  }
 }
 // Build an organic cumulus silhouette, then shade individual billows
 // inside the clip. A second silhouette doubles as a sea shadow.
 const cloudRes=max(1.4,min(3.5,b.canvas.height/790))
 const clouds=[],cloudSeed=floor(R()*100000)
 for(let j=0;j<6;j++){
  let rand=rng(431+cloudSeed+j*922),layer=surface(400*cloudRes,229*cloudRes),c=layer.getContext('2d'),mask=surface(280,160)
  c.scale(cloudRes,cloudRes);c.translate(200,137)
  let lobes=[],sil=new Path2D()
  function add(x,y,r){
   lobes.push([x,y,r])
   sil.moveTo(x+r,y);sil.arc(x,y,r,0,TAU)
  }
  for(let k=-3;k<=3;k++){
   let x=k*37,y=4-rand()*24,r=31+rand()*24
   if(abs(k)<2){y-=rand()*20;r+=15}
   add(x,y,r)
   for(let n=0;n<8;n++){
    let a=rand()*TAU
    add(x+cos(a)*r*.94,y+sin(a)*r*.93,r*(.14+rand()*.26))
   }
  }
  for(let k=0;k<6;k++)add((k%2?1:-1)*(150+39*rand()),rand()*43-18,2+rand()*9)
  let m=mask.getContext('2d')
  m.scale(.7,.7);m.translate(200,137);path(m,'#052b65',sil)
  path(c,lin(c,0,-89,0,66,...colors),sil)
  c.save();c.clip(sil)
  lobes.sort((a,b)=>a[1]-b[1])
  for(let [x,y,r] of lobes){
   let h=min(1,max(0,(y+64)/130))
   c.globalAlpha=.50+.40*(1-h)
   oval(c,lin(c,x-r*.22,y-r,x+r*.17,y+r,colors[h<.45?0:1],colors[h<.46?1:2],colors[h>.63?3:2]+'8f'),x,y,r)
   if(r>20)oval(c,'#fffde62e',x-r*.29,y-r*.51,r*.39,r*.23,-.26)
  }
  c.globalAlpha=1
  path(c,lin(c,0,-90,0,-19,colors[0]+'a1',colors[1]+'31',colors[2]+'00'),sil)
  c.restore()
  clouds.push({layer,mask})
 }
 function cloud(c,x,y,s,k,shadow=false){
  const cv=clouds[k%6]
  c.drawImage(shadow?cv.mask:cv.layer,x-200*s,y-137*s,400*s,229*s)
 }
 const cloudScale=sqrt((o.radius||80)/80)
 let N=round(o.cover*.19)
 let flotilla=Array.from({length:N},(_,i)=>({
  depth:.53+(i%3)*.29+R()*.14,
  start:(.13+i*.617+.11*R())%1, y:136+((i*387+82+R()*105)%687)
 }))
 if(!sea&&o.cover>36){
  // A distant bank creates a luminous horizon below the plane.
  for(let j=0;j<W/135+3;j++)cloud(b,j*147-116,869+R()*66,(1+R()*.52)*sqrt(cloudScale),j)
 }
 const mode=Number(o.anchor??(sea?2:1))
 const anchored=mode&&zones.length?skyBanks3(S,mode,colors,night,dusk):null
 const shore=mode===2&&anchored
 const banks=mode===2?growCoast(S,shore,night,dusk):growBanks(S,mode,(ctx,t,shadow)=>{
  if(mode===1&&anchored)anchored.cloud(ctx,t*o.wind*.01,shadow)
 })
 const routes=new Map()
 function traffic(c,t,v,idx,jet){
  let speed=sea?(jet?88:36):139
  let margin=sea?420:610,period=(W+margin*2)*(sea?1:o.plane===1?1.85:1.03)
  let n=(v*(W+2*margin)+speed*t)%period-margin
  let sign=idx%2?-1:1
  let base=sea?(jet?720-(idx-2)*250:194+(idx*264)%620):331
  const course=X=>{
   let dist=sign>0?X:W-X
   return base+91*sin(dist*.0035+idx*2.8)+(sea?25*sin(dist*.008+idx):0)
  }
  let route
  if(anchored){
   const key=idx+(jet?100:0)
   if(!routes.has(key))routes.set(key,anchored.route(course,sign,jet))
   route=routes.get(key)
  }
  function at(delay){
   let dist=n-delay*speed,x=sign>0?dist:W-dist
   if(route)return [x,route(x)]
   let y=course(x)
   // Apply continuous vertical displacement along the path to skirt
   // protected areas, so the entire wake traces the same curved route.
   for(let z of zones){
    let r=z.h*.5+(z.kind==="widget"?126:78),d=z.w*.5+211
    if(abs(x-z.x)>d||abs(y-z.y)>r)continue
    let side=base>=z.y?1:-1
    y+=side*(r-abs(y-z.y))*(.5+.5*cos((x-z.x)*PI/d))
   }
   return [x,y]
  }
  let [x,y]=at(0),[a,b]=at(.12)
  if(n>W+margin)return
  // At a blocked screen edge a vessel can recede before the shallows,
  // without its full wake ever crossing the beach.
  const visible=(x,y)=>shore?min(1,max(0,(shore.depth(x,y)-47)/42)):1
  let opacity=visible(x,y)
  let angle=Math.atan2(y-b,x-a)
  let travel=sea?(jet?314:224):471
  c.save()
  for(let j of [-1,1]){
   let pts=[]
   for(let k=0;k<=36;k++){
    let u=k/36,[X,Y]=at(u*travel/speed)
    let width=sea?3+u*(jet?52:38)+sin(31*u+t*2)*u*2:7+sin(7*u+t)*u*5
    let Y1=Y+width*j
    if(shore&&shore.depth(X,Y1)<20)break
    pts.push([X,Y1])
   }
   if(pts.length<2)continue
   c.globalAlpha=opacity
   let [endX,endY]=pts[pts.length-1],gradient=lin(c,x,y,endX,endY,'#fffffff8','#dbf9ff6a','#cceeff00')
   lines(c,pts,gradient,sea?2.6:2.1)
   for(let k=0;k<=62;k++){
    let u=(k/63+t*(sea?.34:.24))%1,q=u*(pts.length-1),i=floor(q),f=q-i
    let [x0,y0]=pts[i],[x1,y1]=pts[i+1],X=x0+(x1-x0)*f,Y=y0+(y1-y0)*f
    c.globalAlpha=opacity*(1-u)**2*(sea?.74:.48)
    oval(c,'#d8ffff',X+cos(k*3)*7,Y+sin(17*k)*(3+u*10),2+u*(sea?1:6))
   }
  }
  c.restore()
  if(!opacity)return
  place(c,x,y,angle,sea?1.12:.9,()=>{
   c.globalAlpha=opacity
   if(!sea){
    // Scarlet prop plane with two-tone wings and transparent canopy.
    path(c,'#c33734','M-48 0L-63 -36L-42 -34L-19 -5Z')
    path(c,'#fff8d9','M-58 -25L-60 -31L-40 -30L-35 -24Z')
    path(c,'#a83727','M-7 0L33 -38H52L22 2Z')
    path(c,lin(c,0,-13,0,14,'#fffef3','#fbe6c7','#eb4931','#a42e32'),'M-68 0Q8 -24 65 -10Q82 0 65 11Q8 20 -68 0')
    path(c,'#234563','M-20 -10Q-14 -29 6 -26L27 -12Z','#fff5da',2)
    lines(c,[[2,-24],[5,-12]],'#f9fcf5',2);oval(c,'#b6f4fff0',12,-20,8,2,.49)
    path(c,lin(c,0,0,0,49,'#ff9f5d','#f05234','#ad2427'),'M20 1L-24 50L-52 48L-17 3Z','#ffeab5',1)
    path(c,'#fff7da','M-40 33L-10 34L-18 41L-46 40Z')
    oval(c,'#274164',63,0,6,13);oval(c,'#ffd482',76,0,8,7)
    oval(c,'#fffdfa65',74,0,4,46)
    oval(c,'#eff7fa',74,0,2,2+43*abs(sin(t*22)))
    oval(c,'#f9d947',74,0,6)
    if(night){
     glow(c,-57,-33,13,'#ff667ccc')
     glow(c,75,0,11+10*max(0,sin(t*4)),'#ffedaaa6')
    }
    return
   }
   if(sign<0)c.scale(1,-1)
   oval(c,'#0631697d',-6,14,52,16)
   path(c,jet?'#f7f9fc':'#ca6f37','M-47 -12Q4 -26 57 0Q4 26 -47 12Z','#eefeff',3.2)
   if(jet){
    path(c,'#183e61','M-17 -10Q12 -15 35 0Q12 15 -17 10Z')
    box(c,'#c8efff',-13,-9,24,18);box(c,'#f2c493',-37,-8,15,16)
    for(let i=-6;i<=6;i+=6)box(c,'#4785aa',-11,i,14,2)
    box(c,'#f5f9ff',-1,-8,10,16)
   }else{
    path(c,'#f6d592','M-43 -8Q8 -20 47 0Q8 20 -43 8Z')
    c.save();c.transform(1,.12,-.45,-.97,-14,14)
    path(c,'#10346b85','M-48 5Q-9 -51 10 -59L17 3Z');c.restore()
    c.rotate(.07*sin(t*.73+idx))
    path(c,lin(c,0,-55,0,6,'#ffffff','#fffefa','#b4d5e9'),'M-47 -5Q-29 -47 12 -62L14 4Q-11 -10 -47 -5Z','#e6f3ff',1.3)
    path(c,'#f15e33','M-28 -35Q-7 -55 12 -62L12 -47Q-9 -44 -28 -35')
    path(c,lin(c,20,0,57,-48,'#e8f6ff','#fffaf1'),'M18 -48Q33 -11 52 0Q31 -8 21 -5Z')
    lines(c,[[12,-66],[15,4]],'#b28259',2)
    path(c,'#ff6250','M12 -66L-6 -63L12 -59Z')
    lines(c,[[12,-62],[52,0]],'#f6e6becc',.9)
   }
  })
 }
 function flock(c,t){
  for(let i=0;i<o.birds;i++){
   let unit=i%5,side=unit%2?1:-1
   let x=((sea?W*.51:W*.16)+t*(sea?43:54)-unit*47+W*floor(i/5)*.38+W+110)%(W+110)-55
   let y=(sea?272:557)+55*sin(t*.32+unit*.2)+side*22*unit+(i>=5?-189:0)
   let fade=1
   for(let z of zones){
    let dist=hypot(max(0,abs(x-z.x)-z.w/2),max(0,abs(y-z.y)-z.h/2))
    fade=min(fade,max(0,(dist-12)/45))
   }
   if(!fade)continue
   const beat=sin(t*4.5+i)*(.55+.45*sin(t*.95+i*.3))
   place(c,x,y,.16*cos(t*.32+i),.88-.08*unit,()=>{
    c.globalAlpha=fade
    if(sea){
     oval(c,'#0937785a',-7,28,12,4)
     for(let side of [-1,1]){c.save();c.scale(1,side*(.85+.13*beat))
      path(c,'#fffff5','M4 0Q16 22 -18 44Q0 16 -5 1Z');path(c,'#1a3654','M-18 44L-4 32L-10 32Z');c.restore()}
     oval(c,'#ffffff',0,0,14,5);path(c,'#ffb548','M11 -2L19 0L11 2Z')
    }else{
     let p=new Path2D(),h=beat*18-6
     p.moveTo(-27,h+3);p.quadraticCurveTo(-13,h-8,0,2);p.quadraticCurveTo(10,h-6,24,h+3)
     path(c,null,p,'#214667',3.3);oval(c,'#183655',0,2,5,2.8)
    }
   })
  }
 }
 let glints=Array.from({length:326},()=>[R()*W,R()*900,1+R()*7]).filter(([x,y])=>!shore||shore.depth(x,y)>28)
 S.move=(c,t)=>{
  if(sea||night){
   for(let [x,y,s] of glints){
    let bright=max(0,sin(t*1.31+x+y*.73))
    if(!bright)continue
    c.globalAlpha=.53*bright
    if(sea)oval(c,'#c8feff',x+cos(t*.81+y)*6,y,s,1.3)
    else if(o.stars)oval(c,'#e6fcff',x,y,.24*s*o.stars*.01)
    if(bright>.96&&s>6){
     let r=(bright-.96)*205*(sea?1:o.stars/100)
     if(r>0){box(c,'#fff',x-r,y-1,r*2,2);box(c,'#fff',x-1,y-r,2,2*r)}
    }
   }
   c.globalAlpha=1
  }
  let wind=t*o.wind*.01
  function layer(shadow){
   c.save()
   if(shadow){c.translate(48,74);c.globalAlpha=.44}
   flotilla.forEach(({depth,start,y},i)=>{
    let margin=max(280,260*cloudScale)
    let x=((W+2*margin)*start+wind*depth*16)%(W+2*margin)-margin
    let Y=y+12*sin(wind*.18+i)
    let fade=1
    for(let z of zones){
     let dist=hypot(max(0,abs(x-z.x)-z.w/2),max(0,abs(Y-z.y)-z.h/2))
     fade=min(fade,max(0,(dist/(depth*cloudScale)-26)/130))
    }
    c.globalAlpha=(shadow ? .44 : 1)*fade
    const birth=S.progress===1?1:growthEase((S.progress-start*.27)/.65)
    if(fade>0&&birth>0)cloud(c,x,Y,birth*depth*cloudScale*(1+.04*cos(.33*wind+i)),i,shadow)
   })
   c.globalAlpha=shadow ? .44 : 1
   if(mode!==2)banks(c,t,shadow)
   c.restore()
  }
  if(mode===2)banks(c,t)
  if(sea){
   layer(true)
   for(let i=0;i<o.boats;i++)traffic(c,t,(.38+i*.24)%1,i,false)
   for(let i=0;i<o.yachts;i++)traffic(c,t,(.58+i*.27)%1,i+2,true)
  }else if(o.plane)traffic(c,t,.39,0,false)
  layer(false)
  if(!night)flock(c,t)
 }
}

// Sample a common signed distance field once per desktop layout. The smooth
// minimum bridges narrow gaps without bounding an entire group in a rectangle.
function skyBanks3(S,mode,colors,night,dusk){
 const {W,o,zones}=S,cloud=mode===1,R=rng(5326+(o.seed||0))
 const scale=max(.5,min(2,(o.anchorSize??100)*.01))
 const spread=scale*(cloud?sqrt((o.radius||80)/80):1),k=74*sqrt(spread)
 const pitch=4,pad=120,n=Math.ceil((W+pad*2)/pitch)+2,m=Math.ceil((900+pad*2)/pitch)+2
 const field=new Float32Array(n*m).fill(300)
 for(let z of zones){
  const a=z.w*.5,b=z.h*.5,r=min(a,b)*.85
  const extra=(z.kind==='widget'?76:55)*spread*(cloud?.65:1)
  const x0=max(0,floor((z.x-a-extra-183+pad)/pitch)),x1=min(n,(z.x+a+extra+183+pad)/pitch+1)
  const y0=max(0,floor((z.y-b-extra-183+pad)/pitch)),y1=min(m,(z.y+b+extra+183+pad)/pitch+1)
  for(let j=y0;j<y1;j++){
   let v=abs(j*pitch-pad-z.y)-b+r
   for(let i=x0;i<x1;i++){
    let u=abs(i*pitch-pad-z.x)-a+r,index=j*n+i
    let d=u>0&&v>0?sqrt(u*u+v*v):max(u,v)
    d-=r+extra
    let prev=field[index],h=max(0,k-abs(prev-d))
    field[index]=min(prev,d)-h*h/(4*k)
   }
  }
 }
 for(let j=0;j<m;j++)for(let i=0;i<n;i++){
  let index=j*n+i
  if(field[index]>169)continue
  let x=i*pitch-pad,y=j*pitch-pad
  field[index]+=min(1,spread)*(12*sin(.032*x+.015*y+sin(.029*y))+8*cos(.041*y-.016*x)+4.5*sin(.077*y+.063*x)+1.4*cos(.18*x-.13*y))
 }
 function depth(x,y){
  let X=(x+pad)/pitch,Y=(y+pad)/pitch,i=floor(X),j=floor(Y)
  if(i<0||j<0||i>=n-1||j>=m-1)return 300
  let u=X-i,v=Y-j,q=j*n+i
  return (field[q]*(1-u)+field[q+1]*u)*(1-v)+(field[q+n]*(1-u)+field[q+n+1]*u)*v
 }
 // Choose open water or air along each course with a short dynamic
 // program. The route is computed once per craft. A smoothing pass removes
 // sharp changes of heading and the wake samples the same continuous curve.
 function route(course,sign,jet){
  const dx=28,dy=16,rows=53,cols=Math.ceil(W/dx)+11
  let cost=new Float32Array(rows),prev=new Uint8Array(cols*rows)
  for(let i=0;i<cols;i++){
   let x=(i-5)*dx,target=course(x),next=new Float32Array(rows)
   for(let j=0;j<rows;j++){
    let y=34+j*dy,d=depth(x,y),clear=cloud?126:jet?84:sign>0?104:160
    let v=((target-y)/94)**2+min(66,(max(0,clear-d)/10)**2)
    let best=Infinity
    for(let k=max(0,j-2);k<=min(rows-1,j+2);k++){
     let q=cost[k]+(j-k)**2*1.15
     if(q<best){best=q;prev[i*rows+j]=k}
    }
    next[j]=best+v
   }
   cost=next
  }
  let j=cost.indexOf(min(...cost)),ys=new Float32Array(cols)
  for(let i=cols-1;i>=0;i--){
   ys[i]=j*dy+34
   j=prev[i*rows+j]
  }
  for(let k=0;k<6;k++){
   let old=ys.slice()
   for(let i=1;i<cols-1;i++)ys[i]=(old[i-1]+2*old[i]+old[i+1])*.25
  }
  return x=>{
   let q=x/dx+5,i=floor(q),u=q-i
   if(i<=0)return ys[1]
   if(i>=cols-2)return ys[cols-2]
   let a=ys[i-1],b=ys[i],c=ys[i+1],d=ys[i+2]
   return b+.5*u*(c-a+u*(2*a-5*b+4*c-d+u*(3*(b-c)+d-a)))
  }
 }
 if(cloud){
  // Large billows share an opaque, shaded core. Sunlit scallops wrap
  // around the entire bank, including the inlets between nearby files.
  const bw=W+2*pad,bh=900+2*pad,detail=max(1,min(2.4,S.canvas.height/900))
  const layer=surface(bw*detail,bh*detail),c=layer.getContext('2d')
  c.scale(detail,detail)
  const mask=surface(bw*.5,bh*.5),s=mask.getContext('2d')
  c.translate(pad,pad);s.scale(.5,.5);s.translate(pad,pad)
  const lobes=[],wisp=[],size=min(1.55,sqrt(spread)),step=35*size
  for(let Y=-108;Y<1005;Y+=step)for(let X=-108;X<W+105;X+=step){
   let x=X+step*(.1+.8*R()),y=Y+step*(.1+.8*R()),d=depth(x,y)
   if(d>6)continue
   let r=(34+R()*23+min(27,-d*.38))*size
   lobes.push([x,y,r])
   if(d<-53*size)continue
   for(let i=0;i<9;i++){
    let a=i*.7+R()*.5,q=(.88+R()*.15)*r
    lobes.push([x+cos(a)*q,y+sin(a)*q,r*(.13+R()*.31)])
   }
   if(S.decor!==false&&R()<.5){
    let a=R()*TAU
    wisp.push([x+cos(a)*r*1.55,y+sin(a)*r*1.5,1+R()*6])
   }
  }
  lobes.sort((a,b)=>a[1]-b[1])
  for(let [x,y,r] of lobes){
   oval(s,'#052b65',x,y,r)
   oval(c,colors[0],x-3*size,y-7*size,r)
  }
  let daylight=!night&&!dusk
  for(let [x,y,r] of lobes){
   let h=depth(x,y+r*.88)>15,lit=depth(x-5,y-r)>14
   let top=lit?colors[0]:daylight?r>39?'#eaf4ff':'#ddecfb':colors[1]
   let mid=h?colors[2]:daylight?'#d6e8f7':colors[1]
   let g=lin(c,x-r*.34,y-r,x+r*.22,y+r,top,mid,colors[h?3:2])
   oval(c,g,x,y,r)
   if(r>27)oval(c,colors[0]+(lit?'45':'1f'),x-r*.26,y-r*.56,r*.4,r*.2,-.26)
  }
  return {route,cloud(ctx,t,shadow){
   let dx=2.8*sin(t*.34),dy=3.5*sin(t*.51)
   if(!shadow&&S.id!=='waves'){
    ctx.save();ctx.globalAlpha*=.16
    ctx.drawImage(mask,dx-pad+19,dy-pad+35,bw,bh)
    ctx.restore()
   }
   ctx.drawImage(shadow?mask:layer,dx-pad,dy-pad,bw,bh)
   if(!shadow)for(let [x,y,r] of wisp)oval(ctx,colors[1]+'de',x+dx+6*sin(t*.58+x),y+dy+3*cos(t*.7+y),r)
  }}
 }

 // Colour shallow water, wet sand, and wind-blown dunes from the same
 // distance field used by the travelling crests below.
 const layer=surface(W,900),c=layer.getContext('2d')
 const img=c.createImageData(layer.width,900),data=img.data
 for(let y=0;y<900;y++)for(let x=0;x<layer.width;x++){
  let d=depth(x,y)
  if(d>=145)continue
  let col=coastRamp[max(0,round(d)+200)],q=(y*layer.width+x)*4
  let grain=R()*11-5.5+sin(.063*x+.025*y)*3+sin(.037*x-.071*y)*2.6
  if(d>-7&&d<38&&R()<.118)grain+=40*R()
  data[q]=col[1]+grain;data[q+1]=col[2]+grain;data[q+2]=col[3]+grain;data[q+3]=col[4]
 }
 c.putImageData(img,0,0)
 // Each marching-squares contour is reusable. Adjacent strokes fade into
 // one another so breaking waves advance smoothly even around a peninsula.
 let crests=Array.from({length:41},()=>new Path2D())
 for(let j=0;j<m-1;j++)for(let i=0;i<n-1;i++){
  let x=i*pitch-pad,y=j*pitch-pad
  if(x<-8||x>W+4||y<-8||y>904)continue
  let q=j*n+i,a=field[q],b=field[q+1],d=field[q+n],e=field[q+n+1]
  let lo=max(0,Math.ceil((min(a,b,d,e)+14)/2)),hi=min(40,floor((max(a,b,d,e)+14)/2))
  for(let h=lo;h<=hi;h++){
   let level=2*h-14,path=crests[h],start=true
   function mark(X,Y){if(start)path.moveTo(X,Y);else path.lineTo(X,Y);start=!start}
   if((a<level)!==(b<level))mark(x+pitch*(level-a)/(b-a),y)
   if((b<level)!==(e<level))mark(x+pitch,y+pitch*(level-b)/(e-b))
   if((e<level)!==(d<level))mark(x+pitch*(level-d)/(e-d),y+pitch)
   if((d<level)!==(a<level))mark(x,y+pitch*(level-a)/(d-a))
  }
 }
 let bubbles=[],trees=[]
 for(let i=0;i<W*4.5;i++){
  let x=R()*W,y=R()*900,d=depth(x,y)
  if(d>-9&&d<50)bubbles.push([x,y,d,R()])
  if(d<-13){
   oval(c,R()<.5?'#ce8b483e':'#fffcdb98',x,y,R()*1.93,R()*.95)
   if(S.decor!==false&&d>-49&&x>33&&x<W-33&&y>74&&y<870&&trees.length<9&&S.free(x,y-32,32)&&S.free(x,y,13)&&trees.every(a=>hypot(a[0]-x,a[1]-y)>233)){
    trees.push([x,y,.71+R()*.46,R()<.5?1:-1])
   }
  }
 }
 for(let [x,y,z,sign] of trees)place(c,x,y,0,z,()=>{
  oval(c,'#a676503c',9,5,23,8,.26)
  let tilt=R()*.64-.32,twist=R()*2
  c.rotate(tilt)
  for(let shadow of [true,false]){
   c.save()
   if(shadow){c.transform(1,0,-.65,-.46,0,0);c.globalAlpha=.15}
   c.scale(sign,1)
   path(c,shadow?'#433034':'#905433','M-4 0Q11 -14 7 -40L11 -40Q15 -14 4 0Z')
   if(!shadow)path(c,null,'M0 -3Q10 -17 9 -38','#e7ab60',2)
   for(let j=0;j<9;j++){
    let a=j*2.8+twist,l=.69+.33*sin(j*6.87+twist)**2
    place(c,9,-39,a,l,()=>{
     let shade=j%3
     path(c,shadow?'#403339':['#126153','#287847','#388647'][shade],'M0 0Q12 -18 34 -1L23 -2L25 1L16 0L17 3L10 2L9 4Z')
     if(!shadow)path(c,['#419f53','#6abf51','#a2ce52'][shade],'M0 0Q12 -18 34 -1Q19 -7 0 0')
    })
   }
   if(!shadow)oval(c,'#dfa73e',10,-38,2.5)
   c.restore()
  }
 })
 if(night||dusk){
  c.globalCompositeOperation='source-atop'
  box(c,night?'#15274eaf':'#ff796a42',0,0,W,900)
 }
 return {depth,route,coast(ctx,t,fade=1){
  ctx.save()
  ctx.globalAlpha=fade
  ctx.drawImage(layer,0,0)
  ctx.strokeStyle=night?'#a7cdf9':'#fffefa';ctx.lineCap='round'
  function front(f,width,opacity){
   let i=floor(f),u=f-i
   ctx.lineWidth=width
   ctx.globalAlpha=fade*opacity*(1-u);ctx.stroke(crests[i])
   ctx.globalAlpha=fade*opacity*u;ctx.stroke(crests[i+1])
  }
  let tide=5.9+2.65*sin(t*1.36)
  front(tide+1,9,.25)
  front(tide,3.7,.94)
  for(let i=0;i<2;i++){
   let u=(t*.14+i*.5)%1,alpha=sin(PI*u)**2
   front(38-u*34,6.3,.18*alpha)
   front(38-u*34,2.9,.83*alpha)
  }
  for(let [x,y,d,phase] of bubbles){
   let a=max(0,sin(t*2.2+d*.22+phase*5))
   if(a<.2)continue
   ctx.globalAlpha=fade*.85*a
   oval(ctx,'#fffefa',x+1.9*sin(y+t),y+1.8*cos(t+x),.7+phase*a*2.5,.6+phase)
  }
  ctx.restore()
 }}
}

const coastRamp=(()=>{
 const stops=[[-200,238,215,184,255],[-35,250,230,206,255],[-15,255,240,212,255],[-7,245,207,152,255],[0,250,225,180,255],[11,181,241,210,252],[32,73,223,217,242],[76,24,187,207,160],[145,4,155,189,0]]
 const ramp=[]
 for(let i=-200;i<=145;i++){
  let j=1
  while(stops[j][0]<i)j++
  let a=stops[j-1],b=stops[j],u=(i-a[0])/(b[0]-a[0])
  ramp.push(a.map((v,k)=>v+(b[k]-v)*u))
 }
 return ramp
})()
