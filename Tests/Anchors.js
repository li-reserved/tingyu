// An isolated, name-free display fixture. Exercise real field updates rather
// than comparing pixels of drifting clouds or moving sea creatures.
function assertBank(condition,label){if(!condition)throw Error(label)}
const widgets=[[.072,.118,0,2,.10,.15],[.172,.118,0,2,.10,.15],[.122,.268,0,2,.20,.15]]
const column=Array.from({length:9},(_,i)=>[.964,.074+i*.096,.047,i<4?0:1,.05,.083])
const dots=[...widgets,...column]
for(const id of ['field','sand','atoll']){
 const cv=surface(760,480),W=900*760/480
 const moved=[.47,.62,.047,1,.055,.09]
 function drawAt(t,z,opts){
  let draw=scene(cv,id,760,480,z,{cover:0,anchor:1,...opts})
  draw(t)
  assertBank(draw.gpu,'WebGL required '+id+' '+window.glError)
  return glCache.get(cv).engine.distance
 }
 const dist=drawAt(1,dots,{radius:40,bend:150})
 for(let [x,y,r,k,w,h] of dots){
  assertBank(dist(x*W,y*900)<0,id+' anchor center')
  if(k===2)for(let sx of [-1,1])for(let sy of [-1,1])assertBank(dist((x+sx*w*.47)*W,(y+sy*h*.47)*900)<0,id+' component extent')
 }
 assertBank(dist(.122*W,.118*900)<0,id+' adjacent widgets join')
 assertBank(dist(.47*W,.62*900)>0,id+' open area')
 let shifted=drawAt(1.1,[...dots,moved],{radius:70})
 glCache.get(cv).engine.tick(3+2.7)
 assertBank(shifted(.47*W,.62*900)<0,id+' new feature at isolated folder')
 drawAt(3.1,[],{anchor:0})
 glCache.get(cv).engine.tick(5+2.7)
 assertBank(shifted(.47*W,.62*900)>0,id+' old feature disappeared')
 forgetGL(cv)
}
state.layouts=[{key:'main',ratio:1.55,label:'显示器 1',zones:[...widgets,...column.map((z,i)=>[...z,i,z[0],z[1]])]}]
openLayout()
let map=$('layoutMap'),rect=map.getBoundingClientRect(),el=map.querySelector('.suggested')
assertBank(map.querySelectorAll('.suggested').length===9,'nine estimated cells')
map.setPointerCapture=()=>{}
const eventAt=(x,y)=>({button:0,target:el,pointerId:4,clientX:rect.x+rect.width*x,clientY:rect.y+rect.height*y})
map.onpointerdown(eventAt(.964,.074))
map.onpointermove(eventAt(.47,.62))
map.onpointerup(eventAt(.47,.62))
assertBank(Math.abs(gridDraft.main[0][0]-.47)<.002&&!activeDraft.main,'slot calibration')
closeLayout(true)
openLayout()
assertBank(gridDraft.main[0]!==undefined,'retained calibration')
resetGrid()
assertBank(!gridDraft.main,'reset')
closeLayout(false)
assertBank(state.gridAdjust.main[0]!==undefined,'cancel rolls back draft')
selection('field');toggleMock()
const initial=layoutScreen().zones[3][0]
demoZones[3][0]=.33
assertBank(layoutScreen().zones[3][0]===initial,'preview uses a copy')
