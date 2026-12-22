'use strict'
const assert=require('node:assert/strict')
const {update,checker,latest}=require('../updates.cjs')
const {download,verify,trusted,handoff,cleanUpdates}=require('../download.cjs')
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os')
const {Readable}=require('node:stream')
const bytes=Buffer.alloc(100,1)
const digest='sha256:'+require('node:crypto').createHash('sha256').update(bytes).digest('hex')
const data={tag_name:'v4.10.0',draft:false,prerelease:false,assets:[{
 name:'Tingyu-4.10.0-Windows-x64-Setup.exe',size:100,digest,state:'uploaded',browser_download_url:'https://example.org/file'
}]}
const crypto=require('node:crypto')
const {privateKey,publicKey}=crypto.generateKeyPairSync('ed25519')
const key=publicKey.export({format:'jwk'}).x
const message=Buffer.from(['tingyu-update-v1',data.assets[0].name,100,digest.slice(7)].join('\n'))
data.body='<!-- tingyu-ed25519:'+data.assets[0].name+':'+crypto.sign(null,message,privateKey).toString('base64')+' -->'
const expected='https://github.com/li-reserved/tingyu/releases/download/v4.10.0/'+data.assets[0].name
assert.equal(update(data,'4.9.0',key).url,expected)
assert.equal(update(data,'4.10.0'),null)
assert.equal(update(data,'5.0.0'),null)
assert.throws(()=>update(data,'4.9.0'))
for(const patch of [{body:null},{assets:[{...data.assets[0],size:101}]},{tag_name:'v4.10.0/..'},{draft:true},{prerelease:true},{assets:[]}]){
 assert.throws(()=>update({...data,...patch},'4.9.0',key))
}
async function test(){
 const state={autoUpdates:true},dialogs=[],opened=[]
 let calls=0,choice=2
 const check=checker({key,state,save(){},current:'4.9.0',window:()=>({isFocused:()=>true}),
  fetchRelease:async()=>{calls++;return data},offer:async item=>opened.push(item.url),
  dialog:{showMessageBox:async(_,opts)=>{dialogs.push(opts);return {response:choice}}}})
 await Promise.all([check(),check()])
 assert.equal(state.skippedUpdate,'4.10.0')
 await check()
 assert.equal(calls,1)
 state.lastUpdateCheck=0;await check()
 assert.equal(dialogs.length,1)
 choice=0;state.autoUpdates=false;state.lastUpdateCheck=0
 await check();assert.equal(calls,2)
 await check(true);assert.deepEqual(opened,[expected])
 assert.equal(trusted(new URL('https://github.com.example.org')),false)
 assert.equal(trusted(new URL('http://github.com')),false)
 const item=update(data,'4.9.0',key)
 const folder=await fs.mkdtemp(path.join(os.tmpdir(),'tingyu-download-'))
 try{
  const good=async()=>Readable.from([bytes])
  const abort=new AbortController()
  await assert.rejects(download(item,folder,abort.signal,()=>abort.abort(),good))
  for(const bad of [Buffer.alloc(101),Buffer.alloc(10),Buffer.alloc(100)]){
   await assert.rejects(download(item,folder,new AbortController().signal,()=>{},async()=>Readable.from([bad])))
  }
  assert.deepEqual(await fs.readdir(folder),[])
  const saved=await download(item,folder,new AbortController().signal,()=>{},good)
  await verify(item,saved)
  let openedFile
  const marker=path.join(path.dirname(saved),'Tingyu.update')
  await handoff(item,saved,{openPath:async file=>{openedFile=file;return ''}})
  assert.equal(openedFile,saved)
  assert.match(await fs.readFile(marker,'utf8'),/Version=4\.10\.0/)
  await cleanUpdates(folder)
  await fs.unlink(marker)
  await fs.writeFile(saved,Buffer.alloc(100))
  await assert.rejects(verify(item,saved))
  await assert.rejects(handoff(item,saved,{openPath:async()=>assert.fail()}))
  await cleanUpdates(folder)
  assert.deepEqual(await fs.readdir(folder),[])
  console.log('PASS Windows cancel, size limits, SHA-256, cleanup and tamper detection')
  if(process.argv.includes('--live')){
   const live=update(await latest(),'0.0.0')
   console.log(live.url)
   if(process.argv.includes('--download')){
    let n=0
    const file=await download(live,folder,new AbortController().signal,x=>n=x)
    assert.equal(n,live.size)
    await verify(live,file)
    console.log('PASS live Windows download',n)
   }
  }
 }finally{await fs.rm(folder,{recursive:true,force:true})}
 console.log('PASS Windows release checks')
}
test().catch(e=>{console.error(e);process.exitCode=1})
