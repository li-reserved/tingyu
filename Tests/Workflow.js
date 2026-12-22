// Exercise window controls and two virtual displays, without using Finder.
{
 const check=(x,label)=>{if(!x)throw Error(label)}
 const folder=[.77,.50,.046,1,.06,.11],manual=[.5,.65,0,3,.16,.19]
 const widget=[.12,.19,0,2,.15,.22]
 const one={key:'42',label:'屏幕 A',ratio:1.6,zones:[widget,folder,manual]}
 const two={key:'78',label:'屏幕 B',ratio:1.8,zones:[]}
 state.layouts=[one,two]
 state.id='forest';state.favs=['forest','pink']
 selection('forest');fit()
 const first=pre
 jump(3);star()
 check($('layoutStatus')&&!$('grid')&&tab===3,'favorite replaced settings')
 check(first===pre,'tab change restarted scene')
 pause();check($('previewBar').textContent.includes('桌面已暂停'),'pause badge')
 setDesktopPause(false);check($('previewBar').textContent.includes('已应用到桌面'),'resume badge')
 toggleMock()
 check(demoZones.length===2&&JSON.parse($('preview').dataset.layout).length===3,'manual zones in simulation')
 demoZones[1][0]=.32;fit()
 $('previewBar').querySelector('.resetMock').click()
 check(demoZones[1][0]===.77&&$('mock').getAttribute('aria-pressed')==='true','reset demo only')
 openLayout()
 $('layoutSelect').value=two.key;$('layoutSelect').onchange()
 check(draftScreen().key===two.key&&$('layoutMap').childElementCount===0,'draft view')
 closeLayout(false)
 check(layoutScreen()===one&&simulate&&screenIndex===0,'cancel changed preview')
 receiveLayout([two,one]);check(screenIndex===1&&simulate&&layoutScreen()===one,'display reorder')
 receiveLayout([two]);check(!simulate&&screenIndex===0&&!document.querySelector('.mockIcon'),'disconnect')
 jump(1);check(chosen==='pink'&&document.querySelector('.selected').dataset.id==='pink','favorite focus')
 jump(0);selection('forest');fit()
 togglePreview();jump(4);fit()
 check(!previewPaused&&chosen==='mist','pause leaked into new theme')
 state.files=[{id:'file-test',name:'Sample',poster:'mark.svg'}]
 jump(2);fit()
 check(!$('previewBar').querySelector('[title="暂停预览"]'),'static overlay controls')
 tuneValue('layer',1,true);fit()
 check($('previewBar').querySelector('[title="暂停预览"]'),'animated overlay controls')
 const cv=surface(480,270)
 const alpha=(x,y)=>cv.getContext('2d').getImageData(round(x*480),round(y*270),1,1).data[3]
 for(const layer of [1,4]){
  const draw=(items,strength=100)=>overlay(cv,480,270,items,{layer,strength,cover:0})(1.4)
  draw([widget]);check(alpha(.12,.19)>0&&alpha(.5,.5)===0,'widget anchor '+layer)
  draw([folder,manual]);check(alpha(.77,.5)>0&&alpha(.5,.65)>0,'manual and folder '+layer)
  draw([widget],0);check(!cv.getContext('2d').getImageData(0,0,480,270).data.some(n=>n),'zero intensity '+layer)
  draw([]);check(alpha(.5,.5)===0,'unexpected sample '+layer)
 }
}
