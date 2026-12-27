import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {snapshot,applySnapshot} from '../src/protocol.js'
import {ordnance} from '../src/ordnance.js'
import {Hud} from '../src/hud.js'
import {rescue} from '../src/rescue.js'
function encounter(){
 const g=new Battle({},929)
 for(const u of g.units)Object.assign(u,{hp:0,inv:0})
 Object.assign(g.me,{x:0,z:0,hp:100,grounded:true})
 Object.assign(g.units[12],{x:3,z:4,hp:100,gun:2})
 return g
}
test('after a weapon change and movement, the remote HUD still shows the fatal shot and distance',()=>{
 const battle=encounter(),shooter=battle.me,victim=battle.units[12]
 shooter.gun=1
 battle.damage(victim,220,shooter,true)
 shooter.gun=3;shooter.x=47
 const client=encounter()
 applySnapshot(client,JSON.parse(JSON.stringify(snapshot(battle))),12)
 const e=client.events.find(e=>e.type==='kill')
 assert.equal(e.cause,'VX-9')
 assert.equal(e.meters,5)
 assert.equal(e.b,client.me)
 assert.equal(e.u.team,1)
 const hud=Object.create(Hud.prototype)
 hud.reset()
 hud.event(e,client)
 assert.match(hud.killer,/P-01.+VX-9.+5 m.+頭部命中/)
})
test('indirect hits show the shell, grenade or secondary explosion without false ranges',()=>{
 for(const mode of ['支援砲撃','手榴弾','燃料爆発']){
  const g=encounter(),opponent=g.units[12]
  g.objects=[]
  const projectile={x:0,y:1,z:0,t:0,by:opponent.id,vx:0,vy:0,vz:0}
  if(mode==='支援砲撃')g.shells.push(projectile)
  else if(mode==='手榴弾')g.grenades.push(projectile)
  else g.break({x:0,z:0,hp:1,kind:'tank'},100,opponent)
  ordnance(g,.01)
  const e=g.events.find(e=>e.type==='kill'&&e.b===g.me)
  assert.ok(e,mode)
  assert.equal(e.cause,mode)
  assert.equal(e.meters,null)
 }
})
test('a rescue removes the previous cause, and a later self-hit keeps its actual source',()=>{
 const g=encounter(),p=g.me,hud=Object.create(Hud.prototype)
 hud.reset()
 g.damage(p,201,g.units[12],false,'近接攻撃')
 for(const e of g.events)hud.event(e,g)
 assert.match(hud.killer,/近接攻撃/)
 const medic=g.units[1];medic.hp=100
 assert.ok(rescue(g,medic,p))
 hud.event(g.events.at(-1),g)
 assert.equal(hud.killer,'')
 p.inv=0
 g.damage(p,93,p,false,'L-40')
 hud.event(g.events.at(-1),g)
 assert.match(hud.killer,/自爆.+L-40/)
 assert.equal(hud.feed[0].t,hud.feed[0].other)
})
