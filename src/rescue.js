import {clearHull} from './armor.js'
import {dist,wallHit,walkable,clamp} from './level.js'

export const reviveDuration=1.25

// A clear path to ground level is needed, even if both players can see
// over a waist-high barricade. The nearest valid teammate takes priority.
export function casualty(g,p,r=2.65){
 let best=null
 if(!p.hp||p.drone||p.car||p.vault||p.slide||p.melee)return null
 for(const u of g.units){
  if(u===p||u.team!==p.team||u.hp>0||!u.rescuable||u.respawn<.08)continue
  const d=dist(u,p)
  if(d>r||Math.abs(u.y-p.y)>1.4||!clearHull(g,u.x,u.z,.33)||!walkable(g.objects,u.x,u.z,.32,u.y))continue
  if(wallHit(g.objects,p.x,p.y+.84,p.z,u.x-p.x,u.y-p.y-.38,u.z-p.z,1).obj)continue
  r=d;best=u
 }
 return best
}
export function rescue(g,p,b){
 if(!b||b.hp>0||!b.rescuable||!p.hp||p.team!==b.team)return false
 Object.assign(b,{hp:68,respawn:0,inv:1.32,heal:5,rescuable:false,target:null,think:.2,plan:0,cool:.29,reload:0,
  eye:1.36,aim:0,returnKick:0,crouch:false,deployAt:-1,reviving:-1,aid:0,reviver:-1})
 if(b.gun===4){b.gun=b.primary;b.mag=b.ammo[0]}
 if(g.conquest)g.tickets[b.team]=Math.min(g.limit||180,g.tickets[b.team]+1)
 p.score+=100;p.revives++
 if(p.human)p.support=clamp(p.support+14,0,100)
 p.reviving=-1;p.aid=0
 g.emit('rescue',{u:p,b})
 return true
}
export function cancelAid(g,p){
 const b=g.units[p.reviving]
 if(b?.reviver===p.id)b.reviver=-1
 p.reviving=-1;p.aid=0
}
export function assist(g,p,b,dt){
 if(!b||b.hp||!b.rescuable||b.reviver!==-1&&b.reviver!==p.id){
  cancelAid(g,p)
  return false
 }
 if(p.reviving!==b.id){cancelAid(g,p);p.reviving=b.id}
 b.reviver=p.id
 p.aid+=dt*(p.primary===1?1.45:1)/reviveDuration
 p.cool=Math.max(p.cool,.1);p.reload=0;p.sprint=false;p.aim=0
 if(p.aid>=1)rescue(g,p,b)
 return true
}
export function casualtyUpdate(g,b){
 cancelAid(g,b)
 b.rescuable=!!b.grounded&&!b.vault&&!b.car&&b.gun!==4
 b.reviver=-1;b.vault=b.slide=b.melee=b.vx=b.vz=b.vy=0;b.reach=null
 b.sprint=false;b.aim=0
}
