import {T,v} from './mesh.js'
import {clamp} from './level.js'
import {weapon} from './attachments.js'

const pi=Math.PI
const ease=(a,b,t)=>T.MathUtils.smoothstep(t,a,b)
const windowed=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t))
const axis=v(0,-1,0),aim=v(),normal=v(),elbow=v(),tip=v(),grip=v(),hold=v()
const spin=new T.Quaternion,torso=new T.Quaternion,rest=new T.Quaternion
const targetRotation=new T.Quaternion(),angles=new T.Euler()
const mix=(a,b,k)=>a+(b-a)*k

// Two-bone IK in chest space. Project the pole onto the plane normal to
// the shoulder-to-hand vector. Keeping a nonzero bend removes elbow pops
// when the support hand is nearly at full extension.
export function reach(arm,target,handRotation,flair=0){
 const {shoulder:a,elbow:b,wrist:c,side:s}=arm
 const upper=-b.position.y,lower=-c.position.y
 aim.subVectors(target,a.position)
 const d=clamp(aim.length(),Math.abs(upper-lower)+.002,upper+lower-.003)
 if(aim.lengthSq()<1e-10)aim.set(0,0,-1)
 aim.normalize()
 normal.set(s*(.61+flair),-1,.32)
 normal.addScaledVector(aim,-normal.dot(aim))
 if(normal.lengthSq()<1e-7)normal.crossVectors(aim,axis)
 normal.normalize()
 const along=(upper*upper+d*d-lower*lower)/(2*d)
 elbow.copy(aim).multiplyScalar(along).addScaledVector(normal,Math.sqrt(Math.max(0,upper*upper-along*along)))
 tip.copy(aim).multiplyScalar(d).sub(elbow)
 a.quaternion.setFromUnitVectors(axis,elbow.normalize())
 spin.setFromUnitVectors(axis,tip.normalize())
 b.quaternion.copy(a.quaternion).invert().multiply(spin)
 c.quaternion.copy(spin).invert().multiply(handRotation)
}

// Load phase is derived from simulation time, including extended magazines
// and remote snapshots. The support hand follows the magazine bone until
// it seats, then returns to the handguard. Weapon stays held by the right hand.
export function upperBody(s,u,rig,t,lean,dying){
 const j=s.joints,w=j.Weapon,mag=j.Magazine
 const {amount,phase}=rig,step=Math.sin(phase*2*pi)
 const aid=rig.casualty?.aid||0
 const press=Math.sin(clamp(u.aid||0)*3*pi)**2
 const restPose=s.team?-.13:.08
 const idle=1-dying
 lean=mix(lean,-.216,dying)
 const shot=u.recoil*idle,ads=u.aim*idle
 const reload=u.reload?clamp(1-u.reload/weapon(u).reload):0
 const load=windowed(reload,0,.23,.76,1)*idle
 const swap=windowed(reload,.14,.32,.7,.93)*idle
 const pull=windowed(reload,.3,.46,.53,.689)
 const low=(u.drone||u.reviving>=0)?1:0
 const run=amount*clamp((u.speed-2.16)*.43)*(1-ads)
 const vault=u.vault?Math.sin(clamp(u.vault/.44)*pi):0
 const hit=u.melee?windowed(1-u.melee/.64,.06,.26,.29,.72):0
 const settle=clamp(run*.76+low*.92+dying+vault)
 const breath=Math.sin(t*2.8+u.id)*.0041*(1-amount)
 const yaw=mix((1-ads)*(.075*step*amount-.213),.046,dying)
 const roll=-.041*amount*Math.cos(phase*2*pi)-.078*amount*rig.side
 j.Spine.rotation.set(lean*.52,yaw*.32,roll*.64,'YXZ')
 j.Chest.rotation.set(lean*.48,yaw*.68,roll*.36,'YXZ')
 torso.multiplyQuaternions(j.Spine.quaternion,j.Chest.quaternion).invert()
 const look=mix((1-ads)*(.108*Math.sin(t*1.32+u.id*7)+step*amount*.041),u.id%2?.36:-.32,dying)
 const head=mix(clamp(u.pitch*.62,-.58,.61)-.154*load-.127*settle,.248,dying)-aid*.32
 j.Neck.rotation.set(-lean*.48+head*.37+.19*dying,look*.41,-.054*ads,'YXZ')
 j.Head.rotation.set(-lean*.52+head*.63-.19*dying,-yaw+look*.59,-.123*ads-.111*load,'YXZ')
 j.Head.position.x=.017+.026*ads
 const id=s.gunId,launcher=id===6,pistol=id===3
 const stock=launcher?.184:pistol?.104:.146
 w.position.set(stock-.048*ads-.064*load+step*.017*run,
   .213+.031*ads-.026*load-.039*settle+breath+.012*shot,
   -.053+.027*shot-.021*load-.088*hit-(pistol?.134:0))
 // Stabilise in world pitch even when the spine leans into a sprint.
 // Long muzzles should clear the floor when a kneeling character looks down.
 const length=id===2?1.111:id===1?.782:id===3?.495:id===0?.94:.854
 const clearance=s.root.position.y+.136+.192*Math.cos(lean*.52)+.18*Math.cos(lean)-.138
 const reachAngle=-Math.asin(clamp(clearance/(length+(s.mod===3?.17:0))))
 const pitch=clamp(u.pitch,-1.19,1.23)+shot*.061-settle*.73+.153*load-.087*(1-ads)+breath
 w.rotation.set(Math.max(reachAngle,pitch),
  -.008+.319*settle+.124*load+step*.027*amount-.172*hit,
  -.483*load+.221*settle+.286*hit+.027*step*amount,'YXZ')
 w.quaternion.premultiply(torso)
 if(aid>0){
  w.position.lerp(tip.set(.247,.139,-.088),aid)
  w.quaternion.slerp(targetRotation.setFromEuler(angles.set(-.278,-.256,.44,'YXZ')).premultiply(torso),aid)
 }
 if(dying>0){
  w.position.lerp(tip.set(.305,.085,-.245),dying)
  w.quaternion.slerp(targetRotation.setFromEuler(angles.set(-.791+restPose,1.545,.837,'YXZ')),dying)
 }
 mag.position.set(-.054*pull,-.055-.179*pull,-.394+.076*pull)
 mag.rotation.set(-.18*pull,.15*pull,.36*pull)
 const [left,right]=s.arms
 grip.set(.042,launcher?-.101:-.066,-.181).applyQuaternion(w.quaternion).add(w.position)
 reach(right,grip,w.quaternion,.43*(1-load))
 if(pistol)hold.set(-.05,-.082,-.169)
 else if(launcher)hold.set(-.069,-.116,-.462)
 else if(s.mod===1)hold.set(-.062,-.103,id===1?-.423:-.459)
 else hold.set(-.069,id===5?-.069:-.044,id===1?-.417:id===5?-.463:-.452)
 if(swap>0){
  if(id<3)grip.set(-.066,-.08,.079).applyQuaternion(mag.quaternion).add(mag.position)
  else grip.set(-.063,-.157-.054*pull,-.232)
  hold.lerp(grip,swap)
 }
 hold.applyQuaternion(w.quaternion).add(w.position)
 if(vault>0)hold.lerp(grip.set(-.225,-.243,-.394),vault)
 if(low)hold.set(-.086,-.24,-.324)
 if(aid>0)hold.lerp(grip.set(-.344,.068-.064*press,-.485-.068*press),aid)
 if(dying>0)hold.lerp(grip.set(-.497,-.212,.089),dying)
 rest.setFromAxisAngle(axis,.27*swap).premultiply(w.quaternion)
 if(aid>0)rest.slerp(targetRotation.setFromEuler(angles.set(-.59,.047,-1.47)),aid)
 if(dying>0)rest.slerp(targetRotation.setFromEuler(angles.set(-1.35,.34,-.83)),dying)
 reach(left,hold,rest,.18)
 right.fingers[0].rotation.y=.27*shot
 left.thumb.rotation.x=.27*swap
 for(let i=0;i<4;i++){
  left.fingers[i].rotation.z=(.77*pull-.59*swap-.75*vault-.94*aid-.58*dying)*(1-i*.086)
  if(i)right.fingers[i].rotation.y=-.178*load
 }
}
