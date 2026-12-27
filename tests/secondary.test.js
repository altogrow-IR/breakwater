import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {refill,stepRockets} from '../src/secondary.js'
import {snapshot,applySnapshot} from '../src/protocol.js'
import {weapon} from '../src/attachments.js'
const tick=(g,n,k={})=>{for(let j=0;j<n;j++)g.update(1/90,k)}
function setup(sidearm){
 const g=new Battle({sidearm,weapon:0,mod0:2})
 const p=g.me
 for(const u of g.units.slice(1)){u.hp=0;u.respawn=300}
 p.inv=0;p.x=0;p.z=6
 g.objects=[];g.airspace=[]
 g.switch(p.alternate)
 tick(g,55)
 return g
}
test('sidearm choice survives an APC swap, independent magazines and respawn',()=>{
 for(const pick of [0,1,2]){
  const g=setup(pick),p=g.me
  assert.equal(p.gun,[3,5,6][pick])
  const gun=p.gun,cap=weapon(p).mag
  tick(g,1,{pressed:true})
  assert.equal(p.mag,cap-1)
  g.switch(p.primary);assert.equal(p.mag,39)
  g.switch(gun);assert.equal(p.mag,cap-1)
  p.x=g.car.x+3;p.z=g.car.z;g.interact()
  assert.ok(p.car)
  g.interact();assert.equal(p.mag,39)
  g.switch(gun);assert.equal(p.mag,cap-1)
  g.spawn(p,true);assert.equal(p.alternate,gun)
  g.switch(gun);assert.equal(p.mag,cap)
 }
})
test('buckshot is a single trigger and accuracy event even for several pellet impacts',()=>{
 const g=setup(1),p=g.me,b=g.units[12]
 Object.assign(b,{hp:100,inv:0,x:p.x,z:p.z-4,eye:1.62})
 g.shot(p,0,-.12)
 const reports=g.events.filter(e=>e.type==='shot'&&e.u===p)
 assert.equal(reports.length,1);assert.equal(reports[0].pellets.length,8)
 assert.equal(b.hp,0);assert.equal(p.kills,1)
 assert.equal(p.shots,1);assert.equal(p.hits,1)
 g.shot(p,1,0)
 assert.equal(p.shots,2);assert.equal(p.hits,1)
})
test('single shot stops at blocking geometry and cannot break a reinforced wall',()=>{
 const g=setup(1),p=g.me,b=g.units[12]
 Object.assign(b,{hp:100,inv:0,x:p.x,z:p.z-4,eye:1.62})
 const panel={id:0,structural:true,kind:'panel',left:-5,right:5,y:0,top:3,near:3.917,far:3.946,hp:166}
 g.objects=[panel]
 g.shot(p,0,-.117)
 assert.equal(b.hp,100);assert.ok(panel.hp>132&&panel.hp<166)
})
test('flight is continuous across steps and hits an intervening thin wall',()=>{
 const g=setup(2),p=g.me
 const panel={id:0,structural:true,kind:'divider',left:-3,right:3,y:0,top:3,near:-8.916,far:-8.915,hp:126}
 g.objects=[panel]
 g.shot(p,0,0)
 assert.equal(g.rockets.length,1);assert.equal(p.shots,1)
 for(let i=0;i<22;i++)stepRockets(g,1/90)
 assert.equal(panel.hp,126)
 for(let i=0;i<9;i++)stepRockets(g,1/90)
 const ev=g.events.find(e=>e.type==='blast')
 assert.ok(ev&&ev.point.rocket&&ev.point.z>=panel.far&&ev.point.z<panel.far+.1)
 assert.equal(g.rockets.length,0);assert.ok(panel.hp<=0)
})
test('two direct rockets can defeat an occupied APC without granting duplicate kills',()=>{
 const g=setup(2),p=g.me,b=g.units[12],v=g.cars[1]
 Object.assign(v,{x:p.x,z:p.z-15,driver:b.id,occupied:true})
 Object.assign(b,{hp:100,x:v.x,z:v.z,car:true,inv:0,gun:4,eye:2.62})
 const fire=()=>{g.shot(p,0,-.021);for(let i=0;i<48;i++)stepRockets(g,1/90)}
 fire();assert.ok(v.hp>0&&v.hp<190)
 fire();assert.ok(v.hp<=0);assert.equal(p.kills,1);assert.equal(p.hits,2)
 assert.equal(b.hp,0);assert.ok(!b.car&&!v.occupied)
})
test('carried rockets cannot be duplicated by reload, weapon switch and resupply',()=>{
 const g=setup(2),p=g.me
 p.z=19 // keep this test clear of the automatic capture resupply
 tick(g,1,{pressed:true});assert.equal(p.mag,0)
 tick(g,60);assert.ok(p.reload)
 g.switch(0);g.switch(6)
 tick(g,319);assert.equal(p.mag,1);assert.equal(p.reserve,0)
 tick(g,1,{pressed:true});tick(g,305);assert.equal(p.mag,0)
 assert.equal(p.reload,0);assert.equal(p.reserve,0)
 refill(p);refill(p)
 assert.equal(p.reserve,2)
 tick(g,269);assert.equal(p.mag,1);assert.equal(p.reserve,1)
 refill(p);assert.equal(p.reserve,1)
})
test('LAN recipients see the launcher, ammunition remaining and an in-flight projectile',()=>{
 const g=new Battle(),local=new Battle()
 g.setHuman(12,true,1,1,2)
 const b=g.units[12];g.switch(b.alternate,b)
 g.shot(b,Math.PI,0)
 applySnapshot(local,JSON.parse(JSON.stringify(snapshot(g))),12)
 assert.equal(local.me.gun,6);assert.equal(local.me.alternate,6)
 assert.equal(local.me.reserve,1);assert.equal(local.rockets.length,1)
 assert.equal(local.rockets[0].by,12)
 assert.ok(local.events.some(e=>e.type==='launch'&&e.u===local.me))
})
test('all six practice slots can hit the first plate and support reload',()=>{
 for(let slot=0;slot<6;slot++){
  const g=new Battle({range:true}),p=g.me
  tick(g,1,{slot});tick(g,40)
  assert.equal(p.gun,[0,1,2,3,5,6][slot])
  g.shot(p,0,0)
  tick(g,45)
  assert.equal(p.kills,1,'slot '+slot);assert.equal(p.hits,1);assert.equal(p.shots,1)
  p.mag=0;tick(g,310);assert.equal(p.mag,weapon(p).mag)
 }
})
