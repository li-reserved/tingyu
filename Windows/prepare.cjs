const fs=require('node:fs'),p=require('node:path')
const work=process.argv[2]
const tools=require('node:module').createRequire(p.join(work,'package.json'))
const resedit=tools('resedit'),pngToIco=tools('png-to-ico').default
const dest=p.join(work,'stage'),app=p.join(dest,'resources/app')
const root=p.resolve(__dirname,'..')
function edit(file,convert){
 const path=p.join(app,'Web',file)
 fs.writeFileSync(path,convert(fs.readFileSync(path,'utf8')))
}
async function build(){
 fs.mkdirSync(app,{recursive:true})
 fs.cpSync(p.join(work,'win32-x64'),dest,{recursive:true,filter:file=>!file.endsWith('default_app.asar')})
 fs.cpSync(p.join(root,'Source/Web'),p.join(app,'Web'),{recursive:true,filter:file=>!file.endsWith('.DS_Store')})
 for(const name of ['package.json','updates.cjs','download.cjs','progress.html','progress.cjs','bridge.cjs','layout.cjs','shell.cjs','main.cjs','media.js'])
  fs.copyFileSync(p.join(__dirname,name),p.join(app,name))
 fs.copyFileSync(p.join(work,'Desktop.exe'),p.join(app,'Desktop.exe'))
 fs.copyFileSync(p.join(__dirname,'Readme.txt'),p.join(dest,'使用说明.txt'))
 fs.copyFileSync(p.join(root,'Source/Web/open/LICENSE'),p.join(dest,'COPYING.txt'))
 fs.copyFileSync(p.join(work,'mingw/LICENSE.TXT'),p.join(dest,'LLVM-LICENSE.txt'))
 fs.copyFileSync(p.join(work,'source.zip'),p.join(dest,'Tingyu-source.zip'))
 edit('wall.html',s=>s.replace('</style>',"body::after{content:'';position:fixed;inset:0;z-index:10;pointer-events:none;background:black;opacity:var(--shade,0)}</style>").replace('<canvas id="wall">','<script src="../media.js"></script><canvas id="wall">'))
 edit('app.css',s=>s.replaceAll("-apple-system,BlinkMacSystemFont,'PingFang SC'","'Segoe UI','Microsoft YaHei UI'")+
  '\n#drag{display:none}body{padding-top:16px}#zoomPreview{top:12px;right:15px}#pinned{padding-top:31px}.expanded #pinned{padding-top:12px}#nav{gap:18px}#toolbar{gap:6px}#hero{margin-top:0}.actions .tool{font-size:11.5px}\n')
 edit('ui.js',s=>s
  .replace('a.id===s.id)?s.id','a.id===s.previewID)?s.previewID')
  .replace("state.paused=false;applied(id);send('apply',id)","state.paused=false;toast('正在连接桌面…');send('apply',id)")
  .replace("if(!id)state.paused=false;nav();if(!playing)", "if(!id)state.paused=false;nav();if(playing)gameActions();else")
  .replace("state.id=id;if(!id)","state.id=id;if(id&&$('toast').innerText==='正在连接桌面…')$('toast').style.display='none';if(!id)")
  .replace("desktopSettings(toggle)+",`'<div class="group">'+toggle('limitBackground','后台限制帧率','关闭或最小化设置窗口后，标准模式最高 30 帧，兼容模式最高 18 帧。')+toggle('compat','兼容模式','桌面看不到动态壁纸时开启。改用 Windows 原生窗口，最高 24 帧。')+'<div class="row"><button class="tool" onclick="send(\\'reconnect\\')">重新连接桌面</button><button class="tool" onclick="send(\\'diagnose\\')">桌面连接诊断</button></div></div>'+desktopSettings(toggle)+`)
  .replace("(state.multi?state.screens:1)", "(current&&state.partial?state.partial+'/'+state.screens:(state.multi?state.screens:1))")
  .replace("'已应用到桌面'", "(state.partial?'部分显示器已连接':'已连接桌面')")
  .replace('function receive(s){','function desktopReady(id,n,total){state.partial=n<total?n:0;applied(id)}\nfunction connectionMode(enabled){state.compat=enabled;if(tab===3)settings()}\nfunction receive(s){')
  .replace('支持图片、GIF、MP4、MOV 和可信的离线 HTML。','支持图片、GIF、MP4 和 WebM 等本地媒体。')
  .replace('从菜单栏','从右下角托盘').replace('HTML 可访问所选文件夹内的资源，请使用独立文件夹，仅打开可信内容。','支持的编码取决于内置播放器。').replace('汀屿 4.9.2　·　macOS 版','汀屿 4.9.2　·　Windows 版')+
  '\nfunction syncDisplayCount(n){state.screens=n;nav()}\n')
 edit('layout.js',s=>s.replace("toggle('icons','适配文件和文件夹','读取 Finder 图标坐标和类型。自动排列时缺失的位置按网格估算，不读取文件名或内容。')+toggle('widgets','适配桌面小组件','按组件的实际边界生成云团、沙洲或林间空地。相邻的区域会自然连接。')","toggle('icons','适配桌面图标','读取资源管理器的图标范围，预览统一用文件夹表示。桌面小组件可在校准布局中手动框选。')")
  .replace(/count.textContent='共 '.*$/m,"count.textContent='检测到 '+zones.filter(z=>z[3]<2).length+' 个桌面图标，另有 '+zones.filter(z=>z[3]===3).length+' 个手动区域。'")
  .replace('绿色为小组件，蓝色为图标。可拖动蓝色虚线框校准估算位置。','蓝色为桌面图标。可为桌面小组件或未识别的图标添加区域。'))
 const ico=await pngToIco([16,24,32,48,64,128,256].map(n=>p.join(work,n+'.png')))
 fs.writeFileSync(p.join(app,'Tingyu.ico'),ico)
 const exe=resedit.NtExecutable.from(fs.readFileSync(p.join(dest,'electron.exe')),{ignoreCert:true})
 const res=resedit.NtExecutableResource.from(exe)
 const icons=resedit.Data.IconFile.from(ico).icons.map(x=>x.data)
 const group=resedit.Resource.IconGroupEntry.fromEntries(res.entries)[0]
 resedit.Resource.IconGroupEntry.replaceIconsForResource(res.entries,group.id,group.lang,icons)
 const vi=resedit.Resource.VersionInfo.fromEntries(res.entries)[0]
 const lang=vi.getAllLanguagesForStringValues()[0]
 vi.setFileVersion(4,9,2,0,lang.lang);vi.setProductVersion(4,9,2,0,lang.lang)
 vi.setStringValues(lang,{ProductName:'汀屿',FileDescription:'汀屿 · 本地动态壁纸',OriginalFilename:'Tingyu.exe',InternalName:'Tingyu',CompanyName:'Tingyu',LegalCopyright:'Tingyu • GPLv3'})
 vi.outputToResourceEntries(res.entries);res.outputResource(exe)
 fs.writeFileSync(p.join(dest,'Tingyu.exe'),Buffer.from(exe.generate()))
 fs.unlinkSync(p.join(dest,'electron.exe'))
 const all=fs.readdirSync(dest,{recursive:true}).sort((a,b)=>b.length-a.length)
 fs.writeFileSync(p.join(work,'remove.nsh'),'\ufeff'+all.map(name=>(fs.statSync(p.join(dest,name)).isDirectory()?'RMDir':'Delete')+' "$INSTDIR\\'+name.replaceAll('/','\\')+'"').join('\r\n'))
 console.log('Windows files:',all.length)
}
build().catch(e=>{console.error(e);process.exitCode=1})
