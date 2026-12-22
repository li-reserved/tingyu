#!/bin/bash
# Run on macOS in a staged build folder with a matching darwin-arm64 Electron.
set -eu
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:?Supply build folder}"
mkdir -p qa
if test -f qa/fail-secondary;then mv qa/fail-secondary last-failure;fi
cp -R stage/resources/app/. qa/
cp 32.png qa/tray.png
cp "$here/mock.cjs" qa/Desktop.exe
chmod +x qa/Desktop.exe
cat >>qa/shell.cjs <<'JS'
exports.stop=()=>{}
exports.tablePointer=async()=>exports.point||null
exports.mount=async(w,d,check)=>({status:exports.fail&&d.key==='second'?'order':'ok',mode:'raised'})
exports.scan=async()=>({shell:1,front:[0,0,0,0],items:[[50,80,140,180],[165,180,220,264]]})
JS
sed -i '' "s@const file=path.join(app.getPath('userData'),'preferences.json')@const file=path.join(__dirname,'temp-settings.json')@; s@Tingyu.ico@tray.png@g;s@app.setAppUserModelId('local.heihei.tingyu')@app.dock.hide()@;s@ui.show();ui.focus()@return@;s@row.win.showInactive()@void 0@;s@dialog.showErrorBox('汀屿启动失败',e.message)@console.error(e)@" qa/main.cjs
sed -i '' "s/screen.dipToScreenPoint({x:b.x,y:b.y})/{x:b.x,y:b.y}/" qa/layout.cjs
sed -i '' 's/screen.getDisplayNearestPoint(screen.getCursorScreenPoint())/screen.getPrimaryDisplay()/g' qa/main.cjs
cat >>qa/main.cjs <<'JS'
const assert=require('node:assert/strict')
const wait=n=>new Promise(r=>setTimeout(r,n))
const until=async(f)=>{for(let n=0;n<140;n++){if(f())return;await wait(100)}throw Error('timeout '+f)}
const originalDisplays=displays
displays=()=>{
 const d=originalDisplays()[0]
 return [d,{...d,key:'second',x:-960,y:0,width:960,height:540,bounds:{x:-960,y:0,width:960,height:540},scale:1}]
}
async function smoke(){
 await until(()=>started&&growth.length===25&&!busy&&walls.size>0)
 console.log('bridge',home.length,growth.length)
 const w=()=>[...walls.values()][0].win
 const execute=(s)=>ui.webContents.executeJavaScript(s)
 const read=(s)=>w().webContents.executeJavaScript(s)
 assert.equal(await read('config.id'),'forest')
 assert.ok(!state.favs.includes('island')&&!state.options.island&&state.game.level===3)
 console.log('Forest',await read('[!!draw,config.icons.length,document.hidden,wall.width,wall.height,tick]'))
 await execute("selection('sand');tuneValue('growth',1,true);apply();void 0")
 await until(()=>state.id==='sand'&&!busy)
 assert.equal(await read('config.id'),'sand')
 console.log('Coast',await read('[draw.gpu,window.glError,tick]'))
 await execute("pause();void 0")
 await until(()=>state.paused&&!busy)
 assert.equal(await read('config.paused'),true)
 const ordinary=ui
 await execute("$('gameSwitch').click();void 0")
 await until(()=>game?.row?.ready&&!busy)
 const play=s=>game.row.win.webContents.executeJavaScript(s)
 assert.ok(ordinary===ui&&game.row===walls.get(game.key)&&!game.row.win.isFocusable())
 assert.equal(await play("!!$('poolLive')&&!$('gameSwitch')"),true)
 assert.equal(await execute("!!$('poolLive')||!$('gameSwitch').checked"),false)
 await play("fitDesktop({left:0,top:.025,width:1,height:.94},[[.101,.17,0,2,.17,.26],...Array.from({length:6},(_,i)=>[.954,.11+i*.142,0,1,.067,.1])]);void 0")
 await wait(300)
 assert.ok(await play("(()=>{const r=$('poolLive').getBoundingClientRect(),a=$('gameRoom').getBoundingClientRect();return r.left>=a.left&&r.right<=a.right+1&&r.top>=a.top&&r.bottom<=a.bottom+1&&r.width>300})()"))
 const [x,y]=await play("(()=>{const b=$('poolLive').getBoundingClientRect();return [(b.x+b.width*.6)/innerWidth,(b.y+b.height/2)/innerHeight]})()")
 const screenGame=screens.find(d=>d.key===game.key)
 desktop.point=[Math.round(screenGame.width*x),Math.round(screenGame.height*y),0]
 await wait(100)
 desktop.point=[...desktop.point.slice(0,2),1]
 await wait(400)
 desktop.point=[...desktop.point.slice(0,2),0]
 await until(()=>state.arcade&&JSON.parse(state.arcade).practice?.shots===1)
 await play("document.querySelector('#gameModes [data-id=eight]').click();void 0")
 await until(()=>state.arcade&&JSON.parse(state.arcade).practice?.shots===1)
 assert.equal(await play("gameBook.selected"),"eight")
 ui.close()
 await until(()=>ui===null)
 assert.equal(await play("gameBook.selected"),"eight")
 await play("$('leaveGame').click();void 0").catch(()=>{})
 await until(()=>game===null&&!busy)
 assert.ok(state.paused&&state.id==='sand')
 assert.equal(await read('config.paused'),true)
 pause()
 await until(()=>!busy)
 openGame()
 await until(()=>game?.row?.ready&&!busy)
 assert.equal(await play("gameBook.selected"),"eight")
 show()
 await until(()=>ui&&ready&&!busy)
 assert.equal(await execute("$('gameSwitch').checked"),true)
 await execute("$('gameSwitch').click();void 0")
 await until(()=>game===null&&!busy)
 assert.equal(await read('config.paused'),false)
 console.log('game wallpaper, panel release, resume and switch off OK')
 await execute("jump(4);selection('ice');star();apply();void 0")
 await until(()=>state.id==='ice'&&!busy)
 assert.equal(await read('config.id'),'ice')
 assert.ok(state.favs.includes('ice'))
 await execute("jump(3);void 0")
 assert.ok(await execute("!!$('layoutStatus')&&!document.body.innerText.includes('Finder')"))
 assert.ok(await execute("document.body.innerText.includes('检查更新') && state.autoUpdates"))
 console.log('pause, game, favorites, extras, settings OK')
 const result=await execute(`(()=>{const live=[];for(const id of growthThemes){const c=surface(480,270);const draw=scene(c,id,480,270,[[.2,.22,.03,1,.05,.08]],{},{intro:true});draw(0);draw(1.2);draw(6);if(c.getContext('2d').getImageData(2,2,1,1).data[3]===255)live.push(id);if(draw.gpu)forgetGL(c)}return live})()`)
 console.log('themes:',result.length)
 assert.equal(result.length,25)
 assert.equal(await execute('state.id'),'ice')
 assert.ok(await execute("document.body.innerText.includes('兼容模式')"))
 assert.equal(walls.size,2)
 desktop.fail=true
 fs.writeFileSync(path.join(__dirname,'fail-secondary'),'1')
 await execute("jump(0);selection('field');apply();void 0")
 await until(()=>state.compat&&!busy&&confirmed==='field')
 console.log('auto fallback',diagnostics)
 assert.equal(connected,1)
 assert.equal(walls.size,1)
 fs.unlinkSync(path.join(__dirname,'fail-secondary'))
 await wait(700)
 assert.equal(await execute('state.id'),'field')
 assert.equal(await read('config.id'),'field')
 assert.equal(await execute('state.partial'),1)
 assert.ok(await execute("$('now').innerText.includes('1/2')"))
 reconnect(true)
 await until(()=>!busy&&connected===2&&confirmed==='field')
 assert.equal(await execute('state.partial'),0)
 console.log('two screens OK')
 desktop.fail=false
 reconnect(false)
 await until(()=>!busy&&confirmed==='field'&&!state.compat)
 console.log('reconnect OK')
 switchTo('forest')
 await until(()=>confirmed==='forest'&&!busy)
 const tc=await read('tick')
 ui.close()
 await until(()=>ui===null&&!busy)
 assert.equal(walls.size,2)
 assert.ok(await read('tick')>tc)
 assert.equal(await read('config.fluid'),false)
 show()
 await until(()=>ui&&ready&&!busy)
 assert.equal(await execute('state.id'),'forest')
 assert.equal(await execute('JSON.parse(state.arcade).practice.shots'),1)
 assert.equal(await execute('JSON.parse(state.arcade).selected'),'eight')
 assert.ok(await execute("state.limitBackground"))
 console.log('preview released and reopened OK')
 restore();assert.equal(walls.size,0)
 console.log('PASS');app.quit()
}
smoke().catch(e=>{console.error(e);app.exit(1)})
setTimeout(()=>app.exit(2),50000).unref()
JS
if test -f qa/temp-settings.json;then mv qa/temp-settings.json last-test.json;fi
printf '%s' '{"id":"island","favs":["island"],"options":{"island":{"level":3}},"game":{"level":3}}' >qa/temp-settings.json
./darwin-arm64/Electron.app/Contents/MacOS/Electron --user-data-dir="$PWD/test-data" "$PWD/qa" >smoke.log 2>&1

grep -x PASS smoke.log
