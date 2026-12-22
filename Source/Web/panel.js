let fitTimer,commitTimer
function persist(){
 clearTimeout(commitTimer)
 send('options',state.options||{})
}
function tuneValue(key,val,immediate=false){
 state.options??={}
 state.options[chosen]??={}
 state.options[chosen][key]=val
 if(key==='veil'||key==='time'||key==='season'||key==='layer'||key==='anchor')panel()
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
function panel(){
 const target=$('editor')
 let sheet=chosen.startsWith('file-')?'overlay':chosen,media=sheet==='overlay'
 if(!document.getElementById('preview')||!effects[sheet]||sheet==='island'){target.innerHTML='';return}
 const offset=target.dataset.sheet===chosen?$('sidebar').scrollTop:0
 target.dataset.sheet=chosen
 let o={...defaults(sheet),...state.options?.[chosen]}
 let out='<div class="editHeading"><b>场景设置</b><button onclick="restoreTheme()">恢复默认</button></div>'
 for(let [k,l,v,a,b,step,unit] of effects[sheet]){
  if(k==='anchorSize'&&o.anchor===0)continue
  if(k==='veilPower'&&!o.veil)continue
  if(k==='mainland'&&o.anchor===2)continue
  if(k==='radius'&&o.anchor===0&&['field','sand','atoll'].includes(sheet))continue
  if(media&&k!=='layer'&&!(k==='strength'&&o.layer)&&![[],['cover','wind','radius'],['birds','wind'],['snowfall','size','wind'],['corner','pad']][o.layer].includes(k))continue
  if(['start','end'].includes(k)&&o.time!==0)continue
  if(media&&k==='wind'&&o.layer!==1)l=o.layer===2?'飞行速度':'风力'
  out+='<div class="param" title="双击文字恢复默认" data-k="'+k+'"><label ondblclick="tuneValue(\''+k+'\','+v+',true);panel()">'+l+'</label>'
  if(Array.isArray(a)&&a.length===2&&a[0]==='关闭'&&a[1]==='开启'){
   out+='<input aria-label="'+l+'" role="switch" type="checkbox" '+(o[k]?'checked':'')+' onchange="tuneValue(\''+k+'\',Number(this.checked),true)">'
  }else if(Array.isArray(a)){
   out+='<select aria-label="'+l+'" onchange="tuneValue(\''+k+'\',+this.value,true)">'+a.map((s,i)=>'<option value="'+i+'" '+(o[k]===i?'selected':'')+'>'+s+'</option>').join('')+'</select>'
  }else{
   out+='<span>'+o[k]+unit+'</span><input aria-label="'+l+'" type="range" value="'+o[k]+'" min="'+a+'" max="'+b+'" step="'+step+'" oninput="fillRange(this);this.previousElementSibling.textContent=this.value+\''+unit+'\';tuneValue(\''+k+'\',+this.value)" onchange="persist()">'
  }
  out+='</div>'
 }
 out+='<div class="note">调节后自动保存，双击名称可重置单项。</div>'
 target.innerHTML=out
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
 if(state.dim)box(c,'rgba(0,0,0,'+state.dim+')',0,0,a.width,a.height)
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
