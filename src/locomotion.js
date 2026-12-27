import {clearHull} from './armor.js'
import {clamp,dist,wallHit,walkable} from './level.js'

const VAULT=.44, SLIDE=.68
const ease=t=>t*t*(3-2*t)
const lerp=(a,b,t)=>a+(b-a)*t
// Keep movement deterministic on the server and during local fixed-step play.
export function resetMotion(p){
 Object.assign(p,{vx:0,vz:0,slide:0,slideDelay:0,vault:0,reach:null,grounded:true,melee:0})
}
export function floorAt(objects,p){
 let floor=0
 for(const o of objects){
  if(o.hp>0&&o.top<=p.y+(p.vy<=0?.28:.025)&&p.x>o.left-.36&&p.x<o.right+.36&&p.z>o.near-.36&&p.z<o.far+.36)floor=Math.max(floor,o.top)
 }
 return floor
}
function beginVault(g,p){
 const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw)
 const {obj:o,d}=wallHit(g.objects,p.x,p.y+.47,p.z,dx,0,dz,1.27)
 if(!o||o.top-p.y>1.46||o.top-p.y<.48)return false
 const x=p.x+dx*(d+.49),z=p.z+dz*(d+.49)
 if(!walkable(g.objects,x,z,.36,o.top)||!clearHull(g,x,z,.36))return false
 const above=wallHit(g.objects,p.x,o.top+.23,p.z,dx,0,dz,d+.54)
 if(above.obj)return false
 p.reach={x:p.x,y:p.y,z:p.z,tx:x,tz:z,ty:o.top,dx,dz}
 p.vault=VAULT;p.slide=0;p.vy=0;p.sprint=false;p.crouch=false
 p.grounded=false;p.cool=Math.max(.47,p.cool);p.aim=0;p.melee=0
 g.emit('vault',{},p)
 return true
}
function vault(g,p,dt){
 const v=p.reach
 p.vault=Math.max(0,p.vault-dt)
 const t=clamp(1-p.vault/VAULT),across=ease(clamp((t-.33)/.67)),up=ease(clamp(t/.52))
 const x=lerp(v.x,v.tx,across),z=lerp(v.z,v.tz,across)
 p.y=lerp(v.y,v.ty,up)+.108*Math.sin(t*Math.PI)
 // Step horizontally only once the feet have cleared the leading edge.
 if(walkable(g.objects,x,z,.36,p.y)&&clearHull(g,x,z,.36)){p.x=x;p.z=z}
 p.speed=0
 if(!p.vault){
  p.vx=v.dx*3.2;p.vz=v.dz*3.2;p.reach=null
  g.emit('step',{},p)
 }
}
export function moveInfantry(g,p,k,dt){
 if(p.vault>0){vault(g,p,dt);return}
 const grounded=p.grounded,slideStart=!!k.crouch&&!p.crouch&&grounded&&p.speed>6&&k.z>.36&&!p.slideDelay
 p.slideDelay=Math.max(0,p.slideDelay-dt)
 if(slideStart){p.slide=SLIDE;p.slideDelay=1.42;g.emit('slide',{},p)}
 if(k.jump&&grounded&&!p.melee){
  if(k.z>.4&&!p.slide&&beginVault(g,p)){vault(g,p,dt);return}
  if(!k.crouch||p.slide){p.vy=6.62;p.slide=0;p.grounded=false}
 }
 if(p.slide>0){p.sprint=false;p.slide=Math.max(0,p.slide-dt)}
 p.crouch=!!k.crouch||!!p.slide
 const height=p.slide?.79:p.crouch?1.02:1.62
 p.eye+=(height-p.eye)*clamp(dt*15)
 const a=p.yaw,s=Math.sin(a),c=Math.cos(a)
 let speed=p.sprint?8.1:p.crouch?2.38:p.aim>.3?3.1:5.15
 const factor=speed/Math.max(1,Math.hypot(k.x,k.z))
 const dx=(c*k.x+s*k.z)*factor,dz=(s*k.x-c*k.z)*factor
 if(p.slide>0){
  const v=3.05+6.4*p.slide/SLIDE,inv=v/Math.max(1,Math.hypot(p.vx,p.vz))
  p.vx=p.vx*inv+dx*dt*1.53;p.vz=p.vz*inv+dz*dt*1.53
 }else{
  const rate=grounded?(dx||dz?19:25):4.7
  p.vx=lerp(p.vx,dx,clamp(dt*rate));p.vz=lerp(p.vz,dz,clamp(dt*rate))
 }
 const x=p.x,z=p.z
 g.move(p,p.vx*dt,p.vz*dt)
 if(p.x===x)p.vx=0
 if(p.z===z)p.vz=0
 p.speed=Math.hypot(p.x-x,p.z-z)/dt
 if(p.speed<2.1)p.slide=0
 const floor=floorAt(g.objects,p)
 p.vy-=16*dt;p.y+=p.vy*dt;p.grounded=p.y<=floor
 if(p.grounded){
  if(p.vy< -4)g.emit('step',{land:true},p)
  p.y=floor;p.vy=0
  if(p.speed>.2&&!p.slide){
   p.step+=dt*(1.1+p.speed*.32)
   if(p.step>=1){g.emit('step',{},p);p.step--}
  }
 }
}
// The buttstroke connects near the peak of the animation. Hit selection uses
// a short view cone and the same cover / hull occlusion test as firearms.
export function swing(g,p,dt,k){
 if(k.melee&&!p.vault&&!p.melee&&p.cool<=.045){
  p.melee=.64;p.cool=.69;p.reload=0;p.inv=0;p.sprint=false
  g.emit('swing',{},p)
 }
 if(!p.melee)return
 p.sprint=false
 const before=p.melee
 p.melee=Math.max(0,p.melee-dt)
 if(before<=.468||p.melee>.468)return
 const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw)
 let nearest=2.27,target=null
 for(const b of g.units){
  if(b===p||b.team===p.team||b.car||b.hp<=0||b.inv>0||Math.abs(b.y+b.eye-p.y-p.eye)>1.44)continue
  const d=dist(p,b)
  if(d>nearest||(b.x-p.x)*dx+(b.z-p.z)*dz<d*.72)continue
  if(g.visible(p,b,.12)){target=b;nearest=d}
 }
 if(target){
  const back=(p.x-target.x)*Math.sin(target.yaw)-(p.z-target.z)*Math.cos(target.yaw)<-nearest*.58
  g.damage(target,back?146:72,p,false,'近接攻撃')
  g.emit('strikeHit',{},p)
 }
}
