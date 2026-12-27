import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {T,v} from '../src/mesh.js'
import {parsePatrol,Platoon,loadoutLevel} from '../src/platoon.js'
import {animateRig,resetStride} from '../src/stride.js'
import {reach} from '../src/articulation.js'
import {actionAt,sequence} from '../src/inspection.js'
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
  assert.ok(skin.body.geometry.userData.pieces.includes('Gun'+p.gun))
  assert.equal(skin.body.geometry.userData.level,i%3)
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
   assert.equal(skin.body.geometry.userData.pieces.includes('Mag'+gun),gun<3)
   assert.ok(skin.skeleton.bones.every(b=>b.matrixWorld.elements.every(Number.isFinite)))
   if(i===60&&gun<3)assert.ok(skin.joints.Magazine.position.y<-.17)
  }
 }
 const pos=right.shoulder.position.clone()
 reach(right,pos, new T.Quaternion())
 assert.ok(right.shoulder.quaternion.toArray().every(Number.isFinite))
 assert.equal(r.m.children.length,2)
 assert.equal(r.m.children.filter(o=>o.isSkinnedMesh).length,1)
})
test('third-person attachments follow equipment and stow for a sidearm',()=>{
 const {p,step,skin}=rig()
 for(const gun of [0,1,2])for(const mod of [0,1,2,3]){
  Object.assign(p,{primary:gun,gun,mod})
  step(0,1)
  const pieces=skin.body.geometry.userData.pieces
  assert.equal(pieces.includes('Mod'+gun+mod),mod===1||mod===3)
  assert.ok(pieces.includes((mod===2?'Long':'Mag')+gun))
  step(.1,0)
  assert.deepEqual(skin.body.geometry.userData.pieces,['Body0','Gun'+gun,'Mag'+gun])
  p.gun=3
  step(.2,1)
  assert.deepEqual(skin.body.geometry.userData.pieces,['Body0','Gun3','Kit'+gun])
 }
})
test('each unit owns its skeleton, materials and geometry shared; drop visible detail with hysteresis',()=>{
 const a=rig(),b={skin:a.platoon.create(0,new T.Group())}
 a.step(0);a.platoon.equip(b.skin,a.p,2)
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

test('all kit combinations reuse exactly one vertex store per LOD, with correct packed normals',()=>{
 const {platoon}=rig()
 const seen=new Set()
 for(let lod of [0,1,2]){
  const base=platoon.atlas.get(lod,0,0,0)
  assert.ok(!seen.has(base.attributes.position))
  seen.add(base.attributes.position)
  for(let team of [0,1])for(let gun of [0,1,2,3,5,6])for(let role of [0,1,2])for(let mod of [0,1,2,3]){
   const variant=platoon.atlas.get(lod,team,gun,role,mod)
   assert.equal(platoon.atlas.get(lod,team,gun,role,mod),variant)
   for(let key of Object.keys(base.attributes))assert.equal(variant.attributes[key],base.attributes[key])
   let start=0
   const normal=variant.attributes.normal
   for(let name of variant.userData.pieces){
    const g=bank.parts[name+'_'+lod]
    for(let i of [0,Math.floor(g.index.count/2),g.index.count-1]){
     const k=variant.index.getX(start+i)
     assert.deepEqual(v().fromBufferAttribute(normal,k),v().fromBufferAttribute(g.attributes.normal,g.index.getX(i)))
     assert.deepEqual(v().fromBufferAttribute(variant.attributes.position,k),v().fromBufferAttribute(g.attributes.position,g.index.getX(i)))
    }
    start+=g.index.count
   }
   assert.equal(start,variant.index.count)
  }
 }
 platoon.atlas.dispose()
 assert.equal(platoon.atlas.variants.size,0)
})
test('suppressed rifle and raised weapon fit whole-character culling bounds',()=>{
 const {skin,p,step}=rig()
 const point=v()
 for(let gun of [0,1,2,3,5,6])for(let pitch of [-1.29,1.3]){
  Object.assign(p,{primary:gun<3?gun:0,gun,mod:3,pitch,slide:pitch<0?.49:0,eye:pitch<0?.79:1.62})
  step(.5,2)
  for(let k of new Set(skin.body.geometry.index.array)){
   skin.body.getVertexPosition(k,point)
   assert.ok(skin.body.boundingSphere.containsPoint(point),'gun '+gun+' pose '+pitch)
  }
 }
})

test('packed embroidery uses the spare surface bytes, with UV padding on every near patch',()=>{
 const tiles=new Set()
 for(const [name,geo] of Object.entries(bank.parts)){
  const layer=geo.attributes._surface
  const groups=new Set()
  const ids=geo.index.array
  for(let n=0;n<ids.length;n+=3){
   const a=ids[n]
   if(layer.getX(a)!==8)continue
   assert.ok(name.endsWith('_2'))
   const index=(layer.getZ(a)>>6)+4*(3-(layer.getW(a)>>6))
   for(let j=0;j<3;j++){
    const k=ids[n+j],u=layer.getZ(k),v=layer.getW(k)
    assert.ok([3,60].includes(u%64)&&[3,60].includes(v%64))
    assert.equal(layer.getX(k),8)
    assert.equal((u>>6)+4*(3-(v>>6)),index)
   }
   groups.add(index);tiles.add(index)
  }
  if(name==='Body0_2')assert.ok([0,2,4,5,6,14].every(i=>groups.has(i))&&!groups.has(1))
  if(name==='Body1_2')assert.ok([1,3,4,5,7,14].every(i=>groups.has(i))&&!groups.has(0))
 }
 assert.equal(tiles.size,16)
})

test('fallen troops stay above the floor, bend asymmetrically, and settle at the rescue location',()=>{
 const point=v()
 for(const team of [0,1]){
  const {skin,p,r,step}=rig(team)
  Object.assign(p,{hp:0,rescuable:true,downAt:0,primary:1,gun:1,eye:1.62,aim:0})
  let previous=1
  for(let n=0;n<34;n++){
   const t=n/45
   step(t,n%3)
   const h=skin.root.position.y
   assert.ok(h<=previous+.016)
   previous=h
   const joints=skin.joints
   for(const joint of [joints.AnkleL,joints.AnkleR]){
    const height=joint.getWorldPosition(point).y
    assert.ok(height>=.086&&height<.2,'boot at '+height)
   }
   assert.ok(skin.root.position.z<.18)
   if(n%4===0){
    for(const id of new Set(skin.body.geometry.index.array)){
     skin.body.getVertexPosition(id,point)
     assert.ok(skin.body.boundingSphere.containsPoint(point))
     point.applyMatrix4(skin.body.matrixWorld)
     assert.ok(point.y>=-.029,'floor clearance '+point.y+' at '+n)
    }
   }
  }
  assert.ok(Math.abs(skin.legs[0].shin.rotation.x-skin.legs[1].shin.rotation.x)>.37)
  assert.equal(r.casualty.weight,1)
  Object.assign(p,{hp:68,eye:1.36,rescuable:false})
  step(.76)
  assert.equal(r.casualty.weight,1)
  step(.93)
  assert.ok(r.casualty.weight>.2&&r.casualty.weight<.8)
  p.eye=1.62
  step(1.11)
  assert.equal(r.casualty.weight,0)
  assert.equal(skin.root.rotation.x,0)
  assert.ok(skin.root.position.y>.84)
  assert.equal(skin.body.boundingSphere.radius,1.62)
 }
})
test('falls choose clearance beside solid cover and do not leak into a distant deployment',()=>{
 const {r,p,step,skin}=rig()
 const wall={left:-.26,right:.26,near:.41,far:2,hp:Infinity,y:0,top:2}
 Object.assign(p,{hp:0,rescuable:true,downAt:0})
 animateRig(r,p,.75,true,[wall])
 assert.ok(Math.abs(r.casualty.offset)>1.48)
 const angle=r.casualty.offset
 wall.hp=0
 animateRig(r,p,.77,true,[wall])
 assert.equal(r.casualty.offset,angle)
 Object.assign(p,{x:10,z:20,hp:100,rescuable:false})
 step(.79)
 assert.equal(r.casualty.weight,0)
 assert.equal(skin.root.rotation.x,0)
 assert.equal(r.m.position.x,10)
})
test('an assisting soldier frees the support hand and returns it to the weapon after aid',()=>{
 const {skin,p,step}=rig()
 const before=v(),after=v()
 Object.assign(p,{eye:1.02,reviving:-1,aid:0})
 const wrist=skin.joints.WristL
 step(0)
 wrist.getWorldPosition(before)
 p.reviving=3;p.aid=.5
 step(.23)
 wrist.getWorldPosition(after)
 assert.ok(after.y<before.y-.14)
 assert.ok(skin.joints.WristR.getWorldPosition(v()).distanceTo(skin.joints.Weapon.localToWorld(v(.042,-.066,-.181)))<.002)
 p.reviving=-1;p.aid=0
 step(.51)
 assert.ok(before.distanceTo(wrist.getWorldPosition(after))<.035)
})

test('the pose scrubber is reversible and long barrels clear the floor when kneeling',()=>{
 const {p,skin,step}=rig()
 const point=v()
 for(let gun of [0,1,2,3,5,6]){
  Object.assign(p,{primary:gun<3?gun:0,gun,mod:gun>2?0:3})
  for(let i=0;i<=6;i++){
   const length=sequence(p,i)
   assert.ok(length>0&&length<6)
   actionAt(p,i,length*.4)
   const pose={...p}
   actionAt(p,6-i,.2)
   actionAt(p,i,length*.4)
   assert.deepEqual(p,pose)
   if(i===4)assert.ok(p.reload>0)
   if(i===5)assert.ok(p.slide>0)
   if(i===6)assert.ok(p.reviving>=0)
  }
  for(let i of [2,6]){
   actionAt(p,i,.62)
   p.pitch=i===6?-.14:-1.31
   step(gun*5+i,2)
   for(const id of new Set(skin.body.geometry.index.array)){
    skin.body.getVertexPosition(id,point)
    assert.ok(point.y>-.02,'gun '+gun+' in pose '+i+' at height '+point.y)
   }
  }
 }
})
