import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {terminal,shieldPower,coreStep,returnAfter,trackCore} from '../src/core.js'
import {snapshot,applySnapshot} from '../src/protocol.js'
import {award,serviceRecord} from '../src/career.js'
import {rescue} from '../src/rescue.js'
import {takeOff} from '../src/drone.js'
import {Radio,lines} from '../src/radio.js'
import {walkable} from '../src/level.js'
function create(map=0){
 const g=new Battle({map,rule:2},1721)
 for(const b of g.units.slice(1)){b.hp=0;b.respawn=800}
 g.me.x=g.me.z=0;g.me.inv=0
 return g
}
const step=(g,n,k={})=>{for(let i=0;i<n;i++)g.update(1/90,k)}
function upload(g,p){
 const {x,z}=terminal(g,p)
 Object.assign(p,{x,z})
 for(let i=0;i<110;i++)coreStep(g,1/90)
}
test('core must be carried on foot and held at the opposing terminal; first to three wins',()=>{
 for(let map of [0,1,2,3]){
  const g=create(map),p=g.me
  assert.deepEqual(g.tickets,[0,0])
  assert.ok(g.rush&&!g.relay&&!g.conquest)
  for(let n=0;n<3;n++){
   p.x=p.z=0
   g.time=g.core.ready-.04;step(g,1);assert.equal(g.core.player,-1)
   step(g,6);assert.equal(g.core.player,p.id)
   assert.equal(g.core.shield,shieldPower)
   takeOff(g,p);assert.equal(p.drone,null)
   p.x=2.82;p.z=50.5;g.interact();assert.equal(p.car,false)
   let {x,z}=g.flags[0]
   p.x=x;p.z=z;step(g,120);assert.equal(g.tickets[0],n)
   upload(g,p)
   assert.equal(g.tickets[0],n+1);assert.equal(g.core.player,-1)
   step(g,1)
   if(n!==2)assert.equal(g.winner,null)
  }
  assert.equal(g.winner,0)
  assert.equal(p.objective,3);assert.equal(p.captures,3);assert.equal(p.score,1350)
  const r=serviceRecord()
  award(r,g)
  assert.equal(r.uploads,3)
 }
})
test('a damaged carrier drops a reachable device and either team can pick it up',()=>{
 const g=create(1),p=g.me,e=g.units[12]
 g.time=4;step(g,1)
 g.damage(p,55,e);assert.equal(p.hp,100);assert.equal(g.core.shield,shieldPower-55)
 p.x=-26;p.z=15;p.y=3.6
 g.damage(p,401,e)
 assert.equal(p.hp,0);assert.equal(g.core.player,-1);assert.equal(g.core.side,-1)
 assert.ok(walkable(g.objects,g.core.x,g.core.z,.4))
 assert.deepEqual(g.tickets,[0,0])
 Object.assign(e,{hp:100,x:g.core.x,z:g.core.z,human:true,y:0})
 g.time+=1;coreStep(g,1/90)
 assert.equal(g.core.player,12);assert.equal(g.core.side,1)
 upload(g,e)
 assert.deepEqual(g.tickets,[0,1])
})
test('dropped core returns to center after fourteen seconds; reviving never adds delivery points',()=>{
 const g=create(2),p=g.me,u=g.units[2],e=g.units[19]
 g.time=3.5;coreStep(g,.01);p.z=9
 g.damage(p,300,e);assert.equal(g.tickets[0],0)
 u.hp=100
 assert.equal(rescue(g,u,p),true)
 assert.equal(g.tickets[0],0)
 p.z=52;g.time+=returnAfter+.1;coreStep(g,.01)
 assert.equal(g.core.x,0);assert.equal(g.core.z,0)
 assert.ok(g.events.some(e=>e.type==='resetCore'))
})
test('client team swap, opposing goal, upload progress, and a disconnect while carrying',()=>{
 const g=create(3),client=create(3),p=g.me
 g.time=4;step(g,3)
 p.z=-23;p.x=22;coreStep(g,.37)
 const state=()=>JSON.parse(JSON.stringify(snapshot(g)))
 applySnapshot(client,state(),12)
 assert.equal(client.core.player,0)
 assert.equal(client.core.side,1)
 assert.equal(terminal(client,client.me).id,'A')
 assert.ok(client.core.upload>.3)
 g.setHuman(0,false)
 assert.equal(g.core.player,-1)
 assert.equal(g.core.upload,0)
 applySnapshot(client,state(),12)
 assert.equal(client.core.side,-1)
 assert.ok(client.events.some(e=>e.type==='drop'))
 trackCore(g)
 assert.ok(g.coreField)
})
test('the dispatcher cancels obsolete carrier instructions and gives correct feedback',()=>{
 const g=create(),heard=[]
 const radio=new Radio({transmit:(start,len,file)=>heard.push([start,file])})
 radio.start(g);radio.tick(g,.01)
 assert.deepEqual(heard,[[lines[19][0],'dispatch']])
 g.time=5;coreStep(g,.01)
 for(let e of g.events)radio.event(e,g)
 g.damage(g.me,300,g.units[12]);radio.tick(g,.01)
 assert.equal(heard.length,1)
 radio.event(g.events.find(e=>e.type==='drop'),g)
 radio.tick(g,.01)
 assert.equal(heard[1][0],lines[23][0])
})
