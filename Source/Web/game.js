// Game registrations own their view and return a teardown function.
// Each entry has an independent saved position.
const gameLibrary=[
 {id:'practice',title:'单人练习',mount:root=>mountPool(root,false)},
 {id:'eight',title:'双人八球',mount:root=>mountPool(root,true)}
]
let gameDispose,gameBook,oldScroll=0
function storeGames(){
 state.arcade=JSON.stringify(gameBook)
 send('arcade',state.arcade)
}
function switchGame(entry){
 gameDispose?.()
 gameBook.selected=entry.id
 for(const button of document.querySelectorAll('#gameModes button'))
  button.setAttribute('aria-pressed',button.dataset.id===entry.id)
 gameDispose=entry.mount($('gameView'))
 storeGames()
}
function toggleGame(enabled){
 if(enabled===playing||document.querySelector('dialog[open]'))return
 if(expanded)expandPreview()
 if(!enabled){
  gameDispose?.();gameDispose=null
  $('gameRoom')?.remove()
  playing=false;render();$('area').scrollTop=oldScroll
  return
 }
 try{gameBook=JSON.parse(state.arcade)}catch{gameBook=null}
 if(!gameBook||gameBook.format!==1)gameBook={format:1,sound:false}
 oldScroll=$('area').scrollTop
 endPreview()
 playing=true;nav()
 $('pinned').replaceChildren()
 document.querySelector('.library').insertAdjacentHTML('beforeend',
  '<section id="gameRoom"><div id="gameModes" role="group" aria-label="选择游戏"></div><div id="gameView"></div></section>')
 for(const entry of gameLibrary){
  const button=document.createElement('button')
  button.dataset.id=entry.id
  button.textContent=entry.title
  button.onclick=()=>{if(gameBook.selected!==entry.id)switchGame(entry)}
  $('gameModes').appendChild(button)
 }
 switchGame(gameLibrary.find(e=>e.id===gameBook.selected)||gameLibrary[0])
}

function mountPool(root,duel){
 const P=Billiards,slot=gameBook.selected
 let game=P.restore(gameBook[slot],duel)
 const eventGroup=new AbortController()
 const listen=(el,name,fn)=>el.addEventListener(name,fn,{signal:eventGroup.signal,capture:name==='keydown'})
 const symbols={
  sound:'M3 9h4l5-4v14l-5-4H3ZM16 8q4 4 0 8M19 5q7 7 0 14',
  mute:'M3 9h4l5-4v14l-5-4H3ZM16 9l6 6m0-6-6 6',
  cue:'M4 20 18 4l2 2L4 20Z M3 4h1m-1 0a2 2 0 1 0 .1 0',
  reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  rules:'M12 2a10 10 0 1 0 .01 0M9.3 9a2.8 2.8 0 1 1 4.8 2c-1.4 1.1-2.1 1.3-2.1 3M12 17v.2'
 }
 const symbol=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+symbols[k]+'"/></svg>'
 root.innerHTML='<div class="clubBar"><h1><i>8</i>台球</h1><div class="clubTools">'+
  '<button id="soundBtn"></button><button id="rulesBtn">'+symbol('rules')+'玩法</button><button id="rackBtn">'+symbol('reset')+'重开</button></div></div>'+
  '<div id="playMat"><div id="tableFrame"><canvas id="poolBoard"></canvas><canvas id="poolLive" tabindex="0" aria-label="台球桌，移动鼠标瞄准，拖动蓄力，松开出杆。也可以用左右键和空格。"></canvas></div></div>'+
  '<div class="clubFoot"><div id="poolStats"></div><div id="poolHint" aria-live="polite"></div>'+
  '<div id="powerBox"><span>力度</span><div><i></i></div><output>0%</output></div></div>'+
  '<dialog id="poolDialog"></dialog>'
 const canvas=$('poolLive'),mat=$('playMat'),frameBox=$('tableFrame'),artist=poolArtist($('poolBoard'),canvas),dialog=$('poolDialog')
 let theta=0,power=0,drag=null,space=null,hand=null,drops=[],strike=null,raf=0,last=0,acc=0,audio,lastHit=0
 const cueBall=()=>game.balls.find(b=>!b.n)
 const moving=()=>game.shot||strike
 function save(){
  if(!game.shot)gameBook[slot]=P.snapshot(game)
  storeGames()
 }
 function soundIcon(){
  const btn=$('soundBtn')
  btn.innerHTML=symbol(gameBook.sound?'sound':'mute')
  btn.title=gameBook.sound?'关闭音效':'开启音效';btn.setAttribute('aria-label',btn.title)
  btn.setAttribute('aria-pressed',!!gameBook.sound)
 }
 function prime(){
  if(gameBook.sound&&window.AudioContext)try{
   audio??=new AudioContext()
   if(audio.state==='suspended')audio.resume().catch(()=>{})
  }catch{}
 }
 function impact(kind,speed,b,hole){
  if(kind==='pocket'&&hole)drops.push({b,x:hole[0],y:hole[1],age:0})
  if(!gameBook.sound||!audio)return
  const t=audio.currentTime
  if(kind==='ball'&&t-lastHit<.025)return
  lastHit=t
  const hz={ball:1220,rail:255,pocket:150,cue:470}[kind],duration=kind==='pocket'?.145:.047
  const tone=audio.createOscillator(),gain=audio.createGain()
  tone.type='triangle';tone.frequency.setValueAtTime(hz,t)
  tone.frequency.exponentialRampToValueAtTime(hz*.29,t+duration)
  gain.gain.setValueAtTime(Math.min(.16,speed*.00026),t);gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  tone.connect(gain);gain.connect(audio.destination);tone.start(t);tone.stop(t+duration+.01)
 }
 function playerText(i){
  const k=game.groups[i]
  if(!k)return '未分组'
  const left=game.balls.filter(b=>P.group(b.n)===k).length
  return left?(k===1?'全色':'花色')+' '+left:'黑 8'
 }
 function hud(){
  const g=game,turn=g.turn
  $('poolStats').innerHTML=duel?[0,1].map(i=>'<div class="player '+(i===turn?'turn':'')+'"><b>玩家 '+(i+1)+'</b><span>'+playerText(i)+'</span></div>').join(''):
   '<span>进球 <b>'+(15-g.balls.filter(b=>b.n).length)+'</b> / 15</span><span>杆数 <b>'+g.shots+'</b></span>'
  const hint=$('poolHint')
  hint.textContent=g.winner!==null?(duel?'玩家 '+(g.winner+1)+' 获胜':'清台成功'):moving()?'球在滚动…':
   g.hand?(g.reason?g.reason+' · ':'')+(duel?'玩家 '+(turn+1)+' ':'')+'点击空位放置白球':
   drag||space!==null?'松开出杆 · Esc 取消':(g.reason?g.reason+' · ':'')+(duel?'玩家 '+(turn+1)+' 击球':'移动瞄准 · 按住拖动蓄力 · 松开出杆')
 }
 function draw(kick=0){
  artist.draw(game,theta,power,hand,drops,kick)
  const v=Math.round(power*100)
  $('powerBox').querySelector('i').style.width=v+'%'
  $('powerBox').querySelector('output').textContent=v+'%'
 }
 function resize(){
  const w=Math.max(1,Math.min(mat.clientWidth,mat.clientHeight*1120/620))
  frameBox.style.width=w+'px'
  artist.resize();draw()
 }
 function schedule(){if(!raf&&!document.hidden&&!dialog.open)raf=requestAnimationFrame(loop)}
 function loop(now){
  raf=0
  const dt=last?Math.min(.08,(now-last)/1000):0;last=now
  if(space!==null)power=Math.max(0,Math.min(1,(now-space)/1050))
  if(strike){
   const q=Math.max(0,(now-strike.time)/95)
   if(q<1){draw((power+.065)*q*q);schedule();return}
   P.shoot(game,theta,power);impact('cue',power*1000)
   strike=null;power=0;acc=0;hud()
  }
  if(game.shot){
   acc+=dt
   while(game.shot&&acc>=P.step){P.advance(game,impact);acc-=P.step}
   if(!game.shot){save();hud()}
  }
  drops=drops.filter(d=>(d.age+=dt)<.19)
  draw()
  if(space!==null&&power<1||game.shot||drops.length)schedule()
  else {last=0;if(game.winner!==null)showDialog('win')}
 }
 function release(){
  drag=null;space=null
  if(power>=.014)strike={time:performance.now()}
  else power=0
  hud();draw();schedule()
 }
 function cancel(){
  if(!drag&&space===null)return
  drag=null;space=null;power=0;hud();draw()
 }
 function point(e){
  const b=canvas.getBoundingClientRect()
  return {x:(e.clientX-b.left)*1120/b.width-60,y:(e.clientY-b.top)*620/b.height-60}
 }
 function aimAt(p){
  const b=cueBall()
  if(!b||Math.hypot(p.y-b.y,p.x-b.x)<4)return
  theta=Math.atan2(p.y-b.y,p.x-b.x)
 }
 function pull(p){
  const dx=drag.x-p.x,dy=drag.y-p.y,d=Math.hypot(dx,dy)
  if(drag.fromWhite&&d>2)theta=Math.atan2(dy,dx)
  power=Math.min(1,d/160)
 }
 const canPlay=()=>!moving()&&!dialog.open&&game.winner===null
 listen(canvas,'contextmenu',e=>{e.preventDefault();cancel()})
 listen(canvas,'pointerdown',e=>{
  if(!canPlay()||space!==null||drag||e.button!==0)return
  e.preventDefault();canvas.focus({preventScroll:true});prime()
  const p=point(e)
  if(game.hand){
   if(P.place(game,p.x,p.y)){hand=null;save();hud();draw()}
   return
  }
  const c=cueBall(),fromWhite=Math.hypot(c.x-p.x,c.y-p.y)<P.R*1.45
  if(!fromWhite)aimAt(p)
  drag={...p,id:e.pointerId,fromWhite}
  canvas.setPointerCapture(e.pointerId)
  hud();draw()
 })
 listen(canvas,'pointermove',e=>{
  if(!canPlay()||space!==null)return
  const p=point(e)
  if(game.hand)hand=p
  else if(drag){if(e.pointerId!==drag.id)return;pull(p)}
  else aimAt(p)
  draw()
 })
 listen(canvas,'pointerleave',()=>{if(game.hand){hand=null;draw()}})
 listen(canvas,'pointerup',e=>{
  if(drag?.id===e.pointerId){pull(point(e));release()}
 })
 for(const k of ['pointercancel','lostpointercapture'])listen(canvas,k,cancel)
 listen(window,'blur',cancel)
 listen(document,'visibilitychange',()=>{
  cancel();last=0
  if(document.hidden){cancelAnimationFrame(raf);raf=0;if(moving()){finishShot();hud();draw()}}
  else if(game.winner!==null&&!dialog.open)showDialog('win')
  else if(moving()||drops.length)schedule()
 })
 listen(window,'keydown',e=>{
  if(dialog.open||e.ctrlKey||e.metaKey||e.altKey)return
  if(e.key==='Escape'&&(drag||space!==null)){cancel();e.preventDefault();e.stopImmediatePropagation();return}
  if(!canPlay()||game.hand||drag)return
  if(e.code==='Space'&&e.target.closest?.('button:focus-visible'))return
  if(e.code==='Space'){
   e.preventDefault()
   if(!e.repeat&&space===null){prime();space=performance.now();hud();schedule()}
  }
  if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&space===null){
   e.preventDefault();theta+=(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?.001:.009);draw()
  }
 })
 listen(document,'keyup',e=>{if(e.code==='Space'&&space!==null){e.preventDefault();power=Math.min(1,(performance.now()-space)/1050);release()}})
 function reset(){
  game=P.rack(duel);strike=null;power=theta=acc=last=0;hand=null;drops=[]
  save();hud();draw()
 }
 function showDialog(kind){
  if(dialog.open)return
  cancel();cancelAnimationFrame(raf);raf=0;last=0
  const rules=kind==='rules',won=kind==='win'
  let title=rules?(duel?'双人八球':'单人练习'):won?(duel?'玩家 '+(game.winner+1)+' 获胜':'清台成功'):'重新开局？'
  let copy=rules?'<p>移动鼠标瞄准，在目标方向按住并拖动，拉得越远力度越大，松开出杆。也可以直接从白球反向拉杆。白线标示碰撞位置，金线预估目标球走向。</p><p>用 ← → 微调，按住 Shift 可更精细。按住空格蓄力，松开击球。蓄力时按 Esc 取消。</p>'+
   (duel?'<p>两人轮流操作。首次有效进球分全色（1–7）与花色（9–15），进己方球可连杆。打完本组后再单独打进黑 8 获胜，提前进黑 8 或进黑 8 时犯规判负。</p><p>白球落袋、先碰错球、未碰球，或碰球后既未进球也未碰库均为犯规。对手可点击空位放白球。</p>':
    '<p>用尽量少的杆数打进全部 15 颗球，顺序不限。白球落袋后点击空位重新放球。</p>'):
    '<p>'+(won?(game.reason?game.reason+' · ':'')+'本局共 '+game.shots+' 杆。':'当前球局会被替换，另一种玩法的进度不变。')+'</p>'
  dialog.innerHTML='<h2>'+title+'</h2>'+copy+'<div>'+(rules?'':'<button class="tool" id="stay">'+(won?'查看球桌':'取消')+'</button>')+'<button class="tool solid" id="accept">'+(rules?'知道了':won?'再来一局':'重新开局')+'</button></div>'
  $('accept').onclick=()=>{if(!rules)reset();dialog.close()}
  if($('stay'))$('stay').onclick=()=>dialog.close()
  dialog.showModal()
 }
 dialog.onclose=()=>{last=0;if(moving()||drops.length)schedule()}
 $('rulesBtn').onclick=()=>showDialog('rules')
 $('rackBtn').onclick=()=>showDialog('reset')
 $('soundBtn').onclick=()=>{gameBook.sound=!gameBook.sound;soundIcon();prime();save();impact('ball',220)}
 const observer=new ResizeObserver(resize)
 observer.observe(mat);soundIcon();resize();hud()
 if(game.winner!==null)showDialog('win')
 function finishShot(){
  // A switched or hidden game settles without running a background frame loop.
  if(strike)P.shoot(game,theta,power)
  for(let i=0;game.shot&&i<8000;i++)P.advance(game)
  strike=null;power=0;drops=[]
  save()
 }
 return ()=>{
  cancelAnimationFrame(raf);observer.disconnect();eventGroup.abort()
  dialog.onclose=null
  audio?.close().catch(()=>{})
  finishShot();root.replaceChildren()
 }
}
