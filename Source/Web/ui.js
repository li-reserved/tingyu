const $=id=>document.getElementById(id)
const glyphs={
 refresh:'M20 11A8 8 0 1 0 18 17M20 4V11H13',library:'M3 5Q3 3 5 3H19Q21 3 21 5V19Q21 21 19 21H5Q3 21 3 19Z M3 16L9 10L15 16L18 13L21 16 M16 7a1 1 0 1 0 .1 0',
 heart:'M12 21S2 15 2 8.5C2 2 10 1 12 6C14 1 22 2 22 8.5C22 15 12 21 12 21Z',
 folder:'M2 7V5Q2 4 4 4H9L12 7H20Q22 7 22 9V18Q22 20 20 20H4Q2 20 2 18Z M2 9H22',
 tune:'M4 6H9M13 6H20M4 12H14M18 12H20M4 18H6M10 18H20 M13 6A2 2 0 1 1 9 6A2 2 0 1 1 13 6M18 12A2 2 0 1 1 14 12A2 2 0 1 1 18 12M10 18A2 2 0 1 1 6 18A2 2 0 1 1 10 18',
 display:'M2 5Q2 3 4 3H20Q22 3 22 5V15Q22 17 20 17H4Q2 17 2 15Z M12 17V21 M7 21H17',
 check:'M4 12L10 18L20 6',pause:'M7 5V19M17 5V19',play:'M7 4L20 12L7 20Z',add:'M4 12H20M12 4V20',remove:'M5 5L19 19M5 19L19 5'
}
function icon(k,f=false){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+glyphs[k]+'" fill="'+(f?'currentColor':'none')+'"/></svg>'}
let simulate=false
let state={widgets:true,decorations:true,fluid:true,id:'',paused:false,eco:false,multi:true,auto:true,icons:false,speed:1,dim:0,favs:[],files:[],screens:1},tab=0,cat='全部',chosen='pond',timer,frame,pre,clock=0,prev=0,previewPaused=false
function esc(t){return t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')}
function send(cmd,value=null){window.webkit?.messageHandlers?.app?.postMessage({cmd,value})}
Object.assign(glyphs,{
 sidebar:'M5 3H19Q22 3 22 6V18Q22 21 19 21H5Q2 21 2 18V6Q2 3 5 3ZM9 3V21M17 9L14 12L17 15',eye:'M2 12Q12 -3 22 12Q12 27 2 12ZM15.5 12a3.5 3.5 0 1 1-7 0a3.5 3.5 0 1 1 7 0',arrow:'M9 5L16 12L9 19',back:'M15 5L8 12L15 19',
 download:'M12 3V15M7 10L12 15L17 10M4 15V20H20V15',
 expand:'M4 10V4H10M14 4H20V10M20 14V20H14M10 20H4V14',
 shrink:'M10 4V10H4M14 4V10H20M14 20V14H20M4 14H10V20',
 game:'M7 5H17Q20 5 21 11L22 16C23 21 19 21 16 17H8C5 21 1 21 2 16L3 11Q4 5 7 5ZM6 11H10M8 9V13M15 12H15.5M17.5 10H18',
 grid:'M3 3H10V10H3ZM14 3H21V10H14ZM3 14H10V21H3ZM14 14H21V21H14Z',
 help:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM9 9C9 5 15 5 15 9C15 11 12 12 12 14M12 17H12.1'
})
const titles=['默认主题','我的收藏','自定义主题','设置','更多主题']
function section(id){
 if(id.startsWith('file-'))return 2
 return extraThemes.includes(id)?4:0
}
function returnCurrent(){
 if(!state.id)return
 chosen=state.id;previewPaused=false;simulate=false
 jump(section(chosen));showCurrent()
}
const cycles=['关闭','5 分钟','15 分钟','30 分钟','1 小时','2 小时','6 小时']
let playing=false,expanded=false,lastInterval=4
function receive(s){
 state=s;send('catalog',homeThemes);send('growthThemes',growthThemes);chosen=all().some(a=>a.id===s.id)?s.id:'pond'
 tab=section(chosen)
 render();showCurrent()
}
function toast(t){$('toast').innerText=t;$('toast').style.display='block';clearTimeout(timer);timer=setTimeout(()=>$('toast').style.display='none',2450)}
function jump(i){
 if(playing)toggleGame(false)
 if(expanded)expandPreview()
 if(i===0&&!homeThemes.includes(chosen)&&chosen!=='island')chosen=homeThemes.includes(state.id)?state.id:'field'
 if(i===4&&!extraThemes.includes(chosen))chosen=extraThemes.includes(state.id)?state.id:extraThemes[0]
 if(i===1&&!state.favs.includes(chosen))chosen=all().find(a=>state.favs.includes(a.id))?.id||chosen
 if(i===2&&state.files.length&&!chosen.startsWith('file-'))chosen=state.files[0].id
 tab=i;cat='全部';$('area').scrollTop=0
 if($('preview')?.dataset.theme===chosen&&pre){
  nav()
  if(tab===3)settings();else {grid();showCurrent()}
  controls();previewBar();fit()
 }else{
  previewPaused=false
  render();showCurrent()
 }
}
function all(){return [...catalog,...state.files]}
function sceneOptions(id){return id==='island'?{level:state.game?.level||0}:state.options?.[id]}
function showCurrent(){
 const tile=document.querySelector('.tile.selected')
 if(!tile)return
 const bounds=tile.getBoundingClientRect(),box=$('area').getBoundingClientRect()
 if(bounds.bottom>box.bottom+2||bounds.top<box.top)tile.scrollIntoView({block:'center'})
}
function nav(){
 document.body.classList.toggle('gaming',playing)
 $('themesLink').classList.toggle('current',!playing)
 $('gameSwitch').checked=playing
 $('headTools').innerHTML=playing?'<button class="tool" onclick="toggleGame(false)">'+icon('back')+'返回主题</button>':'<button class="tool" onclick="send(\'import\')">'+icon('add')+'导入</button>'
 $('nav').innerHTML=[0,4,1,2,3].map(i=>'<button onclick="jump('+i+')" class="'+(tab===i?'active':'')+'">'+titles[i]+(i===1&&state.favs.length?'<small>'+state.favs.length+'</small>':'')+'</button>').join('')
 let current=all().find(a=>a.id===state.id)
 $('now').innerHTML=icon('display')+'<b>'+esc(current?.name||'系统壁纸')+'</b>'+(state.paused&&current?'已暂停':'')+'<i></i>'+(state.multi?state.screens:1)+' 台显示器'+(current?'<button onclick="restoreDesktop()">恢复系统壁纸</button>':'')
 $('foot').innerHTML=playing?'<span id="saveStatus">进度保存在本机</span>':'<button onclick="jump(3);openLayout()">'+icon('grid')+'桌面布局</button><span>汀屿 4.9.0</span>'
 if(playing){gameActions();return}
 let freq=state.interval||0
 if(freq)lastInterval=freq
 let tools=tab===0?'<label class="cycle">随机模式<input type="checkbox" role="switch" '+(freq?'checked':'')+' onchange="change(\'interval\',this.checked?lastInterval:0)"></label>'+(freq?'<select aria-label="随机间隔" onchange="change(\'interval\',+this.value)">'+cycles.map((l,i)=>i?'<option value="'+i+'" '+(freq===i?'selected':'')+'>'+l+'</option>':'').join('')+'</select>':'')+'<select aria-label="筛选分类" id="filters" onchange="filter(this.value)">'+['全部','水景','林野','天空','地图','设计'].map(k=>'<option value="'+k+'" '+(k===cat?'selected':'')+'>'+(k==='全部'?'全部分类':k)+'</option>').join('')+'</select>':tab===4?'更多主题 · '+extraThemes.length+' 款':tab===3?'通用设置':tab===2?state.files.length+' 个本地主题':state.favs.length+' 个收藏'
 $('toolbar').innerHTML=tools+'<span class="spacer"></span>'+(state.id?'<button class="tool" onclick="pause()">'+icon(state.paused?'play':'pause')+(state.paused?'继续播放':'暂停壁纸')+'</button>':'')
}
function setDesktopPause(paused){
 state.paused=paused
 nav()
 if(!playing)previewBar()
}
function pause(){setDesktopPause(!state.paused);send('paused',state.paused)}
function restoreDesktop(){applied('');send('apply','');toast('已恢复系统壁纸')}
function apply(){
 const id=playing?'island':chosen
 if(state.id===id)return restoreDesktop()
 state.paused=false;applied(id);send('apply',id)
}
function applied(id){state.id=id;if(!id)state.paused=false;nav();if(!playing){controls();markSelection();previewBar()}}
function imported(files,id){state.files=files;chosen=id;jump(2)}
function removeFile(id){
 if(state.id===id)restoreDesktop()
 if(state.options)delete state.options[id];state.files=state.files.filter(f=>f.id!==id);state.favs=state.favs.filter(f=>f!==id);send('remove',id)
 if(chosen===id)chosen=state.files[0]?.id||'pond'
 render();toast('已从列表移除，原文件仍保留')
}
function star(id=chosen){
 let i=state.favs.indexOf(id);if(i<0)state.favs.push(id);else state.favs.splice(i,1)
 send('favs',state.favs);nav()
 if(tab===1&&!state.favs.includes(chosen)&&state.favs.length){
  const next=all().find(a=>state.favs.includes(a.id))
  if(next)selection(next.id)
 }
 controls()
 if(tab!==3)grid()
}
function controls(){
 const a=all().find(a=>a.id===chosen)
 if(!a||playing)return
 let fav=state.favs.includes(chosen),on=state.id===chosen,local=chosen.startsWith('file-'),island=chosen==='island'
 let canShuffle=!local&&!['glass','island'].includes(chosen)
 let tool=(click,g,label,cls='')=>'<button class="tool '+cls+'" onclick="'+click+'">'+icon(g)+label+'</button>'
 $('buttons').innerHTML='<div class="nameLine"><h2 title="'+esc(a.name)+'">'+esc(a.name)+'</h2><button class="fav '+(fav?'loved':'')+'" title="'+(fav?'取消收藏':'收藏')+'" onclick="star()">'+icon('heart',fav)+'</button></div><div class="actions">'+
 (canShuffle?tool('fresh()','refresh','刷新'):'')+
 ((!local||a.poster)?'<button id="mock" class="tool '+(simulate?'pressed':'')+'" aria-pressed="'+simulate+'" onclick="toggleMock()" title="拖动模拟文件夹与小组件查看变化">'+icon('folder')+(simulate?'退出模拟':'模拟桌面')+'</button>':'')+
 (!local?tool('saveFrame()','download','保存图片'):'')+'</div>'+
 (island?'<div class="notice"><b>小岛建设　'+(state.game?.level||0)+' / 5</b><p>在游戏模式中收集材料。每次建造都会改变这张壁纸。</p>'+tool('toggleGame(true)','game','进入拾贝岛','solid')+'</div>':local&&!a.poster?'<div class="note">HTML 主题应用后在桌面运行。请仅打开可信文件。</div>':'')
 $('action').innerHTML=(!on&&state.id?tool('returnCurrent()','back','返回当前主题','return'):'')+tool('apply()',on?'check':'display',on?'已应用 · 恢复系统壁纸':'应用壁纸',on?'applied':'solid')
}
function togglePreview(){previewPaused=!previewPaused;previewBar();play()}
function play(){
 cancelAnimationFrame(frame);prev=0
 if(!pre||previewPaused||document.hidden)return
 if(chosen.startsWith('file-')&&![1,2,3].includes(sceneOptions(chosen)?.layer))return
 function run(t){
 if(t-prev>=(state.eco?80:state.fluid===false?32:15.7)){clock+=prev?Math.min(.15,(t-prev)/1000)*state.speed:0;prev=t;pre(clock)}
 frame=requestAnimationFrame(run)
 }
 frame=requestAnimationFrame(run)
}
document.addEventListener('visibilitychange',play)
function inspectTheme(id){
 selection(id)
 if(!expanded)expandPreview()
}
function selection(id){
 if(!all().some(a=>a.id===id))return
 if(chosen===id&&pre&&$('preview')?.dataset.theme===id){markSelection();return}
 chosen=id;previewPaused=false;markSelection();preview()
}
function filter(k){
 cat=k;$('area').scrollTop=0;grid();nav()
 const first=document.querySelector('.tile')
 if(first&&!document.querySelector('.tile.selected'))selection(first.dataset.id)
}
function thumbnail(a){return a.poster||(a.id.startsWith('file-')?'mark.svg':'cards/'+a.id+'.jpg')}
function toggleMock(){
 simulate=!simulate
 if(simulate)startSimulation()
 controls();replayGrowth()
}
function resetMock(){
 if(!simulate)return
 startSimulation()
 fit()
}
function replayGrowth(){
 const cv=$('preview')
 if(!cv)return
 if(growthThemes.includes(chosen)){
  pre=null;previewPaused=false
 }
 fit();previewBar()
}
function fit(){
 let cv=$('preview')
 if(!cv||playing)return
 const ratio=max(.5,min(3.6,layoutScreen().ratio))
 $('hero').style.aspectRatio=String(ratio)
 $('hero').style.maxWidth=((expanded?innerHeight-182:min(300,innerHeight*.34))*ratio)+'px'
 let w=cv.clientWidth,h=cv.clientHeight
 if(!w||!h)return
 const real=layoutScreen().zones
 const samples=simulate?[...demoZones,...real.filter(z=>z[3]===3)]:real
 const markerKey=JSON.stringify([simulate,samples,ratio])
 if(cv.dataset.markers!==markerKey){
  cv.dataset.markers=markerKey
  for(let old of document.querySelectorAll('.mockIcon'))old.remove()
  if(simulate)demoZones.forEach((z,i)=>$('hero').appendChild(demoItem(z,i)))
  else if(!chosen.startsWith('file-')&&chosen!=='island')samples.forEach((z,i)=>{
   if(z[3]===3)return
   const ghost=demoItem(z,i)
   ghost.classList.add('ghost')
   ghost.title='桌面位置示意'
   ghost.onpointerdown=ghost.onpointermove=ghost.onlostpointercapture=null
   $('hero').appendChild(ghost)
  })
 }
 const limit=state.eco?1400000:[9600000,3700000,16500000][state.quality??0]
 let opt=sceneOptions(chosen),scale=Math.min(expanded?max(2,devicePixelRatio):3,Math.sqrt(limit/(w*h)))
 $('hero').style.setProperty('--dim',1-state.dim)
 const signature=JSON.stringify([chosen,w,h,scale,samples,opt,state.decorations])
 if(pre&&cv.dataset.scene===signature)return
 cv.dataset.scene=signature
 const continuing=pre?.progress<1&&!anchorThemes.includes(chosen)
 const geometry=JSON.stringify(samples)
 if(pre&&!continuing&&!previewPaused&&cv.dataset.layout!==geometry&&opt?.growth!==0)softenLayout(cv,chosen,false)
 cv.dataset.layout=geometry
 pre=chosen.startsWith('file-')?overlay(cv,round(w*scale),round(h*scale),samples,opt):scene(cv,chosen,round(w*scale),round(h*scale),samples,opt,{decor:state.decorations,still:previewPaused,intro:!pre||continuing,elapsed:continuing?pre.elapsed:0})
 pre(clock)
 const old=$('hero').querySelector('.outgoing')
 if(old&&!old.retire)dissolve(old)
 play()
}
let resizer=new ResizeObserver(fit)
window.addEventListener('resize',()=>{clearTimeout(fitTimer);fitTimer=setTimeout(fit,85)})
function endPreview(){
 resizer.disconnect()
 if($('preview'))forgetGL($('preview'))
 pre=null;play()
}
function expandPreview(){
 expanded=!expanded;document.body.classList.toggle('expanded',expanded);previewBar()
 if($('hero'))$('hero').style.maxWidth=''
}
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||document.querySelector('dialog[open]'))return
 if(expanded)expandPreview()
 else if(playing)toggleGame(false)
})
function previewBar(){
 let a=all().find(a=>a.id===chosen),local=chosen.startsWith('file-')
 $('zoomPreview').title=expanded?'展开主题列表':'折叠主题列表，放大预览'
 $('zoomPreview').setAttribute('aria-expanded',String(expanded))
 const staticMedia=local&&![1,2,3].includes(sceneOptions(chosen)?.layer)
 let text=previewPaused&&!staticMedia?'预览已暂停':simulate?'拖动图标':local?(a.poster?'文件封面':'HTML 主题'):state.id===chosen?(state.paused?'桌面已暂停':'已应用到桌面'):'仅预览 · 未应用到桌面'
 $('previewBar').innerHTML='<span class="live '+(previewPaused||local?'off':chosen!==state.id?'only':'')+'">'+text+'</span>'+
 (simulate&&$('preview')?'<button class="resetMock" title="还原模拟布局，不影响真实桌面" onclick="resetMock()">还原布局</button>':'')+'<span class="spacer"></span>'+
 ($('preview')&&state.layouts?.length>1?'<select class="screenPick" aria-label="预览此屏幕的布局" onchange="screenIndex=+this.value;simulate=false;controls();fit();previewBar()">'+state.layouts.map((s,i)=>'<option value="'+i+'" '+(screenIndex===i?'selected':'')+'>'+esc(s.label)+'</option>').join('')+'</select>':'')+
 (growthThemes.includes(chosen)&&state.options?.[chosen]?.growth!==0?'<button class="replay" title="重播生长动画" aria-label="重播生长动画" onclick="replayGrowth()">'+icon('refresh')+'重播</button>':'')+
 ($('preview')&&!staticMedia?'<button title="'+(previewPaused?'继续':'暂停')+'预览" onclick="togglePreview()">'+icon(previewPaused?'play':'pause')+'</button>':'')+
 '<button title="'+(expanded?'缩小':'放大')+'预览" onclick="expandPreview()">'+icon(expanded?'shrink':'expand')+'</button>'
}
function preview(){
 const old=$('preview')
 const transition=pre&&old&&growthThemes.includes(chosen)&&old.dataset.theme!==chosen&&state.options?.[chosen]?.growth!==0&&!old.previousElementSibling?.matches('img')
 endPreview()
 let a=all().find(a=>a.id===chosen)||catalog[0];chosen=a.id
 let local=chosen.startsWith('file-')
 $('pinned').innerHTML='<button id="zoomPreview" onclick="expandPreview()" aria-label="切换主题列表">'+icon('sidebar')+'</button><div id="hero" ondblclick="if(!event.target.closest(\'.mockIcon\'))expandPreview()">'+(local?'<img style="object-fit:'+(a.poster?'cover':'contain')+'" src="'+thumbnail(a)+'">':'')+(!local||a.poster?'<canvas id="preview"></canvas>':'')+'</div><div id="previewBar"></div>'
 $('sidebar').scrollTop=0
 controls();previewBar();panel()
 if($('preview')){
  $('preview').dataset.theme=chosen
  if(transition){
   old.removeAttribute('id')
   $('hero').append(old)
   old.className='outgoing'
  }
  resizer.observe($('hero'))
 }
}
function markSelection(){
 document.querySelectorAll('.tile').forEach(el=>{
  const active=el.dataset.id===chosen
  el.classList.toggle('selected',active)
  el.setAttribute('aria-pressed',active)
  el.classList.toggle('on',el.dataset.id===state.id)
 })
}
function grid(){
 const area=$('area')
 const ids=tab===4?extraThemes:homeThemes
 let list=tab===2?state.files:tab===1?all().filter(a=>state.favs.includes(a.id)):ids.map(id=>catalog.find(a=>a.id===id)).filter(a=>cat==='全部'||a.cat===cat)
 if(!list.length){
 area.innerHTML='<div class="empty">'+icon(tab===2?'folder':'heart')+'<h2>'+(tab===2?'用自己的文件做壁纸':'还没有收藏')+'</h2>'+(tab===2?'支持图片、GIF、MP4、MOV 和可信的离线 HTML。<br>文件会保留在原位置。<br><button class="tool solid" onclick="send(\'import\')">选择文件</button>':'点主题旁的爱心，把喜欢的风景放在这里。')+'</div>';return}
 area.innerHTML='<div id="grid">'+list.map(a=>{
  let name=esc(a.name),loved=state.favs.includes(a.id)
  return '<div class="card"><button class="tile" title="'+name+'" data-id="'+a.id+'" onclick="selection(\''+a.id+'\')"><img alt="" src="'+thumbnail(a)+'"><span class="caption"><span>'+name+'</span>'+icon(a.id==='island'?'game':'arrow')+'</span><span class="badge" title="正在使用">'+icon('check')+'</span></button>'+(tab===2?'':'<button class="inspect" title="放大预览" aria-label="放大预览'+name+'" onclick="inspectTheme(\''+a.id+'\')">'+icon('eye')+'</button>')+'<button class="cardFav '+(loved?'loved':'')+'" title="'+(loved?'取消收藏':'收藏')+'" onclick="star(\''+a.id+'\')">'+icon('heart',loved)+'</button>'+(tab===2?'<button class="del" onclick="removeFile(\''+a.id+'\')" title="移出列表，保留原文件">'+icon('remove')+'</button>':'')+'</div>'
 }).join('')+'</div>'
 markSelection()
}
function render(){
 appearance();nav()
 if(playing)return
 if(tab===3)settings()
 else grid()
 preview()
}
function change(k,v){
 state[k]=v;send(k,v);nav()
 if(['decorations','dim','eco','quality'].includes(k))fit()
 if(k==='appearance')appearance()
}
function settings(){
 let row=(label,h,html)=>'<label class="row"><div><b>'+label+'</b><small>'+h+'</small></div>'+html+'</label>'
 let toggle=(k,l,h)=>row(l,h,'<input type="checkbox" '+(state[k]?'checked':'')+' onchange="change(\''+k+'\',this.checked)">')
 let slide=(k,l,h,a,b,step)=>row(l,h,'<input type="range" value="'+state[k]+'" min="'+a+'" max="'+b+'" step="'+step+'" oninput="this.nextElementSibling.textContent=Math.round(this.value*100)+\'%\'" onchange="change(\''+k+'\',Number(this.value))"><output>'+round(state[k]*100)+'%</output>')
 $('area').innerHTML=desktopSettings(toggle)+'<div class="group">'+toggle('multi','在所有显示器上显示','关闭后只在主显示器上绘制。')+toggle('auto','全屏自动暂停','其他窗口覆盖整块屏幕时，暂停该屏幕的内置动画和视频。')+toggle('maximized','窗口最大化时暂停','当前屏幕工作区被单个窗口覆盖时暂停。')+toggle('fluid','流畅动画','开启后最高 60 帧，默认最高 30 帧。节能模式优先。')+choices('quality','壁纸清晰度',['高清','均衡','超清'],'高清最高 960 万像素，均衡 370 万，超清 1650 万。按屏幕实际分辨率绘制，节能模式优先。')+toggle('eco','节能模式','降低内置场景的渲染分辨率和帧率。')+'</div><div class="group">'+choices('interval','随机轮换',['关闭','每 5 分钟','每 15 分钟','每 30 分钟','每小时','每 2 小时','每 6 小时'],'默认轮换 15 款主题。收藏两款以上默认主题后只在其中轮换。')+choices('appearance','界面外观',['跟随系统','浅色','深色'],'仅影响汀屿的设置窗口。')+slide('speed','播放速度','适用于内置场景和视频。',.25,2,.05)+slide('dim','压暗壁纸','让桌面文件名更清楚。',0,.75,.05)+'</div><div class="group">'+toggle('autoUpdates','自动检查更新','使用汀屿窗口时每天向 GitHub 检查一次正式版。不会自动安装。')+'<div class="row"><div><b>汀屿 4.9.0</b><small>从 GitHub Releases 下载对应系统的安装包。</small></div><button class="tool" onclick="toast(\'正在检查更新…\');send(\'checkUpdate\')">检查更新</button></div></div><p class="note">汀屿 4.9.0　·　macOS 版<br>海岸和草甸基于 Deskland Preview 开源项目改编（GPLv3），与原项目各自独立。<br>关闭窗口后可从菜单栏重新打开。退出时自动恢复系统桌面。<br>本地导入使用文件原路径。HTML 可访问所选文件夹内的资源，请使用独立文件夹，仅打开可信内容。</p>'
 syncInfo()
}
render()
