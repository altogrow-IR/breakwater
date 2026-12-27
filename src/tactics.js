import {clearHull} from './armor.js'
import {dist,wallHit,walkable,clamp} from './level.js'
import {assist,casualty,cancelAid} from './rescue.js'

// Soldiers look for cover only after taking a hit. Test a small fan of
// reachable positions on either side of the incoming line of fire.
export function seekCover(g,b,attacker){
 if(!attacker||!attacker.hp||g.time<b.coverAt||b.hp>79||b.id%4===2||b.reviving>=0)return
 b.coverAt=g.time+4+g.rand()*2
 const side=g.rand()<.5?1:-1
 const dir=Math.atan2(attacker.x-b.x,b.z-attacker.z)
 let best=Infinity
 for(const [angle,range] of [[0,0],[1.47,1.45],[-1.47,1.45],[2.17,2.65],[-2.17,2.65],[1.33,3.65],[-1.33,3.65],[3.14,2.35]]){
  const a=dir+side*angle,x=b.x+Math.sin(a)*range,z=b.z-Math.cos(a)*range
  if(!walkable(g.objects,x,z,.37)||!clearHull(g,x,z,.37))continue
  if(range){
   if(!walkable(g.objects,(b.x+x)*.5,(b.z+z)*.5,.37))continue
   if(wallHit(g.objects,b.x,.25,b.z,x-b.x,0,z-b.z,1).obj)continue
  }
  const ax=attacker.x-x,az=attacker.z-z,ay=attacker.y+attacker.eye
  if(!wallHit(g.objects,x,.95,z,ax,ay-.95,az,1).obj)continue
  const peek=!wallHit(g.objects,x,1.56,z,ax,ay-1.56,az,1).obj
  const cost=range+(peek?0:1.8)
  if(cost<best){
   best=cost;b.cover={x,z,end:g.time+(peek?2.3:1.32)+g.rand()*.8,peek,dir}
  }
 }
}
export function assess(g,b){
 b.avoid=null
 for(const n of g.grenades){
  if(n.smoke||g.units[n.by].team===b.team&&n.by!==b.id)continue
  if(n.t>1.34||n.y>4||dist(b,n)>6.9)continue
  b.avoid=n;break
 }
 if(!b.avoid&&b.primary===1&&!b.cover&&!b.avoid&&b.hp>=45&&(!b.target||dist(b,b.target)>15)){
  const ally=casualty(g,b,5.4)
  b.patient=ally?.respawn>1.14&&(ally.reviver<0||ally.reviver===b.id)?ally:null
 }else b.patient=null
 if(b.avoid)b.cover=null
}
// Override only the locomotion / posture chosen by normal flag navigation.
export function respond(g,b,dt,yaw,speed){
 const ally=b.patient
 let crouch=false,helping=false
 if(b.avoid?.t>0){
  yaw=Math.atan2(b.x-b.avoid.x,b.avoid.z-b.z);speed=5.64
 }else if(ally&&ally.hp===0&&ally.rescuable){
  const d=dist(b,ally)
  yaw=Math.atan2(ally.x-b.x,b.z-ally.z)
  if(d>2.22)speed=4.73
  else{
   speed=0;crouch=true
   helping=assist(g,b,ally,dt)
  }
 }else if(b.cover&&b.cover.end>g.time){
  const c=b.cover
  if(dist(b,c)>.37){
   yaw=Math.atan2(c.x-b.x,b.z-c.z);speed=4.88
  }else{
   speed=0;yaw=c.dir;crouch=!c.peek||c.end-g.time>1.32
  }
 }else b.cover=null
 if(!helping&&b.reviving>=0)cancelAid(g,b)
 b.crouch=crouch;b.eye+=((crouch?.96:1.62)-b.eye)*clamp(dt*13)
 return {yaw,speed}
}
