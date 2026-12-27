import {clamp,dist,wallHit} from './level.js'
import {overWater} from './strait.js'

const gravity=15
export const smokeLife=11,smokeRadius=4.85
export function density(g,c){
 const age=g.time-c.start
 return Math.min(clamp(age*2.4),clamp((smokeLife-age)*.65))
}
// The same growing ellipsoid drives visibility for soldiers and drones.
// Merely grazing the outside of a cloud won't mask a nearby silhouette.
export function obscured(g,x,y,z,dx,dy,dz){
 if(!g.smokes?.length)return false
 for(const c of g.smokes){
  const r=smokeRadius*density(g,c)
  if(r<1.15)continue
  const px=x-c.x,py=(y-c.y-1.44)*1.24,pz=z-c.z
  const d=dy*1.24,len2=dx*dx+d*d+dz*dz
  if(len2<3.3)continue
  const t=-(px*dx+pz*dz+py*d)/len2
  const inv=(r*r-(px+t*dx)**2-(py+t*d)**2-(pz+t*dz)**2)/len2
  if(inv<=0)continue
  const span=Math.sqrt(inv)
  if((Math.min(1,t+span)-Math.max(0,t-span))*Math.sqrt(len2)>1.64)return true
 }
 return false
}
export function throwGrenade(g,u,smoke=false){
 if(u.cool>0||u.vault||u.melee||u.car||u.drone||g.range||!(smoke?u.smokes:u.frags))return
 const a=u.yaw,incline=u.pitch+(smoke?.126:.23)
 const strength=smoke?17.5:22,horizontal=Math.cos(incline)*strength
 const vx=horizontal*Math.sin(a),vz=-horizontal*Math.cos(a),vy=Math.sin(incline)*strength
 if(smoke)u.smokes--
 else u.frags--
 u.inv=0;u.cool=.51;u.reload=0
 g.grenades.push({by:u.id,x:u.x,y:u.y+u.eye,z:u.z,vx,vz,vy,t:smoke?1.32:1.95,smoke})
 g.emit('throw',{smoke},u)
}
// A soldier chooses an arc only when it clears the scenery and friendlies
// aren't already on top of the target. Cooldowns are shared by each side.
export function lob(g,b){
 const enemy=b.target
 if(!enemy?.hp||b.primary===2||!b.frags||b.cool>.38||b.crouch||b.reload||b.avoid||b.patient||b.cover||b.reviving>=0||b.id===g.core?.player||g.time<g.nextLob[b.team])return
 const d=dist(b,enemy)
 if(d<11||d>27)return
 let group=0
 for(const u of g.units){
  if(!u.hp||dist(u,enemy)>5.4)continue
  if(u.team===b.team)return
  group++
 }
 if(group===1&&!enemy.car&&g.core?.player!==enemy.id&&g.rand()>.041)return
 const flight=1.22+d*.01
 const x=b.x,z=b.z,y=b.y+b.eye
 const vx=(enemy.x-x+(g.rand()-.5)*4)/(flight+.16),vz=(enemy.z-z+(g.rand()-.5)*4)/(flight+.16)
 const vy=(enemy.y+.34-y)/flight+gravity*flight/2
 let h=y
 for(let i=0;i<6;i++){
  const dt=flight/6,t=(i+1)*dt,f=y+vy*t-gravity*t*t*.5
  if(wallHit(g.objects,x+i*dt*vx,h,z+i*dt*vz,vx,(f-h)/dt,vz,dt).obj)return
  h=f
 }
 b.frags=0;b.cool=.89;b.burst=0;b.inv=0
 g.grenades.push({by:b.id,x,y,z,vx,vy,vz,t:2.23,smoke:false})
 g.nextLob[b.team]=g.time+9+g.rand()*6.1
}
export function danger(g){
 const p=g.me
 if(!p.hp||p.drone)return null
 let threat=null,closest=Infinity
 for(const a of g.grenades){
  if(a.smoke||a.t>1.78||a.y<-.7||(g.units[a.by].team===p.team&&a.by!==p.id))continue
  const ahead=Math.min(a.t,.43)
  const d=Math.min(dist(a,p),Math.hypot(a.x+ahead*a.vx-p.x,a.z+ahead*a.vz-p.z))
  if(d>9.4||a.y-p.y>7||a.t+d*.071>closest)continue
  threat=a;closest=a.t+d*.071
 }
 return threat
}
export function seaLevel(g,x,z){
 return g.coast&&overWater(x,z)?-14.3:0
}
export function floorRange(g,x,y,z,dx,dy,dz,limit){
 if(dy>=0)return limit
 const ground=-y/dy
 return Math.min(limit,seaLevel(g,x+ground*dx,z+ground*dz)?(y+14.3)/-dy:ground)
}
function bounce(g,a,dt){
 a.vy-=gravity*dt
 const {obj,d}=wallHit(g.objects,a.x,a.y,a.z,a.vx,a.vy,a.vz,dt)
 if(obj){
  const x=a.x+a.vx*d,y=a.y+a.vy*d,z=a.z+a.vz*d
  const sx=Math.min(Math.abs(x-obj.left),Math.abs(x-obj.right))
  const sy=Math.min(Math.abs(y-obj.y),Math.abs(y-obj.top))
  const sz=Math.min(Math.abs(z-obj.near),Math.abs(z-obj.far))
  const k=sx<=sz&&sx<=sy?'x':sy<=sz?'y':'z'
  a.x=x;a.y=y;a.z=z
  a[k]-=Math.sign(a['v'+k])*.027
  for(const key of ['x','y','z'])a['v'+key]*=k===key?-.32:.52
 }else{a.x+=a.vx*dt;a.y+=a.vy*dt;a.z+=a.vz*dt}
 if(a.y<.12&&seaLevel(g,a.x,a.z)===0){
  a.y=.12;a.vy=Math.abs(a.vy)*.34;a.vx*=.55;a.vz*=.55
 }
}
export function ordnance(g,dt){
 for(const a of g.grenades){
  a.t-=dt
  bounce(g,a,dt)
  if(a.y<=-14.24){
   g.emit('splash',{point:{x:a.x,y:-14.19,z:a.z}});a.t=0
  }else if(a.t<=0&&a.smoke){
   const cloud={x:a.x,y:a.y-.11,z:a.z,start:g.time}
   if(a.y<-.1)continue
   g.smokes.push(cloud)
   g.emit('smoke',{point:{...cloud,y:cloud.y+.36}})
  }else if(a.t<=0)g.explode(a,8.6,g.units[a.by].human?165:129,g.units[a.by],'手榴弾')
 }
 if(g.grenades.length)g.grenades=g.grenades.filter(a=>a.t>0)
 if(g.smokes.length)g.smokes=g.smokes.filter(c=>g.time-c.start<smokeLife)
 for(const b of g.shells)if((b.t-=dt)<=0){
  const hit=wallHit(g.objects,b.x,50,b.z,0,-1,0,50-seaLevel(g,b.x,b.z))
  b.y=50-hit.d+.18
  if(b.y<0)g.emit('splash',{point:b})
  else g.explode(b,6,145,g.units[b.by],'支援砲撃')
 }
 if(g.shells.length)g.shells=g.shells.filter(b=>b.t>0)
}
