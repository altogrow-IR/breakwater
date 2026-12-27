import {dist,angle,clamp,walkable,localCar,carClear,wallHit} from './level.js'
import {resetMotion} from './locomotion.js'
export const maxHull=380

export function carrier(team,t=0){
 const s=team?-1:1
 return {team,x:5.35*s,z:50*s,y:0,yaw:team*Math.PI,hp:maxHull,occupied:false,driver:-1,speed:0,respawn:0,
  wait:t+24,station:1,repair:t,mag:16,travel:0,away:0}
}

export function clearHull(g,x,z,r){
 return carClear(g.cars[0],x,z,r)&&carClear(g.cars[1],x,z,r)
}
export function leave(c){
 c.occupied=false;c.speed=0;c.driver=-1;c.away=0
}
export function mountable(g,u){
 const c=g.cars[u.team],driver=g.units[c.driver]
 return g.core?.player!==u.id&&u.hp>0&&c.hp>0&&!u.drone&&!u.car&&!u.vault&&(!c.occupied||u.human&&driver&&!driver.human)&&dist(u,c)<4.5&&!wallHit(g.objects,u.x,u.y+u.eye,u.z,c.x-u.x,1.6-u.y-u.eye,c.z-u.z,1).obj
}
function dismount(g,u){
 const c=g.cars[u.team]
 for(let i=0;i<12;i++){
  let x=c.x+Math.cos(i*Math.PI/6+c.yaw)*3.1,z=c.z+Math.sin(i*Math.PI/6+c.yaw)*3.1
  if(!walkable(g.objects,x,z,.5)||!clearHull(g,x,z,.36))continue
  if(g.units.some(b=>b!==u&&b.hp>0&&Math.hypot(x-b.x,z-b.z)<.73))continue
  c.mag=u.mag;leave(c);c.wait=g.time+26
  Object.assign(u,{car:false,x,z,gun:u.primary,mag:u.ammo[0],eye:1.62,speed:0,cool:.36,reload:0,aim:0,crouch:false,think:0,plan:0,target:null})
  resetMotion(u)
  if(u.human)g.emit('equip',{},u)
  return true
 }
 return false
}
export function interact(g,u){
 const c=g.cars[u.team]
 if(u.hp<=0||c.hp<=0||u.vault||u.melee)return
 if(u.car){
  if(!dismount(g,u))g.emit('status',{msg:'降車スペースがありません'},u)
  return
 }
 if(!mountable(g,u))return
 if(c.occupied&&!dismount(g,g.units[c.driver]))return
 u.ammo[u.gun<3?0:u.gun]=u.mag // saved even when entering with a secondary equipped
 c.driver=u.id;c.occupied=true
 resetMotion(u)
 Object.assign(u,{car:true,x:c.x,z:c.z,eye:2.62,y:0,yaw:c.yaw,pitch:0,gun:4,mag:c.mag,
  crouch:false,cool:.36,reload:0,aim:0,sprint:false,inv:0,burst:0,target:null,think:0,cover:null,patient:null})
 if(u.human)g.emit('equip',{},u)
}
// Prevent friendly infantry from being trapped inside a moving hull.
// If a wall blocks all possible escape paths, the vehicle stops.
function advance(g,c,u,x,z,yaw,velocity){
 if(!g.fits(x,z,yaw))return false
 const other=g.cars[1-u.team]
 if(other.hp>0&&!carClear(other,x,z,2.67))return false
 const next={x,z,yaw,hp:c.hp},pushes=[]
 for(const b of g.units){
  if(b===u||b.hp<=0||b.car||carClear(next,b.x,b.z,.36))continue
  if(b.team!==u.team&&velocity>3.5&&b.inv<=0){pushes.push([b,null]);continue}
  const q=localCar(next,b.x,b.z),s=Math.sign(q.x)||1,t=Math.sign(q.z)||1
  const paths=[[2.02*s,q.z],[q.x,2.75*t]]
  if(Math.abs(q.z)-.74>Math.abs(q.x))paths.reverse()
  let found=false
  for(let [a,v] of paths){
   const nx=x+a*Math.cos(yaw)-v*Math.sin(yaw),nz=z+a*Math.sin(yaw)+v*Math.cos(yaw)
   if(Math.hypot(nx-b.x,nz-b.z)>1.1||!walkable(g.objects,nx,nz,.37,b.y)||!carClear(other,nx,nz,.37))continue
   pushes.push([b,{x:nx,z:nz}]);found=true;break
  }
  if(!found)return false
 }
 for(let [p,d] of pushes)if(d)Object.assign(p,d);else g.damage(p,190,u,false,'車両衝突')
 c.x=x;c.z=z;c.yaw=yaw
 return true
}
export function drive(g,u,input,dt){
 const c=g.cars[u.team]
 const turn=input.x*1.45*dt
 if(turn&&advance(g,c,u,c.x,c.z,c.yaw+turn,0))u.yaw+=turn
 if(input.sprint)u.yaw+=angle(c.yaw-u.yaw)*dt*9
 c.speed+=(input.z*10-c.speed)*Math.min(1,3*dt)
 if(Math.abs(c.speed)<.01)c.speed=0
 const nx=c.x+Math.sin(c.yaw)*dt*c.speed,nz=c.z-Math.cos(c.yaw)*dt*c.speed
 if(c.speed&&!advance(g,c,u,nx,nz,c.yaw,Math.abs(c.speed)))c.speed=0
 c.travel+=c.speed*dt
 u.x=c.x;u.z=c.z;u.speed=Math.abs(c.speed);u.pitch=clamp(u.pitch,-.48,.76)
}
export function armoredBot(g,b,dt){
 const c=g.cars[b.team],s=b.team?-1:1
 // Each route was checked at full hull width including rotational clearance.
 const road=g.coast?[[5.35,50],[5.35,38.4],[5.35,27.1],[5.35,17.5]]:g.night?[[5.35,50],[5.35,38.4],[-1.9,38.4],[-1.9,17.5]]:g.snow?[[5.35,50],[5.35,40],[-.35,40],[-.35,18]]:[[5.35,50],[5.35,38.3],[-3.2,38.3],[-3.2,22]]
 const mark=road[c.station]
 if(mark){
  const dx=mark[0]*s-c.x,dz=mark[1]*s-c.z,d=Math.hypot(dx,dz)
  const dir=Math.atan2(dx,-dz),a=angle(dir-c.yaw)
  if(d<.09){
   c.station++;c.speed=0
  }else{
   const move=Math.abs(a)<.1?Math.min(5.1,d*2.3):0
   drive(g,b,{x:clamp(a*5,-1,1),z:clamp((move-c.speed*.6)*.23,-1,1)},dt)
  }
 }else c.speed=0
 if((b.think-=dt)<=0){
  b.think=.2+g.rand()*.17
  let target=null,nearest=48
  for(const u of g.units){
   if(u.team===b.team||!u.hp||u.inv>0)continue
   const d=dist(u,b)
   if(d<4.5||d>nearest||!g.visible(b,u,.34))continue
   nearest=d;target=u
  }
  if(b.target!==target)b.cool=Math.max(b.cool,.85)
  b.target=target
 }
 const enemy=b.target?.hp?b.target:null
 const look=enemy?Math.atan2(enemy.x-b.x,b.z-enemy.z):c.yaw+Math.sin(g.time*.35)*.72
 b.yaw+=clamp(angle(look-b.yaw),-dt*1.6,dt*1.6)
 b.pitch=enemy?Math.atan2(enemy.y+.82-b.eye,dist(b,enemy)):0
 if(b.cool<=0&&!b.reload&&enemy&&Math.abs(angle(look-b.yaw))<.09){
  const spread=enemy.human?[.11,.081,.058][g.cfg.difficulty??1]:.077
  g.shot(b,b.yaw+(g.rand()-.5)*spread*2,b.pitch+(g.rand()-.5)*spread)
  b.cool=++b.burst%3?.41:2.16;b.mag--;b.recoil=1
  if(!b.mag)g.reload(b)
 }
}
export function prepareCrew(g,b){
 const c=g.cars[b.team]
 if(b.human||c.occupied||c.hp<=0||g.time<c.wait||c.station!==1||dist(c,{x:0,z:b.team?-52:52})>7)return
 if(g.units.some(u=>u.team===b.team&&u.human&&u.hp&&dist(u,c)<4))return
 b.x=c.x+(b.team?-3.2:3.2);b.z=c.z
 if(!mountable(g,b))return
 interact(g,b)
}
export function vehicleTick(g,dt){
 for(let c of g.cars){
  if(c.hp<=0){
   if((c.respawn-=dt)<=0){
    const home=carrier(c.team,g.time)
    if(g.units.every(b=>!b.hp||carClear(home,b.x,b.z,.42)))Object.assign(c,home)
   }
  }else{
   if(c.repair<g.time)c.hp=Math.min(maxHull,c.hp+dt*5)
   if(c.occupied)continue
   c.away+=dt
   const homeZ=c.team?-50:50
   if(c.away>34&&Math.abs(homeZ-c.z)>3&&g.units.every(b=>!b.hp||dist(b,c)>7)){
    const home=carrier(c.team,g.time)
    if(g.units.every(b=>!b.hp||carClear(home,b.x,b.z,.55)))Object.assign(c,home)
   }
  }
 }
}
export function damageHull(g,b,amount,attacker){
 const c=g.cars[b.team]
 c.hp-=amount*.54;c.repair=g.time+10
 if(attacker.human&&attacker!==b)g.emit('hit',{head:false,dead:false},attacker)
 if(c.hp>0){
  if(b.human)g.emit('hurt',{source:attacker},b)
  return false
 }
 c.respawn=18;leave(c);b.car=false
 g.emit('blast',{point:{x:b.x,y:1,z:b.z}})
 return true
}
