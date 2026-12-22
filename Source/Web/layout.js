let screenIndex=0,activeDraft=null,layoutShadow=null,gridDraft=null
let demoZones=[]
function startSimulation(){
 // Work on a copy: a sample drag must never move Finder items or edit the
 // user’s saved desktop layout. Empty screens get a movable example instead.
 const points=layoutScreen().zones.filter(z=>z[3]!==3)
 demoZones=points.length?points.map(z=>z.slice(0,6)):[
  [.065,.115,0,2,.102,.162],[.17,.115,0,2,.102,.162],[.118,.28,0,2,.205,.162],
  [.52,.61,.046,1,.053,.085],[.946,.128,.046,1,.053,.085],[.946,.225,.046,0,.053,.085],
  [.946,.322,.046,1,.053,.085],[.946,.419,.046,0,.053,.085],[.946,.516,.046,1,.053,.085]]
}
function receiveLayout(layouts){
 const old=layoutScreen().key
 const changed=JSON.stringify(state.layouts?.map(l=>l.key))!==JSON.stringify(layouts.map(l=>l.key))
 state.layouts=layouts
 screenIndex=max(0,layouts.findIndex(l=>l.key===old))
 if(changed){
  if($('layoutDialog'))fillLayoutScreens()
  if(simulate&&layoutScreen().key!==old){simulate=false;controls()}
  if($('previewBar'))previewBar()
 }
 if($('layoutDialog'))mapZones()
 fit()
 syncInfo()
}
function layoutScreen(){return state.layouts?.[screenIndex]||{key:'0',label:'显示器 1',ratio:1.6,zones:[]}}
function syncInfo(){
 const count=$('layoutStatus')
 if(count){
  let zones=state.layouts?.flatMap(l=>l.zones)||[]
  const estimated=zones.filter(z=>z.length>6).length
  count.textContent='共 '+zones.filter(z=>z[3]===1).length+' 个文件夹、'+zones.filter(z=>z[3]===0).length+' 个文件和 '+zones.filter(z=>z[3]===2).length+' 个小组件'+(estimated?'。其中 '+estimated+' 个图标按网格估算，可拖动校准。':'')
 }
}
function desktopSettings(toggle){
 const backdrop=typeof state.menuWallpaper==='boolean'?toggle('menuWallpaper','菜单栏跟随壁纸','将内置场景的一帧用作系统底图。换季后同步，关闭或退出时恢复原图。'):''
 return '<div class="group">'+backdrop+toggle('icons','适配文件和文件夹','读取 Finder 图标坐标和类型。自动排列时缺失的位置按网格估算，不读取文件名或内容。')+toggle('widgets','适配桌面小组件','按组件的实际边界生成云团、沙洲或林间空地。相邻的区域会自然连接。')+toggle('decorations','在图标旁生成装饰','可用空间足够时，在海滩、荷塘、林地和地图上生成栈桥、荷花、营灯或港口。')+'<div class="row"><div><b>屏幕布局</b><small id="layoutStatus"></small></div><div class="spacer"></div><button class="tool" onclick="openLayout()">校准桌面布局</button></div></div>'
}
// A calibration dialog has its own display selection. Cancelling it must
// leave the preview (and any dragged demo items) on the original display.
function draftScreen(){
 const key=$('layoutSelect').value
 return state.layouts?.find(l=>l.key===key)||layoutScreen()
}
function fillLayoutScreens(){
 const select=$('layoutSelect')
 const key=select.value||layoutScreen().key
 select.replaceChildren()
 for(const screen of state.layouts?.length?state.layouts:[layoutScreen()])select.add(new Option(screen.label,screen.key))
 select.value=state.layouts?.some(l=>l.key===key)?key:layoutScreen().key
}
function openLayout(){
 gridDraft=JSON.parse(JSON.stringify(state.gridAdjust||{}))
 activeDraft=JSON.parse(JSON.stringify(state.margins||{}))
 const d=document.createElement('dialog');d.id='layoutDialog'
 d.innerHTML='<div class="dlgTitle"><h2>校准桌面布局</h2><div class="spacer"></div><select id="layoutSelect" aria-label="切换屏幕"></select></div><p class="note">绿色为小组件，蓝色为图标。可拖动蓝色虚线框校准估算位置。拖动空白处添加手动区域，点击橙色框移除。这里只调整壁纸。</p><div id="layoutMap"></div><div class="dlgTitle"><button onclick="clearManual()">清空手动区域</button><button id="gridReset" onclick="resetGrid()">还原估算位置</button><div class="spacer"></div><button class="tool" onclick="closeLayout(false)">取消</button><button class="tool green" onclick="closeLayout(true)">保存</button></div>'
 document.body.appendChild(d)
 fillLayoutScreens()
 $('layoutSelect').onchange=mapZones
 d.oncancel=e=>{e.preventDefault();closeLayout(false)}
 d.showModal();mapZones()
 let map=$('layoutMap')
 function get(e){let b=map.getBoundingClientRect();return [max(0,min(1,(e.clientX-b.left)/b.width)),max(0,min(1,(e.clientY-b.top)/b.height))]}
 let start,moving
 map.onpointerdown=e=>{
  if(e.button!==0||e.target.closest('.ownZone'))return
  start=get(e);map.setPointerCapture(e.pointerId)
  const slot=e.target.closest('.suggested')
  if(slot){
   let x=Number.parseFloat(slot.style.left)/100+Number.parseFloat(slot.style.width)/200
   let y=Number.parseFloat(slot.style.top)/100+Number.parseFloat(slot.style.height)/200
   moving={id:slot.dataset.slot,dx:x-start[0],dy:y-start[1]}
  }
 }
 map.onpointermove=e=>{
  if(!start)return
  let [x,y]=get(e),[a,b]=start
  if(moving){
   let key=draftScreen().key
   gridDraft[key]??={}
   gridDraft[key][moving.id]=[max(.01,min(.99,x+moving.dx)),max(.01,min(.99,y+moving.dy))]
   mapZones();return
  }
  layoutShadow=[(x+a)*.5,(y+b)*.5,abs(a-x),abs(b-y)]
  mapZones()
 }
 map.onpointerup=e=>{
  let a=layoutShadow,key=draftScreen().key
  if(!moving&&start&&a&&a[2]>.018&&a[3]>.026){
   activeDraft[key]??=[]
   if(activeDraft[key].length<32)activeDraft[key].push(a)
  }
  start=null;moving=null;layoutShadow=null;mapZones()
 }
 map.onpointercancel=()=>{start=null;moving=null;layoutShadow=null;mapZones()}
}
function mapZones(){
 const map=$('layoutMap'),s=draftScreen()
 map.style.aspectRatio=s.ratio
 map.style.width='min(100%, '+round(s.ratio*min(450,innerHeight*.55))+'px)'
 map.innerHTML=''
 function zone(x,y,w,h,kind,index){
  let el=document.createElement('div')
  el.className='zone '+kind
  el.style.cssText='left:'+100*(x-w/2)+'%;top:'+100*(y-h/2)+'%;width:'+100*w+'%;height:'+100*h+'%'
  if(kind==='suggested'){
   el.dataset.slot=index;el.title='按网格估算，拖动校准'
   el.classList.toggle('adjusted',!!gridDraft[s.key]?.[index])
  }
  if(kind==='ownZone'){el.title='点击删除';el.onclick=()=>{activeDraft[s.key].splice(index,1);mapZones()}}
  map.append(el)
 }
 $('gridReset').hidden=!s.zones.some(z=>z.length>6)
 for(let [x,y,r,k,w,h,slot,ox,oy] of s.zones){
  if(k===3)continue
  if(slot!==undefined){
   let [cx,cy]=gridDraft[s.key]?.[slot]||[ox,oy]
   zone(cx,cy,w,h,'suggested',slot)
  }else zone(x,y,w,h,k===2?'systemZone':'itemZone')
 }
 for(let [i,a] of (activeDraft[s.key]||[]).entries())zone(...a,'ownZone',i)
 if(layoutShadow)zone(...layoutShadow,'newZone')
}
function resetGrid(){delete gridDraft[draftScreen().key];mapZones()}
function clearManual(){activeDraft[draftScreen().key]=[];mapZones()}
function closeLayout(save){
 if(save){
  state.margins=activeDraft;state.gridAdjust=gridDraft
  send('layoutEdits',{margins:activeDraft,gridAdjust:gridDraft})
  toast('已保存桌面布局')
 }
 gridDraft=null;activeDraft=null;layoutShadow=null;$('layoutDialog').close();$('layoutDialog').remove()
}
function demoItem(point,i){
 const [x,y,r,k,w,h]=point,el=document.createElement('div')
 el.className='mockIcon '+(k>=2?'mockWidget':k===1?'mockFolder':'mockDoc')
 el.style.left=x*100+'%';el.style.top=y*100+'%'
 if(k>=2){
  el.style.width=w*93+'%';el.style.height=h*91+'%'
  let j=(simulate?demoZones:layoutScreen().zones).slice(0,i).filter(z=>z[3]===2).length
  const now=new Date()
  if(w*layoutScreen().ratio>h*1.38){
   el.classList.add('mockWide')
   el.innerHTML='<span>天气</span><strong>晴</strong><i></i>'
  }else if(j%2===0){
   el.classList.add('mockClock')
   el.innerHTML='<div><b></b><i></i></div>'
   el.style.setProperty('--hour',(now.getHours()*30+now.getMinutes()/2)+'deg')
   el.style.setProperty('--minute',now.getMinutes()*6+'deg')
  }else el.innerHTML='<span>'+(now.getMonth()+1)+' 月</span><strong>'+now.getDate()+'</strong><i></i>'
 }else if(k===1)el.innerHTML='<i></i>'
 el.title='拖动查看布局变化'
 el.onpointerdown=e=>{
  if(e.button!==0)return
  el.setPointerCapture(e.pointerId);el.classList.add('grabbed')
 }
 el.onpointermove=e=>{
  if(!el.hasPointerCapture(e.pointerId))return
  let rect=$('hero').getBoundingClientRect()
  point[0]=max(w/2,min(1-w/2,(e.clientX-rect.left)/rect.width))
  point[1]=max(h/2,min(1-h/2,(e.clientY-rect.top)/rect.height))
  el.style.left=point[0]*100+'%';el.style.top=point[1]*100+'%'
 }
 el.onlostpointercapture=()=>{el.classList.remove('grabbed');fit()}
 return el
}
