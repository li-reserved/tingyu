{
 const ok=(value,label)=>{if(!value)throw Error(label)}
 for(const id of ['forest','pink']){
  const cv=surface(640,360)
  const setup=(icons,options={},flags={})=>scene(cv,id,640,360,icons,options,flags)
  const trees=()=>canopy.history.get(cv).trees
  const stems=()=>Array.from(trees().values())
  const center=[[.48,.52,0,2,.24,.25]]
  const play=setup([],{},{intro:true})
  play(52)
  ok(stems().every(t=>t.amount===0),'clear at start')
  play(53.38)
  for(let i=0;i<3;i++){
   const area=stems().filter(t=>t.x>i*533&&t.x<(i+1)*533&&t.y>0&&t.y<900)
   ok(area.some(t=>t.amount>.1)&&area.some(t=>t.amount===0),id+' horizontal wipe '+i)
  }
  const at=trees(),again=setup(center,{},{intro:true,elapsed:1.38})
  again(87)
  ok([...trees()].every(([k,t])=>abs(t.amount-at.get(k).amount)<.0001),id+' interrupted')
  again(90)
  ok(stems().every(t=>t.amount===1),'full size')
  const original=trees(),release=setup([])
  release(92);release(92.55)
  ok([...trees()].every(([k,t])=>!original.has(k)||t.amount===1),'distant tree moved')
  ok(stems().some(t=>t.amount>0&&t.amount<1),'regrowth')
  const partial=trees(),back=setup(center)
  back(92.55)
  ok([...trees()].every(([k,t])=>t.amount===partial.get(k).amount),'mid-drag discontinuity')
  back(94)
  ok(trees().size===original.size,'removed stems retained')
  setup([],{growth:0})(94)
  ok(stems().every(t=>t.amount===1),'no animation')
 }
}
