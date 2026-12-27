import {T} from './mesh.js'
import {walkable,clamp} from './level.js'

const mix=(a,b,t)=>a+(b-a)*t
const ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const target=new T.Vector3(),inverse=new T.Quaternion()
const sole=new T.Quaternion(),angles=new T.Euler()

// Keep the pelvis over the casualty's actual rescue location. Find space
// for the shoulders, pack and soles once, when the soldier goes down.
// Record only presentation state. No hitboxes or network state are moved.
export function fallDirection(u,objects){
 if(!objects)return 0
 const side=u.id%2?1:-1
 for(const angle of [0,.57*side,-.57*side,1.23*side,-1.23*side,1.57*side,2.22*side,-2.22*side,Math.PI]){
  const dx=-Math.sin(u.yaw+angle),dz=Math.cos(u.yaw+angle)
  const open=d=>walkable(objects,u.x+d*dx,u.z+d*dz,.31,u.y)
  if(open(.46)&&open(.88)&&open(-.37)&&open(-.73))return angle
 }
 return 0
}

export function recoveryPose(rig,u,t,objects){
 const frame=rig.casualty??={weight:0,fold:0,offset:0,aid:0}
 const start=u.downAt??0
 const dt=t-rig.time
 const close=dt>=0&&dt<.34&&Math.hypot(u.x-rig.lastX,u.z-rig.lastZ)<.86
 const was=frame.aid
 frame.aid=u.hp&&u.reviving>=0?1:0
 if(close)frame.aid=mix(was,frame.aid,1-Math.exp(-dt*22))
 if(!u.hp){
  if(frame.start!==start||!rig.down){
   frame.offset=fallDirection(u,objects)
   frame.start=start
  }
  const age=Math.max(0,t-start)
  // The knees fold first. The shoulders settle slightly after the pack.
  frame.fold=ease(age,.014,.308)
  frame.weight=ease(age,.057,.483)
  frame.bounce=Math.sin(Math.PI*clamp((age-.42)/.21))*.022
  frame.release=null
 }else if(frame.weight>0||frame.fold>0){
  if(frame.release==null){
   frame.release=t
   frame.source=frame.weight
   frame.legs=frame.fold
  }
  // A respawn may put the unit somewhere else. Only blend a real
  // on-the-spot rescue and let movement quickly take priority.
  const remain=close?1-ease(t-frame.release,0,u.speed>.3?.168:.325):0
  frame.weight=frame.source*remain
  frame.fold=frame.legs*remain
  frame.bounce=0
 }
 return frame
}

export function settle(rig,skin,u,t,solveLeg){
 const {fold,weight:k,offset,bounce}=rig.casualty
 const root=skin.root
 root.rotation.set(0,0,0)
 if(!fold&&!k)return
 const s=u.id%2?1:-1
 const breathing=u.rescuable?.009*Math.sin(t*4.11+u.id):0
 const sag=.277*fold*(1-k)
 // The packs differ in thickness. Use the same support height at all
 // distances so a detail switch cannot make a fallen soldier jump.
 const h=(u.primary===1?.398:.375)+breathing+bounce
 root.position.y=mix(root.position.y-sag,h,k)
 root.position.z=mix(root.position.z,.086*fold*(1-k),fold)
 root.rotation.set(1.566*k,0,s*.062*k,'XYZ')
 rig.m.rotation.y-=offset*k
 inverse.copy(root.quaternion).invert()
 for(const [i,leg] of skin.legs.entries()){
  const bent=leg.side===s
  const {thigh,shoe}=leg
  // Drive the ankle in ground space. Transform back into the rolling
  // pelvis before solving the two bones so a boot never follows the pack
  // through the floor. The trailing leg stays more tightly folded.
  const stretch=k*k*(3-2*k)
  const end=bent?.468:.687
  const pitch=1.419*k,twist=leg.side*(bent?.19:.47)*k
  const height=.092*Math.cos(pitch)+.099*Math.sin(pitch)+.009*k
  const foot=rig.feet[i]
  const forward=mix(foot.forward,end,stretch)
  target.set(mix(foot.side,leg.side*(bent?.31:.222),k),height-root.position.y,-forward)
  target.applyQuaternion(inverse).sub(thigh.position)
  solveLeg(leg,target.x,-target.y,-target.z,0)
  sole.setFromEuler(angles.set(pitch,twist,0,'XYZ')).premultiply(inverse)
  shoe.quaternion.multiply(sole)
  rig.feet[i].pressure=0
 }
 // A wider conservative sphere contains both boots and the raised barrel
 // when the long axis of the model becomes horizontal.
 skin.body.boundingSphere.radius=Math.max(1.88,skin.body.boundingSphere.radius)
}
