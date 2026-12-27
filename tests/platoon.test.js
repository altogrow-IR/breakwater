import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {T,v} from '../src/mesh.js'
import {parsePatrol,Platoon,loadoutLevel} from '../src/platoon.js'
import {animateRig,resetStride} from '../src/stride.js'
import {reach} from '../src/articulation.js'
import {Battle} from '../src/sim.js'
import {spec} from '../src/attachments.js'

async function asset(name){
 const data=fs.readFileSync(new URL('../public/models/'+name+'.glb',import.meta.url))
 return parsePatrol(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength))
}
const [bank,near]=await Promise.all([asset('patrol'),asset('vanguard')])
Object.assign(bank.parts,near.parts)
const materials=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]
function rig(team=0){
 const m=new T.Group(),platoon=new Platoon(bank,{},materials)
 const skin=platoon.create(team,m)
 const r={m,skin,shadow:new T.Group()}
 resetStride(r)
 const p=new Battle({},9243).units[team?12:1]
 Object.assign(p,{x:0,z:0,y:0,yaw:0,primary:0,gun:0})
 function step(t,lod=2){
  platoon.equip(skin,p,lod)
  animateRig(r,p,t,true)
  m.updateMatrixWorld(true)
 }
 return {platoon,skin,r,p,step}
}
test('compressed skins share bind transforms, have valid weights and fit their distance budgets',()=>{
 assert.equal(bank.bind.bones.length,29)
 assert.deepEqual(bank.bind.bones.map(b=>b.name),near.bind.bones.map(b=>b.name))
 assert.deepEqual(bank.bind.boneInverses,near.bind.boneInverses)
 const totals=new Map()
 for(const [name,g] of Object.entries(bank.parts)){
  const {position,skinIndex,skinWeight,normal,_surface}=g.attributes
  assert.equal(position.count,normal.count)
  assert.equal(position.count,_surface.count)
  assert.equal(g.index.count%3,0)
  for(const index of g.index.array)assert.ok(index<position.count)
  for(let i=0;i<skinWeight.count;i++){
   assert.ok(Math.abs(skinWeight.getX(i)+skinWeight.getY(i)-1)<1e-6)
   assert.ok(skinIndex.getX(i)<29&&skinIndex.getY(i)<29)
   if(skinWeight.getX(i)===0)assert.equal(skinIndex.getX(i),0)
   if(skinWeight.getY(i)===0)assert.equal(skinIndex.getY(i),0)
   assert.ok(_surface.getX(i)>0&&_surface.getX(i)<=10)
  }
  totals.set(name,g.index.count/3)
 }
 for(let k=0;k<3;k++)for(let team of [0,1])for(let i=0;i<3;i++){
  const size=totals.get('Body'+team+'_'+k)+totals.get('Gun'+i+'_'+k)+totals.get('Mag'+i+'_'+k)+(totals.get('Kit'+i+'_'+k)||0)
  assert.ok(size<[3600,15000,36000][k],String(size))
 }
})
test('eyes remain in the head hit zone in combat stances, knee IK plants boots',()=>{
 for(const [eye,slide] of [[1.62,0],[1.02,0],[.79,.55]]){
  const {skin,p,step}=rig()
  Object.assign(p,{eye,slide})
  for(let i=0;i<3;i++){
   step(i/90,i)
   for(const leg of skin.legs)assert.ok(Math.abs(leg.shoe.getWorldPosition(v()).y-.092)<.003)
   const lens=skin.joints.Head.localToWorld(v(0,.098,-.126))
   assert.ok(lens.y>eye-.18&&lens.y<eye+.24,JSON.stringify(lens))
   assert.ok(Math.abs(lens.x)<.34&&Math.abs(lens.z)<.34)
  }
 }
})
test('skinned feet do not skate across distance switches and kit changes',()=>{
 const {r,p,step,skin}=rig()
 p.speed=4.1
 let prev=v(),samples=0,error=0
 for(let i=0;i<200;i++){
  p.z-=p.speed/90;p.primary=p.gun=Math.floor(i/25)%3;step(i/90,i%3)
  const foot=skin.legs[0].shoe.getWorldPosition(v())
  if(i>20&&r.phase>.09&&r.phase<.29){
   error=Math.max(error,Math.hypot(foot.x-prev.x,foot.z-prev.z));samples++
  }
  prev.copy(foot)
  assert.equal(skin.gun.geometry,bank.parts['Gun'+p.gun+'_'+i%3])
 }
 assert.ok(error<.008&&samples>22,String(error))
})
test('trigger hand reaches the grip and all poses have finite skin matrices',()=>{
 const {r,p,step,skin}=rig(1)
 const right=skin.arms[1]
 for(const gun of [0,1,2,3,5,6]){
  p.gun=gun
  for(let i=0;i<110;i++){
   Object.assign(p,{recoil:i<5?.9:0,aim:i<10?1:0,reload:i<10?0:(110-i)/100*spec(gun).reload,
    pitch:Math.sin(i*.14)*1.16})
   step((gun*120+i)/90)
   const expected=skin.joints.Weapon.localToWorld(v(.042,gun===6?-.101:-.066,-.181))
   assert.ok(expected.distanceTo(right.wrist.getWorldPosition(v()))<.001)
   assert.equal(skin.mag.visible,gun<3)
   assert.ok(skin.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
   if(i===60&&gun<3)assert.ok(skin.joints.Magazine.position.y<-.17)
  }
 }
 const pos=right.shoulder.position.clone()
 reach(right,pos, new T.Quaternion())
 assert.ok(right.shoulder.quaternion.toArray().every(Number.isFinite))
 assert.equal(r.m.children.length,6)
})
test('third-person attachments follow equipment and stow for a sidearm',()=>{
 const {p,step,skin}=rig()
 for(const gun of [0,1,2])for(const mod of [0,1,2,3]){
  Object.assign(p,{primary:gun,gun,mod})
  step(0,1)
  assert.equal(skin.mount.visible,mod===1||mod===3)
  if(skin.mount.visible)assert.equal(skin.mount.geometry,bank.parts['Mod'+gun+mod+'_1'])
  assert.equal(skin.mag.geometry,bank.parts[(mod===2?'Long':'Mag')+gun+'_1'])
  step(.1,0)
  assert.equal(skin.mount.visible,false)
  p.gun=3
  step(.2,1)
  assert.equal(skin.mag.visible||skin.mount.visible,false)
 }
})
test('each unit owns its skeleton, materials and geometry shared; drop visible detail with hysteresis',()=>{
 const a=rig(),b=rig()
 a.step(0);b.step(0)
 assert.notEqual(a.skin.skeleton,b.skin.skeleton)
 assert.notEqual(a.skin.joints.ArmL,b.skin.joints.ArmL)
 assert.equal(a.skin.body.geometry,b.skin.body.geometry)
 assert.equal(a.skin.body.material,b.skin.body.material)
 assert.equal(loadoutLevel(2,10.5,1,2),2)
 assert.equal(loadoutLevel(2,10.5,1,1),1)
 assert.equal(loadoutLevel(2,32,1,1),0)
 assert.equal(loadoutLevel(2,32,3.6,0),2)
 assert.equal(loadoutLevel(0,2,1),1)
})
