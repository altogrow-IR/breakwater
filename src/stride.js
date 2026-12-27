import {upperBody} from './articulation.js'
import {recoveryPose,settle} from './recovery-pose.js'
import {T,v} from './mesh.js'
import {angle,clamp} from './level.js'

const pi=Math.PI,turn=2*pi,tilt=new T.Quaternion,axis=v(1,0,0)
const mix=(a,b,t)=>a+(b-a)*t
const approach=(a,b,t)=>a+angle(b-a)*t

export function bindRig(model){
 model.body=model.children[0]
 model.head=model.getObjectByName('helmet')
 model.arms=model.getObjectByName('shoulders')
 model.legs=[1,2].map((i,id)=>{
  const thigh=model.children[i],shin=thigh.children[1]
  const shoe=shin.getObjectByName('boot')
  const leg={thigh,shin,shoe,side:id?1:-1,upper:-shin.position.y,lower:-shoe.position.y}
  thigh.rotation.order='ZXY'
  return leg
 })
 return model
}

// With the knee constrained to the leg's sagittal plane, two lengths and
// the requested ankle position determine both bending angles. A slight
// reserve short of full extension keeps the knees from flipping at speed.
export function solveLeg(leg,dx,down,forward,heel){
 const {upper:a,lower:b,thigh,shin,shoe}=leg
 const plane=Math.hypot(dx,down)
 const d=clamp(Math.hypot(plane,forward),Math.abs(a-b)+.01,a+b-.002)
 const knee=-Math.acos(clamp((d*d-a*a-b*b)/(2*a*b),-1,1))
 const hip=Math.atan2(forward,plane)+Math.acos(clamp((a*a+d*d-b*b)/(2*a*d),-1,1))
 thigh.rotation.set(hip,0,Math.atan2(dx,down),'ZXY')
 shin.rotation.x=knee
 shoe.quaternion.multiplyQuaternions(thigh.quaternion,shin.quaternion).invert()
 shoe.quaternion.multiply(tilt.setFromAxisAngle(axis,heel))
}

export function resetStride(rig){
 rig.time=-1;rig.phase=0;rig.forward=1;rig.side=0;rig.amount=0;rig.duck=0;rig.yaw=0
 rig.feet=[{},{}];rig.fall=0;rig.casualty=null;rig.down=false
 if(rig.skin)rig.skin.level=-1
}
function locomote(rig,u,t){
 const elapsed=t-rig.time
 const dx=u.x-rig.lastX,dz=u.z-rig.lastZ,travel=Math.hypot(dx,dz)
 const first=rig.time<0||elapsed<0||elapsed>.33||travel>2.8||rig.down&&u.hp>0
 const weight=first?1:1-Math.exp(-Math.max(0,elapsed)*21)
 const moving=u.hp>0&&!u.vault&&!u.slide&&(u.vy||0)===0
 const target=moving?clamp(u.speed/2.6):0
 rig.amount=mix(rig.amount,target,weight)
 rig.duck=mix(rig.duck,u.hp?clamp((1.62-u.eye)/.6):0,weight)
 if(first){
  rig.forward=1;rig.side=0;rig.phase=u.id*.567%1;rig.yaw=u.yaw
 }else if(travel>.0002&&moving){
  const lx=(Math.cos(u.yaw)*dx+Math.sin(u.yaw)*dz)/travel
  const ahead=(Math.sin(u.yaw)*dx-Math.cos(u.yaw)*dz)/travel
  rig.side=mix(rig.side,lx,weight);rig.forward=mix(rig.forward,ahead,weight)
 }
 const lateral=Math.abs(rig.side)
 const speed=clamp(u.speed/4.31)
 // Reduce stride length for strafing. Scale the rate by actual path length
 // instead of frame count, which also works at the network's update rate.
 const length=(1.27+.52*speed+.17*Number(!!u.sprint))*(1-.28*lateral)*(1-.24*rig.duck)
 if(!first&&moving)rig.phase=(rig.phase+travel/length)%1
 rig.length=length;rig.time=t;rig.lastX=u.x;rig.lastZ=u.z;rig.down=u.hp<=0
 rig.yaw=approach(rig.yaw,u.yaw,weight)
}
function feet(rig,active,u,hip,lift){
 const {amount,duck,phase}=rig
 const side=Math.abs(rig.side)
 const contact=.47-.104*clamp(u.speed/5)
 const jump=u.vault?Math.sin(clamp(u.vault/.44)*pi):clamp(Math.abs(u.vy)*.18)
 const slide=clamp((u.slide||0)*8)
 for(const [index,leg] of active.legs.entries()){
  const {thigh,side:s}=leg
  const a=(phase+index*.5)%1
  const swing=clamp((a-contact)/(1-contact)),h=Math.sin(pi*swing)
  const walk=amount*rig.length*contact*(a<contact?.5-a/contact:swing*swing*(3-2*swing)-.5)
  const footLift=h*amount*(.067+.149*clamp(u.speed/4.5))*(1-.39*duck)+jump*(s>0?.285:.168)
  let forward=walk*rig.forward+s*.045*(1-amount)+jump*s*.146
  let x=s*(.044+duck*.091+amount*side*.065)+walk*rig.side
  forward=mix(forward,.357+s*.183,slide)
  if(rig.skin){
   // Park the hips behind the ankles while crouching. The lead boot
   // extends in a slide and the trailing boot folds under the pelvis.
   forward+=duck*.113*(1-slide)-s*.169*(1-amount)*(1-slide)
   x+=(1-amount)*s*.037
   forward=mix(forward,s<0?.737:.423,slide)
  }
  const down=hip-lift-footLift
  const heel=-.48*amount*h*(1-swing)+jump*.16
  thigh.position.y=rig.skin?0:hip
  solveLeg(leg,x,down,forward,heel)
  const target=rig.feet[index],yaw=rig.yaw,dx=thigh.position.x+x
  target.forward=forward;target.side=dx
  if(rig.skin)forward-=active.root.position.z
  target.x=u.x+Math.cos(yaw)*dx+Math.sin(yaw)*forward
  target.z=u.z+Math.sin(yaw)*dx-Math.cos(yaw)*forward
  target.pressure=clamp(1-footLift*4.8)
 }
}
export function animateRig(rig,u,t,close,objects){
 if(rig.time==null)resetStride(rig)
 if(rig.skin)recoveryPose(rig,u,t,objects)
 locomote(rig,u,t)
 const {m,shadow,levels,phase,amount:move,duck,skin}=rig
 const fall=u.hp?0:clamp((t-(u.downAt??0))*3.16)
 const wave=Math.sin(phase*turn),dip=Math.cos(phase*turn*2)
 const bob=move*(.023*dip-.047)-.018*move*move
 const breath=Math.sin(t*2.82+u.id)*.005*(1-move)
 const slide=clamp((u.slide||0)*8)
 const hip=skin?.867+bob*(1-.67*duck)-duck*.452-slide*.198+breath:.899+bob-.455*duck+.011*breath
 const torso=hip-.918
 const dying=skin?rig.casualty.weight:fall*fall*(3-2*fall)
 const kneel=u.reviving>=0||!!u.drone
 const lean=clamp(u.pitch*.32,-.233,.208)-.082*move+u.recoil*.028-.13*duck-(kneel?.195:0)
 m.position.set(u.x,u.y+dying*.217,u.z)
 m.rotation.set(1.56*dying,-rig.yaw,.15*dying*(u.id%2?1:-1),'YXZ')
 shadow?.position.set(u.x,u.y+.025,u.z)
 rig.fall=fall
 if(skin){
  m.position.y=u.y
  m.rotation.set(0,-rig.yaw,0,'YXZ')
  skin.body.boundingSphere.radius=skin.gunId===2?1.8:1.62
  skin.root.position.set(0,hip,.049+.153*duck+.041*slide)
  const bending=clamp(lean-.396*duck-.108*slide-.119,-.87,.21)
  upperBody(skin,u,rig,t,bending,dying)
  feet(rig,skin,u,hip,.092)
  settle(rig,skin,u,t,solveLeg)
  return
 }
 levels[0].visible=!close;levels[1].visible=close
 const active=levels[+close],body=active.body
 body.rotation.set(lean,.081*wave*move*(1-u.aim*.72),-.033*move*Math.cos(phase*turn)-.097*move*rig.side,'YXZ')
 body.position.set(body.rotation.z*1.05,torso+breath+.94*(1-Math.cos(lean)),-Math.sin(lean)*.982)
 if(active.arms){
  const load=u.reload?Math.sin(clamp(u.reload/2.05)*pi):0
  const run=move*clamp((u.speed-2)*.53)*(1-u.aim)
  const resting=clamp(run*.51+(kneel?.82:0)+.93*dying)
  active.arms.rotation.set(clamp(u.pitch-lean,-1.07,1.08)+u.recoil*.073-resting*.68-.46*load,
    resting*.37+wave*.052*move,.57*load+.16*resting,'YXZ')
  active.arms.position.z=.051*u.recoil
  active.head.rotation.set(clamp(u.pitch*.46,-.36,.4)-.116*load-.14*resting,
    (1-u.aim)*(.119*Math.sin(t*1.64+u.id*12)+.045*wave*move),-.033*load)
 }
 feet(rig,active,u,hip,close?.113:.122)
}
