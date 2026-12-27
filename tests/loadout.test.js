import test from 'node:test'
import assert from 'node:assert/strict'
import {spec,weapon} from '../src/attachments.js'
import {Battle} from '../src/sim.js'
import {snapshot,applySnapshot} from '../src/protocol.js'
import {Radio,lines} from '../src/radio.js'
test('one mod per primary with independent ammo, reload and recoil',()=>{
 const g=new Battle({weapon:0,mod0:2}),p=g.me
 assert.equal(p.mod,2)
 assert.equal(p.mag,39)
 p.mag-=5;g.reload()
 assert.ok(p.reload>2.3&&p.reload<2.4)
 g.switch(3);assert.equal(p.mag,15);assert.equal(weapon(p).mod,0)
 g.switch(0);assert.equal(p.mag,34)
 for(let n=0;n<3;n++){
  assert.equal(spec(n,1).kick,.75*spec(n).kick)
  assert.ok(spec(n,1).ads<spec(n).ads)
  assert.equal(spec(n,3).fall,.8*spec(n).fall)
  assert.equal(spec(n,3).quiet,true)
 }
 g.spawn(p,true)
 assert.equal(p.mag,39)
 assert.equal(spec(0).mag,30)
})
test('practice allows cycling distinct mods with independent capacities',()=>{
 const g=new Battle({range:true,weapon:0,mod1:2,mod2:3})
 g.update(1/90,{slot:1})
 assert.equal(g.me.mag,52)
 g.update(1/90,{slot:2})
 assert.ok(weapon(g.me).quiet)
 g.shot(g.me,0,0)
 assert.equal(g.events.find(e=>e.type==='shot').quiet,true)
 for(let i=0;i<5;i++)g.update(1/90,{swap:3})
 assert.equal(g.me.mag,52)
 assert.ok(g.targets.every(n=>Number.isFinite(n.x)))
})
test('authoritative LAN attachment and ammo survive team swaps and reconnects',()=>{
 const g=new Battle(),copy=new Battle()
 g.setHuman(12,true,1,2)
 applySnapshot(copy,JSON.parse(JSON.stringify(snapshot(g))),12)
 assert.equal(weapon(copy.me).mag,52)
 assert.equal(copy.me.mag,52)
 g.setHuman(12,false)
 assert.equal(g.units[12].mod,0)
 g.setHuman(12,true,2,3)
 applySnapshot(copy,JSON.parse(JSON.stringify(snapshot(g))),12)
 assert.equal(weapon(copy.me).quiet,true)
 assert.equal(copy.me.gun,2)
})
test('radio avoids overlapping messages, stale ownership, and practice',()=>{
 const heard=[]
 const radio=new Radio({transmit:(start,len)=>heard.push(lines.findIndex(a=>a[0]===start))})
 const g=new Battle({map:1})
 radio.start(g);radio.tick(g,.01)
 assert.deepEqual(heard,[1])
 g.flags[1].owner=0
 radio.event({type:'flag',f:g.flags[1]},g);radio.tick(g,.02)
 assert.deepEqual(heard,[1])
 g.time=4;g.flags[1].owner=1
 radio.tick(g,.01);assert.deepEqual(heard,[1])
 radio.event({type:'flag',f:g.flags[1]},g);radio.tick(g,.03)
 assert.deepEqual(heard,[1,8])
 g.time=10;g.support=100;radio.tick(g,.1)
 assert.deepEqual(heard,[1,8,11])
 const training=new Battle({range:true})
 radio.start(training);radio.tick(training,.1)
 assert.deepEqual(heard,[1,8,11]);assert.equal(radio.current,null)
})
