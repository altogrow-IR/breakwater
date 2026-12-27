import test from 'node:test'
import assert from 'node:assert/strict'
import {T,v} from '../src/mesh.js'
import {Battle} from '../src/sim.js'
import {facilities} from '../src/sites.js'
import {weave,updateStandard} from '../src/standard.js'
import {Site} from '../src/fixtures.js'

test('all objective markings stay moored and fabric bends without stretching in a gust',()=>{
 for(const lite of [false,true])for(const i of [0,1,2]){
  const geometry=weave(i,lite)
  const mesh=new T.Mesh(geometry,new T.MeshLambertMaterial())
  const pos=geometry.attributes.position,uv=geometry.attributes.uv
  const {rows,cols}=geometry.userData
  const a=v(),b=v()
  let amplitude=0
  for(const [t,owner,contrast,color] of [[0,-1,0,0xecebe1],[.1,0,0,0x57c5ff],[.6,1,0,0xff6334],[.9,0,1,0x3283ff],[1.3,1,1,0xffce26]]){
   updateStandard(mesh,{owner},t,i*.5,contrast)
   assert.equal(mesh.material.color.getHex(),color)
   for(let n=0;n<pos.count;n++){
    const col=n%(cols+1)
    a.fromBufferAttribute(pos,n)
    assert.ok(geometry.boundingSphere.containsPoint(a))
    if(col===0){
     assert.ok(Math.abs(a.x+1.2)<1e-6)
     assert.equal(a.z,0)
     assert.ok(Math.abs(a.y-1.42*(.5-Math.floor(n/(cols+1))/rows))<1e-6)
    }else{
     b.fromBufferAttribute(pos,n-1)
     assert.ok(Math.abs(a.distanceTo(b)-2.4/cols)<.000001)
     amplitude=Math.max(amplitude,Math.abs(a.z))
    }
    assert.equal(Math.floor((1-uv.getY(n))*3),i)
    assert.ok(Math.abs(a.fromBufferAttribute(geometry.attributes.normal,n).length()-1)<1e-5)
   }
  }
  assert.ok(amplitude>.066)
 }
})

function setup(){
 const scene=new T.Scene(),view={scene,cfg:{quality:2,fov:68}}
 const mats={fixture:new T.MeshLambertMaterial(),glass:new T.MeshBasicMaterial()}
 const camera=new T.PerspectiveCamera(68,1,.055,360)
 function look(x,y,z,tx,ty,tz){
  camera.position.set(x,y,z)
  camera.lookAt(tx,ty,tz)
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
 }
 return {scene,view,mats,camera,look}
}
const signatures=['lockset','screens','machine','ladder']
for(let map=0;map<4;map++)test('site '+map+' uses bounded, indexed modules, tied to simulation damage and rematch',()=>{
 const g=new Battle({map},55)
 const {view,mats,camera,look}=setup()
 const site=facilities(view,g,false,mats).commit()
 assert.ok(site.groups.has(signatures[map]))
 const coverage=new Set()
 let instances=0
 for(const {mesh,geometry,list} of site.groups.values()){
  assert.ok(mesh.isInstancedMesh&&geometry.index)
  assert.ok(list.length>0)
  const pos=geometry.attributes.position
  assert.equal(pos.count,geometry.attributes.normal.count)
  assert.ok(geometry.index.array.every(i=>i>=0&&i<pos.count))
  for(let attr of Object.values(geometry.attributes))assert.ok(attr.array.every(Number.isFinite))
  for(const item of list){
   assert.ok(item.sphere.radius>0&&Number.isFinite(item.sphere.radius))
   assert.ok(item.transform.elements.every(Number.isFinite))
   assert.ok(item.transform.determinant()>0)
   if(item.broken)coverage.add(item.id)
  }
  instances+=list.length
 }
 assert.ok(instances>250)
 assert.ok(site.groups.size<instances/6)
 for(const o of g.objects)if(Number.isFinite(o.hp))assert.ok(coverage.has(o.id))
 function count(){
  site.update(g,camera)
  const visible=[]
  for(const {mesh} of site.groups.values()){
   assert.equal(mesh.visible,mesh.count>0)
   for(let i=0;i<mesh.count;i++)visible.push(mesh.userData[i])
  }
  return visible
 }
 for(const kind of ['case','drum','wall','panel','glass','tank','barrier','vendor']){
  const obj=g.objects.find(o=>o.kind===kind&&Number.isFinite(o.hp))
  if(!obj)continue
  const {x,z,id,h}=obj
  look(x+2,1.53,z+3.4,x,.26,z)
  assert.ok(count().every(v=>!v.broken))
  const hp=obj.hp
  obj.hp=0
  const broken=count().filter(v=>v.id===id)
  assert.ok(broken.length>0&&broken.every(v=>v.broken),kind)
  obj.hp=hp
  assert.ok(count().every(v=>!v.broken))
 }
 const lite=facilities(view,g,true,mats).commit()
 assert.ok([...lite.groups.values()].reduce((s,t)=>s+t.list.length,0)<instances)
})
test('site culls behind camera and beyond quality range, retaining zoomed detail without redundant uploads',()=>{
 const {view,mats,camera,look}=setup()
 const site=new Site(view,mats)
 const b=m=>m.box(0x999999,0,0,0,1,1,1)
 for(const z of [1,-5,-11,-20])site.place('mark',b,0,0,z,0,7)
 site.commit()
 const m=site.groups.get('mark').mesh
 look(0,0,0,0,0,-1)
 site.update({},camera)
 const ver=m.instanceMatrix.version
 assert.equal(m.count,1)
 site.update({},camera);assert.equal(m.instanceMatrix.version,ver)
 camera.fov=27;look(0,0,0,0,0,-1)
 site.update({},camera)
 assert.equal(m.count,2)
 look(0,0,0,0,0,1);site.update({},camera)
 assert.equal(m.count,1)
 const pose=new T.Matrix4()
 m.getMatrixAt(0,pose);assert.deepEqual(v().setFromMatrixPosition(pose).toArray(),[0,0,1])
})

test('parked traffic updates paint, damage and sun casters without baking a new shadow on camera turns',()=>{
 const {view,mats,camera,look}=setup()
 const sun={enabled:true,needsUpdate:true}
 view.renderer={shadowMap:sun}
 const g=new Battle({map:3},57)
 const site=facilities(view,g,false,mats).commit()
 const {mesh,list}=site.groups.get('sedan')
 const car=g.objects[list[0].id],hp=car.hp
 assert.ok(mesh.castShadow&&car.hp>0)
 look(car.x,1.5,car.z+6,car.x,.6,car.z)
 site.update(g,camera)
 assert.equal(mesh.count,list.length)
 assert.ok(mesh.instanceColor)
 sun.needsUpdate=false
 look(0,1.2,75,0,1,80)
 site.update(g,camera)
 assert.equal(mesh.count,0)
 assert.equal(sun.needsUpdate,false)
 car.hp=0;site.update(g,camera)
 assert.equal(mesh.count,list.length-1)
 assert.ok(sun.needsUpdate)
 const color=new T.Color()
 for(let i=0;i<mesh.count;i++){
  assert.notEqual(mesh.userData[i].id,car.id)
  mesh.getColorAt(i,color)
  assert.ok(Math.abs(color.b-mesh.userData[i].paint.b)<1e-6)
 }
 sun.needsUpdate=false
 car.hp=hp
 site.update(g,camera)
 assert.equal(mesh.count,list.length)
 assert.ok(sun.needsUpdate)
 sun.enabled=false
 look(car.x,1.5,car.z+6,car.x,.6,car.z)
 site.update(g,camera)
 const trim=site.groups.get('sedan-trim').mesh
 assert.ok(trim.count>0&&!trim.castShadow)
 car.hp=0;site.update(g,camera)
 for(const m of [trim,mesh])for(let j=0;j<m.count;j++)assert.notEqual(m.userData[j].id,car.id)
})
