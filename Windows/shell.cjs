const {spawn}=require('node:child_process')
const {createInterface}=require('node:readline')
const path=require('node:path')
let worker
function request(line){
 if(!worker){
  const proc=spawn(path.join(__dirname,'Desktop.exe'),[String(process.pid)],{windowsHide:true,stdio:['pipe','pipe','ignore']})
  const queue=[]
  worker={proc,queue}
  function fail(){
   if(worker?.proc===proc)worker=null
   for(const done of queue.splice(0))done(null)
  }
  proc.on('error',fail);proc.on('exit',fail);proc.stdin.on('error',fail)
  createInterface({input:proc.stdout}).on('line',s=>{
   const done=queue.shift()
   try{done?.(JSON.parse(s))}catch{done?.(null)}
  })
 }
 const {proc,queue}=worker
 return new Promise(resolve=>{
  const timer=setTimeout(()=>{proc.kill();resolve(null)},8000)
  queue.push(result=>{clearTimeout(timer);resolve(result)})
  proc.stdin.write(line+'\n')
 })
}
exports.scan=icons=>request('scan '+Number(icons))
exports.mount=(win,d,check=false)=>{
 const handle=win.getNativeWindowHandle().readBigUInt64LE()
 return request([check?'check':'mount',handle,d.x,d.y,d.width,d.height].join(' '))
}
exports.lowerGame=win=>request('lowerGame '+win.getNativeWindowHandle().readBigUInt64LE())
exports.stop=()=>{worker?.proc.kill()}

// Compatibility mode never reparents a Chromium window. Each monitor gets
// a native surface and a bounded pipe. Coalesce frames if the pipe is busy.
exports.surface=(win,d,failed)=>{
 const wc=win.webContents
 const proc=spawn(path.join(__dirname,'Desktop.exe'),['--surface',d.x,d.y,d.width,d.height].map(String),
  {windowsHide:true,stdio:['pipe','pipe','ignore']})
 let stopped=false,started=false,writing=false,next,finish
 const ready=new Promise(resolve=>{finish=resolve})
 const timeout=setTimeout(()=>end('timeout'),9000)
 function close(){
  if(stopped)return
  stopped=true;clearTimeout(timeout);next=null
  wc.removeListener('paint',paint)
  if(proc.exitCode===null)proc.kill()
  if(!started)finish({status:'closed'})
 }
 function end(status){
  if(stopped)return
  const result={status,mode:'surface'}
  if(!started)finish(result)
  close()
  if(started)failed(result)
 }
 proc.on('error',()=>end('helper'));proc.stdin.on('error',()=>end('pipe'))
 proc.on('exit',()=>end('exit'))
 createInterface({input:proc.stdout}).on('line',line=>{
  if(stopped)return
  let result
  try{result=JSON.parse(line)}catch{return end('protocol')}
  if(result.status!=='ok')return end(result.status)
  clearTimeout(timeout);started=true;finish(result)
 })
 function paint(_,dirty,image){
  if(stopped||image.isEmpty())return
  if(writing){next=image;return}
  const scaleFactor=image.getScaleFactors()[0]||1
  const {width,height}=image.getSize(scaleFactor)
  const pixels=image.toBitmap({scaleFactor})
  if(!width||!height||width*height*4!==pixels.length)return end('bitmap')
  const header=Buffer.alloc(8)
  header.writeUInt32LE(width,0);header.writeUInt32LE(height,4)
  writing=true;proc.stdin.write(header)
  proc.stdin.write(pixels,()=>{
   writing=false
   if(next&&!stopped){const last=next;next=null;paint(null,null,last)}
  })
 }
 wc.on('paint',paint)
 wc.invalidate()
 return {close,ready}
}
