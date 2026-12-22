// A fast sequence of native-style configure messages across different renderers.
{
 const check=(v,msg)=>{if(!v)throw Error(msg)}
 const conf={id:'forest',icons:[[.14,.2,0,2,.21,.24],[.94,.38,.05,1,.06,.10]],options:{},speed:1,scale:1,paused:false}
 configure(conf)
 const stems=()=>Array.from(canopy.history.get(wall).trees.values())
 check(stems().every(a=>a.amount===0),'grass first')
 tick=1.7;draw(tick)
 check(stems().some(a=>a.amount===1)&&stems().some(a=>a.amount===0)&&stems().some(a=>a.amount>0&&a.amount<1),'staggered clusters')
 const host=groves.get(wall)
 if(draw.grove){
  check(host?.atlasKey&&host.cv.width===wall.width&&host.cv.height===wall.height,'native GPU layer')
  check(wall.style.display==='none'&&stems().every(t=>!t.tex.sheet),'no redundant foreground or sprite sheets')
 }
 const stage=draw.progress
 configure({...conf,icons:conf.icons.slice(0,1)})
 check(Math.abs(draw.progress-stage)<1e-6,'layout update kept the intro clock')
 if(host)check(groves.get(wall)===host,'reuse forest renderer on layout changes')
 configure(conf)
 configure({...conf,paused:true})
 const progress=draw.progress
 configure(conf);check(draw.progress===progress,'pause preserved')
 tick=4.3;draw(tick)
 check(stems().every(a=>a.amount===1),'canopy finished')
 replayDesktop();check(stems().every(a=>a.amount===0),'forest replay')
 if(draw.grove){
  // Force the same transition as context loss with a new clearing.
  groves.get(wall).cv.dispatchEvent(new Event('webglcontextlost'))
  configure({...conf,icons:[[.5,.5,0,2,.22,.22]]})
  tick+=.2;draw(tick)
  check(!draw.grove&&wall.style.display!=='none'&&stems().every(t=>t.tex.sheet),'restore canvas fallback')
 }
 for(const id of ['sand','metro','ink','field','chart','space','glass','pond','pink','waves','lake','atlas','sky','atoll']){
  configure({...conf,id})
  check(draw.progress===0&&document.querySelectorAll('.outgoing').length===1,'handoff '+id)
  check(document.querySelectorAll('#wall').length===1,'single active canvas '+id)
  check(!!document.getElementById('terrain')===draw.layered,'terrain '+id)
  check(!!document.getElementById('water')===draw.gpu,'water '+id)
  if(id==='sand')check(glCache.get(wall).engine.distance(440,20)>0,'coast starts offshore')
  tick=.88;draw(tick);check(draw.progress>0&&draw.progress<1,'partial '+id)
  tick=4.3;draw(tick);check(draw.progress===1,'completed '+id)
 }
 configure({...conf,options:{growth:0}})
 check(draw.progress===1&&!document.querySelector('.outgoing')&&stems().every(a=>a.amount===1),'disabled')
}
