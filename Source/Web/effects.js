// [identifier, title, default, lower limit or choices, upper limit, increment, unit]
const count=(k,label,n,max)=>[k,label,n,0,max,1,'']
const pct=(k,label,n,limit=200)=>[k,label,n,0,limit,5,'%']
const toggle=(k,l,n=1)=>[k,l,n,['关闭','开启']]
const range=(s='留空范围')=>['radius',s,80,40,200,5,'px']
const daytime=['time','光照',1,['跟随时间','白天','黄昏','夜间','随机']]
const dayHours=[['start','日出',6,0,11,1,'时'],['end','日落',18,12,23,1,'时']]
const shoreSettings=[['anchor','桌面沙洲',1,['关闭','与海岸相连','只生成岛屿']],range('沙洲大小'),pct('bend','岸线曲折',65,150),['shoal','透明浅滩',135,0,300,5,'px'],['depth','浅海宽度',390,50,700,10,'px'],pct('surf','海浪速度',90,250),toggle('foam','浪花'),count('palms','椰树',4,10),count('boats','皮划艇',2,4),count('birds','海鸟',4,8),toggle('fly','飞鸟经过图标',0)]
const clouds=[range('云团大小'),pct('cover','云朵密度',35,100),pct('wind','云朵速度',100,300)]
const trees=[range('林间空地'),pct('density','树木密度',100,180),['size','树木大小',100,45,160,5,'%'],pct('wind','风力',100,300),count('birds','小鸟',5,12)]
const forestSeasons=['跟随季节','春日','秋林','冬雪','季节循环']
const seasonMinutes=[5,15,30,60,180]
const cityControls=[range('广场大小'),pct('density','建筑密度',95,100),['size','建筑大小',100,55,150,5,'%'],count('canals','运河',1,2),pct('traffic','车船速度',100),count('walkers','行人',26,70)]
const flakes=[count('snowfall','雪花数量',108,260),pct('wind','风力',70),pct('size','雪花大小',100)]
const banks=initial=>[['anchor','图标与小组件下方',initial,['关闭','云团','沙洲']],['anchorSize','扩展范围',100,50,200,5,'%']]
const effects={
 atoll:[...shoreSettings.slice(0,2),daytime,...dayHours,['mainland','沙滩宽度',142,-100,350,2,'px'],...shoreSettings.slice(2),count('turtles','海龟',2,6),count('school','鱼群',2,4),pct('reef','珊瑚礁',85,150)],
 sand:[...shoreSettings.slice(0,2),['mainland','沙滩宽度',198,-100,350,2,'px'],...shoreSettings.slice(2)],
 waves:[...banks(1),...clouds.map(a=>a[0]==='cover'?pct('cover','海上的云',10,100):a),count('boats','帆船',1,5),count('yachts','游艇',1,3),count('birds','海鸟',4,8)],
 pond:[range('开阔水面'),pct('density','荷叶密度',95),count('fish','锦鲤',10,20),pct('flower','荷花比例',35,100),pct('ripples','水面涟漪',90)],
 lake:[range('草岸宽度'),count('ducks','水鸭家庭',2,4),pct('bend','湖岸曲折',75,150),pct('surf','水面流动',65),pct('cover','云朵倒影',30,100),pct('wind','云朵速度',70,300)],
 forest:[['season','季节',1,forestSeasons],['seasonInterval','换季间隔',2,seasonMinutes.map(m=>m<60?m+' 分钟':m/60+' 小时')],daytime,...dayHours,...trees],pink:trees,
 field:[toggle('anchor','图标与小组件下生成云团'),range('贴地云团大小'),pct('cover','飘云密度',35,100),pct('wind','云朵速度',100,300),['kite','放风筝',1,['隐藏','男孩']],toggle('cat','小猫')],
 sky:[...banks(1),daytime,...dayHours,...clouds.map(a=>a[0]==='cover'?pct('cover','天上的云',15,100):a),count('birds','飞鸟',2,8),['plane','小飞机',1,['隐藏','偶尔','经常']],toggle('moon','月亮'),pct('stars','星光大小',100,300)],
 ink:cityControls,metro:cityControls.filter(v=>!['canals','walkers'].includes(v[0])),
 chart:[range('陆地范围'),count('boats','航船',2,5),toggle('compass','罗盘')],
 atlas:[range('海域范围'),count('boats','航船',2,4),count('wagons','马车',4,8)],
 space:[range('星空留白'),pct('nebula','星云浓度',100,150),pct('wind','演化速度',100,300),count('planets','行星',6,10),['ufo','飞碟',1,['隐藏','偶尔','经常']],pct('stars','星芒',100)],
 glass:[['tone','质感',2,['浅色磨砂','深色磨砂','透明液态']],pct('blur','磨砂',46,100),pct('lens','边缘折射',75,100),pct('opacity','玻璃浓度',14,80),['corner','圆角',24,0,56,2,'px'],['pad','留白',14,0,32,1,'px']],
 mist:[range('水雾范围'),pct('fog','水雾强度',80,100),pct('background','背景水雾',25,100),pct('density','水珠浓度',100,180),toggle('rain','下雨效果'),pct('drops','雨滴落窗',95,180),pct('streaks','窗外雨丝',85,180)],
 ice:[daytime,...dayHours,toggle('beacon','南极灯塔'),pct('density','浮冰密度',100,180),range('图标留白距离'),pct('tide','海浪浮沉',100)],
 ski:[count('skiers','滑雪者',6,16),pct('wind','滑行速度',100,300),pct('bend','转弯幅度',90),pct('trees','松林密度',38,180),range('避让范围'),count('snowfall','飘雪',35,260)],
 aurora:[['palette','光带色调',0,['翡翠','蓝青','玫瑰','随机']],range('避让范围'),pct('strength','极光亮度',100),pct('peak','光带高度',90,150),pct('ceiling','亮度上限',100,150),pct('flow','变化速度',70),pct('stars','繁星密度',100),toggle('sleigh','圣诞雪橇',0)],
 stardust:[range('避让范围'),pct('light','光芒亮度',100),pct('rhythm','闪烁速度',100),pct('density','星尘密度',100)],
 village:[['time','光照',3,daytime[3]],...dayHours,pct('density','森林与小镇密度',75,170),range('避让范围'),count('snowfall','雪花数量',90,260)],
 pine:[pct('reach','松枝伸展',95,180),pct('warmth','暖光',100,160),pct('glow','灯光亮度',90,160),['sleigh','圣诞雪橇',1,['关闭','偶尔','经常']],pct('stars','繁星密度',90),count('snowfall','雪花数量',80,260),pct('wind','风力',65)],
 haze:[['palette','花园色调',0,['晨雾','晚霞','暮蓝','随机']],range('朦胧范围'),pct('blur','朦胧强度',70,100),toggle('breathe','背景动态朦胧'),toggle('veil','整体朦胧层',0),pct('veilPower','整体朦胧强度',30,100),pct('wind','风力',70)]
}
effects.flurry=effects.blush=[['tone','背景',0,['默认','霞光','夜色','随机']],range('避让范围'),count('snowfall','雪花数量',90,260),pct('wind','飘落速度',70),pct('size','雪花大小',100),pct('depth','景深',80,180)]
const extraThemes=['mist','ice','village','haze','stardust','aurora','ski','blush','flurry','pine']
const extraNames=['雨雾窗景','南极','圣诞小镇','朦胧遮罩','圣诞星尘','极光','滑雪','粉色雪花','雪花','圣诞松林']
extraThemes.forEach((id,i)=>catalog.push({id,name:extraNames[i],cat:'更多'}))
const homeThemes=['field','sand','atoll','lake','sky','waves','forest','pink','ink','metro','atlas','chart','pond','space','glass']
const anchorThemes=['sand','field','atoll','sky','waves','haze','pine']
const growthThemes=[...homeThemes,...extraThemes]
for(const id of growthThemes){
 const sheet=[...effects[id]]
 sheet.splice(2,0,['growth','生长动画',2,['关闭','轻快','舒缓','悠长']])
 effects[id]=sheet
}
const defaults=id=>Object.fromEntries(effects[id].map(([k,l,v])=>[k,v]))
function phase(o){
 let h=new Date().getHours()
 if(o.time===0)return h<o.start||h>=o.end+1?3:h>=o.end?2:1
 return o.time===4?1+((o.seed||4)%3):o.time||1
}
function tone(c,W,o){
 const a=phase(o)
 if(a===1)return
 c.save()
 c.globalCompositeOperation='multiply'
 box(c,a===2?'#ffa988':'#335587',0,0,W,900)
 c.globalCompositeOperation='source-over'
 box(c,lin(c,0,0,0,900,...(a===2?['#ed647c48','#ffad4a26']:['#172954aa','#00194542'])),0,0,W,900)
 c.restore()
}
function birds(c,S,t,n,white=false){
 for(let i=0;i<n;i++){
  let x=((i*.618+.17)*(S.W+200)+t*(34+i*3))%(S.W+200)-100,y=103+(i*297)%641+28*sin(t*.6+i)
  if(!S.o.fly)[x,y]=S.avoid(x,y,32)
  place(c,x,y,.23*cos(i+t*.6),.66+.13*(i%4),()=>{
   for(let s of [1,-1]){c.save();c.scale(1,s*(.75+.23*sin(t*3+i)));path(c,white?'#fffef2':'#293440','M5 1 Q18 16 -13 34 Q1 17 -4 0Z');path(c,'#21354f','M-13 34 L-3 25 L-7 23Z');c.restore()}
   oval(c,white?'#fcfcff':'#222e39',0,0,14,4)
   path(c,'#e2a744','M12 -2L20 0L12 2Z')
  })
 }
}
function puff(c,x,y,r,color,under,seed){
 let R=rng(seed+431)
 place(c,x,y,0,r,()=>{
  let bunch=[]
  for(let i=0;i<21;i++){let a=R()*TAU,d=sqrt(R());bunch.push([cos(a)*d*100,sin(a)*d*40,19+R()*45])}
  for(let [x,y,s] of bunch)oval(c,under,x,y+12,s)
  for(let [x,y,s] of bunch)oval(c,color,x-4,y-5,s*.91)
  for(let i=0;i<5;i++)oval(c,color,144+R()*45,R()*55-30,3+R()*9)
 })
}
function drift(c,S,t,reflect=false){
 let {o,W,id}=S,night=id==='sky'&&phase(o)===3
 for(let i=0;i<round(o.cover*.16);i++){
  let x=((i*.617+.1+((o.seed||0)%131)*.005)*(W+500)+t*(13+i%5*4)*o.wind/100)%(W+500)-230,y=134+(331*i)%687,z=.55+.14*(i%6)
  if(reflect&&x< -140)continue
  if(S.zones.some(a=>a.kind==='widget'&&zoneDistance(x,y,a)<z*55))continue
  if(id!=='sky'&&!reflect){c.globalAlpha=.27*(o.strength??100)/100;puff(c,x+42,y+65,z,'#103843','#103843',i);c.globalAlpha=(o.strength??100)/100}
  if(reflect)c.globalAlpha=.45
  puff(c,x,y,z,night?'#526299':id==='sky'&&phase(o)===2?'#ffd0bb':'#fbfdff',night?'#384879':'#cbdfef',i)
  c.globalAlpha=(o.strength??100)/100
 }
}
function palm(c,x,y,a,s){
 place(c,x,y,a,s,()=>{
  c.save();c.translate(15,26);oval(c,'#75532729',0,0,47,40);c.restore()
  lines(c,[[0,25],[8,-6],[3,-24]],'#835536',9)
  c.translate(3,-24)
  for(let i=0;i<11;i++){
   c.rotate(2.4);c.save();c.scale(.83+.21*sin(i*27),.75+.3*cos(i*27))
   path(c,i%3?'#449557':'#83b851','M0 0 Q22 -23 65 3 L52 3 L46 -2 L47 4 L34 4 L29 -3 L30 5 Q22 10 0 0')
   path(c,null,'M0 0 Q30 -9 63 2','#cee37a',1);c.restore()
  }
 })
}
function swim(c,x,y,a,r,t){
 place(c,x,y,a,r,()=>{
  oval(c,'#10566040',-9,11,33,19)
  for(let s of [-1,1]){
   c.save();c.scale(1,s);c.rotate(.22*sin(t*2))
   path(c,'#42816d','M8 10 Q34 12 13 44 Q13 28 3 19 M-16 8 Q-33 8 -29 22 L-12 16Z','#28574c',1.6);c.restore()
  }
  oval(c,'#407b56',26,0,11,8)
  oval(c,'#183e39',30,-5,1.8);oval(c,'#183e39',30,5,1.8)
  oval(c,'#bcbd72',0,0,27,21);oval(c,'#356856',0,0,24,19)
  for(let i=0;i<7;i++)oval(c,'#689356',i?15*cos(i*PI/3):0,i?12*sin(i*PI/3):0,6,5)
 })
}
function kayak(c,x,y,a,t,i){
 place(c,x,y,a,1,()=>{
  oval(c,'#10566050',-6,7,47,11)
  path(c,i%2?'#ee6630':'#ffc52d','M-52 0Q0 -21 52 0Q0 21 -52 0','#fff8cf',2)
  oval(c,'#244456',0,0,20,7)
  place(c,0,0,.35*sin(t*2),1,()=>{box(c,'#544742',-1,-32,3,64);for(let y of [-35,35])oval(c,'#fcfdff',0,y,4,10)})
  oval(c,'#ed7931',-3,0,10,8);oval(c,'#ffedb0',-5,0,6)
 })
}
function lagoon(S,id){
 const {b:c,W,R,o,pts}=S,lake=id==='lake',reef=id==='atoll',night=phase(o)===3
 const q=max(.7,900/c.canvas.height),w=Math.ceil(W/q),h=Math.ceil(900/q)
 let grid=new Float32Array(w*h),img=surface(w,h),ctx=img.getContext('2d'),data=ctx.createImageData(w,h),A=data.data
 const salt=R()*19,warp=o.bend*.68
 const line=x=>(lake?(S.zones.length?-97:157):o.anchor===2?-1200:(o.mainland??(reef?100:167)))+warp*(sin(x*.005+salt)+.4*cos(x*.013)+.12*sin(x*.029+salt))
 let head=Array.from({length:lake?h:w},(_,i)=>line(i*q))
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)grid[y*w+x]=lake?x*q-head[y]:y*q-head[x]
 // Smooth union of the mainland and icon islands.
 for(let z of S.zones.filter(v=>v.kind==='widget'&&(lake||o.anchor!==0))){
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   let k=y*w+x,d=zoneDistance(x*q,y*q,z)-o.radius*.53,a=max(0,100-abs(grid[k]-d))
   grid[k]=min(grid[k],d)-a*a/400
  }
 }
 for(let [cx,cy,r] of (lake||o.anchor!==0?pts:[])){
  let rad=max(27,r*1.33),L=rad+650
  for(let j=max(0,floor((cy-L)/q));j<min(h,(cy+L)/q);j++)for(let i=max(0,floor((cx-L)/q));i<min(w,(cx+L)/q);i++){
   let x=i*q-cx,y=j*q-cy,k=j*w+i,v=sqrt(x*x+y*y)-rad,d=max(0,rad*.86-abs(grid[k]-v))
   grid[k]=min(grid[k],v)-d*d/(3.44*rad)
  }
 }
 let spots=[],bands=Array.from({length:80},()=>[]),colors=lake?
 [[-1000,158,184,100],[-30,191,208,125],[-6,154,171,88],[-2,103,85,50],[2,204,182,126],[11,55,185,167],[109,19,179,174],[570,12,141,145]]:
 [[-990,251,237,212],[-45,248,234,209],[-12,238,214,176],[0,252,236,205],[o.shoal*.65+6,211,239,208],[o.shoal+o.depth*.43+17,108,224,209],[o.shoal+o.depth+20,...(reef?[21,201,193]:[12,173,199])],[980,...(reef?[7,165,176]:[13,125,175])]]
 let table=new Uint8ClampedArray(3400*3)
 for(let x=0;x<3400;x++){
  let d=x-1100,k=1;while(k<colors.length-1&&colors[k][0]<d)k++
  let lo=colors[k-1],hi=colors[k],t=max(0,min(1,(d-lo[0])/(hi[0]-lo[0])))
  for(let b=1;b<=3;b++)table[x*3+b-1]=lo[b]+t*(hi[b]-lo[b])
 }
 for(let i=0;i<grid.length;i++){
  let x=i%w*q,y=floor(i/w)*q,d=grid[i]+warp*.085*(sin(x*.046+y*.027)+sin(y*.065-x*.012))+(R()-.5)*2
  let k=3*max(0,min(3399,round(d)+1100)),g=(R()-.5)*(d<10?21:10)
  A[i*4]=table[k]+g;A[i*4+1]=table[k+1]+g;A[i*4+2]=table[k+2]+g;A[i*4+3]=255
  if(d>=-27&&d<133)bands[floor((d+27)/2)].push(x,y)
  if(d>100&&R()<.002)spots.push([x,y])
 }
 ctx.putImageData(data,0,0);c.drawImage(img,0,0,w*q,h*q)
 let D=(x,y)=>grid[min(h-1,max(0,floor(y/q)))*w+min(w-1,max(0,floor(x/q)))]
 if(lake){
  // Keep drifting reflections on open water, including between two banks.
  const water=new Path2D()
  for(let j=0;j<900;j+=5){
   let start=-1
   for(let i=0;i<=W+5;i+=5){
    if(i<W&&D(i,j)>7){if(start<0)start=i}
    else if(start>=0){water.rect(start,j,i-start,5.1);start=-1}
   }
  }
  S.water=water
 }
 if(reef){
  for(let i=0;i<W/100;i++){
   let x=R()*W,y=330+R()*560
   for(let j=0;j<80;j++){
    let a=R()*TAU,r=R()*162,u=x+r*cos(a)*1.6,v=y+r*sin(a)
    if(D(u,v)<148)continue
    c.globalAlpha=.105*o.reef/100;glow(c,u,v,20+R()*67,j%5?'#014555dd':'#15766aff')
    oval(c,'#174f5e7a',u,v,5+R()*18,4+R()*11,a)
   }
  }c.globalAlpha=1
 }
 if(lake)for(let i=0;i<4000;i++){let x=W*R(),y=900*R(),d=D(x,y)
 if(d>15&&d<132)oval(c,'#08545538',x,y,5+R()*15,4+R()*10,R()*PI)
 if(d< -12)lines(c,[[x,y],[x+8,y-4]],'#42613988',1.5)}
 else for(let i=0;i<2400;i++){let x=W*R(),y=900*R(),d=D(x,y)
 if(d<0)oval(c,'#b5794637',x,y,1+R()*1.7);else if(d<240)oval(c,'#ffffffa6',x,y,1+R()*2)}
 for(let i=0;i<o.palms;i++){let x=(i+.18+R()*.6)*W/o.palms,y=max(28,line(x)*.57)
 if(S.free(x,y,38))palm(c,x,y,R()*.4-.2,.67+R()*.39)}
 // Sample across the entire lake even on a Retina display.
 let glints=spots.filter((_,i)=>i%max(1,floor(spots.length/300))===0),garden=lake?lakeGarden(S,D):null
 // Water residents follow small loops whose centers have enough open water.
 let anchors=[]
 for(let i=0;i<o.boats+(o.turtles||0)+(o.school||0);i++){
  let best=[W*.56,560],score=-1
  for(let j=0;j<82;j++){
   let x=100+R()*(W-200),y=215+R()*580
   let q=min(D(x,y)*1.5,360,...anchors.map(([a,b])=>hypot(x-a,y-b)))
   if(q>score){score=q;best=[x,y]}
  }anchors.push(best)
 }
 S.move=(c,t)=>{
  let f=t*o.surf*.01
  if(lake){
   c.save()
   if(S.water) c.clip(S.water)
   drift(c,S,t,true)
   c.restore()
   c.save()
   for(let i=0;i<glints.length;i++){
    const [x,y]=glints[i],v=sin(f*.75+i*.67+sin(x*.011+y*.024))
    c.globalAlpha=.18*max(0,v)
    oval(c,'#ceffec',x+sin(f*.83+i)*13,y+v*3,9+5*v,.85)
   }
   c.restore()
   garden(c,t)
  }
  if(o.foam){
   for(let j=0;j<2;j++){
    let center=round(24+14*sin(f*.85+j*1.4)+j*30)
    for(let z=-2;z<9;z++){
     let list=bands[center+z];if(!list)continue
     c.fillStyle=night?'#75fff2':'white';c.globalAlpha=(j?.52:.91)*(z===0?1:z===-1?.65:.33/(abs(z)*.47+1))
     let stride=z===0?2:2*(2+abs(z))
     for(let k=0;k<list.length;k+=stride)c.fillRect(list[k],list[k+1],q*1.9,q*1.55)
    }
   }
  }
  glints.forEach(([x,y],i)=>{c.globalAlpha=.48+.45*sin(f*2+i);oval(c,'#ffffff',x+7*sin(f+i),y,1+i%4,1)})
  c.globalAlpha=1
  anchors.forEach(([x,y],i)=>{
   let u=t*(.12+i%4*.03)+i*3.18,r=min(135,max(0,D(x,y)-64)),X=x+cos(u)*r,Y=y+sin(u)*r*.65,a=Math.atan2(cos(u)*.65,-sin(u))
   if(D(X,Y)<30)return
   if(i<o.boats)kayak(c,X,Y,a,t,i)
   else if(i<o.boats+o.turtles)swim(c,X,Y,a,.84+.15*(i%3),t)
   else place(c,X,Y,a,1,()=>{for(let k=0;k<23;k++){let v=sin(k*24.53)*46-15,w=cos(k*2.3)*24+sin(t*3+k)*4
    oval(c,night?'#94ffee':'#085969be',v,w,6,2);path(c,'#154756bd','M'+(v-3)+' '+w+'l-6 -3v6Z')}})
  })
  if(!lake){
   tone(c,W,o)
   if(night){
    c.save();c.globalCompositeOperation='lighter'
    for(let i=0;i<glints.length;i++){
      let [x,y]=glints[i],s=sin(f*1.44+i*19)
      if(s<0)continue
      c.globalAlpha=s*.7;glow(c,x,y,5+6*s,'#2fdcffaa');oval(c,'#9afff5',x,y,1+s*2,1.5)
    }
    if(o.foam)for(let j=0;j<2;j++){
     let list=bands[round(24+14*sin(f*.85+j*1.4)+j*30)]
     c.globalAlpha=.35;c.fillStyle='#57fff0'
     for(let i=0;i<list.length;i+=2)c.fillRect(list[i],list[i+1],q*1.6,q*1.6)
    }
    c.restore()
   }
   birds(c,S,t,o.birds,true)
  }
 }
}
function openSky(S,id){
 let {b:c,W,R,o,pts}=S,field=id==='field',sea=id==='waves',p=phase(o)
 S.bg(...(field?['#c0d77b','#aaca6f','#aac266']:sea?['#2676d1','#3983d8','#235fc0']:p===3?['#0c1541','#394c89','#65548f']:p===2?['#866db2','#ed98a4','#ffd29d']:['#3286cf','#58a4e0','#8fcde8']))
 if(field)for(let i=0;i<W*.29;i++){
 let x=W*R(),y=900*R();for(let j=0;j<10;j++){let X=x+R()*60,Y=y+R()*39;lines(c,[[X,Y],[X+8,Y-3]],j%4?'#59733169':'#eefec182',1.8)}}
 if(sea)for(let i=0;i<540;i++)oval(c,'#ffffff52',R()*W,R()*900,2+R()*9,1.4)
 if(p===3){
 if(o.moon){glow(c,W*.66,191,176,'#fff6bb62');oval(c,'#fff4ca',W*.66,191,63);oval(c,'#323e76',W*.66+23,176,54)}
 for(let i=0;i<340;i++)oval(c,'#ffffffae',R()*W,R()*900,R()*o.stars*.022)
 }
 S.move=(c,t)=>{
 if(field){
  let x=W*.39,y=574
  if(o.kite){
   let X=x+196+55*sin(t*.74),Y=y-342+30*cos(t*.56)
   path(c,null,'M'+x+' '+y+'Q'+(x+145)+' '+(y-83)+' '+X+' '+Y,'#656350',2)
   place(c,X,Y,.35*sin(t),1,()=>{
   path(c,'#e95444','M0 -49L42 -7L0 59L-42 -7Z','#fff3ce',2);path(c,'#ffcd67','M0 -49V59L-42 -7Z')
   path(c,null,'M0 59 q-33 26 0 50 t0 48','#fff9c2',3)})
   place(c,x,y,0,1,()=>{oval(c,'#60723166',3,15,28,10);box(c,'#343c51',-11,-12,7,28);box(c,'#343c51',5,-12,7,28)
   path(c,o.kite===1?'#e04e3e':'#3369a6','M-10 -32H10L18 0H-18Z');oval(c,'#343538',0,-43,16);oval(c,'#ffce91',0,-40,12);oval(c,'#f9c751',0,-51,21,6);oval(c,'#fbe07b',0,-56,14,10)})
  }
  if(o.cat)place(c,x+61,y+22,0,1,()=>{path(c,null,'M0 0q25 8 28 -14','#583e35',6);oval(c,'#433933',0,-10,11,16);path(c,'#463833','M-12 -22L-11 -38L0 -28L10 -38L12 -22Z');oval(c,'#443933',0,-22,12);oval(c,'#f9ecce',0,-18,6,4)})
 }
 if(sea)for(let i=0;i<o.boats+o.yachts;i++){
  let [x,y]=S.avoid((i*W*.39+W*.3+42*t)%(W+320)-160,120+i*226%680+45*sin(t*.33+i),85)
  if(i<o.boats)sail(c,x,y,.25*cos(t*.33+i),2.7)
  else place(c,x,y,.25*cos(t*.33+i),1,()=>{for(let k of [-1,1])lines(c,[[0,0],[-175,35*k]],'#ffffff9e',4);oval(c,'white',0,0,42,14);box(c,'#23588b',-9,-11,20,22)})
 }
 drift(c,S,t)
 if(p!==3&&o.birds)birds(c,S,t,o.birds,sea)
 if(o.plane)place(c,(W*.36+t*95)%((W+500)*(o.plane===1?2:1))-60,266+52*sin(t*.21),.08*cos(t*.21),1,()=>{
 path(c,null,'M-45 3h-260',lin(c,-305,0,-45,0,'#ffffff00','#ffffffb5'),6)
 path(c,'#ef6043','M-60 -30L-43 -30L-31 -4L29 -2Q69 1 43 15L-33 12Z')
 oval(c,'#d8f7ff',14,-5,23,11);oval(c,'#193b59',19,-7,12,8);oval(c,'white',-5,8,48,6);oval(c,'#254569',51,4,2,24*abs(sin(t*30)))
 })
 if(field&&o.anchor===0)return
 if(field)for(let z of S.zones.filter(q=>q.kind==='widget')){
  let nx=Math.ceil(z.w/115),ny=Math.ceil(z.h/85)
  for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
   let x=z.x+z.w*(i/nx-.5),y=z.y+z.h*(j/ny-.5)
   puff(c,x,y,max(.84,o.radius/92),'#fff','#cddfea',i*ny+j)
  }
 }
 for(let [x,y,r] of pts){
 if(field||sea){c.globalAlpha=.34;puff(c,x+r*.46,y+r*.64,r/95,'#113728','#113728',1);c.globalAlpha=1}
 puff(c,x,y,r/89,p===3?'#768abf':'#fbffff',p===3?'#50619a':'#c4dcee',1)}
 }
}
function universe(S){
 let {b:c,W,R,o}=S
 S.bg('#09091c','#15112b','#090716')
 c.save();c.globalCompositeOperation='lighter'
 for(let i=0;i<380;i++){
 let x=R()*W,y=460+224*sin(x*.005)+R()*230-114
 c.globalAlpha=o.nebula*.0027;glow(c,x,y,20+R()*116,i%2?'#6027a066':'#25499e56')}
 c.restore()
 for(let i=0;i<W*1.6;i++)oval(c,'#ffffffa9',R()*W,R()*900,R()*1.45)
 let planets=[]
 for(let i=0;i<o.planets;i++)for(let k=0;k<130;k++){
 const next=rng(9836+(o.seed||0)+i*57731+k*17677)
 let r=i===0?min(W*.167,215):max(29,(92-i*7)*(.7+next()*.45))
 let x=i+k===0?W*.73:r+next()*(W-r*2),y=i+k===0?813:r+next()*(900-r*2)
 if(!S.free(x,y,r*(i%4===0?1.58:1.15))||planets.some(a=>hypot(a.x-x,a.y-y)<r+a.r+60))continue
 planets.push({x,y,r})
 stageObject(S,x,y,r*1.85,r*1.85,r*3.7,r*3.7,c=>place(c,x,y,i===0?1.13:-.34+R()*.16,r/190,()=>{
 glow(c,0,0,241,'#bdacfaad')
 c.save();c.beginPath();c.arc(0,0,190,0,TAU);c.clip()
 box(c,lin(c,-122,-145,121,144,...(i%2?['#6ef7e1','#2787d7','#843cd1','#ff8164']:['#ffcc5a','#ff6949','#fc659d','#5855d3','#1acecf'])), -200,-200,400,400)
 for(let j=0;j<370;j++){
 let X=R()*400-200,Y=R()*400-200
 let a=sin(X*.028+Y*.04)+sin(Y*.086)
 oval(c,['#fea04f5c','#4833916b','#ff555078','#42eceb58'][j%4],X,Y,3+R()*40,1+R()*10,a*.5)}
 oval(c,rad(c,-86,-90,297,'#fffab417','#42228c00','#100951aa'),0,0,191);c.restore()
 if(i%4===0)for(let j=0;j<44;j++){c.beginPath();c.ellipse(0,0,237+j*2.3,33+j*.58,0,-.89,PI+.89);c.strokeStyle=['#6df5e9','#9a54e6','#fec083','#3a3263'][floor(j/6)%4];c.lineWidth=2;c.stroke()}
 }));break
 }
 S.move=(c,t)=>{
 let u=t*o.wind/100
 for(let i=0;i<56;i++){let x=W*(i*.618%1),y=i*347%900,r=(5+4*sin(u*1.6+i))*o.stars/100
 if(!r)continue
 glow(c,x,y,r*2,'#afaaff82');box(c,'#fff',x-r,y-.6,r*2,1.2);box(c,'#fff',x-.6,y-r,1.2,r*2)}
 if(o.ufo)place(c,(W*.21+u*74)%((W+120)*(o.ufo===1?2:1))-60,550+65*sin(u),.14*sin(u*2),1,()=>{
 glow(c,0,0,63,'#37faffb3');oval(c,'#5ed7ed',0,-7,22,18);oval(c,'#8b6bd0',0,0,46,11);for(let i=-3;i<=3;i++)oval(c,i%2?'#fff':'#ffb49a',i*11,0,3)})
 }
}
function glassBounds(zones,pad){
 const cards=[]
 for(const {x,y,w,h} of zones){
  const d=pad+3
  let a=[x-w/2-d,y-h/2-d,x+w/2+d,y+h/2+d]
  for(let j=cards.length-1;j>=0;j--){
   const q=cards[j]
   if(q[0]>a[2]+8||a[0]>q[2]+8||q[1]>a[3]+8||a[1]>q[3]+8)continue
   a=[min(a[0],q[0]),min(a[1],q[1]),max(a[2],q[2]),max(a[3],q[3])]
   cards.splice(j,1);j=cards.length
  }
  cards.push(a)
 }
 return cards
}
function glassLake(S){
 let {b:c,W,R,o,pts}=S
 // Reflect the same sunset about a narrow horizon, then refract it in
 // connected panes. Adjacent widgets and Finder items share the same pane.
 const sky=surface(W,474),g=sky.getContext('2d')
 box(g,lin(g,0,0,0,474,'#247bbd','#599fe3','#8778cd','#fea8c6','#ffa080'),0,0,W,474)
 glow(g,W*.72,442,274,'#fff1a1bf')
 for(let j=0;j<240;j++){
  const x=R()*W,y=212+R()*230
  place(g,x,y,.018*sin(x*.01),1,()=>{g.scale(6,.46);glow(g,0,0,17+R()*44,j%5?'#364b9e65':'#ffbcbb7a')})
 }
 for(let j=0;j<3;j++){
  let a=[]
  for(let x=0;x<W+10;x+=5)a.push([x,397+j*24+sin(x*.005+j)*14+sin(x*.015+j)*5+R()*3])
  lines(g,[...a,[W+6,474],[0,474]],null,0,['#5762a7','#42539a','#253e7e'][j])
 }
 c.drawImage(sky,0,0,W,474)
 c.save();c.translate(0,948);c.scale(1,-1);c.drawImage(sky,0,0,W,475);c.restore()
 for(let i=0;i<990;i++)oval(c,i%4?'#f3d8fb27':'#214ea932',R()*W,475+R()*425,R()*88,.4+R()*2)
 const cards=glassBounds(S.zones,o.pad)
 if(!S.zones.length&&S.sampleCards)cards.push([W*.31,310,W*.69,533],[W*.71,310,W*.71+191,533])
 const cv=surface(max(4,round(W/(1+o.blur*.14))),max(4,round(900/(1+o.blur*.14))))
 cv.getContext('2d').drawImage(S.b.canvas,0,0,cv.width,cv.height)
 for(let [x,y,x1,y1] of cards){
 let w=x1-x,h=y1-y,r=min(w/2,h/2,o.corner*(pts[0]?.[2]||75)/54)
 stageObject(S,x+w/2,y+h/2,w/2+35,h/2+35,w+70,h+80,c=>{
 let p=new Path2D();p.roundRect(x,y,w,h,r)
 c.save();c.shadowColor='#0b0e5666';c.shadowBlur=18;c.shadowOffsetY=10;path(c,'#e9fdff42',p)
 c.restore();c.save();c.clip(p)
 let a=o.lens*.0018
 c.drawImage(cv,-(x+w/2)*a,-(y+h/2)*a,W*(1+a),900*(1+a))
 c.globalAlpha=o.opacity/85
 path(c,o.tone===1?'#0a163c':o.tone===0?'#f4faff':'#c8d9ff78',p)
 c.globalAlpha=1
 path(c,null,p,lin(c,x,y,x1,y1,'#fffffff0','#8c89f755','#f6ffffb0','#ecfffe64'),2+o.lens*.048)
 path(c,lin(c,0,y,0,y1,'#ffffff35','#ffffff00','#c4eaff36'),p)
 c.restore()
 })
 }
 S.move=(c,t)=>{for(let i=0;i<75;i++){let x=i*.618%1*W,y=533+i*113%362
 if(cards.some(([l,u,r,b])=>x>l&&x<r&&y>u&&y<b))continue
 c.globalAlpha=.32+.27*sin(t+i);oval(c,'#fbe5fb',x+sin(t+i)*22,y,15,1.6)}c.globalAlpha=1}
}
function snowOverlay(S){
 const {W,o}=S
 S.move=(c,t)=>{
 for(let i=0;i<o.snowfall;i++){
 let r=(i*91%23+3)*o.size/100
 if(!r)continue
 let y=(i*233+t*(13+r*1.6))%970-35,x=(W*(i*.618%1)+sin(i+t*.36)*o.wind*.43+t*.14*o.wind+W)%W
 c.globalAlpha=(.5+.45*sin(i+.5*t))*(o.strength===undefined?1:o.strength/100)
 if(r<7){oval(c,'white',x,y,r/2);continue}
 place(c,x,y,t*.24+i,r/26,()=>{
 for(let j=0;j<6;j++){c.rotate(PI/3);path(c,null,'M0 0V-26 M-7 -20L0 -13L7 -20 M-5 -13L0 -7L5 -13','white',2.6)}
 })
 }c.globalAlpha=1}
}
effects.overlay=[['layer','叠加效果',0,['原画','云朵和投影','飞鸟','飘雪','玻璃卡片']],pct('strength','效果浓度',80,100),...clouds,count('birds','鸟群数量',6,16),...flakes.filter(a=>a[0]!=='wind'),['corner','圆角',24,0,56,2,'px'],['pad','留白',15,0,32,1,'px']]
function overlay(canvas,w,h,icons=[],opts={}){
 canvas.width=w;canvas.height=h
 let c=canvas.getContext('2d'),W=900*w/h,o={...defaults('overlay'),...opts}
 let zones=normalizedZones(icons,W),pts=zones.filter(z=>z.kind!=='widget').map(z=>[z.x,z.y,z.r])
 let S={W,canvas,id:'overlay',o,pts,zones,free(x,y,r){return !zones.some(z=>zoneDistance(x,y,z)<r)},avoid(x,y,r){return steerZones(x,y,r,zones)}}
 c.scale(h/900,h/900)
 const panes=o.layer===4?glassBounds(zones,o.pad):[]
 const clouds=o.layer===1&&zones.length?skyBanks3(S,1,['#fffefa','#f3f9ff','#c4dff9','#84add8'],false,false):null
 if(o.layer===3)snowOverlay(S)
 return t=>{
  c.clearRect(0,0,W,900);c.save();c.globalAlpha=o.strength/100
  if(o.layer===1){
   drift(c,S,t);clouds?.cloud(c,t*o.wind/100,false)
  }
  if(o.layer===2)birds(c,S,t*o.wind/100,o.birds,true)
  if(o.layer===3)S.move(c,t)
  if(o.layer===4){
   for(const [x,y,right,bottom] of panes){
    const width=right-x,height=bottom-y,p=new Path2D()
    p.roundRect(x,y,width,height,min(o.corner,width/2,height/2))
    path(c,lin(c,x,y,right,bottom,'#ffffff9c','#c9e7ff41','#9bc8ff6d'),p,'#ffffffda',2.2)
   }
  }
  c.restore()
 }
}
