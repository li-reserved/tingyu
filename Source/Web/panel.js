let fitTimer,commitTimer
function persist(){
 clearTimeout(commitTimer)
 send('options',state.options||{})
}
function tuneValue(key,val,immediate=false){
 state.options??={}
 state.options[chosen]??={}
 const o=state.options[chosen],now=Date.now()
 const before=chosen==='forest'?forestSeason(o,now):null
 o[key]=val
 if(chosen==='forest'&&o.season===4&&(key==='season'||key==='seasonInterval')){
  // Start a new cycle in spring. Changing just its pace preserves the current season.
  const target=key==='season'?1:before
  o.seasonShift=(target-1+3-Math.floor(now/seasonPeriod(o))%3)%3
 }
 if(['veil','time','season','seasonInterval','layer','anchor'].includes(key))panel()
 if(key==='layer')previewPaused=false
 if(['growth','anchor','layer'].includes(key))previewBar()
 clearTimeout(fitTimer)
 fitTimer=setTimeout(key==='growth'?replayGrowth:fit,immediate?0:55)
 clearTimeout(commitTimer)
 if(immediate)persist();else commitTimer=setTimeout(persist,240)
}
function restoreTheme(){
 if(state.options)delete state.options[chosen]
 persist();panel();fit();previewBar();toast('已恢复这款壁纸的默认效果')
}
function fresh(){
 tuneValue('seed',1+Math.floor(Math.random()*100000),true)
 toast('已重新生成画面')
}
function nextSeason(){
 const o=sceneOptions(chosen)
 if(chosen!=='forest'||o?.season!==4)return
 tuneValue('seasonShift',((o.seasonShift||0)+1)%3,true)
}
function seasonStatus(o){
 if(!$('seasonStatus'))return
 const now=Date.now(),season=forestSeason(o,now)
 const time=new Date(nextSeasonTime(o,now)).toTimeString().slice(0,5)
 $('seasonStatus').textContent=forestSeasons[season]+' · '+(previewPaused?'预览已暂停':time+' → '+forestSeasons[season%3+1])
}
function themeBrightness(){
 return Math.min(100,Math.max(25,sceneOptions(chosen)?.brightness??Math.round((1-(state.dim||0))*100)))
}
function updateBrightness(){
 const value=themeBrightness()
 $('hero')?.style.setProperty('--shade',1-value/100)
 const slider=$('brightness')
 if(!slider)return
 slider.value=value
 fillRange(slider)
 $('lightValue').textContent=value+'%'
 $('inheritLight').hidden=sceneOptions(chosen)?.brightness==null
}
function adjustBrightness(value){
 state.options??={}
 state.options[chosen]??={}
 if(value==null)delete state.options[chosen].brightness
 else state.options[chosen].brightness=value
 updateBrightness()
 clearTimeout(commitTimer)
 if(value==null)persist()
 else commitTimer=setTimeout(persist,240)
}
function lightControls(){
 return `<div class="editHeading"><b>画面</b><button onclick="restoreTheme()">恢复默认</button></div>
 <div class="param" data-k="brightness">
  <label for="brightness" title="双击恢复通用设置" ondblclick="adjustBrightness(null)">壁纸亮度</label>
  <button id="inheritLight" onclick="adjustBrightness(null)" hidden>跟随默认</button><span id="lightValue"></span>
  <small>调暗这款壁纸，方便看清文件名。100% 保留原色。</small>
  <input id="brightness" type="range" min="25" max="100" step="1" oninput="adjustBrightness(+this.value)" onchange="persist()">
 </div>`
}
function segments(k,label,items,o){
 const season=k==='season'
 const hint=season?
  ['按本地月份切换，春夏共用春日景色。','锁定春日，树冠保持青绿。','锁定秋林，树叶转为金黄和橙红。','锁定冬雪，林地和树梢覆盖积雪。','按春日 → 秋林 → 冬雪 → 春日的顺序换季。']:
  ['按本地时间切换，日落后有一小时黄昏。','全天保持白天的光照。','全天保持黄昏的光照。','全天保持夜间的光照。','刷新画面时重新抽取时段。']
 return `<span id="${k}Value"></span><small>${hint[o[k]]}</small>
  <div class="segments" role="group" aria-label="${label}">${items.map((title,i)=>
   `<button aria-pressed="${o[k]===i}" onclick="pickSegment('${k}',${i})">${title}</button>`).join('')}</div>`
}
function pickSegment(k,i){
 if(document.querySelector('[data-k="'+k+'"] .segments').children[i].getAttribute('aria-pressed')==='true')return
 tuneValue(k,i,true)
 document.querySelector('[data-k="'+k+'"] .segments').children[i].focus({preventScroll:true})
}
function updateSky(o){
 if($('seasonValue'))$('seasonValue').textContent=forestSeasons[forestSeason(o)]
 if($('timeValue'))$('timeValue').textContent=daytime[3][phase(o)]
 if($('seasonStatus'))seasonStatus(o)
}
function panel(){
 const target=$('editor')
 let sheet=chosen.startsWith('file-')?'overlay':chosen,media=sheet==='overlay'
 if(!document.getElementById('preview')||!effects[sheet]){target.innerHTML='';return}
 const offset=target.dataset.sheet===chosen?$('sidebar').scrollTop:0
 target.dataset.sheet=chosen
 let o={...defaults(sheet),...state.options?.[chosen]}
 let out=lightControls()
 const sky=['season','seasonInterval','time','start','end']
 const layout=media?[]:['anchor','anchorSize','radius','fly']
 const sections=[
  [sheet==='forest'?'季节与时段':'光照',sky],
  ['桌面互动',layout],
  [media?'本地媒体':'场景细节',null]
 ]
 for(const [section,keys] of sections){
  const fields=effects[sheet].filter(([key])=>keys?keys.includes(key):!sky.includes(key)&&!layout.includes(key))
  if(!fields.length)continue
  out+='<div class="editHeading"><b>'+section+'</b></div>'
  for(let [k,l,v,a,b,step,unit] of fields){
   if(k==='time')l='时段'
   if(k==='seasonInterval'&&o.season!==4)continue
   if(k==='anchorSize'&&o.anchor===0)continue
   if(k==='veilPower'&&!o.veil)continue
   if(k==='mainland'&&o.anchor===2)continue
   if(k==='radius'&&o.anchor===0&&['field','sand','atoll'].includes(sheet))continue
   if(media&&k!=='layer'&&!(k==='strength'&&o.layer)&&![[],['cover','wind','radius'],['birds','wind'],['snowfall','size','wind'],['corner','pad']][o.layer].includes(k))continue
   if(['start','end'].includes(k)&&o.time!==0)continue
   if(media&&k==='wind'&&o.layer!==1)l=o.layer===2?'飞行速度':'风力'
   out+='<div class="param" title="双击文字恢复默认" data-k="'+k+'"><label ondblclick="tuneValue(\''+k+'\','+v+',true);panel()">'+l+'</label>'
   if(k==='season'||k==='time'){
    out+=segments(k,l,a,o)
   }else if(Array.isArray(a)&&a.length===2&&a[0]==='关闭'&&a[1]==='开启'){
    out+='<input aria-label="'+l+'" role="switch" type="checkbox" '+(o[k]?'checked':'')+' onchange="tuneValue(\''+k+'\',Number(this.checked),true)">'
   }else if(Array.isArray(a)){
    out+='<select aria-label="'+l+'" onchange="tuneValue(\''+k+'\',+this.value,true)">'+a.map((s,i)=>'<option value="'+i+'" '+(o[k]===i?'selected':'')+'>'+s+'</option>').join('')+'</select>'
   }else{
    out+='<span>'+o[k]+unit+'</span><input aria-label="'+l+'" type="range" value="'+o[k]+'" min="'+a+'" max="'+b+'" step="'+step+'" oninput="fillRange(this);this.previousElementSibling.textContent=this.value+\''+unit+'\';tuneValue(\''+k+'\',+this.value)" onchange="persist()">'
   }
   out+='</div>'
   if(k==='seasonInterval')out+='<div class="seasonInfo"><span id="seasonStatus"></span><button onclick="nextSeason()">换一季</button></div>'
  }
 }
 out+='<div class="note">调节后自动保存，双击名称可重置单项。</div>'
 target.innerHTML=out
 updateBrightness();updateSky(o)
 target.querySelectorAll('input[type=range]').forEach(fillRange)
 $('sidebar').scrollTop=offset
}
function fillRange(el){
 el.style.setProperty('--progress', (el.value-el.min)*100/(el.max-el.min)+'%')
}
function saveFrame(){
 const a=surface(2560,1440)
 const render=scene(a,chosen,2560,1440,[],sceneOptions(chosen),{still:true})
 render(clock)
 if(render.gpu)forgetGL(a)
 let c=a.getContext('2d')
 const dim=1-themeBrightness()/100
 if(dim)box(c,'rgba(0,0,0,'+dim+')',0,0,a.width,a.height)
 send('export',a.toDataURL('image/png').split(',')[1])
}
function appearance(){
 document.body.classList.toggle('dark',state.appearance===2||(!state.appearance&&matchMedia('(prefers-color-scheme:dark)').matches))
}
matchMedia('(prefers-color-scheme:dark)').addEventListener('change',appearance)
function rotateTo(id){
 state.paused=false;applied(id)
}
function choices(k,label,names,sub){
 return '<label class="row"><div><b>'+label+'</b><small>'+sub+'</small></div><select onchange="change(\''+k+'\',+this.value);appearance()">'+names.map((l,i)=>'<option value="'+i+'" '+((state[k]||0)===i?'selected':'')+'>'+l+'</option>').join('')+'</select></label>'
}
