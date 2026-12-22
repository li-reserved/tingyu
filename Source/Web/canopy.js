// A continuous forest. Stem positions are independent of the desktop layout,
// so moving one file only changes the nearest clearing.
function canopy(S,id){
 const {W,b,o,zones}=S, pink=id==='pink',month=new Date().getMonth()
 const season=pink?0:o.season===0?(month===11||month<2?3:month>=8?2:1):o.season===4?1+(o.seed||0)%3:o.season
 const winter=season===3, autumn=season===2, sun=pink?1:phase(o),night=sun===3
 const seed=8149+(o.seed||0),R=rng(seed),size=o.size/100
 const [ground,shade,grass,swatches]=[
  ['#fcf7ef','#faf3eb','#cfa9a4','e79d8f d86d77 eeb1aa f3bbb5 c6cb95 df9186 efb859 8fb3cb e09e90 f8c1ad d9ab9c eba18a f0b28b'],
  ['#ddeba9','#90be69','#527d4c','103e32 43857e 1b3542 3a8453 205543 357550 68943f 9aa644 568b43 9bbd69 549678 365973 31636d 789740'],
  ['#f9de88','#d3a052','#986436','c65f32 934935 b35d35 9c6540 d58b37 af4d29 db6533 d8973f e5b749 c16933 82653c 517054 415746'],
  ['#eff7fc','#a2c6df','#69869c','487794 87a8ba 628ea8 467482 427384 66869c 74a8b7 8ca4b8 89b4cb 618695']
 ][season]
 const colors=swatches.split(' ')
 const tint=(color,f)=>'#'+color.match(/../g).map(s=>{
  const n=parseInt(s,16)
  return round(f>0?n+(255-n)*f:n*(1+f)).toString(16).padStart(2,'0')
 }).join('')
 box(b,lin(b,0,0,W,900,ground,shade,ground),0,0,W,900)
 for(let i=0;i<W*.1;i++){
  const x=R()*W,y=R()*900
  glow(b,x,y,60+R()*190,i%4?ground+'99':shade+'66')
 }
 for(let i=0;i<W*(pink?.14:2.4);i++){
  const x=R()*W,y=R()*900
  if(i%4)lines(b,[[x,y],[x+2+R()*5,y-R()*2]],grass+'73',.65+R())
  else for(let j=0;j<4;j++)oval(b,j?'#fffee398':grass+'65',x+R()*12,y+R()*7,.7+R(),.9)
 }
 const open=(x,y,r)=>zones.every(z=>zoneDistance(x,y,z)>r)
 const light=night?'#c9dcf9':'#fff9ce'
 const detail=min(3,max(1,round(S.pixelHeight/900*size*10)/10))
 // Pack every crown into one padded texture. Reuse it across layout
 // changes, with a one-season limit per renderer.
 const key=season+'-'+detail
 const tw=round(70*detail),th=round(110*detail)
 const aw=(tw+4)*colors.length,ah=(th+4)*8
 // Desktop keeps one GPU atlas. Previews and the non-WebGL path use a
 // separate CPU atlas. The two have exactly the same texel coordinates.
 if(!S.grove&&canopy.cache?.key!==key)canopy.cache={key,sheet:surface(aw,ah),tiles:new Map()}
 const sheet=S.grove?(S.grove.atlasKey===key?null:surface(aw,ah)):canopy.cache.sheet
 const tiles=S.grove?new Map():canopy.cache.tiles
 function treeImage(kind,k){
  const code=kind*29+k
  if(tiles.has(code))return tiles.get(code)
  const image={sheet:S.grove?null:sheet,x:k*(tw+4)+2,y:kind*(th+4)+2,w:tw,h:th,k}
  if(!sheet){tiles.set(code,image);return image}
  const g=sheet.getContext('2d'),r=rng(781+code*20037)
  g.save();g.translate(image.x,image.y);g.beginPath();g.rect(0,0,tw,th);g.clip()
  const hue=colors[k],mid='#'+hue,under=tint(hue,-.28),deep=tint(hue,-.46),lit=tint(hue,.24),rim=tint(hue,.46)
  g.scale(detail,detail);g.translate(35,105);g.lineCap='round';g.lineJoin='round'
  path(g,'#714836','M-3 0L-1 -62H1L3 0Z');box(g,'#ab7952',-1.8,-21,1,20)
  if(pink){
   // Transparent watercolour with irregular pigment pools and a pen skeleton.
   const wide=kind===6?18:kind===4?22:29,high=kind===7?29:37
   for(let j=0;j<5;j++){
    const p=new Path2D()
    for(let n=0;n<52;n++){
     const a=n*TAU/52,rr=.89+.075*sin(3*a+code)+r()*.14
     p.lineTo(wide*rr*cos(a)+sin(a*2+j),-60+high*rr*sin(a))
    }
    path(g,mid+'45',p)
   }
   for(let j=0;j<29;j++)oval(g,j%3?lit+'38':deep+'21',(r()-.5)*wide*1.4,-60+(r()-.5)*high*1.36,2+r()*6,4+r()*6)
   const pen='#4c3935d6'
   lines(g,[[0,0],[1,-37],[-1,-78]],pen,2.1)
   if(kind===7){
    for(let j=1;j<5;j++)strokeOval(g,pen,0,-60,j*5.8,j*6.6,1)
   }else for(let j=0;j<8;j++){
    const y=-25-j*6,s=j%2?1:-1,l=(.25+r()*.55)*wide
    lines(g,[[0,y],[l*.55*s,y-8],[l*s,y-19]],pen,1.3)
    if(kind===3)oval(g,pen,l*s,y-19,2.2)
   }
   g.restore();tiles.set(code,image);return image
  }
  const conifer=kind<2
  if(kind===5||kind===6||kind===7){
   const canopyPath=new Path2D()
   if(kind===5){
    canopyPath.moveTo(-30,-36)
    canopyPath.bezierCurveTo(-32,-117,28,-122,31,-39)
    canopyPath.bezierCurveTo(30,-22,20,-21,14,-26)
    canopyPath.quadraticCurveTo(0,-14,-15,-25)
    canopyPath.quadraticCurveTo(-31,-21,-30,-36)
   }else if(kind===6){
    canopyPath.moveTo(-17,-44)
    canopyPath.bezierCurveTo(-14,-116,11,-121,17,-46)
    canopyPath.bezierCurveTo(19,-10,-21,-8,-17,-44)
   }else{
    canopyPath.ellipse(0,-50,27,29,0,0,TAU)
    canopyPath.moveTo(21,-80);canopyPath.ellipse(0,-80,21,20,0,0,TAU)
   }
   path(g,lin(g,-30,-71,30,-40,tint(hue,.1),mid,tint(hue,-.13)),canopyPath)
   g.save();g.clip(canopyPath)
   if(kind===5&&k%3!==0){
    for(let row=0;row<10;row++)for(let i=-4;i<=3;i++){
     const x=i*10+row%2*5,y=-98+row*9
     path(g,null,'M'+x+' '+y+'q5 5 10 0',deep+'9b',1)
    }
   }
   if(winter)path(g,'#e1f0ff','M-38 -49Q-19 -70 -7 -58Q4 -42 18 -57L38 -44V-106H-38Z')
   if(pink)for(let i=0;i<36;i++)oval(g,i%2?'#ffe2dfb0':'#fff6df91',r()*55-28,-95+r()*70,1+r()*2.2)
   g.restore()
  }else if(kind===1){
   for(let j=0;j<4;j++){
    let w=14+4.2*j,y=-101+19*j,h=32
    path(g,lin(g,-w,y,w,y+h,lit,mid,mid,tint(hue,-.14)),'M0 '+y+'L'+(-w)+' '+(y+h)+'q'+w+' 4 '+2*w+' 0Z')
    for(let i=0;i<4;i++){
     const x=(r()-.5)*w,y0=y+16+r()*13
     lines(g,[[x,y0],[x+5,y0+2]],deep+'a0',1.1)
    }
    if(winter)lines(g,[[-w,y+h],[0,y+h+2],[w,y+h]],'#f4fcff',4)
   }
  }else if(conifer){
   // Different whorl lengths leave a broken, feathery silhouette.
   const tiers=kind?5:7
   for(let j=tiers-1;j>=0;j--){
    const y=-100+j*66/tiers,w=(9+19*j/tiers)*(.88+r()*.2),h=23+9*j/tiers
    const p=new Path2D()
    p.moveTo(0,y)
    p.quadraticCurveTo(-w*.42,y+h*.55,-w,y+h)
    for(let i=-5;i<=5;i++){
     const x=i*w/5,v=y+h+1.8*cos(i*.57)+r()*2
     p.lineTo(x,v);p.lineTo(x+w*.09,v-2-r()*2)
    }
    p.quadraticCurveTo(w*.28,y+h*.46,0,y)
    path(g,lin(g,-w,y,w,y+h*.3,lit,mid,under),p)
    g.save();g.clip(p)
    path(g,'#072d3944','M0 '+y+'l31 36h-34Z')
    for(let n=0;n<18;n++){
     let x=r()*w*2-w,v=y+r()*h
     lines(g,[[x,v],[x+x*.17,v+3]],n%3?deep+'55':rim+'ad',.8)
    }
    if(winter)path(g,'#e8f6ff','M-32 '+(y+h-3)+'q17 -14 31 -3q16 5 29 -2v-35h-60Z')
    g.restore()
   }
  }else{
   const p=new Path2D(),width=kind===2?29:kind===3?22:15
   // Rounded lime crowns and tall cypresses share a central trunk.
   for(let j=0;j<60;j++){
    const a=j*TAU/60,v=sin(a),x=width*cos(a)*(1+.18*v)*(.957+.07*r()),y=-56+43*v*(.974+r()*.043)
    if(j)p.lineTo(x,y);else p.moveTo(x,y)
   }
   p.closePath()
   path(g,lin(g,-width,-76,width,-53,lit,mid,mid,under),p)
   g.save();g.clip(p)
   if(kind===3)path(g,'#062f3e27','M-2 -108Q3 -45 -1 -12H41V-105Z')
   for(let j=0;j<40;j++){
    const x=(r()*2-1)*width,y=-101+r()*88
    oval(g,j%4?lit+'25':under+'26',x,y,3+r()*9,5+r()*11)
   }
   if(kind!==4)for(let i=0;i<92;i++){
    const x=(r()*2-1)*width,y=-99+r()*88
    if(kind===3)lines(g,[[x,y],[x+1.6,y-2.2],[x+3.2,y]],i%3?deep+'61':rim+'ad',.88)
    else oval(g,i%4?deep+'64':rim+'d8',x,y,.55+.82*r(),.9+r(),-.46)
   }
   if(winter)path(g,'#e0f2ffed','M-33 -102H33V-58Q24 -43 15 -55Q3 -43 -4 -62Q-28 -42 -33 -56Z')
   if(pink)for(let i=0;i<42;i++)oval(g,i%3?'#fff2e196':'#bb40635a',r()*54-27,-94+r()*75,1+r()*2)
   g.restore()
   if(kind===2){
    lines(g,[[0,-6],[0,-41],[-9,-53]],deep+'9e',1.8)
    lines(g,[[0,-30],[10,-43]],deep+'b6',1.6)
   }
  }
  g.restore();tiles.set(code,image);return image
 }
 const list=[],drift=rng(seed+194),step=37.6*size/sqrt(max(.08,o.density/100))
 const dx=max(22,step)*(pink?1.55:1),dy=max(20,step*.91)*(pink?1.55:1)
 if(o.density)for(let j=-1;j*dy<1040;j++)for(let i=-2;i*dx<W+64;i++){
  let x=(i+(j%2)*.5+drift()*.91)*dx,y=(j+drift()*.94)*dy
  let h=(56+drift()*53)*size,kind=drift()<(pink?.10:winter?.61:.39)?(drift()<.32?0:1):[2,3,5,5,5,6,7,4][floor(8*drift())]
  let k=floor(drift()*colors.length),phase=drift()*TAU,stretch=.85+.31*drift(),mix=drift()
  if(kind<2&&!pink&&!autumn&&!winter)k=[0,1,2,3,4,5,6,7,9,10,11,12][k%12]
  if(pink){h*=.93;stretch*=1.12}
  let radius=h*(kind===2?.29:kind===4?.16:.23)*stretch
  const gap=o.radius*.54+radius+8*sin(x*.031+y*.024)+7*cos(y*.055)
  if(!open(x,y-h*.61,gap)||!open(x,y-h*.24,gap*.9)||!open(x,y-h*.9,gap*.81))continue
  if(o.density<8&&mix>o.density/8)continue
  list.push({x,y,h,w:h*.7*stretch,phase,kind,tex:treeImage(kind,k)})
 }
 // Prepaint even the currently hidden species once, so a folder move
 // can reveal new trees without rebuilding the texture.
 if(S.grove&&sheet)for(let kind=0;kind<8;kind++)for(let k=0;k<colors.length;k++)treeImage(kind,k)
 list.sort((a,b)=>a.y-b.y)
 // Separate stands sprout along irregular arcs, then fill the gaps between
 // them. Sample in scene coordinates so changing the icon mask cannot alter
 // the timing of any surviving tree. Each tree keeps its own growth clock.
 const field=rng(seed+(pink?938:270))
 const pockets=[]
 const cols=max(1,round(W/1600))
 for(let n=0;n<cols;n++){
  const width=W/cols,offset=n*width,phase=field()*TAU
  const grove=(u,v,lag)=>pockets.push([offset+width*(u+.042*(field()-.5)),900*(v+.06*(field()-.5)),lag])
  if(pink){
   for(let i=0;i<10;i++)grove(field(),field(),field()*.23)
  }else{
   for(let i=0;i<7;i++){
    const a=-1.62+i*.405
    grove(.357+.372*cos(a),.66+.63*sin(a),.035+.036*sin(i*1.8+phase))
   }
   grove(.025,.6,.045);grove(.047,.84,.07);grove(.98,1,.15)
  }
 }
 function sprout(a){
  const {x,y,h,phase}=a, u=x+36*sin(y*.013+seed)+21*cos(x*.025+y*.008)
  const v=y-h*.41+33*cos(x*.014-y*.006)+16*sin(y*.032)
  let d=1
  for(const [cx,cy,lag] of pockets)d=min(d,lag+sqrt((u-cx)**2+((v-cy)*.91)**2)/min(700,W*.52))
  const scatter=phase/TAU,variation=.5+.5*sin(x*2.3+y*1.28)
  a.span=.15+.067*variation+.05*min(1,h/108)
  const age=pink?d*.57+scatter*.53:d*.89+.245*scatter-.11*variation**8
  a.delay=max(.001,min(1-a.span,age*.95-.055+.034*cos(x*.023-y*.018)))
 }
 function layShadows(){
 if(pink||S.grove)return
 for(const {x,y,w,h} of list){
  oval(b,'#163d4036',x+h*.21,y+h*.16,h*.45,w*.26,.7)
  oval(b,'#0d383241',x+2,y+1,w*.27,4)
 }
 }

 if(S.decor)for(const z of zones){
  let x=z.x+z.w*.45,y=z.y+z.h*.5+17
  if(!open(x,y,11))continue
  for(let j=0;j<3;j++)place(b,x+10*j,y+sin(j*4)*5,0,j?.57:1,()=>{
   oval(b,'#26543d46',3,2,9,3);box(b,'#fff3d3',-2,-8,4,9)
   path(b,pink?'#bd4957':'#d67545','M-8 -6Q-6 -19 2 -16Q7 -14 8 -6Z')
   oval(b,'#fffbe4',-2,-12,1.7)
  })
 }
 // A bird spends most of its time perched. Choose several distinct nearby
 // crowns for a closed route, rejecting paths through a desktop clearing.
 // Carry over the exact growth of each crown across successive layout edits.
 const history=canopy.history??=new WeakMap(),previous=history.get(S.canvas)
 const stamp=[id,season,W,size,o.density,seed].join('/')
 const resume=previous?.stamp===stamp&&!S.still&&!S.intro&&o.growth!==0
 const remaining=new Map(resume?previous.trees:[])
 const trees=new Map()
 for(let a of list){
  const key=a.x+','+a.y
  const before=remaining.get(key)
  if(S.intro)sprout(a)
  a.from=resume?(before?.amount??0):S.intro?0:1;a.amount=a.from;a.to=1
  remaining.delete(key);trees.set(key,a)
 }
 for(let [key,a] of remaining)if(a.amount>.001)trees.set(key,{...a,tex:treeImage(a.kind,a.tex.k),from:a.amount,to:0})
 history.set(S.canvas,{trees,stamp})
 const stands=Array.from(trees.values()).sort((a,b)=>a.y-b.y)
 S.sheet=sheet;S.atlasKey=key
 const instances=S.grove?new Float32Array(9*max(1,stands.length)):null
 let moving=stands.filter(a=>a.from!==a.to)
 if(!moving.length)layShadows()
 let started
 const perches=list.filter(v=>v.y>v.h+28&&v.y<898&&v.x>14&&v.x<W-14)
 const routes=[]
 for(let j=0;j<o.birds&&perches.length;j++){
  const a=perches[floor(R()*perches.length)]
  const nearby=perches.filter(v=>hypot(v.x-a.x,v.y-a.y)<224&&abs(v.x-a.x)>75&&open((v.x+a.x)*.5,(v.y+a.y-a.h-v.h)*.5-23,28))
  if(nearby.length)routes.push([a,nearby[floor(R()*nearby.length)],j*3.7,6+R()*3])
 }
 const wind=o.wind/100,petals=Array.from({length:pink?135:winter?180:53},()=>[R()*W,R()*990,R()*TAU,1+R()*3])
 function bird(c,angle,arc=0){
    path(c,'#152738','M-5 2L-14 -1L-10 5H-4Z')
    oval(c,'#f7b340',0,1,8,5);oval(c,'#203642',5,-2,5)
    oval(c,'white',7,-3,1.2);path(c,'#f8d291','M9 -2L14 0L9 1Z')
    c.rotate(angle)
    oval(c,'#3c5263',-3,-1,6+6*arc,3.8,-.16)
 }
 // The moving foreground uses tiny sprites on the same GPU target. It
 // doesn't need a second fullscreen transparent surface.
 let extras,count,fx
 if(S.grove){
  fx=S.fx=surface(512,256)
  const g=fx.getContext('2d')
  glow(g,128,128,124,night?'#142e6f54':'#fff7a43a')
  if(night||sun===2)box(g,night?'#11234db5':lin(g,260,2,386,128,'#ffce6449','#c449474b','#71395e7c'),260,2,126,126)
  oval(g,night?'#fffc98':pink?'#fff0e5dc':autumn?'#ffbd38dc':winter?'#fffffff2':light+'ac',410,28,18)
  glow(g,466,34,30,'#d7e96989')
  oval(g,'#3c5263',410,100,18)
  place(g,300,196,0,2,()=>bird(g,0))
  extras=new Float32Array(9*(12+routes.length*2+petals.length*2))
 }
 function sprite(x,y,w,h,u,v,sw,sh,angle=0){
  const i=count++*9
  extras[i]=x;extras[i+1]=y;extras[i+2]=w;extras[i+3]=h
  extras[i+4]=u/512;extras[i+5]=v/256;extras[i+6]=sw/512;extras[i+7]=sh/256;extras[i+8]=angle
 }
 const sunbeam=S.grove?null:surface(420,420)
 if(sunbeam)glow(sunbeam.getContext('2d'),210,210,210,night?'#142e6f54':'#fff7a43a')
 S.move=(c,t)=>{
  const ratio=S.pixelHeight/900
  if(!S.grove)c.save()
  if(started===undefined)started=t
  if(moving.length){
   let settled=true
   const elapsed=t-started
   for(const tree of moving){
    const k=S.intro?(S.progress-tree.delay)/tree.span:
     (elapsed-tree.phase*(tree.to?.061:.019))/(tree.to?.72+tree.h*.002:.48)
    const progress=k>=1-1e-8?1:growthEase(k)
    tree.amount=tree.from+(tree.to-tree.from)*progress
    if(progress<1)settled=false
   }
   if(!pink&&!S.grove)for(const {x,y,w,h,amount:k} of stands){
    if(k<=0)continue
    oval(c,'#163d4036',x+h*.21*k,y+h*.16*k,h*.45*k,w*.26*k,.7)
    oval(c,'#0d383241',x+2,y+1,w*.27*k,4*k)
   }
   if(settled){
    moving=[]
    for(const [key,tree] of trees)if(!tree.to)trees.delete(key)
    stands.length=0;stands.push(...list)
    layShadows()
   }
  }
  let n=0
  for(const tree of stands){
   const {x,y,h,w,phase,tex,amount:k}=tree
   if(!k)continue
   // A travelling gust has a broad leading edge and a faster trailing flutter.
   const q=t*1.32-x*.012-y*.005, gust=(.5+.5*cos(.52*q-t*.23))**3
   const lean=wind*(.021*sin(q+phase*.24)+.07*gust*(.78+.38*sin(2*q+phase))+.009*sin(t*3.2+phase))
   // First a slender shoot, then a spreading crown. A small damped
   // displacement settles at full size, while the wind continues.
   const sy=k===1?1:k+.066*sin(k*PI)*k
   const sx=k===1?1:.24*sqrt(k)+.76*growthEase((k-.12)/.78)+.036*sin(k*PI)*k
   const bend=lean+(k===1?0:.065*sin(phase+k*5)*sin(k*PI))
   tree.tip=x-bend*h*sy
   if(y<0||y-h*1.15>900||x+w*1.25<0||x-w*1.25>W)continue
   if(S.grove){
    const i=9*n++
    instances[i]=x;instances[i+1]=y;instances[i+2]=w*sx;instances[i+3]=h*sy
    instances[i+4]=tex.x/aw;instances[i+5]=tex.y/ah
    instances[i+6]=tw/aw;instances[i+7]=th/ah;instances[i+8]=bend
    continue
   }
   c.setTransform(ratio,0,bend*ratio,ratio,x*ratio,y*ratio)
   c.drawImage(tex.sheet,tex.x,tex.y,tex.w,tex.h,-w*.5*sx,-h*1.05*sy,w*sx,h*1.1*sy)
  }
  if(S.grove)S.grove.draw(instances,n,!pink)
  if(!S.grove)c.restore()
  count=0
  for(let j=0;j<6;j++){
   let x=(j*(W+750)/6+19*t*wind)%(W+750)-375,y=385+315*sin(j*7.9)
   if(!pink&&S.grove)sprite(x,y,614,418,4,4,248,248)
   else if(!pink)c.drawImage(sunbeam,x-307,y-209,614,418)
  }
  if(S.grove&&(night||sun===2))sprite(W/2,450,W,900,261,3,124,124)
  else if(night)box(c,'#11234db5',0,0,W,900)
  else if(sun===2)box(c,lin(c,0,0,W,900,'#ffce6449','#c449474b','#71395e7c'),0,0,W,900)
  for(const [a,b,off,duration] of routes){
   let q=(t+off)/duration,p=q%1,from=floor(q)%2?b:a,to=from===a?b:a
   if(from.amount<.88||to.amount<.88)continue
   let f=growthEase((p-.68)/.32),arc=sin(f*PI)
   let x=from.tip+(to.tip-from.tip)*f,y=(from.y-from.h)*(1-f)+(to.y-to.h)*f-39*arc-2
   if(!open(x,y,10))continue
   if(S.grove){
    const direction=to.x>from.x?1:-1
    sprite(x,y,26.64*direction,26.64,264,160,72,72)
    if(arc>.04)sprite(x-2*direction,y-2,12,6,390,80,40,40,sin(t*32+off)*1.14)
    continue
   }
   place(c,x,y,0,.74,()=>{
    c.scale(to.x>from.x?1:-1,1)
    bird(c,arc>.04?sin(t*32+off)*1.14:0,arc)
   })
  }
  for(const [u,v,a,r] of petals){
   const x=(u+t*wind*(8+r*5)+W+sin(t+a)*9)%(W+32)-16
   const y=season===1?v+10*sin(t+a):(v+t*(17+r*4))%960-28
   if(S.grove){
    if(night)sprite(x,y,r*8,r*8,436,4,60,60)
    const d=2.22*(night?1.1+sin(t*2+a):winter?r*.74:r*.34)
    if(!night&&(pink||autumn))sprite(x,y,3.66*r,2.22*r*(.49+.3*sin(t*3+a)),390,8,40,40,a+t)
    else sprite(x,y,d,d,390,8,40,40)
   }else if(night){glow(c,x,y,r*4,'#d7e96989');oval(c,'#fffc98',x,y,1.1+sin(t*2+a))}
   else if(pink||autumn)oval(c,pink?'#fff0e5dc':'#ffbd38dc',x,y,r*1.65,r*(.49+.3*sin(t*3+a)),a+t)
   else oval(c,winter?'#fffffff2':light+'ac',x,y,r*(winter?.74:.34))
  }
  if(S.grove)S.grove.foreground(extras,count)
 }
}
// One instanced draw per pass. Trees stay sorted by depth and use the same
// growth, bending and bird coordinates as the Canvas preview and fallback.
const groves=new WeakMap()
function releaseGrove(canvas){
 const host=groves.get(canvas)
 if(!host)return
 groves.delete(canvas)
 host.cv.remove()
 host.gl.getExtension('WEBGL_lose_context')?.loseContext()
}
function groveRenderer(canvas,w,h){
 let old=groves.get(canvas)
 if(old&&old.cv.width===w&&old.cv.height===h&&!old.gl.isContextLost())return old
 releaseGrove(canvas)
 const cv=surface(w,h),gl=cv.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'low-power'})
 if(!gl)return null
 const program=gl.createProgram()
 function compile(type,source){
  const shader=gl.createShader(type)
  gl.shaderSource(shader,'#version 300 es\n'+source)
  gl.compileShader(shader)
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 compile(gl.VERTEX_SHADER,`
 layout(location=0) in vec4 tree;
 layout(location=1) in vec4 tile;
 layout(location=2) in float bend;
 uniform vec2 size;
 uniform highp int layerIndex;
 out vec2 uv;
 void main(){
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 p=q*size;
  uv=q;
  if(layerIndex==1){
   vec2 a=(q-.5)*vec2(tree.w*.9,tree.z*.52);
   p=tree.xy+tree.w*vec2(.21,.16)+mat2(.76484,.64422,-.64422,.76484)*a;
  }else if(layerIndex==3){
   float a=cos(bend),b=sin(bend);
   p=tree.xy+mat2(a,b,-b,a)*((q-.5)*tree.zw);
   uv=tile.xy+q*tile.zw;
  }else if(layerIndex==2){
   float y=(1.1*q.y-1.05)*tree.w;
   p=tree.xy+vec2((q.x-.5)*tree.z+bend*y,y);
   uv=tile.xy+q*tile.zw;
  }
  gl_Position=vec4((p/size*2.-1.)*vec2(1,-1),0,1);
 }`)
 compile(gl.FRAGMENT_SHADER,`
 precision highp float;
 in vec2 uv;
 uniform sampler2D tex;
 uniform highp int layerIndex;
 out vec4 color;
 void main(){
  if(layerIndex==1){
   float a=.21*(1.-smoothstep(.46,.5,length(uv-.5)));
   color=vec4(vec3(.086,.239,.251)*a,a);
  }else color=texture(tex,uv);
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const pass=gl.getUniformLocation(program,'layerIndex')
 gl.uniform2f(gl.getUniformLocation(program,'size'),900*w/h,900)
 gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true)
 function texture(){
  const tex=gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
  return tex
 }
 const base=texture(),atlas=texture(),effects=texture()
 const buffer=gl.createBuffer()
 gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
 for(let i=0;i<3;i++){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,i===2?1:4,gl.FLOAT,false,36,i*16)
  gl.vertexAttribDivisor(i,1)
 }
 function upload(tex,source){
  gl.bindTexture(gl.TEXTURE_2D,tex)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
 }
 gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
 const host={cv,gl,init(back,sheet,fx,key){
  upload(base,back);upload(effects,fx)
  if(sheet)upload(atlas,sheet)
  host.atlasKey=key
  if(gl.getError()!==gl.NO_ERROR||gl.isContextLost())throw Error('forest texture unavailable')
 },draw(data,n,shadow){
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW)
  gl.disable(gl.BLEND)
  gl.bindTexture(gl.TEXTURE_2D,base)
  gl.uniform1i(pass,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,1)
  gl.enable(gl.BLEND)
  if(!n)return
  if(shadow){gl.uniform1i(pass,1);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
  gl.bindTexture(gl.TEXTURE_2D,atlas)
  gl.uniform1i(pass,2);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)
 },foreground(data,n){
  if(!n)return
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW)
  gl.bindTexture(gl.TEXTURE_2D,effects)
  gl.uniform1i(pass,3);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)
 }}
 groves.set(canvas,host)
 cv.addEventListener('webglcontextlost',()=>{
  if(groves.get(canvas)!==host||canvas.id!=='wall')return
  canvas.use2D=true
  releaseGrove(canvas)
  if(typeof repaint==='function')repaint()
 })
 return host
}
