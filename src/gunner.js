import {angle,carHit,clamp,intersect,wallHit} from './level.js'
import {floorRange,obscured} from './ordnance.js'

// The rangefinder measures a point in world space. It never reveals the
// identity of an unspotted soldier and cannot see through smoke.
export function rangeReading(g){
 const p=g.me,x=p.x,y=p.y+p.eye,z=p.z
 const dx=Math.sin(p.yaw)*Math.cos(p.pitch),dy=Math.sin(p.pitch),dz=-Math.cos(p.yaw)*Math.cos(p.pitch)
 let {d}=wallHit(g.objects,x,y,z,dx,dy,dz,floorRange(g,x,y,z,dx,dy,dz,160))
 const other=g.cars[1-p.team]
 d=Math.min(d,carHit(other,x,y,z,dx,dy,dz,d))
 const ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9)
 for(const b of g.units){
  if(b.team===p.team||b.hp<=0||b.car)continue
  d=Math.min(d,intersect(x,y,z,ix,iy,iz,{left:b.x-.34,right:b.x+.34,near:b.z-.34,far:b.z+.34,y:b.y,top:b.y+b.eye+.24},d))
 }
 return d>=160||obscured(g,x,y,z,dx*d,dy*d,dz*d)?null:d
}
const green='#b2f1ce',haze='#b3eacba3',amber='#ffc461',ink='#072020c2'
const degree=180/Math.PI
export function bearing(rad){
 return String((Math.round(rad*degree)%360+360)%360).padStart(3,'0')
}
export function gunner(h,g){
 const p=g.me,c=h.c,car=g.car,hull=car.yaw-p.yaw
 const compact=h.touch||h.h<550||h.w<840
 const d=rangeReading(g),az=bearing(p.yaw)
 const warn=d!==null&&d<5
 const lead=warn?amber:green
 c.save()
 c.shadowColor='#031411b0';c.shadowBlur=3
 const gap=14+clamp(p.cool/.235)*15
 for(let i=0;i<4;i++){
  c.rotate(Math.PI/2)
  h.line(24,0,60,0,haze,1.5)
  h.line(gap,0,gap+5,0,lead,1.8)
  for(let j=0;j<3;j++)h.line(33+j*11,-3,33+j*11,3,haze,1)
  h.circle(0,0,39,haze,1,-.51,.51)
 }
 h.line(-4,0,4,0,lead,1.8);h.line(0,-4,0,4,lead,1.8)
 h.circle(0,0,2.2,h.dot||amber)
 const small=compact?12:14,wide=compact?72:84
 if(h.w>420){
  const q=wide+8
  h.rect(-q-60,-13,60,26,ink)
  h.rect(q,-13,60,26,ink)
  h.text(az+'°',-q-30,1,small+3,green)
  h.text(d===null?'—  M':(d<10?d.toFixed(1):Math.round(d))+' M',q+30,1,small+3,lead)
  if(!compact){
   h.text('AZ',-q-30,-24,12,green)
   h.text('RNG',q+30,-24,12,green)
  }
 }
 if(!compact&&h.w>960){
  const dx=Math.min(313,h.w*.234)
  const pitch=p.pitch*degree,base=Math.floor(pitch/2)*2
  for(let i=-5;i<=6;i++){
   let tick=base+i*2,y=(pitch-tick)*9
   if(Math.abs(y)>90)continue
   h.line(dx-(tick%10?6:14),y,dx,y,haze,1.3)
   if(tick%10===0)h.text(tick,dx+10,y,13,green,'left')
  }
  h.line(dx-14,0,dx+3,0,amber,2.5)
  h.text('EL',dx,-112,13,green)
  // Sixteen feed indicators follow the two independent breeches.
  for(let i=0;i<16;i++){
   const filled=i<(p.reload?Math.floor(16*(1-p.reload/3.1)):p.mag)
   h.rect(-dx-5,77-i*10.5,i%4===3?19:13,6,filled?(p.reload||p.mag<5?amber:green):'#cadaec5e')
  }
  h.text('HE',-dx,-112,13,green)
 }
 c.restore()
 if(!compact){
  const y=Math.min(205,h.h*.335)
  c.save();c.translate(0,y)
  h.circle(0,0,37,ink)
  h.circle(0,0,35,haze,1)
  c.rotate(hull)
  h.rect(-11,-19,22,38,'#80b0a8')
  for(let s of [-1,1])h.rect(13*s-1.5,-16,3,32,'#c5e9db')
  h.line(-6,-24,0,-30,green,2);h.line(0,-30,6,-24,green,2)
  c.rotate(-hull)
  h.circle(0,0,10,'#0d292b');h.rect(-1.5,-29,3,21,amber)
  h.circle(0,0,5,amber)
  const turn=Math.round(angle(hull)*degree)
  h.text(turn?(turn<0?'◀  ':'')+Math.abs(turn)+'°'+(turn>0?'  ▶':''):'0°',-67,1,15,green)
  h.text(Math.round(car.speed*3.6)+' km/h',81,1,16,green)
  c.restore()
 }
}
