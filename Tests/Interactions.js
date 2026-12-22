{
 const widget=[.15,.20,0,2,.21,.26],folder=[.85,.61,.05,1,.053,.095]
 const moved=[.48,.33,.05,1,.053,.095],calendar=[.43,.79,0,2,.21,.26]
 const width=480,height=270
 const check=(x,m)=>{if(!x)throw Error(m)}
 const diff=(x,y)=>{
  let n=0
  for(let j=0;j<x.length;j+=4)if(abs(x[j]-y[j])+abs(x[j+1]-y[j+1])+abs(x[j+2]-y[j+2])>8)n++
  return n
 }
 for(let id of growthThemes){
  function paint(z){
   let c=surface(width,height)
   const render=scene(c,id,width,height,z,{}, {still:true})
   render(12)
   if(id==='atlas'||id==='chart')for(let [x,y] of z)
     check(render.sampleTerrain(x*1600,y*900)*(id==='chart'?1:-1)>0,id+' wrong shoreline')
   const image=c.getContext('2d').getImageData(0,0,width,height).data
   if(render.gpu)forgetGL(c)
   return image
  }
  const start=paint([widget,folder]),drag=paint([widget,moved]),drop=paint([calendar,moved])
  const df=diff(start,drag),dw=diff(drag,drop)
  check(df>10&&dw>10,id+' unresponsive '+df+'/'+dw)
  const c=surface(width,height)
  const render=scene(c,id,width,height,[widget,folder],{},{intro:true})
  render(10);check(render.progress===0,id+' initial')
  render(11);check(render.progress>0&&render.progress<1,id+' partial')
  render(15)
  const a=c.getContext('2d').getImageData(0,0,width,height).data
  render(16)
  const b=c.getContext('2d').getImageData(0,0,width,height).data
  check(diff(a,b)>10,id+' motion')
  if(render.gpu)forgetGL(c)
 }
}
