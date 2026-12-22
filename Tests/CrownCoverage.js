// Run in index.html, wall.html and wall.html with wall.use2D=true.
// Isolate one of each deciduous species, with a fixed camera and no wind.
{
 const desktop=typeof configure==='function'
 const cv=desktop?wall:surface(1200,900)
 const render=scene(cv,'forest',1200,900,[],{seed:40224,season:2,growth:2,wind:0,birds:0})
 const trees=[...canopy.history.get(cv).trees.values()]
 const group=[2,3,5,7].map(kind=>trees.find(a=>a.kind===kind&&a.deciduous))
 for(const a of trees)a.amount=0
 group.forEach((a,i)=>Object.assign(a,{x:150+300*i,y:500,h:240,w:168}))
 const crop=surface(1200,52).getContext('2d')
 function sample(time,amount){
  for(const a of group)a.amount=amount
  render(time)
  crop.clearRect(0,0,1200,52)
  crop.drawImage(render.grove?document.getElementById('terrain'):cv,0,-350)
  return crop.getImageData(0,0,1200,52).data
 }
 function verify(t){
  const back=sample(t,0),front=sample(t,1)
  for(const a of group){
   let gaps=0
   for(let y=0;y<52;y++)for(let x=a.x-24;x<a.x+24;x++){
    const p=4*(y*1200+x)
    if(Math.abs(front[p]-back[p])+Math.abs(front[p+1]-back[p+1])+Math.abs(front[p+2]-back[p+2])+Math.abs(front[p+3]-back[p+3])<6)gaps++
   }
   if(gaps>48*52*.03)throw Error('crown gaps: '+gaps+' species '+a.kind+' time '+t)
  }
 }
 verify(0)
 render.setSeason(3,1);render(1)
 verify(3);verify(5);verify(8)
 render.setSeason(1,1);render(9)
 for(const t of [10,11,12,13,14,15,16])verify(t)
}
