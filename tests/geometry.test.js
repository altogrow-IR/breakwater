import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch,unlit} from '../src/batch.js'
import {tileField,waveGrid} from '../src/horizon.js'
import {Ballistics} from '../src/ballistics.js'

test('indexed batches preserve transforms, inverse-transpose normals, tint and UVs',()=>{
 const source=new T.SphereGeometry(1,10,9)
 const rot=new T.Quaternion().setFromEuler(new T.Euler(.43,-.19,.67,'YXZ'))
 const mat=new T.Matrix4().compose(new T.Vector3(1,4,-17),rot,new T.Vector3(.27,.71,3.7))
 const fitted=source.clone().applyMatrix4(mat)
 const first=new Batch(),color=new T.Color(0x7a4780)
 first.add(source,color,1,4,-17,.27,.71,3.7,.43,-.19,.67)
 color.set(0xff4422)
 first.mat=unlit;first.rod(0xff6600,[0,0,0],[0,0,0],.38)
 assert.equal(first.count(),0)
 first.rod(0xff6600,[3,4,7],[4,-1,9],.38)
 const root=first.finish()
 assert.equal(root.children.length,2)
 assert.equal(first.count(),0)
 const {attributes:a,index}=root.children[0].geometry
 const p=new T.Vector3(),q=new T.Vector3()
 assert.deepEqual(index.array,source.index.array)
 assert.deepEqual(a.uv.array,source.attributes.uv.array)
 const c=new T.Color(0x7a4780)
 for(let i=0;i<a.position.count;i++){
  assert.ok(p.fromBufferAttribute(a.position,i).distanceTo(q.fromBufferAttribute(fitted.attributes.position,i))<1e-5)
  assert.ok(p.fromBufferAttribute(a.normal,i).distanceTo(q.fromBufferAttribute(fitted.attributes.normal,i))<4e-5)
  const ratio=.85+.15*Math.max(-1,Math.min(1,(2*a.position.getY(i)-8)/.71))
  assert.ok(Math.abs(a.color.getX(i)-c.r*ratio)<2e-5)
  assert.ok(Math.abs(a.color.getZ(i)-c.b*ratio)<2e-5)
 }
 assert.ok(root.children[1].geometry.attributes.normal.array.every(Number.isFinite))
 assert.throws(()=>first.box(0,0,0,0,0,.8,1),/Invalid model/)
})
test('batches over the unsigned short limit keep stable vertex ranges and index offsets',()=>{
 const b=new Batch()
 for(let i=0;i<2750;i++)b.box(0xeeeeee,i,1,2,3,2,1)
 const count=b.count()
 const g=b.finish().children[0].geometry
 assert.equal(count,24*2750)
 assert.equal(g.attributes.position.count,count)
 assert.equal(g.index.count,36*2750)
 assert.equal(g.index.array.BYTES_PER_ELEMENT,4)
 assert.ok(g.index.array.slice(-36).every(n=>n>=count-24&&n<count))
 const c=new Batch()
 c.add(g,null,0,0,0,1,1,1)
 assert.deepEqual(c.finish().children[0].geometry.attributes.color.array,g.attributes.color.array)
})
test('terrain tiles share positions and normals, bound every indexed point and remove only buried faces',()=>{
 for(let lite of [true,false]){
  const original=waveGrid(lite)
  const pos=original.attributes.position
  const mesh=new T.Mesh(original)
  mesh.receiveShadow=true;mesh.layers.set(2)
  mesh.onBeforeRender=()=>{}
  const buried=v=>Math.hypot(v.x,v.y)>318
  const p=new T.Vector3(),wanted=new Map(),seen=new Set()
  const src=original.index.array
  for(let i=0;i<src.length;i+=3){
   const t=src.slice(i,i+3)
   if(!t.every(k=>buried(p.fromBufferAttribute(pos,k))))wanted.set(String(t),t)
  }
  assert.equal(tileField(mesh,134,buried,.79),mesh)
  assert.ok(mesh.children.length>2)
  mesh.traverse(o=>{
   assert.equal(o.layers.mask,mesh.layers.mask)
   assert.equal(o.receiveShadow,true)
   assert.equal(o.onBeforeRender,mesh.onBeforeRender)
   const {attributes,index,boundingBox,boundingSphere}=o.geometry
   assert.equal(attributes.position,pos)
   assert.equal(attributes.normal,original.attributes.normal)
   assert.ok(boundingSphere.radius<150)
   for(let i=0;i<index.count;i+=3){
    const ids=index.array.slice(i,i+3),key=String(ids)
    assert.ok(wanted.has(key)&&!seen.has(key))
    seen.add(key)
    for(let k of ids){
     p.fromBufferAttribute(pos,k);p.z+=.78
     assert.ok(boundingSphere.containsPoint(p)&&boundingBox.containsPoint(p))
    }
   }
  })
  assert.equal(seen.size,wanted.size)
 }
 const empty=tileField(new T.Mesh(waveGrid(true)),100,()=>true)
 assert.equal(empty.geometry.drawRange.count,0)
})
test('gunfire uploads two bounded instance buffers, preserving tracer pose, culling and expiry',()=>{
 const scene=new T.Scene(),hands=new T.Scene(),fx=new Ballistics(scene,hands)
 const a=new T.Vector3(1,1,0),b=new T.Vector3(1,1,-16)
 fx.trace(a,a,0xff0000,.01,2,.06)
 assert.equal(fx.fired,0)
 fx.trace(a,b,0xff0000,.01,2,.06)
 fx.trace(a,b,0x00ff00,.01,2,.12)
 fx.eject(4);fx.eject(6);fx.eject(1)
 fx.draw(.01,false,800)
 assert.equal(fx.mesh.count,2)
 assert.equal(fx.shell.count,1)
 const m=new T.Matrix4(),p=new T.Vector3()
 fx.mesh.getMatrixAt(0,m)
 p.set(0,0,.5).applyMatrix4(m)
 assert.ok(p.z<0&&p.z>b.z&&Math.abs(p.x-1)<.001)
 fx.draw(.06,true,800)
 assert.equal(fx.mesh.count,1)
 assert.equal(fx.shell.visible,false)
 const color=new T.Color()
 fx.mesh.getColorAt(0,color)
 assert.ok(color.g>0&&color.r===0)
 fx.draw(1,false,800)
 assert.ok(!fx.fired&&!fx.ejected&&!fx.mesh.visible&&!fx.shell.visible)
 for(let i=0;i<512;i++){
  fx.trace(a,b,0xff0000,.011,2,.06)
  fx.eject(0)
 }
 fx.draw(.12,false,800)
 assert.equal(fx.mesh.count,96)
 assert.equal(fx.shell.count,16)
 assert.equal(scene.children.length,1)
 assert.equal(hands.children.length,1)
 fx.reset()
 assert.ok(!fx.fired&&!fx.ejected&&!fx.mesh.visible&&!fx.shell.visible)
})

import {Occlusion} from '../src/occlusion.js'
import {rng} from '../src/level.js'
import {Battle} from '../src/sim.js'

test('closed static structures hide only an entire sphere, never a weapon peeking out of cover',()=>{
 const item={kind:'shed',y:0,x:0,z:0,w:6,h:4,d:2,hp:Infinity}
 const eye=new T.Vector3(0,2,8)
 const model=new T.Group(),body=new T.Mesh()
 body.boundingSphere=new T.Sphere(new T.Vector3(0,1,0),1)
 const squad=[{m:model,skin:{body}}]
 const occlusion=new Occlusion([item])
 model.position.set(0,1,-6)
 occlusion.actors(eye,squad)
 assert.equal(body.layers.mask,4)
 assert.equal(model.visible,true)
 model.position.set(5,1,-6)
 occlusion.actors(eye,squad)
 assert.equal(body.layers.mask,1)
 model.position.set(0,1,3)
 occlusion.actors(eye,squad)
 assert.equal(body.layers.mask,1)
 model.position.set(0,1,-6)
 occlusion.actors(new T.Vector3(0,8,8),squad)
 assert.equal(body.layers.mask,1)
 for(const wall of [{...item,kind:'glass'},{...item,hp:100},{...item,hp:0},{...item,kind:'rock'}]){
  const gap=new Occlusion([wall])
  gap.actors(eye,squad)
  assert.equal(body.layers.mask,1)
 }
})
test('every rejected volume has a blocking box before each sampled point on its silhouette',()=>{
 const rand=rng(802)
 const eye=new T.Vector3(),ray=new T.Ray(),p=new T.Vector3(),hit=new T.Vector3()
 const s=new T.Sphere(new T.Vector3(),1.8)
 let checks=0
 for(let i=0;i<4;i++){
  const scene=new Battle({map:i},57)
  const occ=new Occlusion(scene.objects)
  const boxes=occ.boxes.map(b=>new T.Box3().setFromCenterAndSize(new T.Vector3(b.x,b.y,b.z),new T.Vector3(2*b.w,2*b.h,2*b.d)))
  assert.ok(boxes.length>0)
  for(let n=0;n<36;n++){
   eye.set(rand()*84-42,n%2?1.64:rand()*24,rand()*110-55)
   occ.prepare(eye)
   for(let j=0;j<16;j++){
    s.center.set(rand()*84-42,rand()*5.1,rand()*110-55)
    if(!occ.covered(s))continue
    for(let a=0;a<20;a++){
     const theta=a*2.399963,dy=a/9.5-1,dx=Math.sqrt(Math.max(0,1-dy*dy))
     p.set(dx*Math.cos(theta),dy,dx*Math.sin(theta)).multiplyScalar(s.radius).add(s.center)
     ray.origin.copy(eye)
     ray.direction.subVectors(p,eye).normalize()
     const limit=p.distanceToSquared(eye)+1e-4
     assert.ok(boxes.some(b=>ray.intersectBox(b,hit)&&hit.distanceToSquared(eye)<limit))
     checks++
    }
   }
  }
 }
 assert.ok(checks>1000,String(checks))
})
