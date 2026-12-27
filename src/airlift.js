import {clamp} from './level.js'

export const fuelTime=26,airRounds=36,gunshipHP=360
// A TERN is flown through a remote link. The supporting player still has
// a body on the ground and can be hit or revived there.
export function callTern(g,p){
 if(g.range||!p.hp||p.drone||!p.human)return false
 const refuse=msg=>{g.emit('status',{msg},p);return false}
 if(p.support<100)return refuse('航空支援   /   支援ゲージが不足しています')
 if(p.car||p.vault||p.slide||p.melee||!p.grounded||p.reviving>=0)return refuse('航空支援は歩兵で地上から要請')
 if(g.core?.player===p.id)return refuse('コア運搬中は航空支援を要請できません')
 if(g.units.some(u=>u.team===p.team&&u.drone?.heavy))return refuse('友軍のヘリが活動中です')
 const s=p.team?-1:1
 const height=g.coast?39:g.night?34:g.snow?27:26
 p.drone={by:p.id,heavy:true,x:s*.8,z:s*46,y:height,eye:0,vx:0,vy:0,vz:0,
  yaw:p.team*Math.PI,pitch:-.64,hp:gunshipHP,aim:0,fire:0,ammo:airRounds,heat:0,
  jam:0,mark:0,time:fuelTime,speed:0,blocked:0}
 Object.assign(p,{support:0,sprint:false,crouch:true,aim:0,speed:0,recoil:0,inv:0,eye:1.02,reload:0,vx:0,vz:0,returnKick:0})
 g.emit('link',{msg:'TERN-8   /   航空支援開始',active:true,heavy:true},p)
 return true
}

export function clearance(g,a,x,y,z){
 if(Math.abs(x)>42||Math.abs(z)>54||y<13.6||y>49)return false
 const check=o=>{
  if(o.kind==='edge'||o.hp<=0||y-3.7>o.top||y+3.17<o.y)return false
  const dx=Math.max(0,o.left-x,x-o.right),dz=Math.max(0,o.near-z,z-o.far)
  return dx*dx+dz*dz<69.54
 }
 if(g.objects.some(check)||g.airspace.some(check))return false
 for(const u of g.units){
  const b=u.drone
  if(!b?.heavy||b===a||Math.abs(y-b.y)>5.18)continue
  if((b.x-x)**2+(b.z-z)**2<284)return false
 }
 return true
}

export function flyTern(g,a,k,dt){
 a.heat=Math.max(0,a.heat-dt*(a.jam?.48:.16))
 a.jam=Math.max(0,a.jam-dt)
 a.blocked=Math.max(0,a.blocked-dt)
 const s=Math.sin(a.yaw),c=Math.cos(a.yaw),gain=clamp(2.47*dt)
 const speed=(k.sprint?20.6:14.3)/Math.max(1,Math.hypot(k.x,k.z))
 a.vx+=((k.x*c+k.z*s)*speed-a.vx)*gain
 a.vz+=((k.x*s-k.z*c)*speed-a.vz)*gain
 a.vy+=((Number(!!k.lift||!!k.jump)-Number(!!k.crouch))*8.9-a.vy)*gain
 for(const key of ['y','x','z']){
  const vel='v'+key,prev=a[key]
  if(Math.abs(a[vel])<.001){a[vel]=0;continue}
  a[key]+=a[vel]*dt
  if(!clearance(g,a,a.x,a.y,a.z)){
   a[key]=prev
   if(Math.abs(a[vel])>.032)a.blocked=.36
   a[vel]=0
  }
 }
 a.speed=Math.hypot(a.vx,a.vy,a.vz)
}
export function heatBarrel(a){
 a.heat=Math.min(1,a.heat+.156)
 if(a.heat>=1)a.jam=2.4
 a.fire=.185;a.ammo--
}

// The background aircraft stays clear of the playable flight volume.
export function patrol(g){
 const phase=g.time*.115-.62
 const x=Math.sin(phase),z=Math.cos(phase)
 const y=g.coast?44:g.night?62:g.snow?31:34
 return {x:x*62,y:y+Math.cos(phase*3)*3.4,z:-z*66,yaw:-phase-Math.PI*.5}
}
