import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {wallHit,walkable} from '../src/level.js'
import {overWater} from '../src/strait.js'
import {snapshot,applySnapshot} from '../src/protocol.js'
import {serviceRecord,award,distinctions} from '../src/career.js'
test('channel bridge has two service platforms and no walkable air',()=>{
 const g=new Battle({map:3})
 const air=g.objects.filter(o=>o.kind==='edge')
 assert.equal(air.length,6)
 for(let x=-47.75;x<48;x+=.5){
  for(let z=-61.75;z<62;z+=.5){
   assert.equal(walkable(air,x,z,0),!overWater(x,z))
  }
 }
 assert.ok(!wallHit(air,0,1.3,0,1,0,0,48).obj)
 assert.ok(!g.fits(20,4,0))
 assert.ok(g.fits(5.35,20,0))
 for(let u of g.units)assert.ok(!overWater(u.x,u.z))
})
test('both lanes and all three bridge objectives connect to both bases',()=>{
 const g=new Battle({map:3},87)
 for(let field of g.routes.fields){
  for(let [x,z] of [[0,54],[0,-54],[18,0],[-18,0],[-22,23],[22,-23],[0,0]]){
   const i=g.routes.id({x,z})
   assert.ok(field[i]<200,'flag cut off at '+x+','+z)
  }
 }
})
test('bridge vehicle destruction and captures are replicated on the opposing side',()=>{
 const server=new Battle({map:3},481),client=new Battle({map:3},103)
 const o=server.objects.find(o=>o.kind==='van')
 server.break(o,600,server.me)
 server.flags[2].owner=1;server.flags[2].progress=-1
 const data=JSON.parse(JSON.stringify(snapshot(server)))
 applySnapshot(client,data,13)
 assert.equal(client.flags[2].owner,0);assert.equal(client.flags[2].progress,1)
 assert.ok(client.objects[o.id].hp<=0)
 assert.ok(client.events.some(e=>e.type==='break'&&e.o===client.objects[o.id]))
})
test('theater medal can be earned with any three victories on distinct maps',()=>{
 let r=serviceRecord()
 for(let [n,map] of [0,3,3,1].entries()){
  const g=new Battle({map},128)
  g.winner=0
  award(r,g)
  assert.equal(distinctions.find(m=>m.id==='theater').test(r),n===3)
 }
 assert.deepEqual(r.missions,[1,1,0,2])
})
