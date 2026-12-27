import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bearing,rangeReading} from '../src/gunner.js'
import {recoilStation} from '../src/weaponStation.js'
import {Battle} from '../src/sim.js'
import {T} from '../src/mesh.js'
const target=()=>{
 const g=new Battle({},372)
 const p=g.me
 Object.assign(p,{x:0,y:0,z:0,eye:2.62,yaw:0,pitch:0,car:true})
 g.objects=[];g.units=[p];g.cars[1].hp=0
 return g
}
test('gunner bearing handles continuous turns across north',()=>{
 assert.deepEqual([0,-.0004,-Math.PI/2,Math.PI*6,Math.PI/2].map(bearing),['000','000','270','000','090'])
})
test('gunner range is along the line of sight and respects smoke, cover and ground',()=>{
 const g=target()
 assert.equal(rangeReading(g),null)
 g.objects=[{hp:10,left:-3,right:3,top:4,y:0,near:-35,far:-32}]
 assert.equal(rangeReading(g),32)
 Object.assign(g.cars[1],{hp:380,x:0,z:-12})
 g.me.pitch=-.088
 const carD=rangeReading(g)
 assert.ok(carD>10&&carD<12)
 g.smokes=[{x:0,y:0,z:-6,start:0}];g.time=4
 assert.equal(rangeReading(g),null)
 g.smokes=[];g.me.pitch=-Math.PI*.25
 assert.ok(Math.abs(rangeReading(g)-Math.SQRT2*g.me.eye)<.001)
 g.me.pitch=0;g.objects[0].hp=0
 assert.equal(rangeReading(g),null)
})
test('both autocannons reciprocate in turn and return to battery',()=>{
 const model=new T.Group();model.breeches=[new T.Group(),new T.Group()]
 const p={mag:15,aim:1,reload:0,recoil:1}
 const car={speed:0,travel:0}
 recoilStation(model,p,car,{})
 assert.ok(model.breeches[1].position.z>.15)
 assert.equal(model.breeches[0].position.z,0)
 p.mag--;recoilStation(model,p,car,{})
 assert.ok(model.breeches[0].position.z>.15)
 assert.equal(model.breeches[1].position.z,0)
 p.recoil=0;recoilStation(model,p,car,{})
 assert.equal(model.breeches[0].position.z,0)
 assert.equal(model.muzzle,-2.11)
})
