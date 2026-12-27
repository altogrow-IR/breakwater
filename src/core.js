import {refill} from './secondary.js'
import {clamp,dist,walkable,wallHit} from './level.js'
import {clearHull} from './armor.js'

export const shieldPower=110,carryRadius=2.35,deliveryRadius=5.3,returnAfter=14
const intermission=7,hold=1.18

export const terminal=(g,u)=>g.flags.find(f=>f.owner===1-u.team)
export function resetCore(g,delay=0){
 const b=g.flags[1]
 g.core={x:b.x,y:0,z:b.z,player:-1,side:-1,shield:0,ready:g.time+delay,reset:0,upload:0}
 g.trackAt=-1;g.pathGoal=null;g.coreField=null
 for(const u of g.units||[])u.plan=0
}
export function setupCore(g){
 g.flags[0].owner=0;g.flags[2].owner=1
 g.flags[0].progress=1;g.flags[2].progress=-1
 resetCore(g,3)
}
function free(g,x,z){return walkable(g.objects,x,z,.42)&&clearHull(g,x,z,.46)}
function grounded(g,p){
 // The abandoned device must remain reachable, including after vaults, a
 // wreck or a disconnect while being revived.
 for(let i=0;i<80;i++){
  const r=.38*Math.sqrt(i),a=i*2.39996
  const x=p.x+Math.cos(a)*r,z=p.z+Math.sin(a)*r
  if(free(g,x,z))return {x,z}
 }
 return {x:g.flags[1].x,z:g.flags[1].z}
}
export function releaseCore(g,p){
 if(!g.core||g.core.player!==p.id)return
 const {x,z}=grounded(g,p)
 Object.assign(g.core,{x,y:0,z,player:-1,side:-1,shield:0,ready:g.time+.42,reset:g.time+returnAfter,upload:0})
 g.emit('drop',{u:p,x,z})
 g.trackAt=-1
 for(const b of g.units)b.plan=0
}
function collect(g,p){
 const c=g.core
 p.inv=0;p.plan=0;p.cover=null;p.patient=null
 Object.assign(c,{player:p.id,side:p.team,reset:0,shield:shieldPower,upload:0})
 g.emit('carry',{u:p})
 g.trackAt=-1
 for(const b of g.units)b.plan=0
}
function upload(g,p){
 g.tickets[p.team]++
 for(const u of g.units)if(u.hp&&u.team===p.team&&dist(u,p)<=11){
  u.score+=p===u?450:120
  if(p===u){u.captures++;u.objective++}
  if(u.human){u.support=clamp(u.support+40,0,100);refill(u)}
 }
 g.emit('upload',{u:p})
 resetCore(g,intermission)
}
export function coreStep(g,dt){
 const c=g.core,p=g.units[c.player]
 if(p){
  if(!p.hp||p.car||p.drone){releaseCore(g,p);return}
  c.x=p.x;c.y=p.y;c.z=p.z
  const end=terminal(g,p)
  c.upload=clamp(c.upload+(dist(p,end)<deliveryRadius?dt/hold:-dt*1.64))
  if(c.upload>=1)upload(g,p)
  return
 }
 if(c.reset&&g.time>=c.reset){
  resetCore(g);g.emit('resetCore');return
 }
 if(g.time<c.ready)return
 let closest=null,best=carryRadius
 for(const b of g.units){
  if(!b.hp||b.car||b.drone||b.vault||b.reviving>=0||Math.abs(b.y-c.y)>1.52)continue
  let d=dist(c,b)
  if(d>=best||wallHit(g.objects,c.x,.61,c.z,b.x-c.x,b.y+.47,b.z-c.z,1).obj)continue
  best=d;closest=b
 }
 if(closest)collect(g,closest)
}
// Only one additional flood fill is needed for a moving carrier. Defenders,
// pursuers, and escorts share it, even when every soldier is AI-controlled.
export function trackCore(g){
 if(!g.core||g.time<g.trackAt)return
 g.trackAt=g.time+.46
 const c=g.core
 if(!c.reset&&c.player===-1){g.coreField=null;return}
 const q=g.routes,i=q.id(c)
 if(g.pathGoal===i&&g.coreField&&g.trackMask===q.mask&&!q.dirty)return
 g.pathGoal=i;g.trackMask=q.mask
 let best=Infinity,origin=i
 if(!q.free[i]){
  for(let dx=-6;dx<=6;dx++)for(let dz=-6;dz<=6;dz++){
   const j=q.id({x:c.x+dx,z:c.z+dz}),d=dx*dx+dz*dz
   if(q.free[j]&&d<best){best=d;origin=j}
  }
 }
 g.coreField=q.field(origin)
}
export function assignment(g,b){
 const k=b.id%12,c=g.core
 if(c.player===b.id)return b.team?0:2
 if(k>0&&k<=3&&g.orders[b.team].index>=0)return g.orders[b.team].index
 // Two guards stay behind while most troops contest or escort the core.
 if(k===8||k===9)return b.team?2:0
 // Forward elements clear a path to the enemy terminal.
 if((k===4||k===7||k===11)&&c.side!==1-b.team)return b.team?0:2
 return 1
}
export function coreMove(g,b){
 const c=g.core,has=c.player===b.id,pursue=b.goal===1
 const dest=pursue?c:g.flags[b.goal]
 const field=pursue?g.coreField:null
 let next=g.routes.next(b,b.goal,field)
 const d=dist(b,dest)
 const dx=dest.x-b.x,dz=dest.z-b.z
 if(d<4.55&&!wallHit(g.objects,b.x,.42,b.z,dx,0,dz,1).obj)next=dest
 const phase=b.id*2.41+g.time*.41
 const escort=pursue&&c.side===b.team
 const dx2=dest.x+Math.cos(phase)*3.41-b.x,dz2=b.z-dest.z-Math.sin(phase)*3.41
 if(has&&d<deliveryRadius-.65)return {yaw:Math.atan2(dx,-dz),speed:0}
 if((!pursue&&!has&&d<5)||(escort&&d<3.8)){
  return {yaw:Math.atan2(dx2,dz2),speed:1.98}
 }
 const yaw=Math.atan2(next.x-b.x,b.z-next.z),speed=has?6.45:escort?6.2:pursue?4.84:4.28
 return {yaw,speed}
}
