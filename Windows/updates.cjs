'use strict'
const crypto=require('node:crypto')
const updateKey='t09Sw91JEir1mraRbqcI047vxbwEbWrhQgg1bAcXJpc='
const https=require('node:https')
const releases='https://github.com/li-reserved/tingyu/releases'
const endpoint='https://api.github.com/repos/li-reserved/tingyu/releases/latest'
function numbers(version){
 if(typeof version!=='string'||!/^(?:0|[1-9]\d{0,5})(?:\.(?:0|[1-9]\d{0,5})){2}$/.test(version))throw Error('invalid version')
 return version.split('.').map(Number)
}
function update(data,current,key=updateKey){
 if(data.draft!==false||data.prerelease!==false||!data.tag_name?.startsWith('v'))throw Error('invalid release')
 const version=data.tag_name.slice(1),next=numbers(version),local=numbers(current)
 const i=next.findIndex((v,k)=>v!==local[k])
 if(i<0||next[i]<local[i])return null
 const name='Tingyu-'+version+'-Windows-x64-Setup.exe'
 const asset=data.assets.find(a=>a.name===name&&a.state==='uploaded')
 if(!asset||!Number.isSafeInteger(asset.size)||asset.size<1||asset.size>536870912||
  typeof asset.digest!=='string'||!/^sha256:[0-9a-f]{64}$/.test(asset.digest))throw Error('invalid installer metadata')
 const prefix='<!-- tingyu-ed25519:'+name+':'
 const line=data.body?.split(/\r?\n/).find(x=>x.startsWith(prefix))
 if(!line||!line.endsWith(' -->')||line.length!==prefix.length+92)throw Error('missing release signature')
 const sha256=asset.digest.slice(7)
 const message=Buffer.from(['tingyu-update-v1',name,asset.size,sha256].join('\n'))
 const pub=crypto.createPublicKey({format:'jwk',key:{kty:'OKP',crv:'Ed25519',x:Buffer.from(key,'base64').toString('base64url')}})
 if(!crypto.verify(null,message,pub,Buffer.from(line.slice(prefix.length,-4),'base64')))throw Error('invalid release signature')
 return {version,name,size:asset.size,sha256,url:releases+'/download/v'+version+'/'+name}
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
function checker({state,save,window,current,dialog,offer=require("./download.cjs").offer,fetchRelease=latest,key=updateKey}){
 let busy=false,manual=false,retryAfter=0
 return async function check(requested=false){
  const active=()=>window()?.isFocused()&&state.autoUpdates
  if(busy){manual=manual||requested;return}
  const elapsed=Date.now()-(state.lastUpdateCheck||0)
  if(!requested&&(!active()||Date.now()<retryAfter||(elapsed>=0&&elapsed<86400000)))return
  busy=true;manual=requested
  try{
   let item,failed=false
   try{item=update(await fetchRelease(),current,key)}
   catch{failed=true;retryAfter=Date.now()+3600000}
   if(!manual&&!active())return
   if(!failed){state.lastUpdateCheck=Date.now();save()}
   if(!manual&&(!item||item.version===state.skippedUpdate))return
   const options={title:'汀屿',type:'info',noLink:true,defaultId:0,cancelId:1}
   if(failed)Object.assign(options,{message:'暂时无法检查更新',detail:'请检查网络连接，稍后重试。',buttons:['重新检查','取消']})
   else if(!item)Object.assign(options,{message:'汀屿 '+current+' 已是最新版本',buttons:['好'],cancelId:0})
   else Object.assign(options,{message:'发现新版汀屿 '+item.version,detail:'当前版本 '+current+'。将下载 '+(item.size/1e6).toFixed(1)+' MB ，校验通过后将自动安装并重启汀屿。',buttons:['下载并安装','稍后提醒','跳过此版本']})
   const parent=window()
   const {response}=await (parent?dialog.showMessageBox(parent,options):dialog.showMessageBox(options))
   if(response===2&&item){state.skippedUpdate=item.version;save()}
   if(response===0&&item)await offer(item,window())
   if(response===0&&failed)setImmediate(()=>check(true))
  }catch{if(manual)dialog.showErrorBox('汀屿','无法下载更新，请稍后再试。')}
  finally{busy=false}
 }
}
module.exports={updateKey,checker,update,latest}
