import {angle,clamp} from './level.js'

// Simulation and event subjects always point at the most recent authoritative
// state. The renderer reads these separate poses between the 30 Hz packets.
function pose(){
 return {x:0,y:0,z:0,yaw:0,pitch:0,eye:0,aim:0,hp:0,car:false,gun:0,
  type:0,driver:-1,travel:0,air:null}
}
function capture(s,u){
 s.x=u.x;s.y=u.y;s.z=u.z;s.yaw=u.yaw;s.pitch=u.pitch;s.eye=u.eye
 s.hp=u.hp;s.aim=u.aim;s.car=u.car;s.gun=u.gun
 s.driver=u.driver;s.travel=u.travel;s.type=u.heavy
 if(u.drone){
  s.air??=pose()
  capture(s.air,u.drone)
 }else s.air=null
}
function usable(s,u){
 if(!s||!u||u.hp<=0||s.hp<=0||s.car!==u.car||s.driver!==u.driver||s.type!==u.heavy)return false
 return (s.x-u.x)**2+(s.y-u.y)**2+(s.z-u.z)**2<3.2**2
}
function blend(out,s,u,t,local){
 out.x=s.x+(u.x-s.x)*t;out.y=s.y+(u.y-s.y)*t;out.z=s.z+(u.z-s.z)*t
 out.yaw=local?u.yaw:s.yaw+angle(u.yaw-s.yaw)*t
 if(u.pitch!=null)out.pitch=local?u.pitch:s.pitch+(u.pitch-s.pitch)*t
 if(u.eye!=null)out.eye=s.eye+(u.eye-s.eye)*t
 if(u.aim!=null)out.aim=u.gun===s.gun?s.aim+(u.aim-s.aim)*t:u.aim
 if(u.travel!=null)out.travel=s.travel+(u.travel-s.travel)*t
}
export class MotionBuffer{
 constructor(g){
  this.game=g
  this.actors=g.units.map(pose)
  this.vehicles=g.cars.map(pose)
  const layer=this.layer=Object.create(g)
  layer.units=g.units.map(u=>Object.create(u))
  layer.cars=g.cars.map(c=>Object.create(c))
  this.active=false;this.last=-1
 }
 // If a packet was lost or delivery stalled for too long, skip the blend.
 capture(t,now){
  const g=this.game,dt=t-g.time
  this.active=this.last>=0&&now-this.last<170&&dt>0&&dt<.099
  this.last=now;this.duration=clamp(dt*1000,18,50)
  if(!this.active)return
  for(const u of g.units)capture(this.actors[u.id],u)
  for(let i=0;i<g.cars.length;i++)capture(this.vehicles[i],g.cars[i])
  this.start=g.time
 }
 at(now){
  const g=this.game
  if(!this.active||g.winner!==null)return g
  const t=clamp((now-this.last)/this.duration)
  if(t===1)return g
  const result=this.layer
  result.time=this.start+(g.time-this.start)*t
  for(const u of g.units){
   const p=result.units[u.id],s=this.actors[u.id],local=u===g.me
   const ok=usable(s,u)&&!!s.air===!!u.drone
   blend(p,s,u,ok?t:1,local)
   if(usable(s.air,u.drone)){
    p.drone=Object.create(u.drone)
    blend(p.drone,s.air,u.drone,t,local)
   }else p.drone=u.drone
  }
  result.me=result.units[g.me.id]
  for(let i=0;i<g.cars.length;i++){
   const c=g.cars[i],s=this.vehicles[i]
   blend(result.cars[i],s,c,usable(s,c)?t:1,false)
  }
  if(g.core){
   const carrier=result.units[g.core.player]
   result.core=carrier?{...g.core,x:carrier.x,y:carrier.y,z:carrier.z}:g.core
  }
  return result
 }
}
