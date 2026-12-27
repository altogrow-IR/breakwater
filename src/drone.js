import {flyTern,heatBarrel} from './airlift.js'
import {clamp,dist,wallHit,intersect,carHit} from './level.js'
import {obscured,floorRange} from './ordnance.js'
export const flightTime=24,turnaround=44,maxPulse=3,maxAirHP=82
const minY=3.35,maxY=23
export const eyeOf=p=>p.drone||p

// Flight uses the same world coordinates as personnel. Parts that are well
// above walking height have additional clearance volumes for the aircraft.
export function flightSpace(g){
 const list=[]
 const add=(x,z,w,d,y,top)=>list.push({x,z,left:x-w*.5,right:x+w*.5,near:z-d*.5,far:z+d*.5,y,top,hp:Infinity})
 if(g.coast){
  for(const s of [-1,1]){
   const z=25*s
   add(0,z,26,3,11.56,13.1);add(0,z,26,3,21.35,22.7);add(0,z,26,3,31.72,33.42)
   add(0,z+s*1.4,11.55,.58,10,12);add(0,z+s*1.4,5.22,.58,8.61,10)
   for(let t of [-1,1]){
    add(10.27*t,z,2.61,2.71,7.6,12)
    add(10.27*t,z,2.61,2.71,12,15)
    add(10.27*t,z,2.61,2.71,21.3,26)
   }
   // Clearance around each hanger leaves 3.3 metres of flyable space in between.
   const arc=z=>Math.abs(z)<25?12.3+22.8*(z/25)**2:4.8+30.3*((Math.abs(z)-88)/63)**2
   for(let offset=-65;offset<=65;offset+=5){
    add(12.98*s,offset,.54,.35,0,arc(offset)+.35)
    const y=arc(offset+2.5)
    add(12.9*s,offset+2.5,.73,5,y-2.3,y+2.3)
   }
   for(let z of [-60,-40,-20,0,20,40,60])add(11*s,z,3.55,.65,8.3,10)
  }
 }else if(g.night){
  add(0,0,116,8.4,8.2,14.5)
 }else if(g.snow){
  add(0,0,14,14,6.21,20)
  for(let s of [-1,1]){
   add(s*28,s*26,16,16,6.9,22)
   for(const x of [-40,-12,37])add(x,s*53,1.71,1.71,0,23.4)
  }
 }else if(!g.range){
  add(0,0,19.25,15.5,6.42,9.58)
  for(const z of [-40,-15,17,41]){
   add(42,z,47,4.2,14.25,34);add(42,z,6.1,6.1,6.1,15)
  }
 }
 return list
}
export function endFlight(g,p,reason='手動で帰還'){
 const a=p.drone
 if(!a)return
 p.drone=null;if(!a.heavy)p.nextDrone=g.time+turnaround;p.cool=Math.max(.34,p.cool)
 p.eye=1.08;p.aim=0;p.recoil=0
 if(reason==='撃墜'){
  g.emit('blast',{point:{x:a.x,y:a.y,z:a.z,air:true}})
 }
 g.emit('link',{msg:(a.heavy?'TERN-8':'KITE-4')+'   /   '+reason,active:false,heavy:!!a.heavy},p)
}
function clear(g,x,y,z){
 if(Math.abs(x)>47.2||Math.abs(z)>61.1||y<minY||y>maxY)return false
 const overlap=o=>o.hp>0&&y+.37>o.y&&y-.37<o.top&&x>o.left-.71&&x<o.right+.71&&z>o.near-.71&&z<o.far+.71
 for(const o of g.objects)if(o.kind!=='edge'&&overlap(o))return false
 return !g.airspace.some(overlap)
}
export function takeOff(g,p){
 if(p.drone){endFlight(g,p);return}
 if(!p.hp||g.range||p.car||p.vault||p.slide||p.melee||!p.grounded||p.reviving>=0)return
 if(g.core?.player===p.id){g.emit('status',{msg:'コアを運搬中は発進できません'},p);return}
 if(g.time<p.nextDrone){g.emit('status',{msg:'機体整備中   '+Math.ceil(p.nextDrone-g.time)+' 秒'},p);return}
 const x=p.x,z=p.z,y=Math.max(4,p.y+3.4)
 let top=y
 // Sample the vertical ascent to prevent launching through roofs or cranes.
 for(;top<12;top+=.25)if(!clear(g,x,top,z))break
 if(top<Math.max(9.4,y+1.3)||wallHit(g.objects,x,p.y+1.35,z,0,1,0,y-p.y).obj){
  g.emit('status',{msg:'頭上が開けた場所で発進してください'},p);return
 }
 p.drone={by:p.id,x,z,y:top-.35,vx:0,vy:0,vz:0,eye:0,yaw:p.yaw,pitch:-.46,hp:maxAirHP,
  aim:0,fire:0,ammo:maxPulse,mark:0,time:flightTime,speed:0}
 Object.assign(p,{sprint:false,crouch:true,aim:0,speed:0,recoil:0,inv:0,eye:1.02,reload:0,vx:0,vz:0,returnKick:0})
 g.emit('link',{msg:'KITE-4   /   映像接続',active:true},p)
}
export function airVisible(g,a,u){
 const dx=u.x-a.x,dz=u.z-a.z,dy=u.y+u.eye-a.y
 return !obscured(g,a.x,a.y,a.z,dx,dy,dz)&&!wallHit(g.objects,a.x,a.y,a.z,dx,dy,dz,1).obj&&!wallHit(g.airspace,a.x,a.y,a.z,dx,dy,dz,1).obj
}
export function firstAircraft(g,team,x,y,z,dx,dy,dz,max){
 let operator=null,d=max
 for(const u of g.units){
  if(!u.drone||u.team===team)continue
  const a=u.drone
  const rx=a.heavy?1.86:.69,ry=a.heavy?1.42:.38
  let t=intersect(x,y,z,1/(dx||1e-9),1/(dy||1e-9),1/(dz||1e-9),{
   left:a.x-rx,right:a.x+rx,near:a.z-rx,far:a.z+rx,y:a.y-ry,top:a.y+ry
  },d)
  if(t<d){d=t;operator=u}
 }
 return {d,operator}
}
export function hitAircraft(g,u,power,attacker){
 const a=u.drone
 if(!a||!a.hp)return
 a.hp=Math.max(0,a.hp-power)
 if(attacker.human)g.emit('hit',{head:false,dead:!a.hp},attacker)
 if(a.hp){g.emit('signalHit',{source:attacker},u);return}
 endFlight(g,u,'撃墜')
 const points=a.heavy?200:85
 attacker.score+=points
 if(attacker.human){
  attacker.support=Math.min(100,attacker.support+10)
  g.emit('intercept',{heavy:!!a.heavy,points},attacker)
 }
}
function discharge(g,p,a){
 const x=a.x,y=a.y,z=a.z
 const dx=Math.sin(a.yaw)*Math.cos(a.pitch),dz=-Math.cos(a.yaw)*Math.cos(a.pitch),dy=Math.sin(a.pitch)
 const max=a.heavy?140:92
 let d=floorRange(g,x,y,z,dx,dy,dz,max)
 d=wallHit(g.objects,x,y,z,dx,dy,dz,d).d
 d=wallHit(g.airspace,x,y,z,dx,dy,dz,d).d
 for(const c of g.cars)d=Math.min(d,carHit(c,x,y,z,dx,dy,dz,d))
 for(const u of g.units){
  if(!u.hp||u.team===p.team||u.car)continue
  d=Math.min(d,intersect(x,y,z,1/(dx||1e-12),1/(dy||1e-12),1/(dz||1e-12),{
   left:u.x-.34,right:u.x+.34,near:u.z-.34,far:u.z+.34,y:u.y,top:u.y+u.eye+.24},d))
 }
 const air=firstAircraft(g,p.team,x,y,z,dx,dy,dz,d)
 d=Math.max(0,air.d-.089)
 const point={x:x+dx*d,y:y+dy*d,z:z+dz*d,air:true}
 if(a.heavy)heatBarrel(a)
 else{a.fire=1.28;a.ammo--}
 g.emit(a.heavy?'aerial':'pulse',{u:p,origin:{x,y,z},point})
 if(air.operator)hitAircraft(g,air.operator,105,p)
 else if(point.y< -14)g.emit('splash',{point})
 else if(d<max-.1){
  if(a.heavy){point.burst=true;g.explode(point,3.25,69,p,'TERN-8')}
  else g.explode(point,4.8,87,p,'KITE-4')
 }
}
function broadcast(g,a,p){
 for(const u of g.units){
  if(u.team===p.team||!u.hp||u.inv>0||dist(u,a)>(a.heavy?42:27)||!airVisible(g,a,u))continue
  if(u.taggedUntil<=g.time){
   p.tags++;p.score+=12;if(!a.heavy)g.emit('tag',{b:u},p)
  }
  u.taggedUntil=g.time+3.2
 }
}
export function fly(g,p,k,dt){
 if(k.drone||k.heli&&p.drone?.heavy){endFlight(g,p);return}
 const a=p.drone
 if(!a)return
 a.time=Math.max(0,a.time-dt);a.fire=Math.max(0,a.fire-dt);a.mark-=dt
 if(!a.time){endFlight(g,p,a.heavy?'燃料低下・自動帰還':'バッテリー切れ');return}
 a.yaw+=k.lookX||0
 a.pitch=clamp(a.pitch-(k.lookY||0),-1.53,.54)
 a.aim+=(Number(!!k.aim)-a.aim)*clamp(dt*15)
 if(a.heavy)flyTern(g,a,k,dt)
 else{
 const speed=(k.sprint?17:11.2)/Math.max(1,Math.hypot(k.x,k.z))
 const s=Math.sin(a.yaw),c=Math.cos(a.yaw)
 const f=clamp(5.85*dt)
 a.vx+=((k.x*c+k.z*s)*speed-a.vx)*f
 a.vz+=((k.x*s-k.z*c)*speed-a.vz)*f
 a.vy+=((Number(!!k.lift||!!k.jump)-Number(!!k.crouch))*7.4-a.vy)*f
 for(const dir of ['x','y','z']){
  const v='v'+dir,prev=a[dir]
  a[dir]+=a[v]*dt
  if(!clear(g,a.x,a.y,a.z)){a[dir]=prev;a[v]=0}
 }
 a.speed=Math.hypot(a.vx,a.vy,a.vz)
 }
 if(k.command!=null)g.command(k.command,p)
 if(a.mark<=0){a.mark=.3;broadcast(g,a,p)}
 if((k.pressed||k.fire)&&!a.fire&&!a.jam&&a.ammo)discharge(g,p,a)
}
// Riflemen challenge an exposed aircraft if there is no closer ground threat.
export function intercept(g,b,dt){
 if(!g.airborne||b.target||b.reviving>=0||b.avoid||b.reload)return
 if((b.skyCheck-=dt)<=0){
  b.skyCheck=.32+g.rand()*.26
  const last=b.skyTarget
  b.skyTarget=null
  for(const u of g.units){
   if(!u.drone||u.team===b.team||dist(u.drone,b)>(u.drone.heavy?45:29)||!airVisible(g,u.drone,b))continue
   b.skyTarget=u
   if(last!==u)b.skyReady=g.time+1.12+g.rand()*1.86
   break
  }
 }
 const a=b.skyTarget?.drone
 if(!a||b.mag<=0)return
 const d=Math.max(.3,dist(a,b))
 const yaw=Math.atan2(a.x-b.x,b.z-a.z)
 b.yaw=yaw;b.pitch=Math.atan2(a.y-b.y-b.eye,d)
 if(b.cool>0||b.skyReady>g.time)return
 g.shot(b,yaw+(g.rand()-.5)*(a.heavy?.111:.16),b.pitch+(g.rand()-.5)*(a.heavy?.085:.123))
 b.recoil=1;b.cool=.19;b.mag--
 if(!b.mag)g.reload(b)
 if(++b.burst>2){b.burst=0;b.skyReady=g.time+1.26+g.rand()*1.46}
}
