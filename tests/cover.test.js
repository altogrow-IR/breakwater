import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {walkable,wallHit} from '../src/level.js'
import {snapshot,wireInput,combine,held,applySnapshot} from '../src/protocol.js'
import {samplePad} from '../src/controller.js'
import {rescue} from '../src/rescue.js'
import {standoff} from '../src/breakage.js'

for(const [map,kind] of ['wall','panel','panel','barrier'].entries()){
 test('a direct blast opens a gap on map '+map+' that AI routes and late joiners can use',()=>{
  const g=new Battle({map})
  const a=g.objects.find(o=>o.kind===kind&&o.structural&&(!map||map!==3||o.z===41))
  assert.ok(a)
  const k=g.routes.id(a)
  assert.equal(g.routes.free[k],0)
  assert.equal(walkable(g.objects,a.x,a.z),false)
  assert.ok(Math.abs(standoff({x:a.x,y:a.top+7,z:a.z},a)-7)<1e-8)
  g.time=31.5
  g.break(a,100,g.me)
  assert.ok(a.hp>.7*a.capacity)
  g.explode({x:a.x,y:.67,z:a.z},6,300,g.me)
  assert.equal(a.hp,0)
  assert.equal(walkable(g.objects,a.x,a.z),true)
  assert.equal(wallHit([a],a.x,2,a.z+3,0,0,-1,8).obj,null)
  assert.equal(g.routes.dirty,true)
  g.routes.rebuild(g)
  assert.equal(g.routes.free[k],1)
  for(const f of g.routes.fields)assert.ok(f[k]<65535)
  const copy=new Battle({map})
  applySnapshot(copy,JSON.parse(JSON.stringify(snapshot(g))),12)
  assert.equal(copy.objects[a.id].brokenAt,31.5)
  assert.equal(copy.objects[a.id].hp,0)
 })
}
test('destroyed fuel tanks ignite once, distant roof blasts leave a barrier intact',()=>{
 const g=new Battle(),a=g.objects.find(o=>o.kind==='tank')
 g.explode({x:a.x,y:2,z:a.z},5.5,300,g.me)
 g.explode({x:a.x,y:2,z:a.z},5.5,300,g.me)
 assert.equal(g.events.filter(e=>e.type==='blast'&&e.point.fuel).length,1)
 const b=g.objects.find(o=>o.kind==='wall')
 const hp=b.hp
 g.explode({x:b.x,y:10,z:b.z,overhead:true},6,170,g.me)
 assert.equal(b.hp,hp)
})
test('kit selection is deferred until respawn and retains the individual attachment',()=>{
 const g=new Battle({weapon:1,mod0:2,mod1:3})
 const p=g.me
 g.update(1/90,{kit:2})
 assert.equal(p.primary,1);assert.equal(p.loadout,1)
 p.inv=0;g.damage(p,200,g.units[12])
 g.update(1/90,{kit:0})
 assert.equal(p.primary,1);assert.equal(p.loadout,0)
 assert.equal(p.loadMod,2)
 rescue(g,g.units[1],p)
 assert.equal(p.primary,1);assert.equal(p.mod,3)
 p.inv=0;g.damage(p,200,g.units[12]);p.respawn=.005
 g.update(1/90)
 assert.equal(p.primary,0);assert.equal(p.mag,39);assert.equal(p.mod,2)
})
test('kit and smoke inputs work on the pad and go across the wire only once',()=>{
 const pad=(...keys)=>({axes:[],buttons:Array.from({length:16},(_,i)=>({pressed:keys.includes(i)}))})
 assert.equal(samplePad(pad(8,5)).once.smoke,true)
 for(const [i,key] of [2,3,1].entries()){
  const sample=samplePad(pad(key),[],false)
  assert.equal(sample.once.kit,i)
  const v=combine(wireInput({...sample.once,mod:i+1}),wireInput({x:-.72}))
  assert.equal(v.kit,i)
  assert.equal(v.mod,i+1)
  assert.equal(held(v).kit,undefined)
 }
 assert.equal(wireInput({kit:3,mod:2}).kit,undefined)
 assert.equal(wireInput({kit:2,mod:7}).mod,0)
})
