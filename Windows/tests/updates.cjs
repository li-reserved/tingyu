'use strict'
const assert=require('node:assert/strict')
const {update,checker,latest}=require('../updates.cjs')
const data={tag_name:'v4.10.0',draft:false,prerelease:false,assets:[{
 name:'Tingyu-4.10.0-Windows-x64-Setup.exe',size:100,state:'uploaded',browser_download_url:'https://example.org/file'
}]}
const expected='https://github.com/li-reserved/tingyu/releases/download/v4.10.0/'+data.assets[0].name
assert.equal(update(data,'4.9.0').url,expected)
assert.equal(update(data,'4.10.0'),null)
assert.equal(update(data,'5.0.0'),null)
for(const patch of [{tag_name:'v4.10.0/..'},{draft:true},{prerelease:true},{assets:[]}]){
 assert.throws(()=>update({...data,...patch},'4.9.0'))
}
async function test(){
 const state={autoUpdates:true},dialogs=[],opened=[]
 let calls=0,choice=2
 const check=checker({state,save(){},current:'4.9.0',window:()=>({isFocused:()=>true}),
  fetchRelease:async()=>{calls++;return data},shell:{openExternal:url=>opened.push(url)},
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
 if(process.argv.includes('--live'))console.log(update(await latest(),'0.0.0').url)
 console.log('PASS Windows release checks')
}
test().catch(e=>{console.error(e);process.exitCode=1})
