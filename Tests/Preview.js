{
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const ids=()=>Array.from(document.querySelectorAll('#grid .tile'),el=>el.dataset.id)
 state.id='metro'
 state.layouts=[{ratio:1.54,zones:[[.10,.12,0,2,.14,.16],[.94,.32,.05,1,.065,.092]],label:'显示器 1'}]
 jump(0)
 check(ids().length===15&&ids().every(id=>homeThemes.includes(id)),'default gallery')
 document.querySelector('[aria-label="放大预览森林"]').click()
 fit()
 check(expanded&&chosen==='forest'&&state.id==='metro','preview changed the desktop')
 check($('previewBar').textContent.includes('未应用')&&document.querySelectorAll('.ghost').length===2,'layout preview')
 document.querySelector('.return').click()
 check(chosen==='metro'&&!expanded&&state.id==='metro','return')
 check(catalog.length===26&&catalog.every(a=>a.id==='island'||growthThemes.includes(a.id)),'retired wallpaper')
 check(document.querySelectorAll('#nav button').length===5,'navigation')
 jump(4);check(ids().length===10&&ids().every(id=>extraThemes.includes(id)),'extras')
 jump(0)
 const fixture=state.layouts[0].zones
 for(const [id,o] of [['forest',{}],['pink',{}],['forest',{season:3}],['metro',{}],['ink',{}]]){
  const cv=surface(640,400),draw=scene(cv,id,640,400,fixture,o)
  draw(1)
  const before=cv.toDataURL()
  draw(8)
  check(cv.toDataURL()!==before,id+' stalled')
  draw(1)
  check(cv.toDataURL()===before,id+' left trails in the background')
 }
 const cv=surface(640,400),a=scene(cv,'forest',640,400,fixture)
 a(0)
 const trees=canopy.history.get(cv).trees
 const b=scene(cv,'forest',640,400,[[.6,.6,.045,1,.05,.08]])
 b(1);b(1.4)
 const next=canopy.history.get(cv).trees
 check(Array.from(next.values()).some(t=>t.amount>0&&t.amount<1),'clearing transition')
 b(3)
 check(Array.from(next).some(([k,v])=>trees.has(k)&&v.to===1&&v.amount===1),'surviving trees')
}
