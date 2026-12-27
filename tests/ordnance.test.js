import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {snapshot,applySnapshot,wireInput} from '../src/protocol.js'
import {Radio,lines} from '../src/radio.js'
import {density,danger,obscured,throwGrenade,lob,smokeLife} from '../src/ordnance.js'
function field(cfg={}){
 const g=new Battle(cfg,18)
 for(const u of g.units){u.hp=0;u.inv=0;u.respawn=1e4}
 Object.assign(g.me,{x:0,y:0,z:0,hp:100})
 return g
}
test('smoke expands, prevents acquisition by optical sensors, thins and is removed',()=>{
 const g=field(),p=g.me
 g.objects=[]
 g.player(.01,{smoke:true,x:0,z:0})
 assert.equal(p.smokes,0);assert.equal(p.frags,2)
 throwGrenade(g,p,true);assert.equal(g.grenades.length,1)
 assert.equal(danger(g),null)
 for(let i=0;i<133;i++)g.update(1/90)
 assert.equal(g.grenades.length,0)
 assert.equal(g.smokes.length,1)
 const c=g.smokes[0]
 assert.ok(density(g,c)<.7)
 g.time+=.72
 assert.equal(density(g,c),1)
 assert.equal(obscured(g,c.x,1,c.z+9,0,0,-18),true)
 assert.equal(obscured(g,c.x,1,c.z+9,0,0,-3),false)
 assert.equal(obscured(g,c.x,1,c.z+8,0,20,-15),false)
 assert.equal(obscured(g,c.x,1,c.z+1,0,0,1.45),false)
 const t=g.units[12]
 Object.assign(t,{x:c.x,y:0,z:c.z-2})
 assert.equal(g.visible(p,t),false)
 g.time+=smokeLife
 g.ordnance(1/90)
 assert.equal(g.smokes.length,0)
 assert.equal(g.visible(p,t),true)
 assert.equal(wireInput({smoke:'yes'}).smoke,undefined)
 assert.equal(wireInput({smoke:true}).smoke,true)
})
test('a smoke cloud and its owner inventory survive a LAN snapshot',()=>{
 const g=field(),dest=field()
 g.me.smokes=0;g.smokes=[{x:6,y:1,z:14,start:4}]
 applySnapshot(dest,JSON.parse(JSON.stringify(snapshot(g))),12)
 assert.equal(dest.units[0].smokes,0)
 assert.deepEqual(g.smokes,dest.smokes)
})
test('a lethal warning interrupts the current transmission, never for friendly throws',()=>{
 const g=field(),talk=[]
 const radio=new Radio({cue(){},transmit(...args){talk.push(args)}})
 radio.start(g);radio.tick(g,.03)
 assert.equal(talk.length,1)
 const a={x:3,y:.2,z:-3,vx:0,vz:0,vy:0,by:3,t:.87}
 g.grenades.push(a);assert.equal(danger(g),null)
 a.by=12;a.smoke=true;assert.equal(danger(g),null)
 a.smoke=false;assert.equal(danger(g),a)
 radio.tick(g,.03)
 assert.deepEqual(talk.map(v=>v[0]),[lines[0][0],lines[31][0]])
 radio.tick(g,.03);assert.equal(talk.length,2)
 a.by=0;assert.equal(danger(g),a)
 g.me.hp=0;assert.equal(danger(g),null)
})
test('squad lob has an arc, clear flight path, team cooldown and real area damage',()=>{
 const g=field(),b=g.units[12],p=g.me
 g.time=14
 Object.assign(b,{x:0,z:-19,hp:100,target:p,primary:0})
 Object.assign(g.units[1],{x:1,z:0,hp:100})
 Object.assign(g.units[13],{x:0,z:-3,hp:100})
 g.objects=[]
 lob(g,b);assert.equal(g.grenades.length,0)
 g.units[13].hp=0
 lob(g,b)
 assert.equal(g.grenades.length,1)
 assert.ok(g.grenades[0].vy>7)
 assert.ok(g.nextLob[1]>22)
 let warn=false
 for(let i=0;i<220;i++){
  if(danger(g))warn=true
  g.ordnance(1/90)
 }
 assert.ok(warn);assert.ok(p.hp<100);assert.equal(g.grenades.length,0)
})
test('ordnance over the channel falls past the road elevation, landing on water',()=>{
 const g=field({map:3})
 Object.assign(g.me,{x:18,z:-6,y:0})
 g.shot(g.me,Math.PI/2,-.39)
 assert.ok(g.events.some(e=>e.type==='splash'&&e.point.y<=-14))
 g.grenades.push({by:0,x:38,z:0,y:.3,vx:0,vy:-13,vz:0,t:1.89})
 for(let i=0;i<120;i++)g.ordnance(1/90)
 assert.equal(g.grenades.length,0)
 assert.equal(g.events.filter(e=>e.type==='splash').length,2)
 assert.ok(!g.events.some(e=>e.type==='blast'))
})
test('all map builds support AI grenades without flooding the battlefield',()=>{
 for(let map=0;map<4;map++){
  const g=new Battle({map})
  g.me.human=false
  let count=0,peak=0
  for(let i=0;i<90*34;i++){
   g.update(1/90)
   count+=g.events.filter(e=>e.type==='blast'&&Number.isInteger(e.point.by)&&!e.point.overhead).length
   peak=Math.max(peak,g.grenades.length)
   g.events=[]
  }
  assert.ok(count>0&&count<=6,'map '+map+' count='+count)
  assert.ok(peak<=2)
 }
})
