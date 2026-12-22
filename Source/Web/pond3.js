// A shallow garden pool. All lengths are expressed on a 900-unit artboard.
// Fish use an articulated midline, with markings attached to its local normals.
function pond3(S) {
 const {W,o,b}=S, H=900, seed=Number(o.seed||0), clamp=(v,a,b)=>min(b,max(a,v))
 const zones=S.zones||S.pts.map(([x,y,r])=>({x,y,w:r*1.42,h:r*1.42,kind:'icon'}))
 // Retain only lightweight simulation state. The canvas can be rebuilt on
 // every drag without resetting the fish to their original locations.
 const memory=pond3.memory||(pond3.memory=new WeakMap())
 const saved=S.canvas&&memory.get(S.canvas)
 const resume=saved&&saved.seed===seed?saved:null
 const inside=(x,y,z,r=0)=>abs(x-z.x)<z.w*.5+r&&abs(y-z.y)<z.h*.5+r
 const R=rng(9135+seed)
 const ratio=b.canvas.height/H
 const front=surface(b.canvas.width,b.canvas.height),f=front.getContext('2d')
 f.scale(ratio,ratio)
 // A cool, shaded bed with brushy pools of sunlight.
 box(b,lin(b,W*.15,0,W*.8,H,'#0c4749','#317f72','#0f6c72','#074455'),0,0,W,H)
 glow(b,W*.54,123,689,'#92d99ad0')
 glow(b,W*.27,678,496,'#18b3aaad')
 glow(b,W*.83,510,443,'#12484a91')
 for(let i=0;i<W*.085;i++)glow(b,R()*W,R()*H,40+R()*220,i%3?'#063e491d':'#dbf4ad32')
 // Submerged stones and strands of eelgrass recede toward the deep water.
 for(let i=0;i<W*.19;i++){
  const a=R()*TAU,d=.41+.21*R(),x=W*(.5+d*cos(a)),y=H*(.5+d*sin(a)),r=8+R()**2*61
  place(b,x,y,a*2,1,()=>{
   oval(b,'#062d3f34',r*.13,r*.21,r,r*.63)
   oval(b,lin(b,-r,0,r,r,'#88c6933e','#25686876','#073e4985'),0,0,r,r*.65)
  })
 }
 for(let i=0;i<24;i++){
  let x=R()*W,y=(i%2?924:-15)
  for(let j=0;j<12;j++)place(b,x,y,i%2?R()*2-1:PI+R()*2-1,.5+R()*1.3,()=>{
   path(b,lin(b,0,0,0,-218,'#093e4988','#0f626459','#89cfae54'),'M0 0 C-76 -119 60 -152 19 -220 C86 -144 -45 -110 9 0Z')
  })
 }
 // Project refracted samples onto a low-resolution irradiance map. Caustic
 // folds occur where the surface slope focuses many rays on the same patch.
 const scale=clamp(ratio*.62,.26,.78),cw=round(W*scale),ch=round(H*scale)
 const phase=R()*10
 const lightKey=[cw,ch,seed].join('.')
 let caustics=pond3.lightKey===lightKey?pond3.light:null
 if(!caustics){
 caustics=surface(cw,ch)
 const ca=caustics.getContext('2d')
 const light=new Float32Array(cw*ch),pic=ca.createImageData(cw,ch)
 const lut=Float32Array.from({length:16384},(_,i)=>Math.sin(i*TAU/16384))
 const frequency=16384/TAU
 const xlim=cw*2+30,ylim=ch*2+30
 const shifts=new Float32Array(xlim+30)
 for(let i=-30;i<xlim;i++){
  const x=i*.5/scale
  shifts[i+30]=-x*.019+.93*cos(x*.028)+PI*.5
 }
 for(let j=-30;j<ylim;j++){
  const y=j*.5/scale,offset=y*.021+phase+1.2*sin(y*.032)
  for(let i=-30;i<xlim;i++){
  const x=i*.5/scale
  let a=lut[((x*.043+offset)*frequency)&16383],d=lut[((y*.058+shifts[i+30])*frequency)&16383]
  let z=lut[(((x-y)*.052+.88*lut[((x*.042+y*.031)*frequency)&16383]+phase)*frequency)&16383]
  let X=(x+16*a+9*z+4*d)*scale,Y=(y+15*d-12*z+6*a)*scale
  if(X<0||Y<0||X>=cw-1||Y>=ch-1)continue
  let k=floor(X)+floor(Y)*cw,u=X-floor(X),v=Y-floor(Y)
  light[k]+=(1-u)*(1-v);light[k+1]+=u*(1-v);light[k+cw]+=(1-u)*v;light[k+cw+1]+=u*v
  }
 }
 for(let i=0;i<light.length;i++){
  let k=i*4
  pic.data[k]=222;pic.data[k+1]=255;pic.data[k+2]=208;pic.data[k+3]=min(132,max(0,(light[i]-4)*8))
 }
 ca.putImageData(pic,0,0)
 pond3.lightKey=lightKey
 pond3.light=caustics
 }
 // Shape the base of each lotus leaf once. Veins, stippling and the shaded
 // rim use the same irregular boundary. Soft contact shadows stay in water.
 function lotus(x,y,r,angle,palette,rand,anchor=false){
  const colors=[
   ['#edf68b','#aed861','#61a652','#39775a'],['#bdeaa0','#64bd80','#2f955f','#237561'],
   ['#d2f18a','#8cca62','#46a566','#226757'],['#86d69b','#48ae84','#237e6b','#165b5f'],
   ['#6fb296','#3c8977','#206865','#1a545a']
  ][palette]
  const s=r*.01,seedAngle=rand()*6,lobes=6+floor(rand()*5)
  const edge=a=>97+3*cos(a*lobes+seedAngle)+1.7*sin(a*11)+2.4*cos(3*a+seedAngle)+.9*cos(26*a)
  place(f,x,y,angle,s,()=>{
   f.scale(1,.92)
   const p=new Path2D(),cut=.10+.16*rand()
   p.moveTo(-4,0)
   for(let i=0;i<=123;i++){
    let a=cut+i*(TAU-2*cut)/123
    let d=edge(a)-8*max(0,1-min(i,123-i)/3)
    p.lineTo(cos(a)*d,sin(a)*d)
   }
   p.closePath()
   const dx=cos(angle-.92),dy=-sin(angle-.92)
   f.save();f.translate(dx*9,dy*9);path(f,'#00263670',p,'#00394387',2.5)
   f.translate(dx*11,dy*11);path(f,'#06363439',p);f.restore()
   path(f,lin(f,-98*dx,-98*dy,96*dx,96*dy,...colors),p,'#144f44',2.5)
   f.save();f.clip(p)
   for(let a=cut;a<TAU-cut;a+=.34+rand()*.13){
    let p1=new Path2D();p1.moveTo(-4,0)
    for(let k=0;k<2;k++){let v=a+.28*k;p1.lineTo(103*cos(v),103*sin(v))}
    p1.closePath();path(f,rand()<.6?'#f8ffb411':'#125a5012',p1)
    place(f,-4,0,a,1,()=>{
     path(f,null,'M0 0 Q49 -7 98 1','#16544246',1.45)
     path(f,null,'M0 0 Q53 -4 98 2','#f4ffbd69',1.03)
     for(let k of [26,44,62])for(let j of [-1,1]){
      path(f,null,'M'+k+' -2q14 '+(j*4)+' 25 '+(j*(8+rand()*5)),'#c3ef9359',.94)
     }
    })
   }
   for(let j=0;j<75;j++){
    let a=rand()*TAU,d=sqrt(rand())*100
    oval(f,j%2?'#0c423d13':'#ffeeac23',cos(a)*d,sin(a)*d,rand()*1.75)
   }
   path(f,null,p,lin(f,dx*-92,dy*-92,dx*83,dy*83,'#ffffb6ce','#fff99474','#124f4833'),4.1)
   f.restore()
   oval(f,'#ebf692ac',-4,1,3.5,2.6)
   if(!anchor)for(let i=0;i<4;i++){
    let a=1.2+rand()*4,d=36+rand()*42,X=d*cos(a),Y=d*sin(a),s=1.3+rand()**2*5.8
    oval(f,'#00474165',X+dx*s*.42,Y+dy*s*.76,s*1.1)
    oval(f,lin(f,X-dx*s,Y-dy*s,X+dx*s,Y+dy*s,'#eeffdf','#348471','#cbf9bb'),X,Y,s)
    oval(f,'#ffffffec',X-dx*s*.43,Y-dy*s*.45,s*.31)
   }
  })
 }
 function bloom(x,y,r,rand){
  place(f,x,y,rand()*TAU,r/67,()=>{
   glow(f,5,10,90,'#143933e8')
   const pale=rand()<.25
   for(let tier=0;tier<3;tier++){
    let petals=[11,9,7][tier]
    for(let j=0;j<petals;j++){
     let size=(1-.225*tier)*(rand()*.13+.91)
     place(f,0,0,TAU*j/petals+.41*tier+rand()*.16,size,()=>{
      const petal='M1 5 C-17 -7 -26 -32 0 -68 C13 -47 33 -23 1 5Z'
      path(f,lin(f,0,0,0,-68,'#c25869','#fff5cd',pale?'#fffbef':'#ffced8',pale?'#fcb6ba':'#ff6b9a'),petal,'#b55d7469',1.6)
      path(f,'#ffffff63','M0 -5 Q-5 -30 0 -68 C-19 -31 -8 -18 0 -5Z')
      path(f,null,'M0 -63 Q10 -33 2 -15','#fff7f8b3',1.35)
     })
    }
   }
   oval(f,'#cf5837',0,0,14)
   for(let j=0;j<26;j++){
    let a=j*2.4,d=9+rand()*7
    oval(f,j%2?'#ffdf66':'#fff499',d*cos(a),d*sin(a),2.3,3.2,a)
   }
   oval(f,'#fbba3d',0,0,7)
   for(let a=0;a<TAU;a+=1.05)oval(f,'#925c2e7a',cos(a)*4,sin(a)*4,1.2)
  })
 }
 const pads=[],flowers=[],sparkles=[]
 // Cluster pads along banks, leaving a diagonal channel for the school.
 const banks=[[.08,.06,17],[.94,.91,16],[.1,.96,9],[.96,.08,7],[.68,.18,4],[.26,.61,4]]
 for(let [a,d,n] of banks){
  let rand=rng(552+round(a*9221+d*913)+seed)
  for(let j=0;j<round(n*o.density/100);j++){
   let r=j===0?86:24+68*rand()**1.45
   for(let k=0;k<11;k++){
    let v=rand()*TAU,l=sqrt(rand())*(j?1:.29)*(n>6?246:115)
    let x=a*W+cos(v)*l*1.27,y=H*d+sin(v)*l*.78
    if(x< -r*.35||y< -r*.35||x>W+r*.35||y>H+r*.35||pads.some(p=>hypot(x-p.x,y-p.y)<(p.r+r)*.81))continue
    pads.push({x,y,r,angle:rand()*TAU,palette:floor(rand()*4),seed:floor(rand()*1e6),flower:rand()*100<o.flower})
    break
   }
  }
 }
 // First pack the entire bank, then subtract obstacles. Moving one file
 // changes only the nearby leaves, not the random layout of the entire bank.
 for(let i=pads.length-1;i>=0;i--){
  let {x,y,r}=pads[i]
  if(!S.free(x,y,r+7))pads.splice(i,1)
 }
 pads.sort((a,b)=>b.r-a.r)
 for(let p of pads){
  const {x,y,r,angle,palette,seed,flower}=p,rand=rng(seed)
  lotus(x,y,r,angle,palette,rand)
  if(flower&&r>31)flowers.push([x+cos(angle)*r*.57,y+sin(angle)*r*.57,min(65,r*.78),rand])
  let a=angle+1.9
  for(let j=0;j<13;j++){
   let X=x+cos(a)*r*1.23+rand()*52-26,Y=y+sin(a)*r*1.17+rand()*48-24
   let z=1.5+rand()**2*5.3
   if(!S.free(X,Y,5))continue
   oval(f,'#123e407a',X,Y+z*.38,z)
   oval(f,j%3?'#c0dc7c':'#73c588',X,Y,z,z*.76,j)
  }
  if(r>50)sparkles.push([x-cos(angle)*r*.6,y-sin(angle)*r*.55,rand()*TAU])
 }
 for(let flower of flowers)bloom(...flower)
 // A muted pad supports each item without obscuring its label. On widgets
 // groups of leaves blossom just outside the corners rather than underneath.
 const accents=[]
 if(S.decor!==false)for(let z of zones){
  let {x,y,w,h,kind}=z,widget=kind==='widget',u=clamp(max(w,h)*.67,21,90)
  let rand=rng(31424+seed+round(x*7+y*21))
  // The footprint stays open. Leaves gather beyond its corners.
  if(o.density<=0)continue
  for(let sign of widget?[-1,1]:[-1]){
   for(let k of [sign,-sign]){
    let cx=x+k*(w*.5+u*.44),cy=y-k*(h*.5+u*.17)
    let r=clamp(u*.46,12,34)
    if(cx<r||cy<r||cx>W-r||cy>H-r||zones.some(q=>q!==z&&inside(cx,cy,q,r*.88))||accents.some(p=>hypot(p[0]-cx,p[1]-cy)<r*2))continue
    accents.push([cx,cy])
    lotus(cx,cy,r,k*.64,rand()<.5?1:2,rand)
    lotus(cx-k*r*.69,cy-r*.6,r*.58,2.2,0,rand)
    if(o.flower>0&&(widget||kind==='folder'||rand()*100<o.flower))bloom(cx+k*r*.53,cy+r*.16,r*.8,rand)
    break
   }
  }
 }
 const widths=[3,10,14,17,20,21.5,22,22,21.5,20,19,17.5,15.5,13.5,11.5,10,8.5,7,6,5.5,5.5]
 const school=[],ripples=[]
 const layout=new Set(zones.map(z=>[round(z.x),round(z.y),round(z.w),round(z.h)].join('/')))
 if(resume&&o.ripples>0){
  if(resume.W===W)ripples.push(...resume.ripples.slice(-34))
  if(resume.W===W&&abs(layout.size-resume.layout.size)<=4){
   for(let z of zones){
    if(resume.layout.has([round(z.x),round(z.y),round(z.w),round(z.h)].join('/')))continue
    if(ripples.length>=40)break
    ripples.push({x:z.x,y:z.y,start:null,base:clamp(max(z.w,z.h)*.49,25,88)})
   }
  }
 }
 const snapshot={seed,W,layout,ripples,school,t:resume?.t??null}
 if(S.canvas)memory.set(S.canvas,snapshot)
 // Spawn in loosely paired groups with a shared initial bearing. Deterministic
 // seeds keep the same individual markings when a setting changes.
 for(let i=0;i<o.fish;i++){
  if(resume?.school[i]){
   const fish=resume.school[i]
   school.push({...fish,x:fish.x*W/resume.W})
   continue
  }
  let rand=rng(891+seed+i*13273),leader=i%3?school[i-1]:null
  let a=leader?leader.a+rand()*.9-.45:rand()*TAU,size=.70+rand()*.54
  let best=-Infinity,candidate
  for(let j=0;j<76;j++){
   const x=W*(.095+.81*rand()),y=H*(.14+.72*rand())
   let clear=min(238,...pads.map(p=>hypot(p.x-x,p.y-y)-p.r+61))
   // Approximate each tapered body with three capsules while picking its
   // starting point so the scene opens without tangled tails.
   for(let p of school)for(let u of [-104,-34,32])for(let v of [-104,-34,32]){
    let dx=p.x+cos(p.a)*p.size*u-x-cos(a)*size*v
    let dy=p.y+sin(p.a)*p.size*u-y-sin(a)*size*v
    clear=min(clear,hypot(dx,dy))
   }
   let score=clear-(leader ? .09*hypot(leader.x-x,leader.y-y):0)-(S.free(x,y,84)?0:410)
   if(score>best){best=score;candidate={x,y}}
  }
  const patches=[]
  let gold=i%7===2,dark=i%5===1
  for(let j=0;j<5;j++){
   let u=2+j*3.8+rand()*2
   let color=j!==0&&dark&&j%2?'#212734':gold?'#ed8020':j%3?'#fa4420':'#ed2d1a'
   if(i%6===4&&j>0)break
   if(j===0&&i%3===2)continue
   let sign=rand()<.5?-1:1
   for(let k=0;k<5;k++)patches.push([clamp(round(u+rand()*2-1),1,19),sign*rand()*.72,(.32+.44*rand()),color])
  }
  school.push({...candidate,size,a,gold,dark,patches,i,phase:rand()*TAU,tail:rand()*TAU,speed:38+rand()*27,turn:0,next:rand()*3})
 }
 function steer(f,dt,t){
  let {a,x,y,i,phase,size}=f
  const dx=cos(a),dy=sin(a),pulse=.5+.5*sin(t*1.24+phase)
  let force=.18*sin(t*.63+phase)+.17*cos(t*.94+i)+.07*sin(phase*3)
  // Soft pressure from banks, neighbors and the nearest point on each
  // expanded widget. Steer at the nose so fish turn before reaching a label.
  let X=x+dx*135*size,Y=y+dy*135*size,brake=0
  function deflect(vx,vy,power){
   let dist=hypot(vx,vy)
   if(dist<.01)return
   let cross=(dx*vy-dy*vx)/dist
   let ahead=(dx*vx+dy*vy)/dist
   let side=abs(cross)<.04?(sin(i*3+phase)>0?1:-1):Math.sign(cross)
   force+=side*(.72+.36*abs(cross))*power
   brake=max(brake,-ahead*power)
  }
  let nx=(x-W*.5)/W,ny=(y-450)/900
  force+=clamp((dy*nx-dx*ny)*(.19+1.85*(nx*nx+ny*ny)),-.39,.39)
  if(X<82)deflect(1,0,min(2,(82-X)/62))
  if(X>W-82)deflect(-1,0,min(2,(X-W+82)/62))
  if(Y<82)deflect(0,1,min(2,(82-Y)/62))
  if(Y>H-82)deflect(0,-1,min(2,(Y-H+82)/62))
  for(let z of zones){
   let u=x-clamp(x,z.x-z.w/2,z.x+z.w/2),v=y-clamp(y,z.y-z.h/2,z.y+z.h/2)
   let dist=hypot(u,v)
   const turnAt=114+o.radius
   if(dist<turnAt&&u*dx+v*dy<29)deflect(u,v,1.68*min(1,(turnAt-dist)/112))
  }
  for(let p of school)if(p!==f){
   let u=x-p.x,v=y-p.y,d=hypot(u,v),frontal=u*dx+v*dy
   if(d<132&&frontal<10)deflect(u,v,(132-d)*.019)
   else if(d<320)force+=sin(p.a-a)*.062
  }
  for(let p of pads){
   if(abs(p.x-X)>135||abs(p.y-Y)>135)continue
   let d=hypot(X-p.x,Y-p.y)
   if(d<p.r+24)deflect(x-p.x,y-p.y,.14)
  }
  f.turn+=(clamp(force,-1.10,1.10)-f.turn)*(1-Math.exp(-dt*4.6))
  f.a+=f.turn*dt
  f.tail+=dt*(2.3+1.95*pulse+abs(f.turn)*1.38)
  let move=dt*f.speed*(.59+.76*pulse)*(.99-clamp(brake,0,1)*.39)
  f.x+=cos(f.a)*move;f.y+=sin(f.a)*move
  if(dt){
   const [tx,ty]=S.avoid(f.x,f.y,34+o.radius*.28)
   f.x+=clamp(tx-f.x,-dt*95,dt*95);f.y+=clamp(ty-f.y,-dt*95,dt*95)
  }
 }
 function paintFish(c,f,t){
  const {x,y,a,size,tail,patches,gold,turn}=f
  // Heading changes travel from head to tail. Segment length never changes.
  let X=[],Y=[],N=[],M=[],heading=0
  for(let k=0;k<=20;k++){
   let u=k*.05
   heading=sin(tail-u*5.23)*(.027+u*u*.53)-turn*u*1.21
   X[k]=k?X[k-1]+7.6*cos(heading):0
   Y[k]=k?Y[k-1]+7.6*sin(heading):0
   N[k]=-sin(heading);M[k]=cos(heading)
  }
  let curve=new Path2D()
  for(let s of [1,-1])for(let j=0;j<=20;j++){
   let k=s===1?j:20-j
   curve.lineTo(X[k]+N[k]*widths[k]*s,Y[k]+M[k]*widths[k]*s)
  }
  curve.closePath()
  let pectoral=.18*sin(tail*.69)+.09
  place(c,x,y,a+PI,size,()=>{
   c.translate(-52,0)
   c.save()
   c.translate(-11*cos(a)-19*sin(a),11*sin(a)-19*cos(a))
   path(c,'#00324458',curve,'#00294220',6)
   c.restore()
   place(c,X[19],Y[19],heading-.29*cos(tail-5.23),1,()=>{
    for(let s of [-1,1]){
     c.save();c.scale(1,s)
     path(c,lin(c,0,0,46,12,'#fce5b9','#ffe7c2c5','#fef9eabb'),'M-1 4 Q18 4 54 27 Q52 11 34 0 H-1Z','#fffde6c5',1.2)
     for(let z=0;z<5;z++)path(c,null,'M2 1 Q26 '+(z*1.5)+' '+(36+z*4)+' '+(z*6),'#b3765d88',.72)
     c.restore()
    }
   })
   for(let s of [-1,1]){
    place(c,X[5],Y[5],s*(pectoral+.08*turn),1,()=>{
     c.scale(1,s)
     path(c,lin(c,0,13,19,44,'#fc9c51','#ffe9c5db','#fff7eb99'),'M-6 13 Q-3 41 26 47 Q35 39 29 26 L19 13Z','#fff6d6bb',1.1)
     for(let i=0;i<7;i++)lines(c,[[2,15],[5+4*i,34+12*sin(i*.48)]],'#cc896977',.95)
    })
    place(c,X[12],Y[12],Math.atan2(-N[12],M[12]),1,()=>{
     c.scale(1,s);path(c,'#f7dfb7c9','M-6 12 Q4 30 24 28 L12 7Z')
    })
   }
   path(c,gold?'#ffb224':'#fff7dc',curve)
   c.save();c.clip(curve)
   for(let [i,j,r,col] of patches){
    let off=j*widths[i]
    oval(c,col,X[i]+off*N[i],Y[i]+off*M[i],4+r*widths[i],r*widths[i],Math.atan2(-N[i],M[i]))
   }
   let scales=new Path2D()
   for(let i=5;i<19;i++)for(let j=-3;j<=3;j++){
    let d=widths[i]*(j+(i%2)*.5)/3,tx=X[i]+d*N[i],ty=Y[i]+d*M[i],r=widths[i]*.15
    scales.moveTo(tx-N[i]*r,ty-M[i]*r)
    scales.quadraticCurveTo(tx+M[i]*4.8,ty-N[i]*4.8,tx+N[i]*r,ty+M[i]*r)
   }
   path(c,null,scales,'#fffbde80',.88)
   for(let s of [-1,1]){
    let edge=new Path2D()
    for(let k=0;k<21;k++)edge.lineTo(X[k]+N[k]*widths[k]*s,Y[k]+M[k]*widths[k]*s)
    path(c,null,edge,'#ab481e36',8)
   }
   const spine=new Path2D()
   for(let k=5;k<18;k++)spine.lineTo(X[k],Y[k]-1)
   path(c,null,spine,'#fffbe54d',6);path(c,null,spine,'#ffffed99',1.2)
   path(c,null,'M25 -19 Q45 -12 39 -3 M25 19 Q45 12 39 3','#a9382661',1.5)
   c.restore()
   path(c,null,curve,'#fffae49d',1.05)
   for(let s of [-1,1]){
    oval(c,'#f8d989',15,s*12.5,4.3,3.6)
    oval(c,'#182635',14,s*12.7,3.2,2.9)
    oval(c,'white',13,s*11.9,1)
    path(c,null,'M4 '+s*6+'q-6 '+(s*4)+' 2 '+(s*12),'#fff9d2cc',1.06)
   }
   path(c,null,'M2 -6 Q0 0 2 6','#de9369',1.1)
  })
 }
 S.move=(c,t)=>{
  const dt=snapshot.t===null?0:clamp(t-snapshot.t,0,.18)
  snapshot.t=t
  for(let fish of school){
   steer(fish,dt,t)
   paintFish(c,fish,t)
   if(o.ripples>0&&(fish.next-=dt)<=0){
    let x=fish.x+cos(fish.a)*fish.size*49,y=fish.y+sin(fish.a)*fish.size*49
    if(S.free(x,y,17))ripples.push({x,y,start:t})
    fish.next=(2.5+R()*3.6)*100/o.ripples
   }
  }
  c.save()
  c.globalAlpha=.36+.11*sin(.72*t)
  c.drawImage(caustics,-42+26*sin(.23*t),-43+21*cos(.37*t),W+84,H+86)
  c.globalAlpha=.18+.07*cos(.52*t)
  c.drawImage(caustics,-115+38*sin(.27*t+1),-79+41*sin(.24*t),W+260,H+185)
  c.restore()
  for(let i=ripples.length-1;i>=0;i--){
   if(ripples[i].start===null)ripples[i].start=t
   let {x,y,start,base=5}=ripples[i],age=t-start
   if(age<0||age>2.6){ripples.splice(i,1);continue}
   for(let lag of [0,.37]){
    let v=(age-lag)/2.2
    if(v<=0||v>=1)continue
    let r=base+(1-(1-v)**2)*68
    c.globalAlpha=sin(PI*v)**.6*(1-v)
    strokeOval(c,'#05495782',x,y+2,r,r*.95,1.7)
    strokeOval(c,'#d9ffedcc',x,y,r,r*.95,1.58)
   }
  }
  c.globalAlpha=1
  if(o.flower&&o.density)for(let i=1;i<21;i++){
   let x=((i*712.33+t*(6+i%5))%(W+40))-20,y=(i*421)%H+18*sin(i+t*.53)
   if(!S.free(x,y,10))continue
   place(c,x,y,i+.2*t,.42+(i%5)*.14,()=>{
    path(c,lin(c,0,-5,0,10,'#ffc5db','#fa92a0'),'M0 -12 Q12 -1 0 9 Q-11 0 0 -12')
   })
  }
  for(let i=0;i<89;i++){
   let x=i*.618%1*W+14*sin(t*.3+i),y=i*321.13%900+8*cos(t*.6+i)
   c.globalAlpha=.17+.42*max(0,sin(t*1.3+i))
   oval(c,'#fff9cb',x,y,1+i%4*.55)
  }
  c.globalAlpha=1
  if(S.progress<1){
   c.save()
   const circles=new Path2D()
   for(const {x,y,r} of pads){
    const k=S.rise(S.delay(x,y,r))
    if(k){circles.moveTo(x+r*2*k,y);circles.arc(x,y,r*2*k,0,TAU)}
   }
   for(const {x,y,w,h} of S.zones){
    const r=(max(w,h)+130)*growthEase(S.progress/.7)
    circles.moveTo(x+r,y);circles.arc(x,y,r,0,TAU)
   }
   c.clip(circles);c.drawImage(front,0,0,W,900);c.restore()
   if(S.progress>.77){
    c.globalAlpha=growthEase((S.progress-.77)/.23);c.drawImage(front,0,0,W,900);c.globalAlpha=1
   }
   return
  }
  c.drawImage(front,0,0,W,900)
  for(let [x,y,a] of sparkles){
   let u=sin(t*.83+a)
   if(u<.96)continue
   c.globalAlpha=(u-.96)*19
   glow(c,x,y,14,'#fff9cfb5')
   path(c,'#fffdeb','M'+x+' '+(y-10)+'l1 9l7 1l-7 1l-1 9l-1 -9l-7 -1l7 -1Z')
  }
  c.globalAlpha=1
 }
}
