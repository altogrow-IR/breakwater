import test from 'node:test'
import assert from 'node:assert/strict'
import {Battle} from '../src/sim.js'
import {port,Routes,walkable,wallHit,guns,dist} from '../src/level.js'
const step=(g,n,input={})=>{for(let i=0;i<n;i++){g.update(1/90,input);g.events.length=0}}
function alone(){
 const g=new Battle()
 for(let u of g.units.slice(1)){u.hp=0;u.respawn=600}
 g.me.inv=0
 return g
}
test('port obstacles and navigation',()=>{
 const m=port(),r=new Routes(m)
 for(const a of m.objects)for(const b of m.objects){
  if(a.id>=b.id)continue
  const overlap=a.left<b.right&&a.right>b.left&&a.near<b.far&&a.far>b.near&&a.y<b.top&&b.y<a.top
  assert.ok(!overlap,JSON.stringify([a,b]))
 }
 for(let field of r.fields)for(const p of [...m.flags,{x:0,z:50},{x:0,z:-50}])assert.ok(field[r.id(p)]<65535)
})
test('wall blocks crouched line of sight and movement, jumping clears it',()=>{
 const g=alone(),p=g.me
 p.x=-2;p.z=46
 assert.equal(wallHit(g.objects,p.x,1,p.z,0,0,-1,4).obj.kind,'wall')
 assert.equal(wallHit(g.objects,p.x,1.6,p.z,0,0,-1,4).obj,null)
 step(g,40,{z:1});assert.ok(p.z>44)
 step(g,12,{z:-1});step(g,1,{jump:true,z:1});step(g,90,{z:1})
 assert.ok(p.z<43);assert.equal(p.y,0)
})
test('weapon switch preserves both magazine counts and reload completes',()=>{
 const g=alone(),p=g.me
 step(g,1,{fire:true});assert.equal(p.mag,29)
 g.switch(3);assert.equal(p.mag,15)
 step(g,40);step(g,1,{pressed:true});assert.equal(p.mag,14)
 g.switch(0);assert.equal(p.mag,29)
 g.reload();step(g,180);assert.equal(p.mag,30)
 g.switch(3);assert.equal(p.mag,14)
})
test('single-shot mode, hit, death, ticket, respawn and protection',()=>{
 const g=alone(),p=g.me,b=g.units[12]
 Object.assign(b,{hp:100,x:p.x,z:p.z-5,inv:0})
 p.gun=2;p.mag=12
 g.shot(p,0,0)
 assert.equal(b.hp,0);assert.equal(p.kills,1);assert.equal(g.tickets[1],179)
 step(g,90,{fire:true});assert.equal(p.mag,12)
 step(g,720)
 assert.ok(b.hp>0);assert.ok(walkable(g.objects,b.x,b.z,.3))
 g.spawn(b);g.damage(b,99,p);assert.equal(b.hp,100)
})
test('capture, contested point, neutralization, ticket drain',()=>{
 const g=alone(),p=g.me,f=g.flags[1]
 p.x=f.x;p.z=f.z
 step(g,720)
 assert.equal(f.owner,0);assert.equal(p.captures,1);assert.ok(g.tickets[1]<180)
 const e=g.units[12];Object.assign(e,{hp:100,x:2,z:1})
 g.capture(1);assert.equal(f.progress,1)
 p.z=20;g.capture(8);assert.equal(f.owner,-1);g.capture(8);assert.equal(f.owner,1)
})
test('drum destruction, grenade fuse, artillery cooldown',()=>{
 const g=alone(),p=g.me
 let o=g.objects.find(o=>o.kind==='drum')
 g.break(o,100,p);assert.ok(o.hp<=0);assert.ok(g.events.find(e=>e.type==='blast'))
 step(g,1,{grenade:true});assert.equal(p.frags,1);assert.equal(g.grenades.length,1)
 step(g,200);assert.equal(g.grenades.length,0)
 g.support=100;step(g,1,{support:true});assert.equal(g.shells.length,8);assert.equal(g.support,0)
 step(g,400);assert.equal(g.shells.length,0)
})
test('armored car can be driven and exited',()=>{
 const g=alone(),p=g.me
 p.x=3;g.interact();assert.equal(p.gun,4)
 step(g,90,{z:1});assert.ok(p.z<46)
 g.interact();assert.equal(p.gun,p.primary);assert.ok(dist(p,g.car)>2);assert.ok(walkable(g.objects,p.x,p.z))
})
test('12v12 match resolves without invalid states',()=>{
 const g=new Battle({},718)
 for(let i=0;i<421&&g.winner===null;i++){
  step(g,90)
  assert.ok(g.units.every(u=>[u.x,u.y,u.z,u.hp,u.aim,u.pitch,u.yaw].every(Number.isFinite)))
 }
 assert.ok([0,1,-1].includes(g.winner));assert.ok(g.units.reduce((a,b)=>a+b.kills,0)>50)
 assert.ok(g.units.reduce((a,b)=>a+b.captures,0)>=3)
})
test('the alpine map is navigable and players can climb the raised decks',()=>{
 const g=new Battle({map:1}),p=g.me
 for(const a of g.objects)for(const b of g.objects){
  if(a.id>=b.id)continue
  assert.ok(!(a.left<b.right-1e-6&&a.right>b.left+1e-6&&a.near<b.far-1e-6&&a.far>b.near+1e-6&&a.y<b.top-1e-6&&a.top>b.y+1e-6),a.kind+' '+a.id+' and '+b.kind+' '+b.id)
 }
 for(const field of g.routes.fields)for(const f of [...g.flags,g.me,g.units[12]])assert.ok(field[g.routes.id(f)]<65535)
 p.x=-26;p.z=30
 step(g,263,{z:1});assert.ok(p.y>3.5&&p.z<17)
 assert.equal(wallHit(g.objects,0,40,0,0,-1,0,60).obj.kind,'roof')
})
test('the APC blocks vision and bullets even after dismounting',()=>{
 const g=alone(),p=g.me,b=g.units[12]
 Object.assign(p,{x:5.35,z:53})
 Object.assign(b,{x:5.35,z:46,hp:100,inv:0})
 assert.equal(g.visible(p,b),false)
 g.shot(p,0,0);assert.equal(b.hp,100)
 g.car.hp=0
 assert.equal(g.visible(p,b),true)
 g.shot(p,0,0);assert.ok(b.hp<100)
})
test('orders, spawn choices, specialist equipment, cooldowns',()=>{
 const g=new Battle({weapon:0}),p=g.me
 step(g,1,{command:2,ability:true})
 assert.equal(p.armor,50)
 for(const b of g.units.slice(1,4))assert.equal(b.goal,2)
 p.inv=0;g.damage(p,65,g.units[13])
 assert.equal(p.hp,85)
 g.ability();assert.equal(p.armor,0)
 g.abilityTime=0;p.primary=1
 g.ability();assert.equal(p.hp,100)
 g.abilityTime=0;p.primary=2
 g.ability();assert.equal(g.scan,10)
 g.damage(p,110,g.units[14])
 for(let f of g.flags){f.owner=0;f.progress=1}
 step(g,1,{deploy:1})
 assert.equal(g.deployAt,1)
 g.spawn(p);assert.ok(dist(p,g.flags[1])<10)
})
test('weather respects player choice and deterministic wind-down',()=>{
 const g=alone();g.cfg.weather=1
 g.time=94;step(g,300);assert.ok(g.rain>.96)
 g.time=214;step(g,300);assert.ok(g.rain<.04)
 g.cfg.weather=2;step(g,300);assert.ok(g.rain>.96)
 g.cfg.weather=0;step(g,300);assert.ok(g.rain<.04)
})
test('commands shared by teammates, cancelled only by the last issuer or timeout',()=>{
 const g=new Battle()
 g.setHuman(4,true,0)
 g.command(1,g.me);g.command(1,g.units[4])
 assert.equal(g.order,1)
 g.command(1,g.units[4]);assert.equal(g.order,-1)
 g.command(2,g.me)
 g.orders[0].time=.01;step(g,2);assert.equal(g.order,-1)
})
test('human teams can shoot, score and collect resources independently',()=>{
 const g=alone(),p=g.me,u=g.units[12]
 g.setHuman(12,true,2)
 Object.assign(u,{x:1,z:42,hp:100,inv:0})
 Object.assign(p,{x:1,z:49,hp:100,inv:0})
 g.shot(u,Math.PI,0)
 assert.equal(p.hp,0)
 assert.equal(u.kills,1)
 assert.equal(u.support,20)
 assert.equal(p.support,0)
 assert.equal(g.tickets[0],179)
 assert.equal(g.events.find(e=>e.type==='hit').to,12)
})
test('team 1 snapshots reverse ownership without moving geometry',async()=>{
 const {snapshot,applySnapshot}=await import('../src/protocol.js')
 const g=alone(),dest=new Battle()
 g.setHuman(12,true,1);g.flags[0].owner=1;g.flags[0].progress=-.75;g.tickets=[130,115]
 g.command(2,g.units[12])
 const data=JSON.parse(JSON.stringify(snapshot(g)))
 applySnapshot(dest,data,12)
 assert.equal(dest.me.team,0);assert.equal(dest.units[0].team,1)
 assert.equal(dest.flags[0].owner,0);assert.equal(dest.flags[0].progress,.75)
 assert.equal(dest.order,2);assert.deepEqual(dest.tickets,[115,130])
 assert.ok(dist(g.units[12],dest.me)<.01)
})

test('sprint momentum starts one slide, slow movement cannot chain it',()=>{
 const g=alone(),p=g.me
 p.x=2.5;p.z=53
 step(g,29,{z:1,sprint:true})
 assert.ok(p.speed>7)
 step(g,1,{z:1,crouch:true})
 assert.ok(p.slide>0)
 const z=p.z
 step(g,33,{z:1,crouch:true})
 assert.ok(p.eye<1&&p.z<z-2)
 step(g,50,{z:1,crouch:true})
 assert.equal(p.slide,0)
 assert.ok(p.speed<3&&p.crouch)
 step(g,7,{z:1});step(g,1,{z:1,crouch:true})
 assert.equal(p.slide,0)
})
test('vault plants feet on top of low cover and cannot scale a container',()=>{
 const g=alone(),p=g.me
 Object.assign(p,{x:-2,z:45.05})
 step(g,1,{z:1,jump:true})
 assert.ok(p.vault>0)
 for(let i=0;i<43;i++){
  g.update(1/90,{fire:p.vault>0})
  assert.ok(walkable(g.objects,p.x,p.z,.36,p.y+.001))
 }
 assert.equal(p.mag,30)
 assert.equal(p.vault,0)
 assert.ok(Math.abs(p.y-1.08)<.01)
 Object.assign(p,{x:-13,y:0,z:53.1})
 step(g,1,{z:1,jump:true})
 assert.equal(p.vault,0)
 assert.ok(p.vy>0)
})
test('melee connects after wind-up, ignores friendly units and respects walls',()=>{
 const g=alone(),p=g.me,b=g.units[12]
 Object.assign(p,{x:1,z:49})
 Object.assign(b,{hp:100,human:true,inv:0,x:1,z:47.3,yaw:Math.PI})
 step(g,1,{melee:true});assert.equal(b.hp,100)
 step(g,16);assert.equal(b.hp,28)
 step(g,70);b.yaw=0;b.hp=100
 step(g,20,{melee:true});assert.equal(b.hp,0)
 const box=g.objects.find(o=>o.kind==='column')
 Object.assign(p,{x:box.x,z:box.z+.96})
 Object.assign(b,{hp:100,x:box.x,z:box.z-.96,inv:0})
 step(g,70);step(g,20,{melee:true});assert.equal(b.hp,100)
 b.team=0;b.z=p.z+.1
 step(g,70);step(g,20,{melee:true});assert.equal(b.hp,100)
})

test('rescue rewards and restores one ticket, releasing the button interrupts it',()=>{
 const g=alone(),p=g.me,b=g.units[1]
 Object.assign(b,{x:p.x,z:p.z-1.85,hp:100,inv:0})
 g.damage(b,150,g.units[12])
 assert.ok(b.rescuable)
 step(g,50,{use:true});assert.equal(p.reviving,b.id);assert.equal(b.hp,0)
 step(g,1);assert.equal(b.reviver,-1);assert.equal(p.aid,0)
 step(g,120,{use:true})
 assert.equal(b.hp,68);assert.ok(b.inv>0);assert.equal(p.revives,1)
 assert.equal(p.score,100);assert.equal(g.tickets[0],180)
 step(g,130,{use:true})
 assert.equal(p.revives,1);assert.equal(p.support,14)
})
test('AI medic identifies and revives the local player',()=>{
 const g=alone(),p=g.me,b=g.units[1]
 Object.assign(b,{x:p.x+1,z:p.z-1.2,hp:100,primary:1,inv:0})
 g.damage(p,140,g.units[12])
 step(g,128)
 assert.equal(p.hp,68)
 assert.equal(b.revives,1)
 assert.equal(p.respawn,0)
 assert.equal(g.tickets[0],180)
})
test('rescue cannot cross a barricade or restore destroyed vehicle occupants',()=>{
 const g=alone(),p=g.me,b=g.units[1]
 Object.assign(p,{x:-2,z:45.04})
 Object.assign(b,{x:-2,z:42.94,hp:100,inv:0})
 g.damage(b,144,g.units[12]);step(g,130,{use:true})
 assert.equal(b.hp,0);assert.equal(b.reviver,-1)
 p.x=3;p.z=51;g.interact()
 g.damage(p,1000,g.units[12]);assert.ok(!p.hp&&!p.rescuable)
})
test('soldiers can duck behind nearby cover and evade live grenades',async()=>{
 const {seekCover,respond,assess}=await import('../src/tactics.js')
 const g=alone(),b=g.units[1],u=g.units[12]
 Object.assign(b,{hp:45,x:-2,z:45.04,inv:0,primary:0})
 Object.assign(u,{hp:100,x:-2,z:33,inv:0})
 seekCover(g,b,u)
 assert.ok(b.cover&&b.cover.peek)
 respond(g,b,.01,0,5);assert.ok(b.crouch)
 g.grenades.push({by:12,t:.7,x:-1,z:45.22,y:1})
 assess(g,b)
 assert.ok(b.avoid)
 assert.ok(respond(g,b,.01,0,3).speed>5)
})
test('city geometry, side lanes, destructible displays and overhead protection',()=>{
 const g=new Battle({map:2,weather:1})
 for(const a of g.objects)for(const b of g.objects){
  if(a.id>=b.id)continue
  const overlap=a.left<b.right-1e-6&&a.right>b.left+1e-6&&a.near<b.far-1e-6&&a.far>b.near+1e-6&&a.y<b.top-1e-6&&a.top>b.y+1e-6
  assert.ok(!overlap,a.id+' and '+b.id)
 }
 assert.ok(g.rain>.5)
 for(const field of g.routes.fields)for(const p of [...g.flags,g.me,g.units[12]])assert.ok(field[g.routes.id(p)]<65535)
 const pane=g.objects.find(o=>o.kind==='glass')
 assert.ok(!walkable(g.objects,pane.x,pane.z))
 g.break(pane,110,g.me)
 g.routes.rebuild(g)
 assert.ok(walkable(g.objects,pane.x,pane.z))
 const p=g.me;Object.assign(p,{x:0,z:0,inv:0})
 g.explode({x:p.x,y:1,z:p.z,overhead:true},7,111,g.units[12])
 assert.equal(p.hp,100)
 assert.equal(wallHit(g.objects,0,43,0,0,-1,0,44).obj.kind,'viaduct')
})
test('vehicle exchange, separate ammunition, dismount and team ownership',async()=>{
 const {snapshot,applySnapshot}=await import('../src/protocol.js')
 const g=alone(),p=g.me
 const driver=g.units[1]
 Object.assign(driver,{x:3,z:50,hp:100})
 g.interact(driver)
 assert.equal(driver.car,true)
 Object.assign(p,{x:2.4,z:50})
 driver.mag=7
 g.interact()
 assert.equal(g.car.driver,p.id)
 assert.equal(driver.car,false);assert.equal(p.mag,7)
 const enemy=g.units[12]
 g.setHuman(12,true,1)
 Object.assign(enemy,{x:-2.4,z:-50})
 g.interact(enemy)
 assert.equal(g.cars[1].driver,12)
 assert.equal(g.cars[0].driver,0)
 assert.equal(enemy.mag,16)
 g.damage(enemy,100,p)
 assert.equal(g.cars[1].hp,326)
 const dest=new Battle()
 applySnapshot(dest,JSON.parse(JSON.stringify(snapshot(g))),12)
 assert.equal(dest.car.driver,12)
 assert.equal(dest.car.hp,326)
 assert.equal(dest.cars[1].hp,380)
 g.interact()
 assert.equal(g.car.occupied,false)
 assert.equal(p.gun,p.primary)
 assert.equal(g.car.mag,7)
})
test('stationary APCs are included in navigation and mobile vehicles clear the grid',()=>{
 const g=new Battle({map:1})
 const c=g.car
 Object.assign(c,{x:-.35,z:18})
 g.routes.rebuild(g)
 assert.equal(g.routes.free[g.routes.id(c)],0)
 c.speed=6;g.routes.rebuild(g)
 assert.equal(g.routes.free[g.routes.id(c)],1)
})
test('relay awards only exclusive hold time and resets ownership every 45 seconds',()=>{
 const g=new Battle({rule:1}),p=g.me
 for(const b of g.units.slice(1)){b.hp=0;b.respawn=600}
 assert.deepEqual(g.tickets,[0,0])
 Object.assign(p,{x:0,z:0,inv:0})
 step(g,366);assert.equal(g.live,1);assert.equal(g.flags[1].owner,0)
 assert.equal(g.tickets[0],3);assert.equal(p.objective,3)
 const enemy=g.units[13]
 Object.assign(enemy,{x:0,z:3,hp:100,inv:0,human:true})
 step(g,180);assert.equal(g.tickets[0],3)
 g.damage(enemy,120,p);assert.deepEqual(g.tickets,[3,0])
 g.time=44.994;step(g,1)
 assert.equal(g.live,0);assert.equal(g.next,2)
 assert.ok(g.flags.every(f=>f.owner===-1))
 Object.assign(p,{x:g.flags[0].x,z:g.flags[0].z})
 g.tickets[0]=119;step(g,200)
 assert.equal(g.winner,0);assert.equal(g.tickets[0],120)
})
test('relay score and current zone on opposite-side client',async()=>{
 const {snapshot,applySnapshot}=await import('../src/protocol.js')
 const g=new Battle({rule:1}),copy=new Battle({rule:1})
 g.time=52;g.capture(.01);g.tickets=[32,26]
 applySnapshot(copy,JSON.parse(JSON.stringify(snapshot(g))),12)
 assert.equal(copy.live,g.live);assert.equal(copy.next,g.next)
 assert.equal(copy.countdown,38);assert.deepEqual(copy.tickets,[26,32])
 g.time=315;g.update(1/90)
 assert.equal(g.winner,0)
})
test('warmup holds the clock until the first shot then ends after 90 seconds',()=>{
 const g=new Battle({range:true,difficulty:1,weapon:1}),p=g.me
 assert.equal(g.warmup,true);step(g,330,{aim:true})
 assert.equal(g.time,0)
 g.shot(p,0,0)
 assert.equal(p.kills,1);assert.equal(p.shots,1);assert.equal(p.hits,1);assert.equal(p.headshots,1)
 assert.ok(g.targets[2].hit&&!g.warmup)
 step(g,315);assert.equal(g.targets.filter(n=>n.open).length,3)
 step(g,1,{slot:2});assert.equal(p.mag,12)
 step(g,1,{slot:3});assert.equal(p.mag,15)
 step(g,1,{slot:1});assert.equal(p.mag,40)
 step(g,9000)
 assert.equal(g.time,90);assert.equal(g.winner,1)
 assert.ok(g.targets.every(n=>Number.isFinite(n.x)))
})
test('assist is worth fifty points once and stale damage cannot grant another',()=>{
 const g=alone(),p=g.me,b=g.units[12],a=g.units[4]
 Object.assign(b,{hp:100,inv:0})
 g.damage(b,23,p);g.damage(b,100,a)
 assert.equal(p.assists,1);assert.equal(p.score,50);assert.equal(p.support,8)
 Object.assign(b,{hp:100,inv:0})
 g.damage(b,36,p);g.time+=8;g.damage(b,95,a)
 assert.equal(p.assists,1)
})
test('service record is idempotent and keeps training separate',async()=>{
 const {award,serviceRecord,accuracy}=await import('../src/career.js')
 const r=serviceRecord()
 const g=new Battle({map:2,weapon:2})
 Object.assign(g.me,{kills:20,revives:6,shots:100,hits:49,headshots:7,score:3026})
 g.winner=0
 const report=award(r,g)
 assert.ok(report.best);assert.equal(report.earned.length,3)
 assert.equal(r.topScore,3026);assert.equal(r.matches,1)
 assert.equal(award(r,g),report)
 assert.equal(r.wins,1);assert.equal(r.missions[2],1);assert.equal(accuracy(r),49)
 const drill=new Battle({range:true})
 Object.assign(drill.me,{kills:32,shots:64,hits:32,score:5830})
 drill.highest=11;drill.winner=0
 award(r,drill)
 assert.equal(r.kills,20);assert.equal(r.drills,1)
 assert.equal(r.training,5830);assert.equal(r.plates,32);assert.equal(r.streak,11)
})
