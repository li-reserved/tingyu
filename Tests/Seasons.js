// Run in both index.html and wall.html. Advance the clock without changing
// the machine's time or waiting for a real half hour.
{
 const check=(ok,label)=>{if(!ok)throw Error(label)}
 const opts={season:4,seed:12345,growth:2}
 check(seasonPeriod(opts)===1800000,'legacy settings')
 for(const [i,m] of [5,15,30,60,180].entries()){
  const o={...opts,seasonInterval:i,seasonShift:i%3},period=m*60000
  check(seasonPeriod(o)===period,'interval '+m)
  const seasons=new Set()
  for(let slot=0;slot<300;slot++){
   const t=slot*period,season=forestSeason(o,t)
   check(season===forestSeason(o,t+period-1),'unstable season')
   check(forestSeason(o,t+period)===season%3+1,'cycle order at '+slot)
   check(forestSeason({...o,seed:0},t)===season,'layout changed season')
   seasons.add(season)
   if(slot%3===2){check(seasons.size===3,'skipped season');seasons.clear()}
  }
 }
 for(const [month,expected] of [[0,3],[2,1],[8,2],[11,3]]){
  const now=+new Date(2026,month,3)
  check(forestSeason({season:0},now)===expected,'calendar mode')
  for(const season of [1,2,3])check(forestSeason({season},now)===season,'fixed mode')
 }
 const desktop=typeof configure==='function'
 const current=()=>desktop?draw:pre
 const canvas=()=>desktop?wall:$('preview')
 const realNow=Date.now,schedule=window.setTimeout,cancel=window.clearTimeout
 let now=Date.UTC(2026,4,2,8,29,59),pending=new Map(),token=-1
 const configFor=paused=>({id:'forest',options:opts,icons:[],paused,scale:1})
 try{
  Date.now=()=>now
  window.setTimeout=(fn,ms)=>{pending.set(--token,{fn,ms});return token}
  window.clearTimeout=id=>{if(!pending.delete(id))cancel(id)}
  if(desktop)configure(configFor(false))
  else{state.options={forest:opts};selection('forest');fit()}
  const old=current().season,timer=pending.get(seasonTimer)
  const advance=seconds=>{if(desktop)draw(tick+=seconds);else pre(clock+=seconds)}
  advance(8)
  check(timer&&timer.ms>=1000&&timer.ms<1100,'timer not aligned')
  const pixels=desktop?null:canvas().toDataURL()
  now+=timer.ms
  timer.fn()
  const changed=current()
  check(changed.season===old%3+1&&changed.season===forestSeason(opts),'timed change')
  check(canopy.history.get(canvas()).season===changed.season,'stale canopy')
  check(canopy.history.get(canvas()).changing,'scheduled change skipped blend')
  advance(seasonSeconds(opts)+.01)
  check(!canopy.history.get(canvas()).changing,'scheduled change retained frame')
  if(!desktop){
   check(canvas().toDataURL()!==pixels,'stale pixels')
   check($('seasonStatus').textContent.startsWith(forestSeasons[changed.season]),'stale label')
  }
  const beforePause=changed.season
  if(desktop)configure(configFor(true));else togglePreview()
  check(!pending.has(seasonTimer),'timer running during pause')
  now+=seasonPeriod(opts)
  if(desktop)configure(configFor(false));else togglePreview()
  check(current().season===forestSeason(opts)&&current().season!==beforePause,'resume')
  if(!desktop){
   const prior=pre.season
   document.querySelector('.seasonInfo button').click();fit()
   check(pre.season===prior%3+1&&opts.seed===12345,'manual switch')
   for(const expected of [prior%3+1, (prior+1)%3+1,prior]){
    check(pre.season===expected,'manual order');nextSeason();fit()
   }
   const manual=pre.season
   tuneValue('seasonInterval',0,true);fit()
   check(pre.season===manual,'interval changed season')
   tuneValue('season',1,true);fit()
   check(!pending.has(seasonTimer)&&!$('seasonStatus')&&pre.season===1,'fixed season UI')
   tuneValue('season',4,true);fit()
   check(pre.season===1&&$('seasonStatus').textContent.includes('秋林'),'cycle starts in spring')
  }else{
   configure({...configFor(false),id:'pink',options:{growth:0}})
   check(!pending.has(seasonTimer)&&draw.season===0,'leaked timer')
  }
 }finally{
  watchSeason(null)
  Date.now=realNow;window.setTimeout=schedule;window.clearTimeout=cancel
 }
}
