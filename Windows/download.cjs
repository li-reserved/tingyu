'use strict'
const https=require('node:https')
const fs=require('node:fs')
const fsp=fs.promises
const path=require('node:path')
const crypto=require('node:crypto')
const {pipeline}=require('node:stream/promises')
const {Transform}=require('node:stream')

function trusted(url){
 return url.protocol==='https:'&&!url.port&&!url.username&&!url.password&&
  ['github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(url.hostname)
}
async function request(url,signal,redirects=0){
 if(!trusted(url)||redirects>4)throw Error('Unexpected redirect')
 const response=await new Promise((resolve,reject)=>{
  const req=https.get(url,{signal,headers:{'User-Agent':'Tingyu'}},resolve)
  req.on('error',reject)
  req.setTimeout(30000,()=>req.destroy(Error('Timeout')))
 })
 if([301,302,303,307,308].includes(response.statusCode)&&response.headers.location){
  response.destroy()
  return request(new URL(response.headers.location,url),signal,redirects+1)
 }
 if(response.statusCode!==200){response.destroy();throw Error('HTTP '+response.statusCode)}
 return response
}

async function verify(item,file,signal){
 const info=await fsp.lstat(file)
 if(!info.isFile()||info.size!==item.size)throw Error('Wrong size')
 const hash=crypto.createHash('sha256')
 for await(const part of fs.createReadStream(file,{signal}))hash.update(part)
 if(hash.digest('hex')!==item.sha256)throw Error('SHA-256 mismatch')
}

async function download(item,folder,signal,progress,open=request){
 signal.throwIfAborted()
 const dir=await fsp.mkdtemp(path.join(folder,'Tingyu-'+item.version+'-'))
 const file=path.join(dir,item.name),tmp=file+'.part'
 try{
  const incoming=await open(new URL(item.url),signal)
  let received=0
  const meter=new Transform({transform(block,_,done){
   received+=block.length
   if(received>item.size)return done(Error('Oversized download'))
   progress(received)
   done(null,block)
  }})
  await pipeline(incoming,meter,fs.createWriteStream(tmp,{flags:'wx'}),{signal})
  await verify(item,tmp,signal)
  // Preserve Windows' Internet Zone marker before exposing the installer.
  if(process.platform==='win32')await fsp.writeFile(tmp+':Zone.Identifier','[ZoneTransfer]\r\nZoneId=3\r\nHostUrl='+item.url+'\r\n')
  signal.throwIfAborted()
  await fsp.rename(tmp,file)
  return file
 }catch(err){
  await fsp.unlink(tmp).catch(()=>{})
  await fsp.rmdir(dir).catch(()=>{})
  throw err
 }
}

// Only a verified download gets the handoff marker. Let Windows open it.
async function handoff(item,file,shell){
 await verify(item,file)
 const marker=path.join(path.dirname(file),'Tingyu.update')
 await fsp.writeFile(marker,'[Update]\r\nVersion='+item.version+'\r\n',{flag:'wx'})
 try{
  if(await shell.openPath(file))throw Error('Launch failed')
 }catch(err){
  await fsp.unlink(marker).catch(()=>{})
  throw err
 }
}
// A running installer cannot delete itself. Clear completed packages on the
// next launch, only inside this app's private update cache.
async function cleanUpdates(root,installed){
 const entries=await fsp.readdir(root,{withFileTypes:true}).catch(()=>[])
 for(const entry of entries){
  const m=/^Tingyu-(\d+\.\d+\.\d+)-[a-zA-Z0-9]{6}$/.exec(entry.name)
  if(!m||!entry.isDirectory()||entry.isSymbolicLink())continue
  if(installed){
   const a=m[1].split('.').map(Number),b=installed.split('.').map(Number)
   const i=a.findIndex((v,k)=>v!==b[k])
   if(i>=0&&a[i]>b[i])continue
  }
  const dir=path.join(root,entry.name)
  const file=path.join(dir,'Tingyu-'+m[1]+'-Windows-x64-Setup.exe')
  const marker=path.join(dir,'Tingyu.update')
  if(fs.existsSync(marker))continue
  await fsp.unlink(file).catch(()=>{})
  await fsp.rmdir(dir).catch(()=>{})
 }
}
async function offer(item,parent){
 const {app,BrowserWindow,shell,dialog,ipcMain}=require('electron')
 const show=options=>parent&&!parent.isDestroyed()?dialog.showMessageBox(parent,options):dialog.showMessageBox(options)
 const opts={title:'汀屿',noLink:true,cancelId:1}
 for(;;){
  const control=new AbortController()
  const cancel=()=>control.abort()
  const popup=new BrowserWindow({title:'汀屿',parent:parent||undefined,modal:!!parent,
   show:false,width:390,height:212,useContentSize:true,resizable:false,minimizable:false,maximizable:false,
   autoHideMenuBar:true,webPreferences:{preload:path.join(__dirname,"progress.cjs"),sandbox:true,contextIsolation:true,nodeIntegration:false}})
  popup.webContents.setWindowOpenHandler(()=>({action:'deny'}))
  popup.webContents.on('will-navigate',e=>e.preventDefault())
  const onCancel=e=>{if(!popup.isDestroyed()&&e.sender===popup.webContents)cancel()}
  ipcMain.on('cancel-update',onCancel)
  popup.on('close',cancel)
  popup.on('closed',cancel)
  app.once('before-quit',cancel)
  let file
  try{
   await popup.loadFile(path.join(__dirname,'progress.html'),{query:{version:item.version}})
   popup.show()
   let lastTime=0
   const signal=AbortSignal.any([control.signal,AbortSignal.timeout(1800000)])
   const root=path.join(app.getPath('userData'),'updates')
   await fsp.mkdir(root,{recursive:true})
   file=await download(item,root,signal,n=>{
    if(popup.isDestroyed()||(Date.now()-lastTime<120&&n!==item.size))return
    lastTime=Date.now()
    popup.setProgressBar(n/item.size)
    popup.webContents.send('update-progress',n,item.size)
   })
  }catch{
   if(control.signal.aborted)return
  }finally{
   ipcMain.removeListener('cancel-update',onCancel)
   popup.removeListener('closed',cancel)
   app.removeListener('before-quit',cancel)
   if(!popup.isDestroyed())popup.destroy()
  }
  if(control.signal.aborted)return
  if(!file){
   const r=await show({...opts,type:'warning',message:'下载或校验失败',detail:'没有运行安装程序。请检查网络、可用空间和下载文件夹权限。',buttons:['重试','取消']})
   if(r.response!==0)return
   continue
  }
  try{await handoff(item,file,shell)}
  catch{dialog.showErrorBox('无法启动更新','安装包未通过检查或被系统阻止，原版本已保留。')}
  return
 }
}
module.exports={cleanUpdates,handoff,offer,download,verify,trusted}
