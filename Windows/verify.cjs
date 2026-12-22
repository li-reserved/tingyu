const assert=require('node:assert/strict')
const fs=require('node:fs'),p=require('node:path')
const {layout,obscured,describe}=require('./layout.cjs')
const screen={dipToScreenPoint:({x,y})=>({x:x*2,y:y*2})}
const d=describe(screen,{id:2,bounds:{x:-960,y:0,width:960,height:540},workArea:{x:-960,y:0,width:960,height:515},scaleFactor:2})
const state={icons:true,auto:true,maximized:true,margins:{2:[[.73,.65,.15,.14]]}}
const l=layout(d,[[-1000,500,-920,580],[100,0,200,100]],state,1)
assert.equal(l.zones.length,2)
assert.deepEqual(l.zones[0].slice(0,2),[.5,.5])
assert.equal(l.zones[1][3],3)
assert.equal(layout(d,[[-1000,500,-920,580]],{...state,icons:false},1).zones.length,1)
assert.equal(obscured(d,[-1920,0,0,1080],state),true)
assert.equal(obscured(d,[-1920,0,0,1030],state),true)
assert.equal(obscured(d,[0,0,1920,1080],state),false)
console.log('PASS: desktop rectangles, mixed DPI, manual areas and pause')
const [src,out]=process.argv.slice(2)
if(src&&out){
 let checked=0
 for(const f of fs.readdirSync(src,{recursive:true})){
  const original=p.join(src,f)
  if(!fs.statSync(original).isFile())continue
  assert.ok(fs.readFileSync(original).equals(fs.readFileSync(p.join(out,f))),f)
  checked++
 }
 console.log('PASS: '+checked+' files identical')
 for(const name of ['Tingyu.exe','resources/app/Desktop.exe']){
  const b=fs.readFileSync(p.join(out,name)),off=b.readUInt32LE(60)
  assert.equal(b.readUInt32LE(off),0x4550)
  assert.equal(b.readUInt16LE(off+4),0x8664)
 }
 console.log('PASS: x64 executable headers')
}
