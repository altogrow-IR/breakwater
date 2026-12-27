import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {MotionBuffer} from '../src/interpolation.js'
import {angle} from '../src/level.js'

function pair(options={}){
 const g=new Battle(options,81)
 const buffer=new MotionBuffer(g)
 buffer.capture(1/30,1000);g.time=1/30
 return {g,buffer}
}
test('smooth 30 Hz packets without touching authoritative hits or the local aim',()=>{
 const {g,buffer}=pair()
 const {me:p}=g
 const other=g.units[19],x=p.x,y=other.z
 other.yaw=3.1
 buffer.capture(2/30,1033)
 g.time=2/30;other.z+=.22;other.yaw=-3.1;other.hp=43
 p.x+=.28;p.yaw+=.73
 const state=buffer.at(1033+1000/60)
 assert.ok(Math.abs(state.me.x-x-.14)<1e-6)
 assert.ok(Math.abs(state.units[19].z-y-.11)<1e-6)
 assert.equal(state.me.yaw,p.yaw)
 assert.equal(state.me,state.units[0])
 assert.equal(state.units[19].hp,43)
 assert.ok(Math.abs(angle(state.units[19].yaw-Math.PI))<1e-6)
 assert.ok(Math.abs(state.time-.05)<1e-6)
 assert.equal(p.x,x+.28)
 assert.equal(other.yaw,-3.1)
 assert.equal(state.car,state.cars[0])
 assert.equal(buffer.at(1069),g)
 assert.equal(state.support,g.support)
})
test('boarding the carrier, dying, reviving or a stalled connection never glide across the map',()=>{
 const {g,buffer}=pair(),p=g.me
 buffer.capture(2/30,1034);g.interact();g.time=2/30
 assert.ok(p.car)
 assert.deepEqual([buffer.at(1042).me.x,buffer.at(1042).me.z],[p.x,p.z])
 buffer.capture(3/30,1068);g.time=.1;p.z-=.21;g.car.z=p.z
 const state=buffer.at(1079)
 assert.equal(state.car.z,state.me.z)
 assert.ok(state.car.z>p.z)
 buffer.capture(4/30,1100);g.time=4/30;p.x=31;p.hp=0
 assert.equal(buffer.at(1101).me.x,31)
 buffer.capture(5/30,1133);g.time=5/30;p.hp=100;p.z=27
 assert.equal(buffer.at(1134).me.z,27)
 buffer.capture(6/30,1500);g.time=.2
 assert.equal(buffer.at(1502),g)
})
test('a linked aircraft and carried core stay with the interpolated pose',()=>{
 const {g,buffer}=pair({rule:2})
 const p=g.me,operator=g.units[7],a=operator.drone={x:14,y:8,z:5,hp:75,aim:0,pitch:-.4,yaw:1.4}
 g.core.player=p.id
 buffer.capture(2/30,1033);g.time=2/30
 p.z+=.28;g.core.z=p.z
 a.x=14.48;a.yaw=1.36
 const frame=buffer.at(1033+1000/60)
 assert.equal(frame.core.z,frame.me.z)
 assert.notEqual(frame.me.z,p.z)
 assert.ok(Math.abs(frame.units[7].drone.x-14.24)<1e-6)
 assert.ok(Math.abs(frame.units[7].drone.yaw-1.38)<1e-6)
 assert.equal(operator.drone.x,14.48)
 g.winner=1
 assert.equal(buffer.at(1045),g)
})
