'use strict'
const {app,BrowserWindow,Menu,Tray,screen,ipcMain,dialog,nativeImage,powerMonitor,session}=require('electron')
const path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url')
const desktop=require('./shell.cjs'),{describe,layout,obscured}=require('./layout.cjs')
const asset=name=>path.join(__dirname,'Web',name)
const icon=path.join(__dirname,'Tingyu.ico')
const file=path.join(app.getPath('userData'),'preferences.json')
const defaults={autoUpdates:true,id:'forest',icons:true,widgets:false,decorations:true,limitBackground:true,fluid:false,multi:true,auto:true,
 paused:false,eco:false,speed:1,dim:0,quality:0,appearance:0,options:{},favs:[],files:[],margins:{},interval:0}
let state={...defaults}
try{state={...state,...JSON.parse(fs.readFileSync(file,'utf8'))}}catch{}
if(state.id==='island')state.id='forest'
state.favs=state.favs.filter(id=>id!=='island')
delete state.options.island
let ui,tray,quitting=false,sleeping=false,started=false,ready=false,home=[],growth=[],layouts=[],screens=[]
let busy=false,pending=false,scanDue=0,rotation=Date.now(),lastShell=0,items=[],front=[0,0,0,0],lastFailure=''
const walls=new Map()
const checkUpdate=require('./updates.cjs').checker({
 state,save,dialog,current:require('./package.json').version,window:()=>visible()?ui:null
})
let confirmed='',retryID='',connecting=0
const diagnostics=[],unavailable=new Map()
let connected=0
function record(line){
 diagnostics.push(new Date().toLocaleTimeString()+'  '+line)
 if(diagnostics.length>12)diagnostics.shift()
}
function diagnose(){
 const working=app.getAppMetrics().reduce((sum,p)=>sum+p.memory.workingSetSize,0)
 const details=['汀屿 '+app.getVersion()+' / Windows '+require('os').release(),
  state.compat?'兼容模式':'标准模式',
  'Electron 进程工作集合计约 '+Math.round(working/1024)+' MiB（含共享页，不含桌面助手）',
  ...screens.map((d,i)=>'显示器 '+(i+1)+'  '+d.width+'×'+d.height+' @ '+d.x+','+d.y+'  '+Math.round(d.scale*100)+'%'),
  ...diagnostics].join('\n')
 dialog.showMessageBox({title:'汀屿',message:'桌面连接诊断',detail:details,buttons:['关闭','复制诊断信息']})
  .then(r=>{if(r.response===1)require('electron').clipboard.writeText(details)})
}
function reconnect(compat=!!state.compat){
 const id=state.id||retryID
 unavailable.clear();state.compat=compat;confirmed='';connecting++;scanDue=0
 for(const k of walls.keys())dispose(k)
 panel('connectionMode',compat);panel('applied','')
 if(game){if(id)state.id=id;save();menu();refresh()}
 else if(id){toast('正在重新连接桌面…');switchTo(id)}
 else{save();menu()}
}
function checkStatus(result,i,method){
 const code=result?.status||'helper'
 record('屏幕 '+(i+1)+'  '+method+' / '+(result?.mode||'-')+' / '+code)
 if(code!=='ok')throw Error('显示器 '+(i+1)+' 连接失败（'+code+'），请在托盘菜单查看「桌面连接诊断」。')
}

const item=id=>state.files.find(f=>f.id===id)
const has=id=>growth.includes(id)||!!item(id)
const list=()=>state.files.map(({id,name,poster})=>({id,name,poster}))
function save(){
 try{
  fs.mkdirSync(path.dirname(file),{recursive:true})
  fs.writeFileSync(file+'.tmp',JSON.stringify(state))
  fs.renameSync(file+'.tmp',file)
 }catch{toast('偏好设置未能保存，请检查可用空间。')}
}
const js=(w,fn,...values)=>w.webContents.executeJavaScript(fn+'('+values.map(v=>JSON.stringify(v)).join(',')+')')
function panel(fn,...args){
 if(ready&&ui&&!ui.isDestroyed())return js(ui,fn,...args).catch(e=>console.error(e.message))
}
function toast(text){return panel('toast',text)}
let panelTimer
// The table is a wallpaper renderer, using the same Explorer mount and
// compatibility surface as other themes. It never owns a focusable window.
let game=null
function setGame(key){
 if(key===game?.key)return
 if(game)clearInterval(game.timer)
 game=key?{key}:null
 state.gameDisplay=key||null
 rotation=Date.now();connecting++;unavailable.clear();scanDue=0
 save();menu();panel('gameMode',!!game);refresh()
}
function leaveGame(){
 const g=game
 if(!g||g.closing)return
 const row=walls.get(g.key)
 if(!row?.ready||row.kind!=='pool'){setGame(null);return}
 g.closing=true
 js(row.win,'leaveGame').catch(()=>{if(game===g)setGame(null)})
 setTimeout(()=>{if(game===g)setGame(null)},900).unref()
}
function openGame(){
 if(game)return leaveGame()
 const display=visible()?screen.getDisplayMatching(ui.getBounds()):screen.getDisplayNearestPoint(screen.getCursorScreenPoint())
 setGame(String(display.id))
}
function listenTable(d,row){
 const g=game
 if(!g||g.key!==d.key||g.row===row)return
 clearInterval(g.timer)
 g.row=row
 let last,pressed=false,tracking=false,busy=false
 g.timer=setInterval(async()=>{
  if(busy||sleeping||quitting||game!==g||g.closing||walls.get(d.key)!==row||!row.ready)return
  busy=true
  try{
   const p=await desktop.tablePointer(d)
   if(game!==g||walls.get(d.key)!==row)return
   if(!p){
    if(last)await js(row.win,'desktopPointer','cancel',0,0)
    tracking=false;last=null
    return
   }
   const [x,y,down]=p
   if(last&&last[0]===x&&last[1]===y&&pressed===down)return
   const changed=last&&pressed!==down
   pressed=down;last=p
   if(!changed&&down&&!tracking)return
   if(changed&&!down&&!tracking)return
   if(changed)tracking=down
   await js(row.win,'desktopPointer',changed?(down?'down':'up'):'move',x/d.width,y/d.height)
  }catch{tracking=false;last=null}
  finally{busy=false}
 },25).unref()
}
function visible(){return !!ui&&!ui.isDestroyed()&&ui.isVisible()&&!ui.isMinimized()}
function show(){
 clearTimeout(panelTimer)
 if(!ui||ui.isDestroyed()){
  if(started&&!quitting)createPanel().catch(e=>dialog.showErrorBox('汀屿',e.message))
  return
 }
 if(!ready)return
 if(ui.isMinimized())ui.restore()
 ui.show();ui.focus()
}
function dispose(key){
 const row=walls.get(key)
 if(!row)return
 walls.delete(key)
 row.surface?.close()
 if(!row.win.isDestroyed())row.win.destroy()
}
function restore(){
 unavailable.clear();confirmed='';retryID='';connecting++
 state.id='';state.paused=false
 for(const key of walls.keys())dispose(key)
 save();panel('applied','');menu()
}
function switchTo(id){
 if(!id){restore();return}
 if(!has(id))return
 unavailable.clear();connecting++;confirmed='';retryID=''
 state.id=id;state.paused=false;rotation=Date.now()
 save();menu();refresh()
}
function pause(){
 state.paused=!state.paused
 panel('setDesktopPause',state.paused);save();menu();refresh()
}
function menu(){
 if(!tray||quitting)return
 const on=!!state.id
 const entries=[{label:'打开汀屿',click:show},{label:game?'关闭游戏模式，恢复壁纸':'开启台球壁纸',click:openGame}]
 entries.push({type:'separator'})
 if(on&&!game){
  if(!state.paused&&growth.includes(state.id)&&state.options[state.id]?.growth!==0)
   entries.push({label:'重播桌面生长动画',click:()=>{for(const r of walls.values())if(r.ready)js(r.win,'replayDesktop').catch(()=>{})}})
  entries.push({label:state.paused?'继续播放':'暂停壁纸',click:pause},{label:'恢复系统壁纸',click:restore},{type:'separator'})
 }
 entries.push({label:'重新连接桌面',enabled:!!(state.id||retryID),click:()=>reconnect()},
  {label:'兼容模式',type:'checkbox',checked:!!state.compat,click:()=>reconnect(!state.compat)},
  {label:'桌面连接诊断',click:diagnose},{type:'separator'})
 entries.push({label:'检查更新…',click:()=>checkUpdate(true)},{label:'退出汀屿',click:()=>app.quit()})
 tray.setContextMenu(Menu.buildFromTemplate(entries))
}
function secure(w){
 w.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 w.webContents.on('will-navigate',e=>e.preventDefault())
 w.webContents.on('will-attach-webview',e=>e.preventDefault())
}
function displays(){
 const primary=screen.getPrimaryDisplay()
 return [primary,...screen.getAllDisplays().filter(d=>d.id!==primary.id)].map(d=>describe(screen,d))
}
function publish(){
 const next=screens.map((d,i)=>layout(d,items,state,i))
 if(JSON.stringify(next)!==JSON.stringify(layouts)){
  layouts=next
  panel('receiveLayout',layouts)
 }
}
async function updateWall(d,i){
 const key=d.key,pool=game?.key===key,source=item(state.id),kind=pool?'pool':source?.id||'builtIn'
 const compat=!!state.compat,geometry=JSON.stringify([d,compat])
 let row=walls.get(key)
 if(row&&(row.win.isDestroyed()||row.geometry!==geometry||row.kind!==kind)){dispose(key);row=null}
 if(!row){
  const bounds={...d.bounds}
  if(compat){
   const shrink=Math.min(1,Math.sqrt(1750000/(d.width*d.height)))
   bounds.width=Math.max(1,Math.round(bounds.width*shrink))
   bounds.height=Math.max(1,Math.round(bounds.height*shrink))
  }
  const win=new BrowserWindow({...bounds,frame:false,show:false,skipTaskbar:true,focusable:false,hasShadow:false,
   backgroundColor:'#1d4144',webPreferences:{...(pool?{preload:path.join(__dirname,'bridge.cjs')} : {}),offscreen:compat,contextIsolation:true,sandbox:true,nodeIntegration:false,backgroundThrottling:false}})
  secure(win)
  if(!compat)win.setIgnoreMouseEvents(true)
  win.webContents.setAudioMuted(!pool)
  row={win,geometry,kind,ready:false}
  walls.set(key,row)
  win.webContents.on('render-process-gone',()=>{if(walls.get(key)===row)dispose(key)})
  await win.loadFile(asset(pool?'game.html':'wall.html'))
  if(pool)await js(win,'startGame',state.arcade||'')
 }
 if(walls.get(key)!==row||quitting)return
 const paused=state.paused||sleeping||obscured(d,front,state)
 const limited=state.limitBackground&&!visible()
 if(compat){
  const fps=state.eco?12:limited?18:24
  if(row.fps!==fps){row.win.webContents.setFrameRate(fps);row.fps=fps}
 }
 const {brightness,...options}=state.options[state.id]||{}
 const dim=Math.min(.75,Math.max(0,Number.isFinite(brightness)?1-brightness/100:Number(state.dim)||0))
 const conf={id:source?'overlay':state.id,options,icons:layouts[i].zones,paused,scale:d.scale,quality:state.quality,
  decor:state.decorations,speed:state.speed,fluid:state.fluid&&!limited,eco:state.eco}
 const signature=JSON.stringify(pool?layouts[i].zones:[conf,dim])
 const changed=row.signature!==signature
 if(pool&&changed){
  const work={left:(d.work.x-d.bounds.x)/d.bounds.width,top:(d.work.y-d.bounds.y)/d.bounds.height,
   width:d.work.width/d.bounds.width,height:d.work.height/d.bounds.height}
  await js(row.win,'fitDesktop',work,layouts[i].zones)
  row.signature=signature
 }else if(changed){
  if(source)await js(row.win,'backgroundFile',pathToFileURL(source.path).href,source.video,paused,state.speed)
  await js(row.win,'configure',conf)
  if(row.dim!==dim){
   await row.win.webContents.executeJavaScript("document.body.style.setProperty('--shade','"+dim+"');void 0")
   row.dim=dim
  }
  if(!await row.win.webContents.executeJavaScript('!!draw && wall.width>0 && wall.height>0'))throw Error('壁纸画布初始化失败')
  row.signature=signature
 }
 if(walls.get(key)!==row||quitting)return
 if(compat){
  if(row.broken)checkStatus(row.broken,i,'兼容')
  if(!row.ready){
   row.surface=desktop.surface(row.win,d,result=>{row.broken=result;refresh()})
   checkStatus(await row.surface.ready,i,'兼容')
   row.ready=true;scanDue=0
  }
 }else if(!row.ready||changed||Date.now()>=row.checkDue){
  let result=row.ready?await desktop.mount(row.win,d,true):null
  if(result?.status!=='ok'){
   result=await desktop.mount(row.win,d)
   checkStatus(result,i,'挂载')
   if(walls.get(key)!==row||row.win.isDestroyed())return
   if(!row.win.isVisible())row.win.showInactive()
   row.win.webContents.invalidate()
   await new Promise(resolve=>setTimeout(resolve,160))
   if(walls.get(key)!==row||row.win.isDestroyed())return
   result=await desktop.mount(row.win,d,true)
   if(result?.status!=='ok')result=await desktop.mount(row.win,d)
   checkStatus(result,i,'复核')
   scanDue=0
  }
  row.checkDue=Date.now()+2500;row.ready=true
 }
 if(pool)listenTable(d,row)
}
async function refresh(){
 if(!started||quitting)return
 if(busy){pending=true;return}
 busy=true
 const target=state.id,attempt=connecting
 try{
  screens=displays()
  if(Date.now()>=scanDue&&!sleeping&&((state.id&&!state.paused)||visible()||game)){
   scanDue=Date.now()+1600
   const scan=await desktop.scan(state.icons)
   if(scan){
    items=scan.items;front=scan.front
    if(lastShell&&lastShell!==scan.shell)for(const k of walls.keys())dispose(k)
    lastShell=scan.shell
   }
  }
  if(target!==state.id||attempt!==connecting||quitting)return
  publish()
  const attached=screens.filter((d,i)=>game?.key===d.key||target&&(state.multi||i===0))
  for(const key of walls.keys())if(!attached.some(d=>d.key===key))dispose(key)
  if(!target&&!game)return
  if(item(target)&&!fs.existsSync(item(target).path))throw Error('原文件已移动或不可读，请重新导入。')
  let failure
  for(const [i,d] of attached.entries()){
   if(state.id!==target||attempt!==connecting||quitting)return
   if(unavailable.get(d.key)>Date.now())continue
   unavailable.delete(d.key)
   try{
    await updateWall(d,screens.indexOf(d))
   }catch(e){
    if(attempt!==connecting||target!==state.id||quitting)return
    if(game?.key===d.key||!state.compat||!e.message.includes('连接失败')||attached.length===1)throw e
    failure=e;dispose(d.key);unavailable.set(d.key,Date.now()+20000)
   }
  }
  if(attempt!==connecting||target!==state.id||quitting)return
  const count=attached.filter(d=>walls.get(d.key)?.ready).length
  if(!count&&failure)throw failure
  if(count&&(confirmed!==target||connected!==count||failure)){
   confirmed=target;connected=count;panel('desktopReady',target,count,attached.length)
   if(failure)toast(failure.message)
  }
  lastFailure=''
 }catch(e){
  if((target||game)&&state.id===target&&attempt===connecting&&!quitting){
   if(!state.compat && e.message.includes('连接失败')){
    record('自动切换至兼容模式')
    reconnect(true);return
   }
   if(game){setGame(null);toast('台球壁纸连接失败，已恢复原壁纸。');return}
   const reason=/[\u4e00-\u9fa5]/.test(e.message)?e.message:'壁纸加载失败，请检查本地文件或重新应用。'
   record(reason)
   restore();retryID=target;menu();show()
   if(lastFailure!==reason)toast(reason)
   lastFailure=reason;console.error(e)
  }
 }finally{
  busy=false
  if(pending){pending=false;setImmediate(refresh)}
 }
}
function rotate(){
 const delay=[0,300,900,1800,3600,7200,21600][state.interval]
 if(game||!delay||sleeping||state.paused||!growth.includes(state.id)||Date.now()-rotation<delay*1000)return
 const selected=home.filter(id=>state.rotationIDs?.includes(id))
 const favorites=home.filter(id=>state.favs.includes(id))
 const pool=selected.length>1?selected:favorites.length>1?favorites:home
 const choices=pool.filter(id=>id!==state.id)
 if(choices.length){switchTo(choices[Math.floor(Math.random()*choices.length)]);panel('setDesktopPause',false)}
}
async function addFile(){
 const videos=['mp4','webm','m4v','mov']
 const r=await dialog.showOpenDialog(ui,{properties:['openFile'],filters:[{name:'壁纸',extensions:['jpeg','jpg','png','gif','webp','bmp',...videos]}]})
 if(r.canceled||!r.filePaths.length)return
 const f=r.filePaths[0],video=videos.includes(path.extname(f).slice(1).toLowerCase())
 let thumb
 try{thumb=await nativeImage.createThumbnailFromPath(f,{width:720,height:450})}catch{}
 if(!thumb||thumb.isEmpty())thumb=nativeImage.createFromPath(f)
 if(thumb.isEmpty()&&!video)return toast('此图片无法解码，请换一个文件。')
 const old=state.files.find(i=>i.path===f)
 const entry={path:f,id:old?.id||'file-'+require('node:crypto').randomUUID(),name:path.parse(f).name,video,
  poster:thumb.isEmpty()?'mark.svg':thumb.resize({width:560}).toDataURL()}
 state.files=[entry,...state.files.filter(i=>i.id!==entry.id)]
 save();panel('imported',list(),entry.id)
}
async function exportFile(data){
 const r=await dialog.showSaveDialog(ui,{defaultPath:'汀屿.png',filters:[{name:'图片',extensions:['png']}]})
 if(!r.canceled&&r.filePath){await fs.promises.writeFile(r.filePath,Buffer.from(data,'base64'));toast('图片已保存')}
}
function event(e,cmd,value){
 if(e.senderFrame!==e.sender.mainFrame)return
 if(game&&walls.get(game.key)?.kind==='pool'&&e.sender===walls.get(game.key).win.webContents){
  if(cmd==='leaveGame')setGame(null)
  else if(cmd==='arcade'&&typeof value==='string'&&Buffer.byteLength(value)<=65536){state.arcade=value;save()}
  return
 }
 if(!ready||e.sender!==ui?.webContents)return
 if(cmd==='gameMode'){if(!!value!==!!game)openGame();return}
 if(cmd==='catalog'){home=value;return}
 if(cmd==='growthThemes'){growth=value;menu();return}
 if(cmd==='compat')return reconnect(!!value)
 if(cmd==='reconnect')return reconnect()
 if(cmd==='checkUpdate')return checkUpdate(true)
 if(cmd==='autoUpdates'){state.autoUpdates=!!value;save();return}
 if(cmd==='diagnose')return diagnose()
 if(cmd==='apply'){if(game)setGame(null);return switchTo(value)}
 if(cmd==='import')return addFile().catch(()=>toast('导入失败'))
 if(cmd==='export')return exportFile(value).catch(()=>toast('保存失败'))
 if(cmd==='remove'){
  state.files=state.files.filter(f=>f.id!==value);state.favs=state.favs.filter(id=>id!==value);delete state.options[value]
 }else if(cmd==='layoutEdits')state.margins=value.margins
 else if(['options','decorations','icons','dim','speed','auto','maximized','interval','rotationIDs','paused','multi','quality','limitBackground','fluid','eco','favs','appearance'].includes(cmd)){
  state[cmd]=value
  if(cmd==='multi'){unavailable.clear();confirmed=''}
  if(cmd==='icons')scanDue=0
  if(cmd==='interval')rotation=Date.now()
 }else return
 save()
 if(['options','paused'].includes(cmd))menu()
 refresh()
}
async function createPanel(){
 ui=new BrowserWindow({width:1120,height:800,minWidth:875,minHeight:656,show:false,icon,title:'汀屿',autoHideMenuBar:true,
   webPreferences:{preload:path.join(__dirname,'bridge.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 secure(ui)
 const window=ui
 window.on('focus',()=>setTimeout(()=>checkUpdate(),2000).unref())
 window.on('close',e=>{
  if(quitting)return
  e.preventDefault();window.hide()
  clearTimeout(panelTimer)
  panelTimer=setTimeout(()=>{
   if(ui!==window||window.isDestroyed()||window.isVisible())return
   ready=false;window.destroy()
  },2500)
 })
 window.on('closed',()=>{if(ui===window){ready=false;ui=null}})
 for(const ev of ['hide','show','minimize','restore'])window.on(ev,()=>{if(started)refresh()})
 ui.webContents.on('before-input-event',(e,key)=>{
  if(key.type==='keyDown'&&key.control&&key.key.toLowerCase()==='g'){e.preventDefault();openGame()}
 })
 ui.webContents.on('did-start-loading',()=>{ready=false})
 ui.webContents.on('did-finish-load',async()=>{
  ready=true;screens=displays()
  layouts=screens.map((d,i)=>layout(d,items,state,i))
  await panel('receive',{...state,gameMode:!!game,id:confirmed,previewID:state.id,partial:confirmed&&connected<(state.multi?screens.length:1)?connected:0,files:list(),layouts,screens:screens.length})
  if(ui!==window||window.isDestroyed())return
  show();started=true;refresh()
  if(process.argv.includes('--updated')&&process.platform==='win32'&&app.isPackaged){
   try{fs.writeFileSync(path.join(path.dirname(process.execPath),'Tingyu.ready'),require('./package.json').version,{flag:'wx'})}catch{}
  }
 })
 ui.webContents.on('render-process-gone',()=>{if(!quitting&&ui===window&&!window.isDestroyed())window.reload()})
 await ui.loadFile(asset('index.html'))
}
async function start(){
 const updateRoot=path.join(app.getPath('userData'),'updates')
 setTimeout(()=>require('./download.cjs').cleanUpdates(updateRoot,require('./package.json').version).catch(()=>{}),30000).unref()
 Menu.setApplicationMenu(null)
 session.defaultSession.setPermissionRequestHandler((_,__,callback)=>callback(false))
 session.defaultSession.setPermissionCheckHandler(()=>false)
 session.defaultSession.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_,callback)=>callback({cancel:true}))
 ipcMain.on('panel',event)
 tray=new Tray(icon);tray.setToolTip('汀屿');tray.on('click',show);menu()
 app.on('window-all-closed',()=>{})
 if(state.gameDisplay&&displays().some(d=>d.key===state.gameDisplay))game={key:state.gameDisplay}
 await createPanel()
 setInterval(()=>checkUpdate(),3600000).unref()
 for(const evt of ['display-added','display-removed','display-metrics-changed'])screen.on(evt,()=>{
  if(game&&!displays().some(d=>d.key===game.key))setGame(null)
  unavailable.clear();confirmed='';scanDue=0;refresh();panel('syncDisplayCount',screen.getAllDisplays().length)
 })
 for(const evt of ['lock-screen','suspend'])powerMonitor.on(evt,()=>{sleeping=true;refresh()})
 for(const evt of ['unlock-screen','resume'])powerMonitor.on(evt,()=>{sleeping=false;scanDue=0;refresh()})
 setInterval(()=>{rotate();refresh()},950)
}
app.setAppUserModelId('local.heihei.tingyu')
if(!app.requestSingleInstanceLock()||process.argv.includes('--quit'))app.quit()
else{
 app.on('second-instance',(_,args)=>args.includes('--quit')?app.quit():show())
 app.on('before-quit',()=>{quitting=true;desktop.stop();tray?.destroy();for(const k of walls.keys())dispose(k)})
 app.whenReady().then(start).catch(e=>{dialog.showErrorBox('汀屿启动失败',e.message);app.quit()})
}
