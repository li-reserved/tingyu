// The ski run is laid out in slope coordinates. Board tracks, orientation,
// snow spray and the positions of the firs all use the same carved paths.
function alpine(S,id) {
 const {W,b:g,o,zones=[]}=S
 const seed=(o.seed||0)+(id==='ski'?971:1437), R=rng(seed)
 const mod=(n,d)=>((n%d)+d)%d,clamp=t=>max(0,min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
 const pick=arr=>arr[floor(R()*arr.length)]
 const safe=(x,y,r)=>!zones.some(z=>zoneDistance(x,y,z)<r)
 const dot=(c,x,y,s,col)=>{
  c.save();c.translate(x,y);c.scale(s,s)
  path(c,col,'M0 -1Q.05 -.08 .74 0Q.06 .04 0 1Q-.05 .08 -.74 0Q-.06 -.08 0 -1')
  c.restore()
 }
 const poly=(c,color,p,edge=null,w=1)=>lines(c,[...p,p[0]],edge,w,color)
 const white='#fffef9'
 if(id==='ski') slope()
 else snowfall(id==='blush')

 function slope(){
  const pad=(o.radius||80)*.62, trees=o.trees??100
  const cross=y=>sin(y*.005+1.5)*min(W*.048,66)+sin(y*.013-.12)*14
  const left=y=>W*.168+cross(y),right=y=>W*.82+cross(y)
  const patrol=[]
  // Compute smooth lateral detours once. If a widget closes a whole lane,
  // the skier disappears into the bank instead of jumping across the widget.
  for(let i=0;i<o.skiers;i++){
   const lane=(i+.5)/o.skiers,spacing=W*.652/o.skiers
   const freq=.008+R()*.003,A=min(122,spacing*.63+22)*o.bend/100
   const phase=R()*TAU,track=[]
   const central=y=>left(y)+(right(y)-left(y))*lane
   for(let j=0;j<=250;j++){
    let y=j*6-300,center=central(y)
    let x=center+A*(.8*sin(y*freq+phase)+.2*sin(y*freq*1.8+phase))
    for(let z of zones){
     const rad=pad+24,v=abs(y-z.y)-.5*z.h
     if(v>rad+128)continue
     const side=central(z.y)<z.x?-1:1,delta=side*(x-z.x)
     if(abs(delta)>z.w*.5+rad+160)continue
     let edge=z.x+side*(z.w*.5+rad)
     if(edge<45||edge>W-45)edge=z.x-side*(z.w*.5+rad)
     const blend=1-smooth((v-rad+22)/150)
     const near=max(0,abs(x-z.x)-z.w*.5-rad)
     x+=(edge-x)*blend*(1-smooth(near/135))
    }
    track.push(max(26,min(W-26,x)))
   }
   for(let pass=0;pass<4;pass++){
    let p=track.slice()
    for(let j=3;j<248;j++)track[j]=(p[j-3]+2*p[j-1]+2*p[j]+2*p[j+1]+p[j+3])/8
   }
   const at=y=>{const f=min(249.99,max(0,y/6+50)),k=floor(f);return track[k]+(track[k+1]-track[k])*(f-k)}
   patrol.push({at,angle:y=>-Math.atan((at(y+6)-at(y-6))/12),i,z:.92+R()*.22,phase,
     start:mod(380+497*i+R()*100,1210),speed:(85+R()*31)*o.wind*.01})
  }
  const clear=(x,y,r)=>safe(x,y,r+pad*.5)&&patrol.every(q=>abs(q.at(y)-x)>r+38)
  box(g,lin(g,120,0,W,900,'#c4dbed','#fcfeff','#eaf3ff','#becfeb'),0,0,W,900)
  g.lineCap=g.lineJoin='round'
  for(let side of [-1,1]){
   let edge=side===1?right:left
   for(let k=0;k<5;k++){
    let p=[[side===1?W+200:-200,-100]]
    for(let y=-100;y<=1020;y+=10)p.push([edge(y)+side*(48*k-70+21*sin(.013*y+k*2.1)+12*sin(.026*y+1.2*k)),y])
    p.push([p[0][0],1020])
    const color=['#cdddee4a','#d0e5f8aa','#aac5e553','#96b6de55','#80abde42'][k]
    lines(g,p,'#ffffff70',3,color)
   }
  }
  // Subtle wind ripples, corduroy tracks in the snow and scattered glints.
  for(let n=0;n<86;n++){
   const x=W*R(),y=1000*R()-50,w=35+R()*240
   path(g,n%3?'#ffffff59':'#afcbe727','M'+x+' '+y+'q'+(-w*.5)+' -22 '+(-w)+' 16q'+(w*.46)+' -29 '+w+' -16Z')
  }
  for(let n=0;n<2400;n++){
   const x=R()*W,y=R()*900
   oval(g,n%2?'#8caed955':'#ffffffb3',x,y,.8+1.8*R(),.4+R()*.8,.21)
   if(n%41===0)dot(g,x,y,4+4*R(),white)
  }
  const forest=[]
  for(let i=0;i<W*trees*.0038;i++){
   let y=1020*R()-10,side=R()<.48,x=side?left(y)-W*R()*.236:right(y)+W*R()*.236
   let size=(.5+R()*.71)*(.8+y*.00028)
   if(x< -50||x>W+50||!clear(x,y-42*size,36*size)||!safe(x,y-56*size,60*size+pad*.35))continue
   if(forest.some(a=>hypot(x-a.x,(y-a.y)*1.3)<31*(size+a.size)))continue
   forest.push({x,y,size})
  }
  function fir(x,y,s){
   place(g,x,y,(R()-.5)*.12,s,()=>{
    let dark=pick(['#265876','#184965','#316682','#225368'])
    oval(g,'#d4e8f6',0,0,21,6)
    box(g,'#71534e',-4,-24,8,23)
    for(let j=0;j<5;j++){
     const Y=-11-17*j,L=38-5.3*j+R()*3
     g.save();g.translate(0,Y);g.scale(L/40,L/40)
     path(g,dark,'M0 -56Q-14 -21 -40 -6L-30 -7L-37 -1L-20 -3L-23 3L-7 0L-2 6L8 1L24 3L22 -2L37 0L31 -7L41 -6Q11 -19 0 -56')
     path(g,'#438291','M0 -55L-8 -9L-17 -4L-14 -12L-27 -8L-22 -15L-32 -11Z')
     path(g,'#abcce3','M0 -58Q-16 -23 -37 -15Q-42 -8 -34 -7L-22 -9Q-24 -2 -14 -5L-4 -9Q3 4 10 -5L13 -12Q17 -5 26 -7Q39 -5 34 -14Q12 -24 0 -58Z')
     path(g,white,'M0 -59Q-12 -31 -34 -17Q-43 -8 -31 -10L-22 -15Q-25 -7 -15 -10L-4 -18Q-9 -10 -2 -11Q7 -10 6 -24Q19 -12 25 -13Q7 -34 0 -59Z')
     path(g,'#6aa1bf','M13 -20Q22 -13 31 -12L21 -11Z')
     g.restore()
    }
   })
  }
  forest.sort((a,b)=>a.y-b.y)
  for(let {x,y,size} of forest){
   place(g,x,y,-.23,size,()=>{
    path(g,'#4678a82d','M0 -9L29 -14L21 -7L53 -12L45 -5L82 -9L71 -3L114 0L72 6L78 9L47 7L54 15L19 9L26 15L0 6Z')
    oval(g,'#4071a332',8,2,31,9)
   })
  }
  // Piste markers with a small ribbon or number disk on top.
  for(let side of [0,1])for(let y=44+side*67;y<980;y+=152){
   let x=side?right(y)+21:left(y)-21
   if(!clear(x,y,11)||forest.some(p=>hypot(p.x-x,p.y-y-27)<33))continue
   lines(g,[[x,y],[x+32,y+1]],'#84a5c459',4)
   box(g,'#274869',x-2,y-38,4,38)
   box(g,'#f45336',x-2,y-30,4,11)
   oval(g,side?'#eb452b':'#378cd1',x,y-42,11)
   strokeOval(g,white,x,y-42,9,9,1.5)
   lines(g,[[x-4,y-44],[x,y-40],[x+4,y-44]],white,2)
  }
  for(let p of forest)fir(p.x,p.y,p.size)
  // A double overhead lift rises diagonally through the trees.
  const route=[[.81,.108],[.846,-.086],[.776,.018],[.137,-.061],[.168,.093]]
   .find(([base,dx])=>zones.every(z=>
    abs(W*(base+dx*(1-z.y/900))-z.x)>z.w/2+pad*.55+46+abs(dx)*W*(.5*z.h+48)/900))
  const lift=y=>W*(route[0]+route[1]*(1-y/900))
  const liftOn=S.decor&&W>940&&route
  if(liftOn){
   for(let dir of [-1,1]){
    const d=dir*20
    lines(g,[[lift(-100)+d+41,-100],[lift(1020)+d+41,1020]],'#405f8852',2)
    lines(g,[[lift(-100)+d,-100],[lift(1020)+d,1020]],'#29425e',2.1)
   }
   for(let y=85;y<980;y+=394){
    const x=lift(y)
    lines(g,[[x,y+72],[x+85,y+76]],'#476a9860',6)
    oval(g,'#667893',x,y+73,10,4);box(g,'#364863',x-4,y,8,73);box(g,'#a7c2d4',x-4,y,3,70)
    box(g,'#3b516b',x-29,y-3,58,7)
    box(g,white,x-28,y-4,56,3)
    for(let s of [-20,20])oval(g,'#162e46',x+s,y,5)
   }
  }
  function cabin(c,x,y){
   place(c,x,y,0,1,()=>{
    oval(c,'#39587945',44,43,24,13,-.14)
    path(c,null,'M3 1L-3 6V18','#142e49',3)
    path(c,'#b92d2c','M-19 22Q-19 15 -12 14L13 14Q20 14 21 22L21 39Q21 46 13 47H-11Q-18 47 -19 40Z','#78383d',1)
    path(c,'#f85842','M-17 22H9V45H-11Q-17 45 -17 40Z')
    box(c,'#213956',-17,24,36,13)
    box(c,'#4f82a4',-15,25,22,10)
    path(c,'#9ed3e1','M-13 25L-5 25L-12 34L-15 34Z')
    box(c,'#ff7151',7,24,2,14);box(c,'#ff7151',-5,24,1.5,14)
    path(c,'#ff8567','M-18 20L-13 13H14L20 20Z')
    lines(c,[[-14,14],[12,14]],white,2)
    box(c,white,-5,40,5,1.5)
   })
  }
  const kits=[
   ['#e44d25','#ff8961','#992d29','#fcdd46'],['#0e8c95','#34d3c8','#125471','#f43640'],
   ['#e88a10','#ffdc40','#b95114','#1c6598'],['#7446be','#c074e5','#47346f','#ff8351'],
   ['#205ccc','#589ff5','#1d3678','#64eeb5'],['#d32764','#ff6482','#97284e','#f8ca37']]
  function athlete(c,p,y,t,part){
   const {at,angle,i,z}=p,x=at(y),a=angle(y)
   const lean=sin(y*.009+p.phase),shade=clamp(zones.reduce((q,k)=>min(q,(zoneDistance(x,y,k)-16)/28),1))
   const [base,lit,dark,accent]=kits[i%kits.length]
   if(part===0){
    for(let side of [-1,1]){
     const points=[]
     for(let y0=0;y0<=386;y0+=7){
      let u=y-y0,h=angle(u),v=side*8*z
      points.push([at(u)+v*cos(h),u+v*sin(h)])
     }
     const fog=lin(c,0,y,0,y-386,'#9ebcd5','#b1c6dd9c','#a9c5df00')
     lines(c,points,lin(c,0,y,0,y-386,'#fffeff','#ffffff5e','#ffffff00'),6)
     lines(c,points,fog,2.5*z)
    }
    return
   }
   if(shade<.01)return
   c.save();c.globalAlpha=shade
   oval(c,'#32578238',x+22*z,y+3*z,28*z,13*z,-a*.45)
   oval(c,'#32578230',x+40*z,y+6*z,11*z,10*z)
   place(c,x,y,a,z,()=>{
    for(let k of [-1,1]){
     for(let j=0;j<11;j++){
      let f=mod(t*.97+j*.091,1)
      oval(c,'#ffffffcf',k*(10+f*(15+7*sin(2*j)))-5*f*lean,-7-53*f,2.8*(1-f)+.2,1.7*(1-f)+.1)
     }
     place(c,k*8,0,.03*k,1,()=>{
      path(c,'#173659','M-3 -37L3 -37L3 35Q0 48 -3 35Z')
      box(c,accent,-2,-35,4,12);box(c,accent,-2,22,4,9)
      box(c,white,-2,19,4,2)
      lines(c,[[7*lean-3*k,-9],[1,7],[0,0]],'#1d3554',8)
      box(c,'#effaff',-3,-3,6,7)
     })
    }
    const h=lean*6
    place(c,h,-3,lean*.17,1,()=>{
     for(let k of [-1,1]){
      const arm=k*20,handY=4+k*lean*9
      lines(c,[[arm,handY],[k*30,handY-35]],'#243950',1.6)
      oval(c,'#263b58',k*30,handY-35,3,2)
      lines(c,[[k*8,1],[k*15,-3],[arm,handY]],dark,8)
      lines(c,[[k*8,1],[k*15,-5],[arm,handY]],base,6)
      oval(c,'#162d47',arm,handY,3.6,4)
     }
     path(c,dark,'M-12 1Q-15 -15 -8 -17Q0 -20 9 -17Q15 -15 13 1L8 7L-9 6Z')
     oval(c,base,-1,-7,12,10)
     path(c,lit,'M-10 -11Q-7 -18 5 -15L1 -12Q-5 -13 -10 -5Z')
     path(c,accent,'M-10 -7L6 -8L9 -5L-10 -3Z')
     oval(c,'#152e46',1,4,10,10)
     oval(c,accent,0,1,10,9)
     oval(c,'#ffffffcc',-3,-2,4,2,-.5)
     path(c,'#173455','M-9 4Q0 8 9 4L8 11Q1 16 -7 11Z')
     path(c,'#a9e4f9','M-7 6L4 8L-6 10Z')
    })
   })
   c.restore()
  }
  const snow=Array.from({length:o.snowfall},()=>[R()*W,R()*900,R(),R()*TAU])
  S.move=(c,t)=>{
   c.lineJoin=c.lineCap='round'
   for(let pass=0;pass<2;pass++)for(let p of patrol){
    const y=mod(p.start+t*p.speed,1390)-72-(1-growthEase(S.progress))*1120
    if(y< -62||pass&&y>965)continue
    athlete(c,p,y,t*o.wind/100,pass)
   }
   if(liftOn)for(let i=0;i<3;i++)for(let dir of [-1,1]){
    const y=mod(355*i+dir*(t*16+78)+70,1065)-100
    cabin(c,lift(y)+dir*20,y)
   }
   for(let [u,v,f,k] of snow){
    const x=mod(u+t*(10+19*f)+13*cos(.75*t+k),W+18)-9,y=mod(v+t*(36+62*f),920)-10
    oval(c,'#ffffffdd',x,y,1.1+2.6*f)
   }
  }
 }
 // A cut crystal has a hexagonal core and a different set of prisms on
 // each cultivar. Facets, bevels and edges are cached at full detail.
 function icePlate(v,pink){
  const sprite=surface(320,320),c=sprite.getContext('2d')
  c.translate(160,160);c.scale(1.45,1.45);c.lineJoin='round'
  const glass=pink?['#fff9f0','#ffdbaa','#f297aa','#ffc8d6','#f6b2af']:['#fbffff','#c4eeff','#81b7ed','#bceaff','#91c8f4']
  const jewel=pink?'#ffeedd':'#e9ffff'
  function stem(x,y,a,b,width,lit){
   const face=lit?glass[1]:glass[3],shade=lit?glass[2]:glass[4]
   const dl=hypot(b-y,a-x),dx=(y-b)/dl*width,dy=(a-x)/dl*width
   const cap=.36*width,nx=dx*.6,ny=dy*.6
   const top=[a-dy*.76,b+dx*.76],base=[x+dy*.45,y-dx*.45]
   poly(c,shade,[[x-dx,y-dy],[a-nx,b-ny],top,[a+nx,b+ny],[x+dx,y+dy],base],glass[0],1.25)
   poly(c,face,[[x,y],[a,b],top,[a+nx,b+ny],[x+dx,y+dy]])
   lines(c,[[x-dx,y-dy],[a-nx,b-ny],top],white,max(.8,cap))
   lines(c,[[x,y],top],jewel,1)
  }
  for(let j=0;j<6;j++){
   c.save();c.rotate(j*TAU/6)
   const light=j===0||j===4||j===5
   const w=[4,5,5.5,6.5,3.5,5,4.2,5.2][v]
   const tip=[97,86,92,81,95,91,93,94][v]
   const arms=[
    [[23,23],[43,26],[64,18],[79,10]],
    [[27,16],[48,26],[59,23]],
    [[29,25],[59,20],[74,13]],
    [[20,21],[33,17],[55,24]],
    [[18,23],[42,27],[54,26],[68,19],[81,13]],
    [[28,16],[46,23],[55,22],[64,21]],
    [[17,21],[39,27],[52,20],[77,11]],
    [[26,20],[38,19],[57,25],[72,17]]
   ][v]
   for(let side of [-1,1]){
    for(let k=0;k<arms.length;k++){
     const [at,len]=arms[k],x=len*side,y=-at-len*(.8+(v%3)*.14)
     stem(0,-at,x,y,w*.62,light===(side===1))
     if(len>=23&&v%2===0){
      stem(x*.64,-at+(y+at)*.64,x*.64,-at+(y+at)*.64-10,w*.32,light)
      stem(x*.6,-at+(y+at)*.6,x*.98,-at+(y+at)*.6,w*.32,!light)
     }
    }
   }
   stem(0,0,0,-tip,w,light)
   if(v%2){
    const r=v===3?15:10
    poly(c,jewel,[[0,-70],[r,-84],[0,-101],[-r,-84]],white,2)
    poly(c,glass[2],[[0,-70],[0,-100],[-r,-84]])
    lines(c,[[0,-100],[-r,-84],[0,-70]],white,1.3)
   }
   if([1,2,3,5,6].includes(v)){
    let d=26+v*1.2
    stem(0,-d,.866*d,-d*.5,3,light)
    if(v===3||v===6)stem(0,-d-8,.866*(d+8),-d*.5-4,1.4,!light)
   }
   c.restore()
  }
  for(let i=0;i<6;i++){
   c.rotate(TAU/6)
   poly(c,i%2?glass[1]:glass[2],[[0,0],[0,-22],[10,-17],[19,-11]],white,1.3)
   poly(c,glass[3],[[0,0],[0,-22],[10,-17]])
  }
  oval(c,rad(c,-3,-3,10,white,jewel,glass[2]),0,0,6)
  return sprite
 }

 function snowfall(pink){
  const mood=o.tone===3?floor(R()*3):o.tone||0,night=mood===2,peach=mood===1
  const tones=pink?
   [['#de93be','#ebaacc','#fac4db','#f7c2d8','#eeaac9'],
    ['#ab6aab','#e990aa','#ffb397','#ffeab1','#ffb58d'],
    ['#2f2354','#5a346f','#925d95','#c685af','#573972']]:
   [['#0a152d','#142446','#1d365d','#182a4e','#0e1834'],
    ['#544884','#936dac','#faa8b3','#ffdfa4','#7b77a7'],
    ['#07152f','#192b5b','#314d80','#6395b6','#1a386a']]
  box(g,lin(g,0,0,W*.22,960,...tones[mood]),0,0,W,900)
  let horizon=pink?620:610
  const lightx=W*(pink?.38:.73)
  glow(g,lightx,horizon-84,530,mood===0?'#effaff18':night?'#b5dafe67':pink?'#fff9ddc7':'#fff2ddb7')
  // Out of focus, tilted lenses and snowy soft highlights.
  for(let i=0;i<83;i++){
   const x=R()*W,y=R()*900,r=15+86*R()
   let tint=pick(pink?['#ffcbab','#fff0d8','#ffe5f5']:['#ffffff','#9edcff','#e2faff'])
   g.globalAlpha=.08*R()+.018
   let l=g.createRadialGradient(x,y,.1,x,y,r)
   l.addColorStop(0,tint+'bf');l.addColorStop(.66,tint+'99');l.addColorStop(.79,tint+'fe');l.addColorStop(1,tint+'00')
   oval(g,l,x,y,r,r*.97)
  }
  g.globalAlpha=1
  const littleStars=[]
  for(let i=0;i<W*.33;i++){
   let x=R()*W,y=R()*900,r=.25+2.1*R()
   if(!safe(x,y,6))continue
   g.globalAlpha=.2+.65*R()
   glow(g,x,y,r*3.8,white+'ba')
   oval(g,white,x,y,r*.78)
   if(i%11===0)littleStars.push([x,y,r,R()*TAU])
  }
  g.globalAlpha=1
  if(mood!==0){
  // Layered distant ridges and a snowy fir treeline in the glacier scene.
  if(!pink){
   let hue=night?['#547cad','#375883','#243d69','#192f52','#102846','#0b1831']:
    peach?['#dea8b6','#bc8ba8','#846493','#644d7f','#4d3d6c','#343058']:
    ['#abc4e5','#90b5dc','#729ac9','#4d80b8','#355f95','#1f4478']
   const dayTint=peach?'#ffefba':'#fffee4'
   glow(g,lightx,507,105,night?'#d8f0ff81':dayTint+'c0')
   oval(g,night?'#e3f9ff':dayTint,lightx,507,32)
   for(let i=0;i<4;i++){
    let ridge=x=>676+i*56+46*sin(.0045*x-1.8*i+4)+35*cos(.008*x+.8*i)+18*cos(.019*x+1.4*i)
    let p=[[0,934]],y=0
    for(let x=0;x<W+5;x+=4){
     y=y*.76+7*(R()-.5);p.push([x,ridge(x)+y])
    }
    p.push([W+6,934])
    lines(g,p,null,0,hue[i])
    if(i<2){
     // Snow strata fracture at each summit.
     for(let k=6;k<p.length-7;k++){
      const [x,y]=p[k]
      if(y>p[k-5][1]||y>p[k+5][1])continue
      const f=R()*40+28
      poly(g,night?'#98c6e751':peach?'#ffd9b749':'#e8f6ff74',[
       p[k-5],p[k-1],p[k],p[k+3],p[k+5],[x+38,y+f*.5],[x+9,y+18],[x+22,y+f],[x-8,y+16],[x-36,y+f*.73]])
     }
    }else{
     for(let i0=0;i0<W;i0+=2+R()*3){
      let h=10+R()*(i===2?24:44)
      let yy=ridge(i0)+6
      poly(g,hue[i],[[i0-h*.18,yy],[i0,yy-h],[i0+h*.16,yy]])
     }
    }
   }
   for(let j=0;j<2;j++){
    const ridge=x=>865+j*45-128*pow(abs(2*x/W-1),2)+19*sin(.01*x+4*j)
    const area=[[0,910]]
    for(let i=0;i<=W+4;i+=4)area.push([i,ridge(i)])
    lines(g,[...area,[W+4,910]],null,0,hue[4+j])
    for(let x=-20;x<W+26;x+=7+R()*15){
     const y=ridge(x)+6,h=9+(18+105*pow(abs(2*x/W-1),3))*(.32+R())
     place(g,x,y,0,h/100,()=>{
      box(g,hue[4+j],-1,-95,3,95)
      for(let l=0;l<6;l++){
       let y0=-100+l*13,d=6+l*3.4
       poly(g,hue[4+j],[[0,y0],[-d,y0+29],[-d*.54,y0+28],[-d*.96,y0+34],[0,y0+29],[d,y0+33],[d*.7,y0+26],[d,y0+28]])
      }
     })
    }
   }
  }else{
   // Soft rose clouds with flowering branches at the far corners.
   for(let j=0;j<5;j++){
    let y=730+48*j
    let water=night?'#75569a47':peach?'#f6939349':'#db659849'
    const p=[[0,950]]
    for(let i=-30;i<=W+29;i+=7)p.push([i,y+49*sin(i*.004+1.25*j)+18*sin(i*.009+1.5*j)])
    p.push([W+40,950])
    lines(g,p,'#fff7dc55',2,water)
   }
   function flower(x,y,r){
    place(g,x,y,TAU*R(),r/10,()=>{
     const tone=pick(['#fff1e5','#ffd0d4','#ff98b4','#fff1e5'])
     for(let j=0;j<5;j++){
      g.rotate(TAU/5)
      path(g,tone,'M0 0Q-8 -4 -3 -10Q-1 -11 0 -8Q3 -12 5 -8Q7 -3 0 0')
      path(g,'#ff6c9866','M0 0Q-4 -2 -1 -6L0 -3L2 -6Z')
      lines(g,[[0,0],[0,-5]],'#ac486a82',.7)
      oval(g,'#ffd343',0,-5,1)
     }
     oval(g,'#ffac64',0,0,1.8)
    })
   }
   const buds=[]
   function limb(x,y,len,a,thick,depth){
    let x1=x+cos(a)*len,y1=y+sin(a)*len
    const trunk=night?'#47204dac':'#993f6caa'
    g.lineCap='round'
    lines(g,[[x,y],[x1,y1]],trunk,thick)
    lines(g,[[x,y-thick*.35],[x1,y1-thick*.12]],'#fff5f28c',thick*.24)
    if(depth>0){
     limb(x1,y1,len*(.74+.14*R()),a+(R()-.5)*.54,thick*.72,depth-1)
     if(depth>=2||R()>.1)limb(x1,y1,len*(.55+.18*R()),a+(R()<.47?-1:1)*(.42+.61*R()),thick*.54,depth-1)
    }
    if(depth<3)for(let k=0;k<4;k++)buds.push([x1+57*(R()-.5),y1+39*(R()-.5),5+12*R()])
   }
   g.globalAlpha=.72
   limb(W+15,850,148,-2.51,14,4)
   limb(W+40,760,89,-1.99,13,4)
   limb(-30,885,111,-.67,14,4)
   for(let p of buds)if(safe(p[0],p[1],p[2]+8))flower(...p)
   g.globalAlpha=1
  }
  }
  const atlas=Array.from({length:8},(_,j)=>icePlate(j,pink))
  const polar=mod(R(),1),travel=o.depth*.01
  const particles=Array.from({length:o.snowfall},(_,j)=>{
   const z=mod(.89+j*.618033,1),distance=z**2.4
   let r=(5+distance*53)*(.86+R()*.59)
   return {v:j%8,z,u:R(),x:mod(polar+.75487766*j+R()*.075,1),y:mod(.41+.56984*j+R()*.06,1),r,spin:(.16+R()*.35)*(j%2?1:-1),k:R()*TAU}
  }).sort((u,v)=>u.z-v.z)
  // A separate sheet of falling pinpoints makes the larger prisms feel close.
  const powder=Array.from({length:min(390,o.snowfall*3)},()=>[R()*W,R()*920,R(),R()*TAU])
  const breeze=o.wind/100,scale=o.size/100
  S.move=(c,t)=>{
   const T=t*breeze
   for(let [x,y,r,k] of littleStars){
    const a=max(0,cos(k+t*1.19))
    if(a>.2){c.globalAlpha=a**4;dot(c,x,y,r*6,white)}
   }
   c.globalAlpha=1
   if(!scale)return
   for(let [x,y,z,k] of powder){
    let xx=mod(x+14*sin(k+T*.45)+T*8,W+12)-6,yy=mod(y+T*(9+z*24),920)-10
    c.globalAlpha=.32+sin(T+k)*.19+.2*z
    oval(c,white,xx,yy,(1.1+z*2.1)*scale)
   }
   for(let p of particles){
    const {k,r,z,u,spin}=p
    let life=mod(p.y+T*(.015+.018*z+.023*u),1),d=sin(k+T*.52)
    const proximity=1+travel*(.26*d+.25*(life-.5)),length=r*proximity*scale*growthEase((S.progress-.26*u)/.74)
    let y=life*(1000+2*r*scale)-50-r*scale
    const x=mod(W*p.x+T*(10+15*z)+sin(k+.52*T)*(15+25*z),W+2*r*scale)-r*scale
    let a=1
    for(let bound of zones)a=min(a,smooth((zoneDistance(x,y,bound)-length*.86-o.radius*.32)/48))
    if(!a)continue
    const spinY=.35+.65*abs(cos(.37*T+k)),shine=max(0,sin(1.65*T+k*3))**12
    c.globalAlpha=a*clamp(.22+z*.76+shine*.17)
    if(length<6){oval(c,white,x,y,.42*length);continue}
    place(c,x,y,spin*T+3*k,1,()=>{
     c.scale(1,spinY)
     const pic=atlas[p.v]
     if(length>33){
      glow(c,0,0,length*1.6,pink?'#fff5e547':'#edfaff4b')
      c.save();c.globalAlpha*=.35
      c.drawImage(pic,-length,-length+length*.047,length*2,length*2)
      c.restore()
     }
     c.drawImage(pic,-length,-length,length*2,length*2)
     if(shine>.03){
      let l=length*.78
      c.globalAlpha*=shine
      glow(c,0,-l,l*.76,'#ffffffe6')
      dot(c,0,-l,l*.65,white)
     }
    })
   }
   c.globalAlpha=1
  }
 }
}
