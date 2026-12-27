import {clamp} from './level.js'

// Structural cover resists rifles but can be removed by cannon fire, a
// direct grenade, a chain reaction or the battery. IDs are fixed per map.
const toughness={
 wall:144,gabion:139,barrier:133,divider:126,bollard:160,
 panel:196,counter:112,vendor:93,tank:245
}
export function enableBreach(g){
 for(const o of g.objects){
  const hp=toughness[o.kind]
  // Long perimeter barriers protect the map edge and never collapse.
  if(!hp||o.kind!=='tank'&&Math.max(o.d,o.w)>7.7)continue
  o.structural=true
  o.brokenAt=-1
  o.capacity=o.hp=hp
 }
}
// Use the closest point on the volume. In particular a tall rooftop stops
// indirect fire and won't damage scenery one floor directly underneath it.
export function standoff(p,o){
 const x=clamp(p.x,o.left,o.right),y=clamp(p.y,o.y,o.top),z=clamp(p.z,o.near,o.far)
 return Math.hypot(x-p.x,y-p.y,z-p.z)
}
export function erode(g,o,amount,source,blast){
 if(!Number.isFinite(o.hp)||o.hp<=0)return
 if(o.structural&&!blast)amount*=o.kind==='vendor'?.54:o.kind==='tank'?.21:.112
 o.hp=Math.max(0,o.hp-amount)
 if(o.hp>0)return
 o.brokenAt=g.time;g.routes.dirty=true;g.emit('break',{o})
 if(o.kind==='sedan'||o.kind==='van')g.explode({x:o.x,y:1.14,z:o.z},6.65,133,source,'車両爆発')
 if(o.kind==='drum')g.explode({x:o.x,y:.7,z:o.z},7,145,source,'ドラム缶')
 if(o.kind==='tank')g.explode({x:o.x,y:2.2,z:o.z,fuel:true},12,210,source,'燃料爆発')
}
export function blastScenery(g,p,r,force,source){
 for(const o of g.objects){
  if(!Number.isFinite(o.hp)||o.hp<=0)continue
  const d=standoff(p,o)
  if(d>=r)continue
  erode(g,o,force*(1-.76*d/r),source,true)
 }
}
