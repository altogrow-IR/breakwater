import {beginDrill,plateHit,scoreTarget} from './practice.js'
import {clamp,carHit,intersect,wallHit} from './level.js'
import {firstAircraft,hitAircraft} from './drone.js'
import {floorRange} from './ordnance.js'

export const sidearms=[3,5,6]
export const descriptions=[
 '素早く抜ける標準のピストル。弾倉は15発。主武器の装填が間に合わないときに。',
 '近距離用のポンプ式散弾銃。一度に9発の散弾を発射。照準を合わせると拡散が小さくなります。',
 '飛翔時間のある対装甲ロケット。直撃2発で装甲車を破壊。自爆に注意。携行2発、拠点を確保すると補充。'
]
export const alternate=choice=>sidearms[choice]??3
export const ammoSlot=gun=>gun<3?0:gun
export function refill(p){
 p.frags=2;p.smokes=1
 if(p.alternate===6)p.reserve=2-(p.gun===6?p.mag:p.ammo[6])
}
export function scheduleRocket(g,u,dx,dy,dz){
 const speed=49
 const r={by:u.id,x:u.x,y:u.y+u.eye,z:u.z,vx:dx*speed,vy:dy*speed,vz:dz*speed,life:3.12}
 if(g.range)beginDrill(g)
 g.rockets.push(r);u.shots++
 g.emit('launch',{u,origin:{x:r.x,y:r.y,z:r.z},direction:{x:dx,y:dy,z:dz}})
}
function personHit(t,x,y,z,dx,dy,dz,d){
 const r=.344
 return intersect(x,y,z,1/(dx||1e-12),1/(dy||1e-12),1/(dz||1e-12),
  {left:t.x-r,right:t.x+r,near:t.z-r,far:t.z+r,y:t.y,top:t.y+t.eye+.24},d)
}
// A rocket sweeps a segment every physics tick. Thin panels and rapidly
// crossing targets must not be missed between successive snapshots.
export function stepRockets(g,dt){
 if(!g.rockets.length)return
 let alive=0
 for(const r of g.rockets){
  const {x,y,z}=r,u=g.units[r.by]
  r.vy-=2.12*dt;r.life-=dt
  const distance=dt*Math.hypot(r.vx,r.vy,r.vz)
  const dx=dt*r.vx/distance,dy=dt*r.vy/distance,dz=dt*r.vz/distance
  let d=floorRange(g,x,y,z,dx,dy,dz,distance)
  d=wallHit(g.objects,x,y,z,dx,dy,dz,d).d
  d=wallHit(g.airspace,x,y,z,dx,dy,dz,d).d
  const plate=g.range?plateHit(g,x,y,z,dx,dy,dz,d):null
  if(plate?.hit)d=plate.d
  let target=null,vehicle=null
  for(const b of g.units){
   if(b.team===u.team||!b.hp||b.car)continue
   const near=personHit(b,x,y,z,dx,dy,dz,d)
   if(near<d){d=near;target=b}
  }
  for(const c of g.cars){
   const at=carHit(c,x,y,z,dx,dy,dz,d)
   if(at<d){d=at;vehicle=c;target=null}
  }
  const air=firstAircraft(g,u.team,x,y,z,dx,dy,dz,d)
  d=air.d
  if(d<distance){
   const length=d-.069
   const p={x:x+length*dx,y:y+length*dy,z:z+length*dz,rocket:true}
   if(g.range){
    scoreTarget(g,u,p,plate.hit,plate.head)
    g.emit('blast',{point:p})
    continue
   }
   if(p.y<-14){g.emit('splash',{point:p});continue}
   if(air.operator){
    hitAircraft(g,air.operator,250,u);u.hits++
    g.emit('blast',{point:p});continue
   }
   const direct=vehicle&&vehicle.team!==u.team
   if(target&&target.inv<=0||direct&&vehicle.occupied)u.hits++
   // High penetration is restricted to a direct hull hit. Infantry
   // receive only the radial damage, attenuated by cover.
   if(direct){
    if(vehicle.occupied)g.damage(g.units[vehicle.driver],307,u,false,'L-40')
    else{
     vehicle.hp=Math.max(0,vehicle.hp-212);vehicle.repair=g.time+10
     if(!vehicle.hp){vehicle.respawn=18;g.emit('blast',{point:{x:vehicle.x,y:1,z:vehicle.z}})}
    }
   }
   g.explode(p,5.95,174,u,'L-40')
   continue
  }
  r.x+=r.vx*dt;r.y+=r.vy*dt;r.z+=r.vz*dt
  if(r.life>0)g.rockets[alive++]=r
 }
 g.rockets.length=alive
}
// A center pellet plus two staggered rings. Aggregate before scoring so one
// trigger pull has one accuracy result, even when two opponents are hit.
export function buckshot(g,u,yaw,pitch){
 const x=u.x,y=u.y+u.eye,z=u.z,phase=g.rand()*Math.PI*2
 if(g.range)beginDrill(g)
 let trainingHit=null
 const spots=[],persons=new Map(),surfaces=new Map(),machines=new Map()
 const spread=(.068-.025*u.aim)*(1+.19*u.bloom)
 for(let i=0;i<9;i++){
  const theta=phase+i*2.39996,radius=Math.sqrt(i/8)*spread
  const thetaY=yaw+Math.sin(theta)*radius,thetaX=pitch+Math.cos(theta)*radius
  const dx=Math.sin(thetaY)*Math.cos(thetaX),dy=Math.sin(thetaX),dz=-Math.cos(thetaY)*Math.cos(thetaX)
  let {d,obj}=wallHit(g.objects,x,y,z,dx,dy,dz,floorRange(g,x,y,z,dx,dy,dz,59))
  const plate=g.range?plateHit(g,x,y,z,dx,dy,dz,d):null
  if(plate?.hit){d=plate.d;obj=null}
  let hit=null
  for(const c of g.cars){
   const at=carHit(c,x,y,z,dx,dy,dz,d)
   if(at<d){d=at;hit=c.team!==u.team&&c.occupied?g.units[c.driver]:null;obj=null}
  }
  for(const b of g.units){
   if(b.team===u.team||!b.hp||b.car)continue
   const at=personHit(b,x,y,z,dx,dy,dz,d)
   if(at<d){d=at;hit=b;obj=null}
  }
  const air=firstAircraft(g,u.team,x,y,z,dx,dy,dz,d)
  if(air.operator&&!wallHit(g.airspace,x,y,z,dx,dy,dz,air.d).obj){
   hit=null;obj=null;d=air.d
   machines.set(air.operator,(machines.get(air.operator)||0)+14)
  }
  const point={x:x+dx*d,y:y+dy*d,z:z+dz*d}
  const damage=17*clamp(1-(d-7)*.044,.21,1)
  if(plate?.hit&&(!trainingHit||plate.head))trainingHit={point,...plate}
  if(hit){
   const upper=!hit.car&&point.y>hit.y+hit.eye-.15
   const row=persons.get(hit)||{damage:0,h:0,count:0}
   row.damage+=damage*(upper?1.38:1);row.count++;if(upper)row.h++
   persons.set(hit,row)
  }else if(obj)surfaces.set(obj,(surfaces.get(obj)||0)+damage)
  spots.push({point,solid:d<59,hit:!!hit||!!plate?.hit,water:point.y<-14})
 }
 u.shots++
 if([...persons.keys()].some(b=>b.inv<=0)||machines.size)u.hits++
 g.emit('shot',{u,gun:5,...spots[0],pellets:spots.slice(1)})
 if(g.range){scoreTarget(g,u,trainingHit?.point,trainingHit?.hit,trainingHit?.head);return}
 for(const [b,each] of persons)g.damage(b,each.damage,u,each.h>each.count/2)
 for(const [o,power] of surfaces)g.break(o,power,u)
 for(const [a,power] of machines)hitAircraft(g,a,power,u)
 if(spots[0].water)g.emit('splash',{point:spots[0].point,minor:true})
}
