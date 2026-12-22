// An isolated WKWebView fixture. The nonzero start catches use of wall-clock
// time (or the offset for moving birds) as the animation's initial progress.
{
 const ok=(v,s)=>{if(!v)throw Error(s)}
 const hw=640,hh=360,W=1600
 const left=[.31,.60,.046,1,.051,.09],right=[.73,.58,.046,1,.051,.09]
 for(const id of ['atoll','sand','field']){
  const cv=surface(hw,hh)
  const setup=(z,opts={},flags={})=>scene(cv,id,hw,hh,[z],{anchor:2,cover:0,...opts},flags)
  const paint=setup(left,{}, {intro:true})
  ok(paint.gpu,'WebGL '+id+' '+window.glError)
  const e=glCache.get(cv).engine,d=z=>e.distance(z[0]*W,z[1]*900+11)
  paint(40);ok(e.progress===0&&d(left)>0,'first frame '+id)
  paint(40.96);let mid=d(left)
  ok(e.progress>0&&e.progress<1&&mid<0&&mid>e.target(left[0]*W,left[1]*900+11),'partial growth '+id)
  const interrupted=setup(right)
  interrupted(40.96)
  ok(abs(d(left)-mid)<1,'no discontinuity on interrupted growth '+id)
  interrupted(43);ok(e.progress===1&&d(left)>0&&d(right)<0,'move '+id)
  setup(left,{growth:0})(43.1)
  ok(e.progress===1&&d(left)<0&&d(right)>0,'disabled '+id)
  setup(right,{}, {still:true,intro:true})(43.2)
  ok(e.progress===1&&d(right)<0,'paused '+id)
  forgetGL(cv)
 }
 for(const id of ['waves','sky','haze','pine']){
  const cv=surface(hw,hh)
  const setup=(z,opts={},flags={})=>scene(cv,id,hw,hh,z,{wind:0,cover:0,...opts},flags)
  const paint=setup([left],{},{intro:true})
  const active=()=>id==='pine'?pineGrowth.get(cv).items.some(a=>a.p!==a.to):growthLayers.get(cv).active
  paint(25)
  ok(active(),'first frame '+id)
  paint(26);ok(active(),'growing '+id)
  paint(28);ok(!active(),'arrived '+id)
  const move=setup([right]);move(28);move(28.5)
  ok(active(),'moving '+id)
  move(31);ok(!active(),'moved '+id)
  const empty=setup([]);empty(31.1);ok(active(),'removal '+id)
  empty(35);ok(!active(),'gone '+id)
  setup([left],{growth:0},{intro:true})(35.1)
  ok(!active(),'instant '+id)
  setup([right],{},{still:true,intro:true})(35.2)
  ok(!active(),'static '+id)
 }
 selection('field');toggleMock()
 ok($('previewBar').querySelector('.replay'),'missing replay')
 const old=JSON.stringify(demoZones)
 replayGrowth()
 ok(old===JSON.stringify(demoZones)&&glCache.get($('preview')).engine.progress===0,'preview replay')
}
{
 // Two displays must not share clocks or icon fields. A pause on one
 // screen and replay on the other must leave the first screen untouched.
 const a=surface(400,250),b=surface(640,360)
 const make=(cv,x,flags)=>scene(cv,'atoll',cv.width,cv.height,[[x,.53,.05,1,.055,.1]],{anchor:2},flags)
 const A=make(a,.35,{intro:true}),B=make(b,.72,{still:true})
 A(10);B(10)
 const ea=glCache.get(a).engine,eb=glCache.get(b).engine
 if(ea.progress!==0||eb.progress!==1||eb.distance(.72*1600,477)>=0)throw Error('screen independence')
 A(14);make(a,.35,{intro:true})(14)
 if(ea.progress!==0||eb.progress!==1)throw Error('isolated replay')
 forgetGL(a);forgetGL(b)
}
