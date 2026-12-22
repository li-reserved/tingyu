#!/usr/bin/env node
if(process.argv[2]==='--surface'){
 if(process.argv[3]==='-960'&&require('fs').existsSync(__dirname+'/fail-secondary')){
  console.log(JSON.stringify({mode:'raised',status:'bounds'}));process.stdin.resume();return
 }
 let buf=Buffer.alloc(0),frames=0
 process.stdin.on('data',data=>{
  buf=Buffer.concat([buf,data])
  while(buf.length>=8){
   const w=buf.readUInt32LE(0),h=buf.readUInt32LE(4),size=w*h*4+8
   if(buf.length<size)return
   require('assert')(w>1&&h>1&&size<70000000)
   if(++frames===2||frames===4)require('fs').appendFileSync(__dirname+'/frames.txt',w+'x'+h+' '+frames+'\n')
   if(frames===1)console.log(JSON.stringify({mode:'raised',status:'ok'}))
   buf=buf.subarray(size)
  }
 })
}
