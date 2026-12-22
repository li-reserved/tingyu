// 拾贝岛 · A tide rolls each object back onto the coast on its own clock.
// Absolute respawn times let the island rest while the app is closed.
const projects=[
 ['dock','木栈桥',1,2,.61,.82],['tent','海滩营地',3,3,.33,.56],
 ['home','海边小屋',4,5,.49,.48],['mill','山丘风车',5,6,.35,.35],
 ['beacon','引航灯塔',8,7,.68,.34],['bottle','出海巡游',3,3,.68,.84]
]
const finds=[
 ['pearl','珍珠贝','退潮后，第一束阳光落在贝壳里。'],
 ['starfish','橘海星','海风捎来了一颗落在浅滩的星星。'],
 ['bottle','漂流瓶','瓶里的纸条上画着一座有灯塔的岛。'],
 ['nautilus','鹦鹉螺','一圈圈生长纹，藏着大海的年轮。'],
 ['coral','红珊瑚','一小枝珊瑚，把礁石染成了晚霞。'],
 ['conch','海螺','贴近耳边，能听见栈桥下的浪声。']
]
const shoreSpots=[
 [.219,.542,'shell'],[.111,.689,'wood'],[.334,.714,'shell'],[.468,.768,'wood'],
 [.709,.658,'shell'],[.87,.56,'wood'],[.794,.479,'shell'],[.762,.838,'rare']
]
let shoreClock,shoreTimer,shoreFrame,shoreLast,shoreDraw,shoreResize,synth,oldScroll=0
function blankIsland(){return {level:0,wood:0,shell:0,total:0,rares:0,trips:0,sound:false,cooldowns:Array(8).fill(0)}}
function gameSave(){send('saveGame',state.game)}
function chime(notes){
 if(!state.game.sound||!window.AudioContext)return
 try{
  synth??=new AudioContext()
  if(synth.state==='suspended')synth.resume()
  notes.forEach((hz,i)=>{
   let at=synth.currentTime+.086*i,o=synth.createOscillator(),gain=synth.createGain()
   o.frequency.value=hz
   gain.gain.setValueAtTime(.0001,at)
   gain.gain.exponentialRampToValueAtTime(.055,at+.013)
   gain.gain.exponentialRampToValueAtTime(.0001,at+.54)
   o.connect(gain);gain.connect(synth.destination);o.start(at);o.stop(at+.55)
  })
 }catch{}
}
function gameActions(){
 let on=state.id==='island'
 $('action').innerHTML=`<button class="tool ${on?'applied':'solid'}" onclick="apply()">${icon(on?'check':'display')}${on?'已应用 · 恢复系统壁纸':'将小岛设为壁纸'}</button>`
}
function toggleGame(enabled){
 if(enabled===playing)return
 if(expanded)expandPreview()
 if(!enabled){
  playing=false
  clearInterval(shoreTimer);cancelAnimationFrame(shoreFrame)
  shoreResize?.disconnect();shoreDraw=shoreResize=null
  $('islandStage')?.remove();$('playInfo')?.remove()
  const showIsland=state.id==='island'&&tab===0&&cat==='全部'
  if(showIsland)chosen='island'
  render();$('area').scrollTop=oldScroll
  if(showIsland)showCurrent()
  return
 }
 oldScroll=$('area').scrollTop
 endPreview();playing=true
 state.game??=blankIsland()
 nav()
 document.querySelector('.library').insertAdjacentHTML('beforeend',`
 <section id="islandStage">
  <div class="gameHeading"><h1>拾贝岛</h1><small id="progress"></small><span class="spacer"></span>
  <button class="tool" onclick="guide()">${icon('help')}玩法</button></div>
  <div id="coast"><canvas id="shoreCanvas"></canvas>
   <div id="stock"></div><div id="pickupLayer"></div>
   <div id="nextTide"></div>
  </div>
  <div id="album"></div>
 </section>`)
 $('action').insertAdjacentHTML('beforebegin','<div id="playInfo"></div>')
 shoreClock=shoreLast=0
 shoreResize=new ResizeObserver(resizeIsland)
 shoreResize.observe($('coast'))
 drawInventory();drawProject();drawAlbum();tide()
 shoreTimer=setInterval(()=>{if(!document.hidden)tide()},250)
 shoreFrame=requestAnimationFrame(islandLoop)
}
function resizeIsland(){
 if(!playing)return
 let cv=$('shoreCanvas'),w=cv.clientWidth,h=cv.clientHeight
 if(w*h<=0)return
 const scale=Math.min(2,Math.sqrt((state.eco?7e5:2.1e6)/(w*h)))
 shoreDraw=islandScene(cv,Math.round(w*scale),Math.round(h*scale))
 shoreDraw(shoreClock,state.game.level)
}
function islandLoop(t){
 if(!playing)return
 if(shoreDraw&&!document.hidden&&t-shoreLast>=(state.eco?66:31)){
  shoreClock+=shoreLast?Math.min(.1,(t-shoreLast)/1000):0
  shoreLast=t;shoreDraw(shoreClock,state.game.level)
 }
 shoreFrame=requestAnimationFrame(islandLoop)
}
function tide(){
 if(!playing)return
 const g=state.game,now=Date.now()
 let next=Infinity,ready=0
 shoreSpots.forEach(([x,y,kind],i)=>{
  let delay=g.cooldowns[i]-now
  if(delay>0&&delay<30000){next=Math.min(delay,next);return}
  ready++
  if($('drop'+i))return
  const special=kind==='rare'
  let [id,name]=special?finds[g.rares%finds.length]:[kind,kind==='wood'?'漂流木':'贝壳']
  const b=document.createElement('button')
  b.id='drop'+i;b.className='drop '+(special?'rare':'')
  b.title=special?name+' · 贝壳和木材各加一':name+' +1'
  b.setAttribute('aria-label','拾取'+name)
  b.style.cssText=`left:${100*x}%;top:${100*y}%;--delay:${-i*.34}s`
  b.innerHTML='<span>'+treasureIcon(id)+'</span>'
  b.onclick=()=>collect(i)
  $('pickupLayer').append(b)
 })
 $('nextTide').textContent=ready?'':'下一波海浪　'+Math.ceil(next/1000)+' 秒'
}
function drawInventory(){
 const g=state.game
 $('stock').innerHTML=`<div id="shellStock">${treasureIcon('shell')}<b>${g.shell}</b> 贝壳</div><div id="woodStock">${treasureIcon('wood')}<b>${g.wood}</b> 木材</div>`
 $('progress').textContent=g.level===5?'灯塔已点亮　·　巡游 '+g.trips+' 次':'建成 '+g.level+' / 5'
}
function drawProject(){
 const g=state.game,[id,name,s,w]=projects[g.level],can=g.shell>=s&&g.wood>=w
 const costs=(key,need,unit)=>`<div class="cost ${g[key]>=need?'ready':''}">${treasureIcon(key)}<span>${unit}</span><b>${g[key]} / ${need}</b></div>`
 let html=`<div class="planTitle"><h2>${g.level<5?'小岛建设':'灯塔航线'}</h2><span class="spacer"></span><button id="soundBtn" onclick="switchSound()">音效${g.sound?'开':'关'}</button></div>
 <p class="instruction">${g.total===0?'点击沙滩和海面上闪光的物品，收集贝壳和木材。':g.level<5?'潮水会不断送来材料。金色光圈里的珍宝还能收入图鉴。':'灯塔已经点亮。用剩下的材料准备一次出海巡游。'}</p>
 <div class="blueprint">
  <div class="planHead">${treasureIcon(id)}<div><small>${g.level===5?'下一趟航程':'下一项建造'}</small><h3>${name}</h3></div></div>
  ${costs('shell',s,'贝壳')}${costs('wood',w,'木材')}
  <button class="tool solid" id="build" onclick="buildProject()" ${can?'':'disabled'}>${g.level===5?'出发巡游':'建造'+name}</button>
 </div>
 <div class="milestones">${projects.slice(0,5).map(([k,l,a,b],i)=>`<div class="${i===g.level?'building':i<g.level?'built':''}" title="需要 ${a} 枚贝壳和 ${b} 份木材">${treasureIcon(k)}${l}<span class="spacer"></span>${i<g.level?icon('check'):i===g.level?'<small>进行中</small>':'<small>'+String(i+1).padStart(2,'0')+'</small>'}</div>`).join('')}</div>`
 const y=$('playInfo').scrollTop
 $('playInfo').innerHTML=html;$('playInfo').scrollTop=y
}
function switchSound(){
 state.game.sound=!state.game.sound;gameSave();chime([523,659]);drawProject()
}
function drawAlbum(){
 const g=state.game
 $('album').innerHTML=`<div class="albumLabel"><b>潮汐图鉴</b><span>${Math.min(6,g.rares)} / 6</span></div>${finds.map(([k,l],i)=>`<button onclick="showFind(${i})" class="find ${i<g.rares?'unlocked':''}" title="${i<g.rares?l:'尚未收集'}">${treasureIcon(k)}<span>${i<g.rares?l:'未发现'}</span></button>`).join('')}`
}
function showFind(i){
 const [id,name,copy]=finds[i]
 if(i>=state.game.rares)return toast('点击海上带金色光圈的珍宝，解锁图鉴')
 gameDialog(`<div class="rarePortrait">${treasureIcon(id)}</div><h2>${name}</h2><p>${copy}</p>`)
}
function gameDialog(html){
 const d=document.createElement('dialog')
 d.className='guide'
 d.innerHTML=html+'<form method="dialog"><button class="tool solid">知道了</button></form>'
 document.body.appendChild(d);d.onclose=()=>d.remove();d.showModal()
}
function guide(){
 gameDialog(`<h2>拾贝岛玩法</h2><p>点击海岛上闪光的贝壳和漂流木。每个位置会在几秒后补充材料。金色光圈里是珍宝，收进图鉴还能得到两种材料。</p><p>攒够材料后，点击右侧的建造按钮。完成五项建筑后，可以继续出海巡游。</p><p>用「将小岛设为壁纸」把建设进度同步到桌面。回到游戏窗口继续拾取，按 Esc 返回主题。进度自动保存在本机。</p><p>累计拾取 ${state.game.total} 次　·　巡游 ${state.game.trips} 次</p>`)
}
function collect(i){
 const b=$('drop'+i)
 if(!playing||!b)return
 const g=state.game,[x,y,kind]=shoreSpots[i],rare=kind==='rare'
 const from=b.getBoundingClientRect(),r=finds[g.rares%finds.length]
 b.remove();g.total++
 g.cooldowns[i]=Date.now()+(rare?10500:5700+((i*3+g.total)%5)*650)
 if(kind!=='wood')g.shell++
 if(kind!=='shell')g.wood++
 if(rare){
  if(g.rares<6)toast('图鉴新增 · '+r[1]+'　贝壳和木材各 +1')
  else toast(r[1]+'　贝壳和木材各 +1')
  g.rares++;drawAlbum()
 }
 gameSave();drawInventory();drawProject();tide()
 chime(rare?[784,988,1175]:[kind==='shell'?880:659])
 sparkle(x,y,8)
 for(let k of (rare?['wood','shell']:[kind])){
  const to=$(k+'Stock').getBoundingClientRect()
  const fly=document.createElement('div')
  fly.className='flying';fly.innerHTML=treasureIcon(k)
  fly.style.left=from.left+from.width/2-15+'px';fly.style.top=from.top+from.height/2-15+'px'
  document.body.appendChild(fly)
  let dx=to.left+18-(from.x+from.width/2),dy=to.y+to.height/2-(from.y+from.height/2)
  const anim=fly.animate([{transform:'scale(1)'},{transform:`translate(${.4*dx}px,${dy*.6-32}px) scale(1.3)`,offset:.38},{transform:`translate(${dx}px,${dy}px) scale(.58)`,opacity:0}],{duration:510,easing:'ease-in-out'})
  anim.onfinish=()=>fly.remove()
 }
}
function sparkle(x,y,n){
 for(let i=0;i<n;i++){
  let z=document.createElement('i');z.className='spark'
  z.style.cssText=`left:${x*100}%;top:${y*100}%;background:${['#fff3ab','#fff','#ffe26e','#ffb383'][i%4]}`
  $('coast').append(z)
  let a=(i+.5)*6.283/n,r=(n>10?78:30)*(.45+.65*Math.random()),dx=Math.cos(a)*r,dy=Math.sin(a)*r
  z.animate([{transform:'scale(.3)'},{transform:`translate(${dx*.7}px,${dy*.7-8}px) scale(1.1)`,offset:.52},{transform:`translate(${dx}px,${dy+12}px) scale(.1)`,opacity:0}],{duration:n>10?1030:550,easing:'ease-out'}).onfinish=()=>z.remove()
 }
}
function buildProject(){
 if(!playing)return
 const g=state.game,[id,name,s,w,x,y]=projects[g.level]
 if(g.shell<s||g.wood<w)return
 g.shell-=s;g.wood-=w
 if(g.level===5){
  g.trips++;sail();toast('巡游船出发了 · 第 '+g.trips+' 次远航')
 }else{
  g.level++
  toast(g.level===5?'灯塔已点亮 · 解锁出海巡游':name+'已建成')
 }
 gameSave();drawInventory();drawProject()
 sparkle(x,y,25);chime([523,659,784,1046])
}
function sail(){
 const ship=document.createElement('div')
 ship.className='voyage'
 ship.innerHTML='<svg viewBox="0 0 76 64"><path fill="#fae0a5" stroke="#563830" stroke-width="3" d="M9 42L66 42L55 54H20Z"/><path fill="#faf9e4" stroke="#6c482e" stroke-width="2" d="M36 5V39H14Z"/><path stroke="#a74f30" fill="#f36e49" d="M41 11L60 38H41Z"/><path d="M5 56Q15 61 26 56T47 56T70 56" fill="none" stroke="white" stroke-width="3"/></svg>'
 $('coast').append(ship)
 ship.addEventListener('animationend',()=>ship.remove())
}
