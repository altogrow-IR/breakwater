import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {callTern,clearance,airRounds,gunshipHP} from '../src/airlift.js'
import {takeOff,hitAircraft,firstAircraft} from '../src/drone.js'
import {applySnapshot,snapshot,wireInput,held,combine} from '../src/protocol.js'
import {samplePad} from '../src/controller.js'
const tick=(g,n,k={})=>{for(let i=0;i<n;i++)g.update(1/90,k)}
function create(map=0,rule=0,difficulty=0){
 const b=new Battle({map,rule,difficulty},90)
 for(const p of b.units.slice(1)){p.hp=0;p.respawn=1000}
 return b
}
test('rookie reward buys one remote gunship or one artillery barrage, never both',()=>{
 for(const map of [0,1,2,3]){
  const g=create(map),p=g.me
  assert.equal(p.support,100)
  tick(g,1,{heli:true,support:true})
  assert.equal(p.support,0);assert.equal(g.shells.length,0);assert.ok(p.drone.heavy)
  const a=p.drone
  assert.equal(a.hp,gunshipHP);assert.equal(a.ammo,airRounds)
  assert.equal(clearance(g,a,a.x,a.y,a.z),true)
  tick(g,1,{heli:true});assert.ok(!p.drone)
  tick(g,1,{heli:true});assert.ok(!p.drone)
  tick(g,1,{drone:true});assert.equal(p.drone.ammo,3)
  const b=create(map)
  tick(b,1,{support:true});assert.equal(b.shells.length,8)
  tick(b,1,{heli:true});assert.equal(b.me.drone,null)
 }
 assert.equal(create(0,0,1).support,0)
 assert.equal(create(0,0,2).support,0)
})
test('unlimited flight exploits and overlapping a second gunship are rejected',()=>{
 const g=create(),p=g.me
 g.setHuman(1,true);g.units[1].support=100
 assert.equal(callTern(g,p),true)
 assert.equal(callTern(g,g.units[1]),false);assert.equal(g.units[1].support,100)
 assert.equal(callTern(g,p),false)
 tick(g,2400)
 assert.equal(p.drone,null)
 assert.equal(callTern(g,g.units[1]),true)
 const course=new Battle({range:true,difficulty:0});course.support=100
 assert.equal(callTern(course,course.me),false)
 const rush=create(3,2)
 rush.core.player=0
 assert.equal(callTern(rush,rush.me),false)
})
test('protect airframes from towers, cranes, dishes, buildings and leaving the map',()=>{
 for(const map of [0,1,2,3]){
  const g=create(map),p=g.me
  callTern(g,p)
  const a=p.drone
  const [x,y,z]=[[42,21,17],[28,17,26],[-23,17,18],[12.9,24,25]][map]
  assert.equal(clearance(g,a,x,y,z),false)
  assert.equal(clearance(g,a,x,48,z),true)
  tick(g,450,{x:1,sprint:true,lift:true})
  assert.ok(a.y>45&&a.y<=49&&a.x<=42&&a.x>37)
  tick(g,460,{z:-1,crouch:true})
  assert.ok(a.y>=13.6&&a.z<=54)
  assert.ok(clearance(g,a,a.x,a.y,a.z))
 }
})
test('heat limits sustained fire and the gun cannot fire once the magazine is empty',()=>{
 const g=create(),p=g.me
 tick(g,1,{heli:true});const a=p.drone
 tick(g,127,{fire:true});assert.ok(a.jam>1.5)
 const left=a.ammo
 assert.ok(left<airRounds);assert.equal(left,airRounds-g.events.filter(e=>e.type==='aerial').length)
 tick(g,96,{fire:true});assert.equal(a.ammo,left)
 tick(g,170);assert.equal(a.jam,0);assert.equal(a.heat,0)
 tick(g,1,{fire:true});assert.equal(a.ammo,left-1)
 tick(g,1630,{fire:true});assert.equal(a.ammo,0)
 assert.equal(g.events.filter(e=>e.type==='aerial').length,airRounds)
 assert.ok(!g.events.some(e=>e.type==='pulse'))
})
test('remote operators are exposed, airframe kills are scored and the full hull can be hit',()=>{
 const g=create(),p=g.me,k=g.units[12]
 callTern(g,p)
 const a=p.drone
 assert.equal(firstAircraft(g,1,a.x+1.6,a.y,a.z-7,0,0,1,10).operator,p)
 assert.equal(firstAircraft(g,0,a.x,a.y,a.z-7,0,0,1,10).operator,null)
 hitAircraft(g,p,70,k);assert.equal(a.hp,gunshipHP-70)
 hitAircraft(g,p,gunshipHP,k)
 assert.equal(p.drone,null);assert.equal(k.score,200)
 g.support=100;callTern(g,p);g.damage(p,21,k)
 assert.equal(p.drone,null);assert.ok(p.hp>0)
})
test('protocol transmits gunship state, binds gamepad combo and clears on disconnect',()=>{
 const g=create(2),c=create(2)
 g.setHuman(12,true)
 const p=g.units[12];p.support=100;callTern(g,p)
 const f=JSON.parse(JSON.stringify(snapshot(g)))
 applySnapshot(c,f,12)
 assert.equal(c.me.team,0);assert.ok(c.me.drone.heavy)
 assert.equal(c.me.drone.hp,gunshipHP)
 g.setHuman(12,false)
 applySnapshot(c,snapshot(g),12)
 assert.equal(c.me.drone,null)
 const k=samplePad({buttons:Array.from({length:16},(_,i)=>({pressed:[8,13].includes(i)}))}).once
 assert.equal(k.heli,true);assert.equal(k.support,undefined)
 assert.ok(combine(wireInput(k),wireInput({x:1})).heli)
 assert.equal(held(k).heli,undefined)
 assert.equal(wireInput({heli:1}).heli,undefined)
})
