document.body.innerHTML=''
document.body.style='display:block;overflow:hidden'
document.body.style="display:block;padding:0;margin:0;background:#eff3ef"
let sheet=surface(2400,2320);sheet.style="width:1200px;height:1160px;display:block"
document.body.appendChild(sheet)
const g=sheet.getContext("2d")
g.scale(2,2)
box(g,'#eff3ef',0,0,1200,1160)
const label=(x,y,s,font,c)=>{g.fillStyle=c;g.font=font+'px -apple-system,PingFang SC';g.fillText(s,x,y)}
const samples=homeThemes.map(id=>catalog.find(a=>a.id===id))
for(let [i,item] of samples.entries()){
 let w=370,h=190,x=24+i%3*390,y=14+Math.floor(i/3)*230
 g.save()
 let p=new Path2D();p.roundRect(x,y,w,h,11);g.clip(p)
 let cv=surface(w*2,h*2)
 let draw=scene(cv,item.id,w*2,h*2,[],item.v,{sampleCards:true})
 draw(1.1);g.drawImage(cv,x,y,w,h)
 if(draw.gpu)setTimeout(()=>{draw(1.7);g.save();g.clip(p);g.drawImage(cv,x,y,w,h);g.restore()},740)
 g.restore()
 label(x+4,y+h+22,item.name,14,'#1b382f')
}
