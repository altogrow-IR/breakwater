import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {takeOff,flightTime,turnaround,airVisible} from '../src/drone.js'
import {snapshot,applySnapshot,combine,held,wireInput} from '../src/protocol.js'
import {samplePad} from '../src/controller.js'
function alone(cfg={}){
 const g=new Battle(cfg,542)
 for(let u of g.units.slice(1)){u.hp=0;u.respawn=600}
 g.me.inv=0
 return g
}
function step(g,n,k={}){
 for(let i=0;i<n;i++)g.update(1/90,k)
}
test('air vehicles launch from each base and leave the pilot prone to enemy fire',()=>{
 for(let map=0;map<4;map++){
  const g=alone({map}),p=g.me,{x,z,mag}=p
  step(g,1,{drone:true})
  assert.ok(p.drone)
  assert.equal(p.inv,0)
  const y=p.drone.y
  step(g,120,{z:1,lift:true})
  assert.equal(p.x,x);assert.equal(p.z,z)
  assert.ok(p.drone.y>y+4)
  assert.ok(p.drone.z<z-7)
  assert.equal(p.mag,mag)
  g.damage(p,27,g.units[12])
  assert.equal(p.hp,73);assert.equal(p.drone,null)
  assert.ok(p.nextDrone>=g.time+turnaround-.002)
  step(g,1,{drone:true});assert.equal(p.drone,null)
 }
})
test('airspace cannot start above a roof or operate from an armored vehicle or shooting range',()=>{
 for(let map of [0,1,2]){
  const g=alone({map}),p=g.me
  p.x=0;p.z=0
  takeOff(g,p)
  assert.equal(p.drone,null)
  p.x=2.65;p.z=51;g.interact()
  assert.ok(p.car)
  takeOff(g,p)
  assert.equal(p.drone,null)
 }
 const range=alone({range:true})
 takeOff(range,range.me)
 assert.equal(range.me.drone,null)
})
test('flight stops at world and height limits and respects the tower cable',()=>{
 const g=alone({map:3}),p=g.me
 takeOff(g,p)
 const a=p.drone
 a.z=40 // directly aligned with a vertical hanger; its top is over 22 m
 step(g,135,{x:1,lift:true})
 assert.ok(a.x<12.9&&a.x>10.5)
 assert.ok(a.y<=23&&a.y>=21)
 step(g,300,{x:-1,z:-1,crouch:true})
 assert.ok(a.z<=61.1&&a.z>=60)
 assert.ok(a.y>=3.35)
 step(g,Math.ceil(flightTime*90))
 assert.equal(p.drone,null)
 assert.ok(p.nextDrone>g.time)
})
test('automatic air marks require line of sight and score only once during continuous observation',()=>{
 const g=alone({map:1}),p=g.me,q=g.units[13]
 takeOff(g,p)
 Object.assign(q,{x:4,z:47,y:0,inv:0,hp:100,human:true})
 assert.ok(airVisible(g,p.drone,q))
 step(g,1)
 assert.ok(q.taggedUntil>g.time)
 assert.equal(p.tags,1);assert.equal(p.score,12)
 step(g,300)
 assert.equal(p.tags,1)
 Object.assign(q,{x:0,z:0})
 Object.assign(p.drone,{x:1,z:2})
 assert.equal(airVisible(g,p.drone,q),false)
 step(g,310);assert.ok(q.taggedUntil<g.time)
})
test('interception by opposing players scores once and does not kill personnel',()=>{
 const g=alone(),p=g.me,enemy=g.units[12]
 takeOff(g,p)
 Object.assign(enemy,{x:p.x,z:p.z-3,y:0,hp:100,human:true,gun:0,mod:0})
 const a=p.drone
 g.airborne=true
 for(let i=0;i<3;i++)g.shot(enemy,Math.PI,Math.atan2(a.y-enemy.eye,3))
 assert.equal(p.drone,null)
 assert.equal(p.hp,100);assert.equal(p.deaths,0)
 assert.equal(enemy.kills,0);assert.equal(enemy.hits,3);assert.equal(enemy.score,85)
 assert.equal(g.events.filter(e=>e.type==='intercept').length,1)
})
test('limited pulses from the gimbal damage enemies and never change rifle ammo',()=>{
 const g=alone({map:3}),p=g.me,q=g.units[12]
 Object.assign(q,{x:0,z:45,y:0,hp:100,human:true,inv:0})
 takeOff(g,p)
 const a=p.drone,mag=p.mag
 Object.assign(a,{x:0,z:46,yaw:0,pitch:-Math.atan2(a.y-1.1,1)})
 g.player(1/90,{x:0,z:0,fire:true})
 assert.ok(q.hp<32&&q.hp>0)
 assert.equal(a.ammo,2)
 for(let i=0;i<560;i++)g.player(1/90,{x:0,z:0,fire:true})
 assert.equal(a.ammo,0);assert.equal(p.mag,mag)
 assert.equal(g.events.filter(e=>e.type==='pulse').length,3)
})
test('air snapshots follow the correct side, leave no stale operator and preserve inputs',()=>{
 const g=alone(),client=alone(),p=g.me
 takeOff(g,p)
 const data=()=>JSON.parse(JSON.stringify(snapshot(g)))
 applySnapshot(client,data(),12)
 assert.ok(client.units[0].drone)
 assert.equal(client.units[0].team,1)
 assert.equal(client.units[0].drone.z,p.drone.z)
 g.setHuman(0,false)
 applySnapshot(client,data(),12)
 assert.equal(client.units[0].drone,null)
 const k=combine(wireInput({drone:true}),wireInput({lift:true,z:1}))
 assert.equal(k.drone,true)
 assert.equal(held(k).drone,undefined)
 assert.equal(held(k).lift,true)
 const pad=samplePad({buttons:Array.from({length:16},(_,i)=>({pressed:[3,8].includes(i)}))})
 assert.equal(pad.once.drone,true);assert.equal(pad.once.swap,undefined)
})
test('a drone can fly over water, clear the highway and pass between two crossbeams',()=>{
 const g=alone({map:3}),p=g.me
 takeOff(g,p)
 const a=p.drone
 Object.assign(a,{x:0,z:31,y:17})
 step(g,104,{z:1})
 assert.ok(a.z<21,'open space between road sign and second crossbeam')
 Object.assign(a,{x:0,z:31,y:12,vz:0})
 step(g,104,{z:1})
 assert.ok(a.z>26,'lower crossbeam')
 Object.assign(a,{x:11,z:7.5,y:6,vz:0})
 step(g,151,{x:1})
 assert.ok(a.x>24,'flight past the rail')
})
