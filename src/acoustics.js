import {clamp,wallHit} from './level.js'
import {inShop} from './city.js'
import {patrol} from './airlift.js'

export const recordings=['rifle','vx','mr','sidearm','cannon','pump','launch']
const trim=[.074,0,0,0,0,0,0]
const volume=[.58,.81,.58,.87,.95,.91,.92]

// A room-dependent early-reflection send. The delay lines do not feed
// themselves, so ringing can never accumulate during sustained fire.
export class AcousticField{
 constructor(c,sink){
  this.listener=null;this.interior=false
  this.effects=c.createGain()
  this.effects.connect(sink)
  const low=(hz,output)=>{
   const f=c.createBiquadFilter()
   f.type='lowpass';f.frequency.value=hz;f.Q.value=.38;f.connect(output);return f
  }
  this.distant=low(3820,this.effects)
  this.muffled=low(1270,this.effects)
  this.suppressed=low(2320,this.effects)
  this.close=c.createGain()
  this.close.connect(this.effects)
  this.room=c.createGain();this.room.gain.value=0
  this.close.connect(this.room)
  const scatter=low(4130,this.effects)
  for(const [seconds,pan,amount] of [[.033,-.79,.187],[.056,.63,.154],[.089,-.29,.108],[.123,.56,.078],[.179,-.13,.048]]){
   const echo=c.createDelay(.2),pos=c.createStereoPanner(),gain=c.createGain()
   echo.delayTime.value=seconds;pos.pan.value=pan;gain.gain.value=amount
   this.room.connect(echo).connect(gain).connect(pos).connect(scatter)
  }
 }
 locate(g,t){
  this.listener=g.me.drone||g.me
  this.g=g
  const p=this.listener
  const inside=!g.me.drone&&(g.snow&&Math.abs(p.x)<10.5&&Math.abs(p.z)<10.5||g.night&&inShop(p)||g.range)
  if(this.interior!==inside){
   this.interior=inside
   this.room.gain.setTargetAtTime(inside?1:g.night?.31:.16,t,.26)
  }
 }
 position(src,p=this.listener){
  if(!src||!p)return {pan:0,range:0}
  const dx=src.x-p.x,dz=src.z-p.z,dy=(src.y||0)+(src.eye||0)-p.y-(p.eye||0)
  const range=Math.hypot(dx,dy,dz)
  return {range,pan:clamp((dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))/(range+.11),-1,1)}
 }
 occluded(src){
  const p=this.listener
  if(!p||!this.g)return false
  const y=p.y+(p.eye||0)
  return !!wallHit(this.g.objects,p.x,y,p.z,src.x-p.x,(src.y||0)+(src.eye||.6)-y,src.z-p.z,.976).obj
 }
}
export function weaponSound(mix,e,g){
 if(!mix.ctx)return
 const p=g.me.drone||g.me,a=mix.field
 const {range,pan}=a.position(e.u,p)
 const own=p===e.u,k=e.gun,quiet=!!e.quiet
 const rnd=Math.random(),file=recordings[k]
 const pitch=([1,1.028,.98,1.08,.926,.921,.956][k]+(rnd-.5)*(own?.088:.14))*(own?1:.94)
 const near=own||range<12
 const canHear=range<(quiet?24:k===4?120:80)
 const blocked=!own&&canHear&&a.occluded(e.u)
 if(own||canHear){
  const channel=quiet?a.suppressed:blocked?a.muffled:near?a.close:a.distant
  const level=volume[k]*(own?1:(blocked?.32:.71)/(1+range*.119))*(quiet?.43:1)
  // Strength of nearby reports varies with direction as well as distance.
  mix.play(file,level,pitch*(quiet?.87:1),pan,trim[k],quiet?.268:undefined,own?0:range/343,channel)
  if((k===1||k===3)&&near&&!quiet)mix.play('rifle',level*(k===3?.15:.24),k===3?1.26:1.42,pan,.102,.57,range/343,channel)
  if(k===5){
   mix.play('launch',level*.69,.92,pan,0,.8,range/343,channel)
   if(own){
    mix.play('reload',.51,.91,.13,2.41,.8,.235)
    mix.play('mr',.32,.75,-.11,0,.9,.008,channel)
   }
  }
  if(own&&!p.car)mix.play('shell',.16,.85+rnd*.31,.55,.33,1.1,.27)
 }
 // Closest point on the bullet path, measured at ear height in 3-D.
 if(e.u.team&&!e.hit&&range<59&&!g.me.drone){
  const vx=e.point.x-e.u.x,vy=e.point.y-e.u.y-e.u.eye,vz=e.point.z-e.u.z
  const dx=p.x-e.u.x,dy=p.y+p.eye-e.u.y-e.u.eye,dz=p.z-e.u.z
  const along=clamp((dx*vx+dy*vy+dz*vz)/(vx*vx+vy*vy+vz*vz+.01))
  const d=Math.hypot(dx-vx*along,dy-vy*along,dz-vz*along)
  if(d<1.97&&along>.07&&mix.ctx.currentTime>(mix.nextCrack||0)){
   const fly=mix.play('flyby',.47*(1-d*.31),.84+rnd*.31,-pan,.05,.65)
   if(fly){
    fly.pos.pan.linearRampToValueAtTime(pan,mix.ctx.currentTime+.16)
    mix.nextCrack=mix.ctx.currentTime+.115
   }
  }
 }
 const strike=a.position(e.point,p)
 if(!e.hit&&e.solid&&strike.range<7)mix.play('impact',.19/(1+strike.range*.19),.8+rnd*.5,strike.pan,0,.58,strike.range/343,a.close)
}
export function movingSources(mix,g,set){
 const p=g.me.drone||g.me,a=mix.field
 let near=0,velocity=0,pan=0
 for(const car of g.cars)if(car.occupied){
  const rel=a.position(car)
  const vol=.61/(1+rel.range*.154)
  if(vol>near){near=vol;velocity=car.speed;pan=rel.pan}
 }
 const pace=clamp(Math.abs(velocity)/7.1)
 set(mix.loops.tread?.gain,(p.car?.86:near*.71)*pace,.134)
 set(mix.positions.tread?.pan,pan,.097)
 set(mix.sources.tread?.playbackRate,.68+pace*.63,.093)
 set(mix.loops.motor?.gain,p.car?.62:near,.12)
 set(mix.positions.motor?.pan,pan,.1)
 set(mix.sources.motor?.playbackRate,.76+Math.abs(velocity)*.058,.2)
 let closest=Infinity,speed=0,dir=0
 let rotor=a.position(patrol(g))
 for(const u of g.units)if(u.drone){
  const b=u.drone,rel=a.position(b)
  if(b.heavy){
   if(p!==b&&rel.range<rotor.range)rotor=rel
  }else if(rel.range<closest){
   closest=rel.range;speed=b.speed;dir=rel.pan
  }
 }
 set(mix.loops.fan?.gain,closest<31?.86/(1+closest*.092):0,.14)
 set(mix.sources.fan?.playbackRate,.92+.019*speed,.11)
 set(mix.positions.fan?.pan,dir,.13)
 set(mix.loops.rotor?.gain,g.range?0:(p.heavy?.97:6.56/(1+.05*rotor.range)),.33)
 set(mix.positions.rotor?.pan,rotor.pan,.2)
 set(mix.loops.cabin?.gain,p.heavy?.56:0,.22)
 set(mix.sources.cabin?.playbackRate,p.heavy?.93+p.speed*.008+p.vy*.004:1,.19)
}
