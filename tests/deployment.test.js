import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {View} from '../src/render.js'
import {Uplink} from '../src/objective.js'
import {Battle} from '../src/sim.js'
import {snapshot,applySnapshot} from '../src/protocol.js'

test('loading before a LAN join reuses every infantry rig and labels both terminals for the actual side',()=>{
 const g=new Battle({map:3,rule:2},548)
 const view=Object.create(View.prototype)
 view.scene=new T.Scene()
 view.sprite=()=>new T.Sprite()
 view.troops=g.units.map(({id,team})=>({slot:id,skin:{team,level:1},time:3}))
 const slots=view.troops.slice()
 let cleared=0
 view.flightDeck={clear(){cleared++}}
 view.localTeam=0
 view.uplink=new Uplink(view,g)
 const server=new Battle({map:3,rule:2},218)
 for(const [i,id] of [0,12,20,4,23,11].entries()){
  applySnapshot(g,snapshot(server),id)
  view.assignTeam(g)
  assert.equal(view.localTeam,+(id>=12))
  assert.equal(new Set(view.troops).size,24)
  for(const u of g.units){
   const rig=view.troops[u.id]
   assert.ok(slots.includes(rig))
   assert.equal(rig.skin.team,u.team)
   if(i)assert.equal(rig.time,-1)
  }
  assert.equal(view.troops[id].skin.team,0)
  for(const {i,lamp,disk} of view.uplink.terminals){
   const color=g.flags[i].owner?0xee5c36:0x56ccef
   assert.equal(lamp.color.getHex(),color)
   assert.equal(disk.material.color.getHex(),color)
  }
 }
 assert.equal(cleared,4)
})

test('first draw is fenced before joining LAN and releases the sync object',async()=>{
 const trace=[]
 const token={}
 const gl={
  SYNC_GPU_COMMANDS_COMPLETE:41,TIMEOUT_EXPIRED:42,ALREADY_SIGNALED:43,
  fenceSync(condition,flags){assert.deepEqual([condition,flags],[41,0]);trace.push('fence');return token},
  isContextLost(){return false},
  flush(){trace.push('flush')},
  clientWaitSync(sync,flags,timeout){
   assert.equal(sync,token)
   assert.equal(flags,0)
   assert.equal(timeout,0)
   trace.push('wait')
   return 43
  },
  deleteSync(sync){assert.equal(sync,token);trace.push('delete')}
 }
 const view=Object.assign(Object.create(View.prototype),{renderer:{getContext:()=>gl}})
 await view.readyForLan()
 assert.deepEqual(trace,['fence','flush','wait','delete'])
 gl.isContextLost=()=>true
 trace.length=0
 await view.readyForLan()
 assert.deepEqual(trace,['fence','flush','delete'])
 gl.fenceSync=()=>null
 trace.length=0
 await view.readyForLan()
 assert.deepEqual(trace,[])
})
