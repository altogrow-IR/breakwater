import test from 'node:test'
import assert from 'node:assert/strict'
import {T} from '../src/mesh.js'
import {ridge} from '../src/ridge.js'
import {rng} from '../src/level.js'
import {Site} from '../src/fixtures.js'
import {granite} from '../src/cleavage.js'
import {scree,drift} from '../src/stone.js'
import {snowHeight} from '../src/alpine.js'
import {SnowTrail} from '../src/footprints.js'
import {fir,evergreen,grove} from '../src/woodland.js'
import {shoreField,shoreProfile,shoals,cliffBands} from '../src/littoral.js'
function check(g){
 const {position,normal}=g.attributes
 assert.equal(normal.count,position.count)
 assert.ok(g.index.count>3&&g.index.count%3===0)
 assert.ok(g.index.array.every(i=>i>=0&&i<position.count))
 for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
 g.computeBoundingBox()
 return g.boundingBox
}
test('alpine cover has finite rock faces inside its shot and movement bounds',()=>{
 const rocks=ridge().objects.filter(o=>o.kind==='rock')
 assert.ok(rocks.length>=20)
 for(let o of rocks){
  let count=0
  for(const lite of [true,false]){
   const g=granite(o,lite)
   const {min,max}=check(g)
   assert.ok(min.x>=o.left-.0001&&max.x<=o.right+.0001)
   assert.ok(min.z>=o.near-.0001&&max.z<=o.far+.0001)
   assert.ok(min.y<o.y&&max.y<=o.top+.0001&&max.y>o.top*.87)
   assert.ok(g.index.count>count)
   count=g.index.count
  }
  const snow=check(drift(o,rng(74),26))
  assert.ok(snow.max.y<.77&&snow.min.y<0)
  check(scree(o))
 }
 assert.equal(snowHeight(0,0),-.21)
 assert.ok(snowHeight(200,200)>0)
})
test('island coast, lighthouse plateau and foam distance band use one map origin',()=>{
 const field=shoreField(360)
 const value=(x,z)=>field.image.data[(180+z)*360+180+x]
 assert.equal(value(0,0),0)
 for(const island of shoals){
  const [x,z,w,d,h,light]=island
  assert.equal(value(x,z),255)
  assert.equal(shoreProfile(0,0,w,d,h,light),h)
  assert.ok(shoreProfile(w*1.5,d,w,d,h,light)<-14)
  const bounds=check(cliffBands(x,z,w,d,h,light,false))
  assert.ok(bounds.min.y<-14&&bounds.max.y>0)
  assert.ok(bounds.max.x<x+w*1.5&&bounds.min.x>x-w*1.5)
 }
})
test('tree crowns bend at the tips and never disappear at a distance cutoff or zoom',()=>{
 for(const form of [fir,evergreen]){
  const far=form(1,true),near=form(1,false)
  check(far);check(near)
  assert.ok(near.index.count>15*far.index.count)
  assert.ok(Math.max(...near.attributes.drag.array)>.7)
 }
 const view={maps:{needles:new T.Texture(),trees:new T.Texture()},scene:new T.Scene(),cfg:{quality:2,fov:70}}
 const site=new Site(view,{fixture:new T.MeshBasicMaterial()})
 grove(site,[[0,0,0,9,0,8]],true,false,{value:new T.Vector2()})
 site.commit()
 const camera=new T.PerspectiveCamera(70,1,.02,360)
 const current=(distance,fov)=>{
  camera.position.set(0,5,distance);camera.fov=fov
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  site.update({rain:.71},camera)
  const visible=[...site.groups.keys()].filter(name=>name!=='bark'&&site.groups.get(name).mesh.count)
  assert.equal(visible.length,1)
  return visible[0]
 }
 for(let i=0;i<=100;i++)assert.ok(current(i+1,70))
 assert.equal(current(62,70),'treeline0')
 assert.equal(current(62,25),'canopy0')
})
test('snow retains alternating physical footsteps, with no wall treadmill, inside marks or leaked round state',()=>{
 const trail=new SnowTrail()
 const p={x:0,y:0,z:6,yaw:0,speed:5,vy:0,hp:100,id:0}
 const g={time:0,rain:0,units:[p],me:p}
 const walk=(n,step)=>{
  for(let i=0;i<n;i++){
   g.time+=.017;p.z-=step
   trail.step(g)
  }
 }
 walk(120,.083);assert.equal(trail.marks.length,0)
 p.x=16;p.z=52
 walk(72,.083)
 assert.ok(trail.marks.length>=6)
 for(let i=1;i<trail.marks.length;i++)assert.notEqual(trail.marks[i-1].side,trail.marks[i].side)
 const n=trail.marks.length
 walk(36,0);assert.equal(trail.marks.length,n)
 p.y=3.6;walk(81,.07);assert.equal(trail.marks.length,n)
 p.y=0;p.vy=-.7;walk(25,.11);assert.equal(trail.marks.length,n)
 p.vy=0;p.car=true;walk(25,.12);assert.equal(trail.marks.length,n)
 p.car=false;walk(2800,.237);assert.equal(trail.marks.length,256)
 g.time+=31;walk(1,0);assert.equal(trail.marks.length,0)
 walk(15,.113);assert.ok(trail.marks.length>0)
 trail.reset();assert.equal(trail.marks.length+trail.prev.length,0)
})
test('infantry prints are placed once on the boot contact transition',()=>{
 const trail=new SnowTrail()
 const u={x:21,y:0,z:4,yaw:.4,vy:0,hp:100,id:1}
 const g={time:0,rain:.8,units:[u]},rig={feet:[{x:21.3,z:4.1,pressure:1},{pressure:1}]}
 for(const k of [1,.41,.16,.89,.99,1,1,1]){
  u.x+=.077;g.time+=.017;rig.time=g.time
  rig.feet[0].pressure=k
  trail.step(g,[null,rig])
 }
 assert.equal(trail.marks.length,1)
 assert.ok(Math.abs(trail.marks[0].x-21.3)<.06)
})
