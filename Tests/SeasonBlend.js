// Run in index.html and wall.html (also with wall.use2D=true).
{
 const check=(ok,label)=>{if(!ok)throw Error(label)}
 const desktop=typeof configure==='function'
 const expectGPU=desktop&&!wall.use2D&&!!surface(1,1).getContext('webgl2')
 const options={season:2,growth:2,seed:742,wind:120}
 function select(season,growth=2,time=1){
  const o={...options,season,growth,time}
  if(desktop){
   configure({id:'forest',icons:[],scale:1,paused:false,options:o})
   stopLoop()
  }else{
   state.options={forest:o}
   selection('forest');fit()
  }
 }
 function advance(dt){
  if(desktop){tick+=dt;draw(tick)}
  else{clock+=dt;pre(clock)}
 }
 select(2);advance(8)
 const cv=desktop?wall:$('preview'),sample=surface(128,80),g=sample.getContext('2d')
 function pixels(){
  g.clearRect(0,0,128,80)
  if(desktop)g.drawImage(document.getElementById('terrain'),0,0,128,80)
  if(!desktop||!draw.grove)g.drawImage(cv,0,0,128,80)
  return g.getImageData(0,0,128,80).data
 }
 const diff=(a,b)=>a.reduce((s,v,i)=>s+abs(v-b[i]),0)/a.length
 const fall=pixels(),model=canopy.history.get(cv)
 const stand=[...model.trees.values()].filter(a=>a.y>150&&a.y<800)
 const stems=stand.map(a=>[a.x,a.y,a.kind,a.top,a.tip])
 select(3)
 check(canopy.history.get(cv).changing,'missing transition')
 check(diff(fall,pixels())<1,'first frame jumped')
 const seconds=seasonSeconds(options)
 advance(seconds*.3)
 check(stand.some(a=>a.deciduous&&a.leaves<.2)&&stand.every(a=>a.deciduous||a.leaves===1),'leaf drop')
 check(model.snowfall>0&&model.snow===0&&stand.every(a=>!a.snow),'snow accumulated too soon')
 advance(seconds*.31)
 const half=pixels()
 check(canopy.history.get(cv)===model,'forest rebuilt')
 check(stand.some(a=>a.snow>.7)&&stand.some(a=>a.snow<.3),'uniform snow')
 check(stand.every((a,i)=>a.x===stems[i][0]&&a.y===stems[i][1]&&a.kind===stems[i][2]),'tree replaced')
 check(stand.some((a,i)=>a.top>stems[i][3]+3&&a.tip!==stems[i][4]),'no snow load or wind')
 check(diff(fall,half)>9,'midpoint unchanged')
 select(1)
 check(diff(half,pixels())<1,'interrupted blend flashed')
 advance(seconds*.5)
 check(model.snowfall===0&&model.buds>0&&stand.every(a=>a.snow===0),'spring before thaw')
 advance(seconds*.5+.01)
 check(!canopy.history.get(cv).changing&&diff(half,pixels())>9,'blend did not finish')
 check(stand.every((a,i)=>!a.snow&&!a.fall&&abs(a.top-stems[i][3])<.01),'thaw did not restore height')
 select(2);advance(seconds*.31)
 check(model.shed===0&&stand.some(a=>a.fall>.2),'leaves fell before turning')
 advance(seconds*.7)
 check(model.shed===1&&stand.every(a=>a.leaves===1),'autumn')
 select(3,2,3);advance(.9)
 check(model.moon>0&&model.moon<1&&model.changing,'light jumped at season boundary')
 advance(seconds)
 check(model.moon===1&&stand.every(a=>a.snow===1),'snow or night did not settle')
 select(2);advance(.3)
 select(3,0)
 check(!canopy.history.get(cv).changing,'disabled animation still running')
 if(expectGPU)check(draw.grove&&groves.get(cv).gl.getError()===0,'GPU error')
}
