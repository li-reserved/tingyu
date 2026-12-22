// Table coordinates describe the cushion noses. All measurements are independent of DPI.
const Billiards=(()=>{
 const W=1000,H=500,R=14,D=2*R,step=1/660
 const pockets=[[0,0],[500,-6],[1000,0],[0,500],[500,506],[1000,500]]
 const rails=[]
 // Mirror the three cushion segments and the bevels leading into each pocket.
 for(const sy of [1,-1])for(const sx of [1,-1]){
  const edge=(x,y,u,v)=>rails.push([sx>0?x:W-x,sy>0?y:H-y,sx>0?u:W-u,sy>0?v:H-v])
  edge(16,-16,34,0);edge(34,0,469,0);edge(469,0,479,-19)
  edge(-16,16,0,34);edge(0,34,0,250)
 }
 const group=n=>n===8||!n?0:n<8?1:2
 const ball=(n,x,y)=>({n,x,y,vx:0,vy:0,roll:0,angle:0})
 function rack(duel=false){
  const balls=[ball(0,250,250)],order=[1,10,3,6,8,13,15,5,12,7,2,9,4,14,11]
  for(let row=0;row<5;row++)for(let col=0;col<=row;col++)
   balls.push(ball(order.shift(),750+row*(D+.1)*Math.sqrt(.75),250+(col-row*.5)*(D+.1)))
  return {duel,balls,shots:0,turn:0,groups:[0,0],hand:false,winner:null,reason:'',shot:null}
 }
 function snapshot(g){
  if(g.shot)throw Error('Wait for rest')
  return {shots:g.shots,turn:g.turn,groups:g.groups.slice(),hand:g.hand,winner:g.winner,
   balls:g.balls.map(b=>[b.n,b.x,b.y,b.roll,b.angle])}
 }
 function restore(s,duel){
  const g=rack(duel)
  if(!s||!Array.isArray(s.balls)||s.balls.length>16||!Number.isInteger(s.shots)||s.shots<0||
     ![0,1].includes(s.turn)||![null,0,1].includes(s.winner)||!Array.isArray(s.groups)||
     !['0,0','1,2','2,1'].includes(s.groups.join(','))||s.groups.some(n=>!Number.isInteger(n)))return g
  const ids=new Set(),balls=[]
  for(const t of s.balls){
   if(!Array.isArray(t)||t.length!==5||!t.every(Number.isFinite))return g
   const [n,x,y,roll,angle]=t
   if(!Number.isInteger(n)||n<0||n>15||ids.has(n)||x<0||x>W||y<0||y>H)return g
   ids.add(n);balls.push({...ball(n,x,y),roll,angle})
  }
  if(s.winner===null&&(!ids.has(0)||duel&&!ids.has(8)||balls.length<2))return g
  return {...g,shots:s.shots,turn:s.turn,groups:s.groups.slice(),hand:!!s.hand,winner:s.winner,balls}
 }
 function free(g,x,y){
  return x>=R&&x<=W-R&&y>=R&&y<=H-R&&pockets.every(([u,v])=>Math.hypot(x-u,y-v)>31)
   &&g.balls.every(b=>!b.n||Math.hypot(x-b.x,y-b.y)>D+.2)
 }
 function place(g,x,y){
  if(!g.hand||!free(g,x,y))return false
  const c=g.balls.find(b=>!b.n)
  c.x=x;c.y=y;g.hand=false;g.reason='';return true
 }
 function respot(g){
  g.balls=g.balls.filter(b=>b.n)
  for(let y=250;y>=30;y-=32)for(let x=250;x<W-20;x+=32){
   if(free(g,x,y)){g.balls.unshift(ball(0,x,y));g.hand=true;return}
  }
 }
 function shoot(g,angle,power){
  if(g.shot||g.hand||g.winner!==null||!Number.isFinite(angle)||!Number.isFinite(power)||power<=0)return false
  const b=g.balls.find(a=>!a.n),s=70+Math.min(power,1)**1.45*(g.shots===0?3730:2310)
  if(!b)return false
  const own=g.groups[g.turn]
  g.shot={first:null,rail:false,sunk:[],own,black:!!own&&!g.balls.some(a=>group(a.n)===own)}
  b.vx=s*Math.cos(angle);b.vy=s*Math.sin(angle)
  g.shots++;g.reason=''
  return true
 }
 function settle(g){
  const {sunk,first,rail,own,black}=g.shot
  g.shot=null
  const scratch=sunk.includes(0),made=sunk.filter(Boolean)
  if(!g.duel){
   if(!g.balls.some(b=>b.n)){g.winner=0;return}
   if(scratch){respot(g);g.reason='白球落袋'}
   else g.reason=made.length?'进球 × '+made.length:''
   return
  }
  const foul=scratch?'白球落袋':first===null?'未碰到目标球':
   (black?first!==8:own?group(first)!==own:first===8)?'先碰错球':
   !rail&&!made.length?'碰球后未碰库':''
  if(sunk.includes(8)){
   g.winner=black&&!foul?g.turn:1-g.turn
   g.reason=foul||(!black?'提前打进黑 8':'黑 8 入袋')
   return
  }
  if(!foul&&!own&&made.length){
   g.groups[g.turn]=group(made[0]);g.groups[1-g.turn]=3-g.groups[g.turn]
  }
  if(foul||!made.some(n=>group(n)===g.groups[g.turn]))g.turn=1-g.turn
  if(foul){respot(g);g.reason=foul}
  else g.reason=made.length?'进球 × '+made.length:''
 }
 function cushion(b,x,y,u,v){
  const dx=u-x,dy=v-y,q=Math.max(0,Math.min(1,((b.x-x)*dx+(b.y-y)*dy)/(dx*dx+dy*dy)))
  let nx=b.x-x-q*dx,ny=b.y-y-q*dy
  const d2=nx*nx+ny*ny
  if(d2>=R*R||!d2)return 0
  const d=Math.sqrt(d2)
  nx/=d;ny/=d;b.x+=nx*(R-d);b.y+=ny*(R-d)
  const vn=b.vx*nx+b.vy*ny
  if(vn>=0)return 0
  b.vx-=1.81*vn*nx;b.vy-=1.81*vn*ny
  return -vn
 }
 function advance(g,hit=()=>{}){
  if(!g.shot)return
  const balls=g.balls,s=g.shot
  for(const b of balls){
   const speed=Math.hypot(b.vx,b.vy)
   if(!speed)continue
   b.x+=b.vx*step;b.y+=b.vy*step
   b.roll=(b.roll+speed*step/R)%(2*Math.PI);b.angle=Math.atan2(b.vy,b.vx)
   const f=Math.max(0,1-(.28+140/speed)*step)
   b.vx*=f;b.vy*=f
  }
  // Equal masses: exchange normal velocity, preserving tangential motion.
  for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
   const a=balls[i],b=balls[j],dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy
   if(d2>=D*D)continue
   const d=Math.sqrt(d2),nx=d?dx/d:1,ny=d?dy/d:0,shift=(D-d)*.5
   a.x-=nx*shift;a.y-=ny*shift;b.x+=nx*shift;b.y+=ny*shift
   const vn=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny
   if(vn<=0)continue
   if(s.first===null&&(!a.n||!b.n))s.first=a.n||b.n
   const kick=vn*.981
   a.vx-=kick*nx;a.vy-=kick*ny;b.vx+=kick*nx;b.vy+=kick*ny
   if(vn>24)hit('ball',vn)
  }
  for(let i=balls.length-1;i>=0;i--){
   const b=balls[i]
   if(b.x>24&&b.x<W-24&&b.y>24&&b.y<H-24)continue
   const pocket=pockets.find(([x,y])=>(x-b.x)**2+(y-b.y)**2<24**2)
   if(pocket||b.x<0||b.y<0||b.x>W||b.y>H){
    s.sunk.push(b.n);balls.splice(i,1);hit('pocket',600,b,pocket);continue
   }
   for(const rail of rails){
    const bounce=cushion(b,...rail)
    if(bounce&&s.first!==null)s.rail=true
    if(bounce>30)hit('rail',bounce)
   }
  }
  if(balls.every(b=>!b.vx&&!b.vy))settle(g)
 }
 // Project the white ball's center to its first contact.
 function aim(g,angle){
  const c=g.balls.find(b=>!b.n),dx=Math.cos(angle),dy=Math.sin(angle)
  const distance=(x,d,span)=>d>0?(span-R-x)/d:d<0?(R-x)/d:Infinity
  let t=Math.max(0,Math.min(distance(c.x,dx,W),distance(c.y,dy,H)))
  let target=null
  for(const b of g.balls)if(b.n){
   const x=b.x-c.x,y=b.y-c.y,k=x*dx+y*dy,p=x*dy-y*dx
   if(k<=0||Math.abs(p)>D)continue
   const h=Math.max(0,k-Math.sqrt(D*D-p*p))
   if(h<t){t=h;target=b}
  }
  return {x:c.x+t*dx,y:c.y+t*dy,target,dx,dy}
 }
 return {W,H,R,step,rack,restore,snapshot,place,free,shoot,advance,aim,group,pockets,settle}
})()
if(typeof module!=='undefined')module.exports=Billiards
