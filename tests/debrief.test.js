import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {BattleLog} from '../src/debrief.js'
test('four-Hz history holds independent snapshots and highlights local events',()=>{
 const g=new Battle({},42),p=g.me,opponent=g.units[13]
 const log=new BattleLog(g),first=g.tickets[0]
 const x=p.x
 g.time=.1;g.tickets[0]--;p.x+=3
 log.record(g,[])
 assert.equal(log.frames.length,1)
 assert.equal(log.first.coords[0]/50,x)
 assert.equal(log.first.points[0],first)
 log.record(g,[{type:'kill',u:p,b:opponent,head:true}])
 assert.equal(log.frames.length,2)
 assert.equal(log.notes[0].t,.1)
 assert.equal(log.notes[0].side,0)
 assert.equal(log.last.coords[0]/50,p.x)
 g.time=.35
 p.hp=0
 log.record(g,[{type:'kill',u:opponent,b:p}])
 assert.equal(log.last.coords[2],0)
 assert.equal(log.notes.at(-1).side,1)
 assert.equal(log.index(.3),1)
 assert.equal(log.index(3),2)
 assert.equal(log.index(-1),0)
 log.record(g,[],true)
 assert.equal(log.frames.length,3)
})
test('replay follows cores, flight, hull and terminal score',()=>{
 const g=new Battle({rule:2},47),p=g.me
 const log=new BattleLog(g)
 g.time=44;g.core.x=4;g.core.z=-7;g.core.side=1
 p.drone={x:7,z:9,heavy:true}
 log.record(g,[{type:'link',active:true,heavy:true}])
 assert.deepEqual(log.last.core,[4,-7,1])
 assert.deepEqual(log.last.drone,[7,9,true])
 assert.ok(log.notes[0].msg.includes('ヘリ'))
 p.drone=null;p.car=true;g.time=44.33
 g.tickets=[0,3]
 log.record(g,[{type:'upload',u:g.units[14]}],true)
 assert.equal(log.last.coords[2],2)
 assert.equal(log.last.drone,null)
 assert.deepEqual(log.last.points,[0,3])
 assert.equal(log.notes.at(-1).side,1)
})
