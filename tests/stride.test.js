import test from 'node:test'
import assert from 'node:assert/strict'
import {T,v} from '../src/mesh.js'
import {soldier} from '../src/models.js'
import {operator} from '../src/infantry.js'
import {bindRig,resetStride,animateRig,solveLeg} from '../src/stride.js'
import {Battle} from '../src/sim.js'

function createRig(){
 const m=new T.Group,shadow=new T.Group
 const levels=[bindRig(soldier(0).clone()),bindRig(operator(0).clone())]
 for(let layer of levels)m.add(layer)
 return {m,shadow,levels}
}

test('leg solution reaches ground and maintains boot pitch on either side',()=>{
 const rig=createRig()
 for(const model of rig.levels){
  for(const leg of model.legs){
   for(const [x,y,z] of [[.03,.62,.17],[-.12,.58,.27],[.13,.68,-.25],[0,.74,-.2],[0,.54,0],[.06,.32,.13]]){
    solveLeg(leg,x,y,z,.087)
    const target=leg.shoe.getWorldPosition(v()).sub(leg.thigh.getWorldPosition(v()))
    assert.ok(v(x,-y,-z).distanceTo(target)<.00001)
    assert.ok(leg.shin.rotation.x<0)
    const q=leg.shoe.getWorldQuaternion(new T.Quaternion())
    assert.ok(q.angleTo(new T.Quaternion().setFromAxisAngle(v(1,0,0),.087))<.0001)
   }
  }
 }
})
test('planted foot stays in place on forward, reverse or lateral movement',()=>{
 const rig=createRig(),g=new Battle(),p=g.me
 const point=v()
 for(let [vx,vz] of [[0,-4],[0,3],[-2,0],[2,0],[1.4,-1.4]]){
  resetStride(rig)
  Object.assign(p,{x:0,z:0,yaw:0,speed:Math.hypot(vx,vz)})
  let planted=0,error=0
  for(let i=0;i<180;i++){
   p.x+=vx/90;p.z+=vz/90
   animateRig(rig,p,i/90,true)
   const foot=rig.levels[1].legs[0].shoe.getWorldPosition(v())
   if(i>60&&rig.phase>.05&&rig.phase<.24){
    planted++;error=Math.max(error,Math.hypot(point.x-foot.x,point.z-foot.z))
   }
   point.copy(foot)
  }
  assert.ok(planted>1)
  assert.ok(error<.009,JSON.stringify({vx,vz,planted,error}))
 }
})
test('switching detail level, crouching, sliding, hurt and respawn keep geometry finite',()=>{
 const rig=createRig(),g=new Battle(),p=g.me
 for(let i=0;i<330;i++){
  if(i===112){p.inv=0;g.damage(p,114,g.units[12])}
  if(i===215)g.spawn(p)
  g.update(1/90,{x:.27,z:.82,sprint:i<65,crouch:i>=65,fire:i>278})
  for(let detail of [true,false]){
   animateRig(rig,p,g.time,detail)
   rig.m.updateMatrixWorld(true)
   rig.m.traverse(child=>assert.ok(child.matrixWorld.elements.every(Number.isFinite)))
  }
 }
})
