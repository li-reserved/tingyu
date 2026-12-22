function seasonPeriod(o){return (seasonMinutes[o.seasonInterval]||30)*60000}
function nextSeasonTime(o,now=Date.now()){
 const period=seasonPeriod(o)
 return now-now%period+period
}
function forestSeason(o={},now=Date.now()){
 if(o.season===0){
  const month=new Date(now).getMonth()
  return month===11||month<2?3:month>=8?2:1
 }
 if(o.season!==4)return o.season??1
 // Clock slots keep the desktop and preview aligned, independently of the layout seed.
 return 1+(Math.floor(now/seasonPeriod(o))+(o.seasonShift||0))%3
}
function seasonSeconds(o){return [0,2.8,6.4,10][o.growth??2]??6.4}
// One timer per document, independent of animation speed and frame rate.
let seasonTimer
function watchSeason(o,refresh){
 clearTimeout(seasonTimer)
 if(o?.season!==4)return
 const next=nextSeasonTime(o)
 function check(){
  const now=Date.now()
  if(nextSeasonTime(o,now)!==next){refresh();return}
  // Recheck the system clock after sleep or a clock adjustment.
  seasonTimer=setTimeout(check,Math.min(60000,next-now+10))
 }
 check()
}

// A continuous forest. Stem positions are independent of the desktop layout,
// so moving one file only changes the nearest clearing.
function canopy(S,id){
 const {W,b,o,zones}=S, pink=id==='pink'
 const season=pink?0:forestSeason(o)
 S.season=season
 const sun=pink?1:phase(o)
 const seed=8149+(o.seed||0),R=rng(seed),size=o.size/100
 const palettes=[
  'e79d8f d86d77 eeb1aa f3bbb5 c6cb95 df9186 efb859 8fb3cb e09e90 f8c1ad d9ab9c eba18a f0b28b',
  '103e32 43857e 1b3542 3a8453 205543 357550 68943f 9aa644 568b43 9bbd69 549678 365973 31636d 789740',
  'c65f32 934935 b35d35 9c6540 d58b37 af4d29 db6533 d8973f e5b749 c16933 82653c 517054 415746',
  '487794 87a8ba 628ea8 467482 427384 66869c 74a8b7 8ca4b8 89b4cb 618695'
 ].map(row=>row.split(' '))
 // The ground colour is dynamic. All grass, shadows and highlights above it stay put.
 const ground=pink?'#fcf7ef':'#ffffff',shade=pink?'#faf3eb':'#335c4342',grass=pink?'#cfa9a4':'#4d6755'
 const tint=(color,f)=>'#'+color.match(/../g).map(s=>{
  const n=parseInt(s,16)
  return round(f>0?n+(255-n)*f:n*(1+f)).toString(16).padStart(2,'0')
 }).join('')
 box(b,lin(b,0,0,W,900,pink?ground:ground+'00',shade,pink?ground:ground+'00'),0,0,W,900)
 for(let i=0;i<W*.1;i++){
  const x=R()*W,y=R()*900
  glow(b,x,y,60+R()*190,pink?(i%4?ground+'99':shade+'66'):(i%4?'#ffffff34':'#335c4330'))
 }
 for(let i=0;i<W*(pink?.14:2.4);i++){
  const x=R()*W,y=R()*900
  if(i%4)lines(b,[[x,y],[x+2+R()*5,y-R()*2]],grass+'73',.65+R())
  else for(let j=0;j<4;j++)oval(b,j?'#fffee398':grass+'65',x+R()*12,y+R()*7,.7+R(),.9)
 }
 const open=(x,y,r)=>zones.every(z=>zoneDistance(x,y,z)>r)
 const light='#fff9ce'
 const detail=min(3,max(1,round(S.pixelHeight/900*size*10)/10))
 // Each seasonal tile has the same crown outline and registration.
 const variants=pink?palettes[0].length:4,columns=pink?variants:variants*3
 const deciduous=(kind,k)=>!pink&&(kind===2||kind===3||kind===7||kind===5&&k%2===0)
 const key=id+'-'+detail
 const tw=round(70*detail),th=round(110*detail)
 const aw=(tw+4)*columns,ah=(th+4)*8
 // Desktop keeps one GPU atlas. Previews and the non-WebGL path use a
 // separate CPU atlas. The two have exactly the same texel coordinates.
 if(!S.grove&&canopy.cache?.key!==key)canopy.cache={key,sheet:surface(aw,ah),tiles:new Map()}
 const sheet=S.grove?(S.grove.atlasKey===key?null:surface(aw,ah)):canopy.cache.sheet
 const tiles=S.grove?new Map():canopy.cache.tiles
 // Paint a soft drift and its blue underside once into each winter tile.
 // Clipping to the summer silhouette keeps the snow attached even in wind.
 function snowCap(g,kind,variant){
  const line=kind===7?'M-36 -49Q-24 -63 -13 -54Q-6 -47 2 -53Q15 -64 36 -48':
   variant%2?'M-36 -56Q-21 -45 -14 -55Q-3 -66 7 -55Q16 -46 36 -60':
   'M-36 -48Q-19 -67 -7 -56Q3 -46 14 -57Q24 -63 36 -51'
  const cap=new Path2D(line+'V-106H-36Z')
  g.save();g.translate(0,4);path(g,'#345e793d',cap);g.restore()
  path(g,lin(g,-18,-90,15,-47,'#fbfeff','#e8f5fc','#cee3f2'),cap)
  if(kind===7)path(g,'#fbfeff','M-24 -81Q-17 -68 -7 -74Q7 -82 24 -72V-106H-24Z')
 }
 function treeImage(kind,k){
  const variant=k%variants,material=pink?0:1+floor(k/variants)
  const winter=material===3
  const evergreen=kind<2||kind===4||kind===6
  const colors=palettes[material===2&&evergreen?1:material]
  const code=kind*29+k
  if(tiles.has(code))return tiles.get(code)
  const image={sheet:S.grove?null:sheet,x:k*(tw+4)+2,y:kind*(th+4)+2,w:tw,h:th,k}
  if(!sheet){tiles.set(code,image);return image}
  const g=sheet.getContext('2d'),r=rng(781+(kind*29+variant)*20037)
  g.save();g.translate(image.x,image.y);g.beginPath();g.rect(0,0,tw,th);g.clip()
  const hue=colors[pink?k:(variant*3+kind*5)%colors.length],mid='#'+hue,under=tint(hue,-.28),deep=tint(hue,-.46),lit=tint(hue,.24),rim=tint(hue,.46)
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
   if(kind===5&&variant%3!==0){
    for(let row=0;row<10;row++)for(let i=-4;i<=3;i++){
     const x=i*10+row%2*5,y=-98+row*9
     path(g,null,'M'+x+' '+y+'q5 5 10 0',deep+'9b',1)
    }
   }
   if(winter)snowCap(g,kind,variant)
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
   if(winter)snowCap(g,kind,variant)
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
  let h=(56+drift()*53)*size,kind=drift()<(pink?.10:.39)?(drift()<.32?0:1):[2,3,5,5,5,6,7,4][floor(8*drift())]
  let k=floor(drift()*variants),phase=drift()*TAU,stretch=.85+.31*drift(),mix=drift()
  if(pink){h*=.93;stretch*=1.12}
  let radius=h*(kind===2?.29:kind===4?.16:.23)*stretch
  const gap=o.radius*.54+radius+8*sin(x*.031+y*.024)+7*cos(y*.055)
  if(!open(x,y-h*.61,gap)||!open(x,y-h*.24,gap*.9)||!open(x,y-h*.9,gap*.81))continue
  if(o.density<8&&mix>o.density/8)continue
  list.push({x,y,h,w:h*.7*stretch,phase,kind,deciduous:deciduous(kind,k),tex:treeImage(kind,k)})
 }
 // Prepaint even the currently hidden species once, so a folder move
 // can reveal new trees without rebuilding the texture.
 if(sheet&&(S.grove||!pink)&&tiles.size<columns*8)for(let kind=0;kind<8;kind++)for(let k=0;k<columns;k++)treeImage(kind,k)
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
 const history=canopy.history??=new WeakMap()
 let previous=history.get(S.canvas)
 const stamp=[id,W,size,o.density,seed].join('/')
 const resume=previous?.stamp===stamp&&!S.still&&!S.intro&&o.growth!==0
 const remaining=new Map(resume?previous.trees:[])
 const trees=new Map()
 for(let a of list){
  const key=a.x+','+a.y
  const before=remaining.get(key)
  a.fall=before?.fall??Number(season===2)
  a.snow=before?.snow??Number(season===3)
  a.leaves=before?.leaves??Number(!a.deciduous||season!==3)
  if(S.intro)sprout(a)
  a.from=resume?(before?.amount??0):S.intro?0:1;a.amount=a.from;a.to=1
  remaining.delete(key);trees.set(key,a)
 }
 for(let [key,a] of remaining)if(a.amount>.001)trees.set(key,{...a,tex:treeImage(a.kind,a.tex.k),from:a.amount,to:0})
 const climate={trees,stamp,season:resume?previous.season:season,sun:resume?previous.sun:sun,
  snowfall:resume?previous.snowfall:Number(season===3),shed:resume?previous.shed:Number(season===2),
  buds:resume?previous.buds:0,
  dusk:resume?previous.dusk:Number(sun===2),moon:resume?previous.moon:Number(sun===3),
  fall:resume?previous.fall:Number(season===2),snow:resume?previous.snow:Number(season===3)}
 const continuing=resume&&(previous.changing||previous.lighting)
 history.set(S.canvas,climate)
 previous=null
 const stands=Array.from(trees.values()).sort((a,b)=>a.y-b.y)
 S.sheet=sheet;S.atlasKey=key
 const instances=S.grove?new Float32Array(12*max(1,stands.length)):null
 // The stand survives the change. Each crown has its own phenology and
 // carries its current values into another change, including mid-thaw.
 const duration=seasonSeconds(o)
 let startTime,fromFall,fromSnow,fromFlakes,fromShed,fromBuds,lightTime,fromDusk,fromMoon
 function groundColor(){
  const {snow,fall}=climate
  climate.r=round(221+28*fall+18*snow)
  climate.g=round(235-13*fall+12*snow)
  climate.b=round(169-33*fall+83*snow)
  if(!S.grove&&!pink){
   S.ground='rgb('+climate.r+','+climate.g+','+climate.b+')'
   if(S.canvas.id==='wall')b.canvas.style.backgroundColor=S.ground
  }
 }
 groundColor()
 S.setSeason=(target,lighting,restart=false)=>{
  if(lighting!==climate.sun||restart){
   lightTime=undefined
   fromDusk=climate.dusk;fromMoon=climate.moon
   climate.sun=lighting
   climate.lighting=!!duration&&!S.still
   if(!climate.lighting)advanceLight(1)
  }
  if(target===climate.season&&!restart)return
  startTime=undefined
  fromFall=climate.fall;fromSnow=climate.snow
  fromFlakes=climate.snowfall;fromShed=climate.shed;fromBuds=climate.buds
  climate.season=target
  climate.changing=!!duration&&!S.still
  for(const a of stands){
   a.fromFall=a.fall;a.fromSnow=a.snow;a.fromLeaves=a.leaves
   // Neighbours share exposure, but taller and more exposed trees turn first.
   a.lag=.5+.19*sin(a.x*.009+a.y*.006)+.14*cos(a.y*.014-a.x*.008)
      +.09*sin(a.phase)+(81-a.h/size)*.0023
  }
  if(!climate.changing)advanceClimate(1)
 }
 function advanceLight(p){
  const f=growthEase(p)
  climate.dusk=fromDusk+(Number(climate.sun===2)-fromDusk)*f
  climate.moon=fromMoon+(Number(climate.sun===3)-fromMoon)*f
  if(p>=1)climate.lighting=false
 }
 function advanceClimate(p){
  const fall=Number(climate.season===2),snow=Number(climate.season===3),spring=climate.season===1
  const ramp=(start,end)=>growthEase((p-start)/(end-start))
  // Fallen leaves outlast the canopy. Flakes precede settled snow, and
  // stop before the thaw. Shoots spread once the caps have melted.
  climate.snowfall=fromFlakes+(snow-fromFlakes)*(snow?ramp(.23,.53):ramp(0,.19))
  climate.snow=fromSnow+(snow-fromSnow)*(snow?ramp(.51,1):ramp(.16,.71))
  climate.fall=fromFall+(fall-fromFall)*(snow?ramp(.51,1):ramp(.29,.92))
  climate.shed=fromShed+(fall-fromShed)*(fall?ramp(.36,.81):ramp(.06,.43))
  climate.buds=fromBuds*(1-ramp(0,.24))+(spring?ramp(.32,.51)*(1-ramp(.62,.95)):0)
  groundColor()
  for(const a of stands){
   const lag=a.lag
   // Untouched channels need no easing, including after a reversal.
   if(a.fromFall!==fall){
    const pigment=snow?ramp(.63+.28*lag,1):ramp(.34*lag,.45+.34*lag)
    a.fall=a.fromFall+(fall-a.fromFall)*pigment
   }
   if(a.fromSnow!==snow){
    const frost=snow?ramp(.31+.28*lag,.63+.28*lag):ramp(.04+.19*lag,.30+.19*lag)
    a.snow=a.fromSnow+(snow-a.fromSnow)*frost
   }
   if(a.deciduous&&a.fromLeaves!==1-snow){
    const leaf=snow?ramp(.14*lag,.24+.14*lag):ramp(.30+.19*lag,.76+.23*lag)
    a.leaves=a.fromLeaves+(1-snow-a.fromLeaves)*leaf
   }
  }
  if(p>=1)climate.changing=false
 }
 if(!pink){
  S.updateClimate=t=>{
   if(climate.lighting){
    lightTime??=t
    advanceLight((t-lightTime)/duration)
   }
   if(!climate.changing)return
   startTime??=t
   advanceClimate(min(1,(t-startTime)/duration))
  }
  S.setSeason(season,sun,continuing)
 }
 let moving=stands.filter(a=>a.from!==a.to)
 if(!moving.length)layShadows()
 let started
 const perches=list.filter(v=>v.y>v.h+28&&v.y<898&&v.x>14&&v.x<W-14)
 const saplings=perches.filter(a=>a.deciduous)
 const routes=[]
 for(let j=0;j<o.birds&&perches.length;j++){
  const a=perches[floor(R()*perches.length)]
  const nearby=perches.filter(v=>hypot(v.x-a.x,v.y-a.y)<224&&abs(v.x-a.x)>75&&open((v.x+a.x)*.5,(v.y+a.y-a.h-v.h)*.5-23,28))
  if(nearby.length)routes.push([a,nearby[floor(R()*nearby.length)],j*3.7,6+R()*3])
 }
 const wind=o.wind/100,petals=Array.from({length:pink?135:180},()=>[R()*W,R()*990,R()*TAU,1+R()*3])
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
  glow(g,128,128,124,'#fff7a43a')
  box(g,'#11234db5',350,157,8,8)
  box(g,lin(g,260,2,386,128,'#ffce6449','#c449474b','#71395e7c'),260,2,126,126)
  oval(g,'#fffc98',470,106,18)
  oval(g,pink?'#fff0e5dc':light+'ac',410,28,18)
  oval(g,'#ffbd38dc',410,153,18)
  oval(g,'#fffffff2',410,204,18)
  oval(g,'#a7d95c',468,178,16,10)
  lines(g,[[456,178],[480,178]],'#ecffad',2)
  glow(g,466,34,30,'#d7e96989')
  oval(g,'#3c5263',410,100,18)
  place(g,300,196,0,2,()=>bird(g,0))
  extras=new Float32Array(12*(12+routes.length*2+petals.length*4+320))
 }
 function sprite(x,y,w,h,u,v,sw,sh,angle=0,alpha=1){
  const i=count++*12
  extras[i]=x;extras[i+1]=y;extras[i+2]=w;extras[i+3]=h
  extras[i+4]=u/512;extras[i+5]=v/256;extras[i+6]=sw/512;extras[i+7]=sh/256;extras[i+8]=angle;extras[i+9]=alpha
 }
 const sunbeam=S.grove?null:surface(420,420)
 if(sunbeam)glow(sunbeam.getContext('2d'),210,210,210,'#fff7a43a')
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
   if(!pink&&!S.grove&&(!settled||S.canvas.id!=="wall"))for(const {x,y,w,h,amount:k} of stands){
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
  const stride=variants*(tw+4),shift=climate.changing||pink?0:(climate.season-1)*stride
  let n=0
  for(const tree of stands){
   const {x,y,h,w,phase,tex,amount:k}=tree
   if(!k)continue
   // A travelling gust has a broad leading edge and a faster trailing flutter.
   const q=t*1.32-x*.012-y*.005, gust=(.5+.5*cos(.52*q-t*.23))**3
   const lean=wind*(1-.42*tree.snow)*(.021*sin(q+phase*.24)+.07*gust*(.78+.38*sin(2*q+phase))+.009*sin(t*3.2+phase))
   // First a slender shoot, then a spreading crown. A small damped
   // displacement settles at full size, while the wind continues.
   const sy=(k===1?1:k+.066*sin(k*PI)*k)*(1-tree.snow*(tree.kind<2?.047:.087))
   // Losing outer leaves contracts the silhouette. The dense inner crown
   // stays opaque; expansion follows the thaw at each tree's own pace.
   const crown=tree.kind<2?1+.035*tree.snow:1-.055*tree.snow-.036*tree.fall-.17*(1-tree.leaves)
   const sx=crown*(k===1?1:.24*sqrt(k)+.76*growthEase((k-.12)/.78)+.036*sin(k*PI)*k)
   const bend=lean+(k===1?0:.065*sin(phase+k*5)*sin(k*PI))
   tree.tip=x-bend*h*sy;tree.top=y-h*sy
   if(y<0||y-h*1.15>900||x+w*1.25<0||x-w*1.25>W)continue
   if(S.grove){
    const i=12*n++
    instances[i]=x;instances[i+1]=y;instances[i+2]=w*sx;instances[i+3]=h*sy
    instances[i+4]=(tex.x+shift)/aw;instances[i+5]=tex.y/ah
    instances[i+6]=tw/aw;instances[i+7]=th/ah;instances[i+8]=bend
    instances[i+9]=tree.fall;instances[i+10]=tree.snow;instances[i+11]=tree.leaves
    continue
   }
   c.setTransform(ratio,0,bend*ratio,ratio,x*ratio,y*ratio)
   const dx=-w*.5*sx,dy=-h*1.05*sy,dw=w*sx,dh=h*1.1*sy
   if(!climate.changing){
    c.drawImage(tex.sheet,tex.x+shift,tex.y,tw,th,dx,dy,dw,dh)
    continue
   }
   // Keep a solid base even halfway through a change. Skip covered tiles.
   const {fall,snow}=tree
   if(snow<1){
    c.drawImage(tex.sheet,tex.x+(fall===1?stride:0),tex.y,tw,th,dx,dy,dw,dh)
    if(fall>0&&fall<1){
     c.globalAlpha=fall
     c.drawImage(tex.sheet,tex.x+stride,tex.y,tw,th,dx,dy,dw,dh)
    }
   }
   if(snow>0){
    c.globalAlpha=snow
    c.drawImage(tex.sheet,tex.x+2*stride,tex.y,tw,th,dx,dy,dw,dh)
   }
   c.globalAlpha=1
  }
  if(S.grove)S.grove.draw(instances,n,!pink,climate)
  if(!S.grove)c.restore()
  count=0
  const {dusk,moon}=climate
  if(!S.grove)c.globalAlpha=1-moon
  for(let j=0;j<6&&moon<1;j++){
   let x=(j*(W+750)/6+19*t*wind)%(W+750)-375,y=385+315*sin(j*7.9)
   if(!pink&&S.grove)sprite(x,y,614,418,4,4,248,248,0,1-moon)
   else if(!pink)c.drawImage(sunbeam,x-307,y-209,614,418)
  }
  if(S.grove){
   if(dusk)sprite(W/2,450,W,900,261,3,124,124,0,dusk)
   if(moon)sprite(W/2,450,W,900,352,159,4,4,0,moon)
  }else{
   if(dusk){c.globalAlpha=dusk;box(c,lin(c,0,0,W,900,'#ffce6449','#c449474b','#71395e7c'),0,0,W,900)}
   if(moon){c.globalAlpha=moon;box(c,'#11234db5',0,0,W,900)}
   c.globalAlpha=1
  }
  for(const [a,b,off,duration] of routes){
   let q=(t+off)/duration,p=q%1,from=floor(q)%2?b:a,to=from===a?b:a
   if(from.amount<.88||to.amount<.88)continue
   let f=growthEase((p-.68)/.32),arc=sin(f*PI)
   let x=from.tip+(to.tip-from.tip)*f,y=from.top*(1-f)+to.top*f-39*arc-2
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
  const snow=climate.snowfall,fall=climate.shed,green=pink?0:max(0,1-climate.snow-climate.fall)*(1-moon)
  const grains=pink?135:snow>0?180:53
  for(let j=0;j<grains;j++){
   const [u,v,a,r]=petals[j]
   const x=(u+t*wind*(8+r*5)+W+sin(t+a)*9)%(W+32)-16
   const y=(v+t*(17+r*4))%960-28
   const alpha=moon*(1-snow)
   if(alpha&&j<53){
    const d=1.1+sin(t*2+a)
    if(S.grove){sprite(x,y,r*8,r*8,436,4,60,60,0,alpha);sprite(x,y,2*d,2*d,450,86,40,40,0,alpha)}
    else{c.globalAlpha=alpha;glow(c,x,y,r*4,'#d7e96989');oval(c,'#fffc98',x,y,d)}
   }
   if(green>.001&&j<53){
    const py=v+10*sin(t+a)
    if(S.grove)sprite(x,py,r*.75,r*.75,390,8,40,40,0,green)
    else{c.globalAlpha=green;oval(c,light+'ac',x,py,r*.34)}
   }
   if(pink||(fall>0&&j<53)){
    const k=pink?1:fall,flutter=.49+.3*sin(t*3+a)
    if(S.grove)sprite(x,y,3.66*r,2.22*r*flutter,390,pink?8:133,40,40,a+t,k)
    else{c.globalAlpha=k;oval(c,pink?'#fff0e5dc':'#ffbd38dc',x,y,r*1.65,r*flutter,a+t)}
   }
   if(snow){
    if(S.grove)sprite(x,y,r*1.64,r*1.64,390,184,40,40,0,snow)
    else{c.globalAlpha=snow;oval(c,'#fffffff2',x,y,r*.74)}
   }
  }
  // Leaf fall starts at actual live crowns, even after an icon moved.
  if(fall>.01)for(let j=0;j<min(200,perches.length);j++){
   const a=perches[floor(j*perches.length/min(200,perches.length))]
   if(!a.deciduous||a.amount<.98)continue
   const age=(t*.31+a.phase)%1,k=fall*a.fall*sin(PI*age)
   const x=a.tip+wind*age*37+sin(15*age+a.phase)*8,y=a.top+a.h*(.23+.83*age)
   if(!open(x,y,3))continue
   if(S.grove)sprite(x,y,7,3.6,390,133,40,40,age*12,k)
   else{c.globalAlpha=k;oval(c,'#ffbf46',x,y,3.2,1.6,age*12)}
  }
  if(climate.buds>0)for(let j=0;j<min(100,saplings.length);j++){
   const a=saplings[floor(j*saplings.length/min(100,saplings.length))]
   if(a.amount<.98||a.snow>.05)continue
   const k=climate.buds*(1-a.leaves),length=2+7*k
   for(const side of [-1,1]){
    const y=a.top+a.h*(side<0?.22:.34),x=a.tip+side*a.w*.17
    if(S.grove)sprite(x,y,length,length*.67,450,166,36,24,-side*.66,k)
    else{c.globalAlpha=k;oval(c,'#a7d95c',x,y,length*.45,length*.28,-side*.66)}
   }
  }
  if(!S.grove)c.globalAlpha=1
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
 layout(location=3) in vec3 material;
 out vec3 weights;
 out vec2 local;
 uniform vec2 size;
 uniform highp int layerIndex;
 out vec2 uv;
 void main(){
  vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
  vec2 p=q*size;
  uv=q;weights=material;local=q;
  if(layerIndex==1){
   vec2 a=(q-.5)*vec2(tree.w*.9,tree.z*.52);
   p=tree.xy+tree.w*vec2(.21,.16)+mat2(.76484,.64422,-.64422,.76484)*a;
  }else if(layerIndex==3){
   float a=cos(bend),b=sin(bend);
   p=tree.xy+mat2(a,b,-b,a)*((q-.5)*tree.zw);
   uv=tile.xy+q*tile.zw;
  }else if(layerIndex==2||layerIndex==4){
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
 in vec3 weights;
 in vec2 local;
 uniform vec3 earth;
 uniform highp int layerIndex;
 out vec4 color;
 void main(){
  if(layerIndex==1){
   float a=.21*(1.-smoothstep(.46,.5,length(uv-.5)));
   color=vec4(vec3(.086,.239,.251)*a,a);
  }else if(layerIndex==0){
   vec4 grass=texture(tex,uv);
   color=grass+vec4(earth,1.)*(1.-grass.a);
  }else if(layerIndex==2){
   color=texture(tex,uv);
  }else if(layerIndex==3){
   color=texture(tex,uv)*weights.x;
  }else{
   float fall=weights.x,snow=weights.y,cover=weights.z;
   // Three equally wide atlas bands. All samples use the same local
   // coordinates, including at the border between neighbouring tree tiles.
   const vec2 stepUV=vec2(1./3.,0.);
   if(snow>=1.)color=texture(tex,uv+stepUV*2.);
   else if(snow<=0.&&cover>=1.&&fall<=0.)color=texture(tex,uv);
   else if(snow<=0.&&cover>=1.&&fall>=1.)color=texture(tex,uv+stepUV);
   else{
    vec4 leaves=mix(texture(tex,uv),texture(tex,uv+stepUV),fall);
    // Snow settles on top and recedes first at the outer, lower edges.
    float x=local.x*2.-1.;
    if(snow>0.){
     float edge=.43*local.y+.15*x*x;
     leaves=mix(leaves,texture(tex,uv+stepUV*2.),smoothstep(edge,edge+.42,snow));
    }
    // A soft front of young leaves opens out from the stem. Never cut
    // holes in the crown or change its antialiased coverage.
    if(cover<1.&&fall<1.){
     float y=local.y-.55;
     float radius=.58*x*x+1.35*y*y;
     float fresh=(1.-smoothstep(radius,radius+.32,cover))*(1.-fall)*(1.-snow);
     leaves.rgb=mix(leaves.rgb,vec3(.63,.79,.33)*leaves.a,.36*fresh);
    }
    color=leaves;
   }
  }
 }`)
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
 gl.useProgram(program)
 const pass=gl.getUniformLocation(program,'layerIndex')
 const earth=gl.getUniformLocation(program,'earth')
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
 for(let i=0;i<4;i++){
  gl.enableVertexAttribArray(i)
  gl.vertexAttribPointer(i,[4,4,1,3][i],gl.FLOAT,false,48,[0,16,32,36][i])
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
 },draw(data,n,shadow,climate){
  gl.uniform3f(earth,climate.r/255,climate.g/255,climate.b/255)
  gl.bufferData(gl.ARRAY_BUFFER,data,gl.STREAM_DRAW)
  gl.disable(gl.BLEND)
  gl.bindTexture(gl.TEXTURE_2D,base)
  gl.uniform1i(pass,0);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,1)
  gl.enable(gl.BLEND)
  if(!n)return
  if(shadow){gl.uniform1i(pass,1);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)}
  gl.bindTexture(gl.TEXTURE_2D,atlas)
  gl.uniform1i(pass,climate.changing?4:2);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,n)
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
