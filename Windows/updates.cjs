'use strict'
const https=require('node:https')
const releases='https://github.com/li-reserved/tingyu/releases'
const endpoint='https://api.github.com/repos/li-reserved/tingyu/releases/latest'
function numbers(version){
 if(typeof version!=='string'||!/^(?:0|[1-9]\d{0,5})(?:\.(?:0|[1-9]\d{0,5})){2}$/.test(version))throw Error('invalid version')
 return version.split('.').map(Number)
}
function update(data,current){
 if(data.draft!==false||data.prerelease!==false||!data.tag_name?.startsWith('v'))throw Error('invalid release')
 const version=data.tag_name.slice(1),next=numbers(version),local=numbers(current)
 const i=next.findIndex((v,k)=>v!==local[k])
 if(i<0||next[i]<local[i])return null
 const name='Tingyu-'+version+'-Windows-x64-Setup.exe'
 if(!data.assets.some(a=>a.name===name&&a.state==='uploaded'&&a.size>0))throw Error('missing installer')
 return {version,url:releases+'/download/v'+version+'/'+name}
}
function latest(){
 return new Promise((resolve,reject)=>{
  const req=https.get(endpoint,{headers:{'User-Agent':'Tingyu',Accept:'application/vnd.github+json'},signal:AbortSignal.timeout(12000)},res=>{
   if(res.statusCode!==200){res.resume();reject(Error('release unavailable'));return}
   let length=0
   const chunks=[]
   res.on('error',reject)
   res.on('data',b=>{
    length+=b.length
    if(length>1048576)res.destroy(Error('response too large'))
    else chunks.push(b)
   })
   res.on('end',()=>{
    try{resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))}catch(err){reject(err)}
   })
  })
  req.on('error',reject)
 })
}
function checker({state,save,window,current,dialog,shell,fetchRelease=latest}){
 let busy=false,manual=false,retryAfter=0
 return async function check(requested=false){
  const active=()=>window()?.isFocused()&&state.autoUpdates
  if(busy){manual=manual||requested;return}
  const elapsed=Date.now()-(state.lastUpdateCheck||0)
  if(!requested&&(!active()||Date.now()<retryAfter||(elapsed>=0&&elapsed<86400000)))return
  busy=true;manual=requested
  try{
   let item,failed=false
   try{item=update(await fetchRelease(),current)}
   catch{failed=true;retryAfter=Date.now()+3600000}
   if(!manual&&!active())return
   if(!failed){state.lastUpdateCheck=Date.now();save()}
   if(!manual&&(!item||item.version===state.skippedUpdate))return
   const options={title:'汀屿',type:'info',noLink:true,defaultId:0,cancelId:1}
   if(failed)Object.assign(options,{message:'暂时无法检查更新',detail:'请稍后重试，或前往 GitHub 查看最新版本。',buttons:['查看发布页','取消']})
   else if(!item)Object.assign(options,{message:'汀屿 '+current+' 已是最新版本',buttons:['好'],cancelId:0})
   else Object.assign(options,{message:'发现新版汀屿 '+item.version,detail:'当前版本 '+current+'。浏览器将从 GitHub 下载 Windows 安装包。下载完成后，运行安装程序即可更新。',buttons:['下载新版','稍后提醒','跳过此版本']})
   const parent=window()
   const {response}=await (parent?dialog.showMessageBox(parent,options):dialog.showMessageBox(options))
   if(response===2&&item){state.skippedUpdate=item.version;save()}
   if(response===0&&(failed||item))await shell.openExternal(item?.url||releases+'/latest')
  }catch{if(manual)dialog.showErrorBox('汀屿','无法打开更新页面，请稍后再试。')}
  finally{busy=false}
 }
}
module.exports={checker,update,latest}
