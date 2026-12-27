import {WebSocket} from 'ws'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {Battle} from '../src/sim.js'
import {applySnapshot} from '../src/protocol.js'
import {windowSize} from '../tools/stream.js'
const server=spawn(process.execPath,[process.env.SERVICE||'tools/server.js','--lan'],{cwd:process.env.SERVICE_DIR||process.cwd(),env:{...process.env,PORT:3011,BIND:'127.0.0.1'}})
server.stderr.pipe(process.stderr)
const sockets=[]
try{
 await once(server.stdout,'data')
 const join=async(map=0,code='1314',weapon=1,rule=0,mod=0,sidearm=0,flow=1)=>{
  const s=new WebSocket('ws://127.0.0.1:3011/match',{origin:'http://127.0.0.1:3011'})
  sockets.push(s)
  await once(s,'open')
  s.send(JSON.stringify({join:code,map,weapon,rule,mod,sidearm}))
  const [data]=await once(s,'message')
  const hello=JSON.parse(data)
  if(hello.error)return hello.error
  const a={s,id:hello.id,g:new Battle({map,rule}),n:0,shots:0,seq:1,ack:0}
  applySnapshot(a.g,hello.state,a.id)
  assert.equal(a.g.me.team,0)
  s.on('message',buffer=>{
   const msg=JSON.parse(buffer)
   if(flow===1){
    assert.equal(msg.frame,a.n+1)
    if(!a.stalled&&msg.frame%2===0&&s.readyState===WebSocket.OPEN)
     s.send(JSON.stringify({seen:msg.frame}))
   }else assert.equal(msg.frame,undefined)
   applySnapshot(a.g,msg,a.id)
   a.ack=msg.ack
   a.n++;a.shots+=msg.events.filter(e=>e.type==='shot').length
   for(let u of a.g.units)assert.ok(Number.isFinite(u.aim)&&Number.isFinite(u.x))
   assert.ok(a.g.me.human)
   a.g.events=[]
  })
  s.send(JSON.stringify({ready:true,flow}))
  return a
 }
 let a=await join(),b=await join(0,'1314',2)
 assert.equal(a.id,0);assert.equal(b.id,12)
 assert.equal(typeof await join(1),'string')
 assert.equal(typeof await join(0,'abcd'),'string')
 const clients=[a,b]
 for(let i=0;i<5;i++)clients.push(await join())
 // The previous release does not negotiate flow control.
 clients.push(await join(0,'1314',1,0,0,0,0))
 assert.equal(typeof await join(),'string')
 assert.equal(new Set(clients.map(c=>c.id)).size,8)
 const start=a.g.me.z
 for(let n=0;n<24;n++){
  for(let item of clients)item.s.send(JSON.stringify({seq:item.seq++,z:1,fire:true,pressed:true,ability:n===0,command:n===1?1:undefined}))
  await delay(50)
 }
 console.log('8 clients:',clients.map(c=>[c.id,c.n,c.shots,c.g.me.gun]))
 assert.ok(clients.every(c=>c.n>4&&c.shots>12))
 assert.equal(b.g.me.primary,2);assert.ok(b.g.scan>0)
 assert.ok(a.g.me.mag<40);assert.ok(a.g.me.z<=start+10)
 assert.equal(b.g.units[a.id].team,1)
 assert.equal(a.g.order,1)
 assert.ok(Math.abs(a.g.me.z-b.g.units[a.id].z)<3)
 const slow=clients.at(-2)
 slow.stalled=true
 const prev=slow.n,other=b.n
 const waitFor=async fn=>{
  for(let n=0;n<200&&!fn();n++)await delay(50)
  assert.ok(fn())
 }
 await waitFor(()=>b.n>other+25)
 assert.ok(slow.n<=prev+windowSize+2)
 assert.ok(slow.g.time+.3<b.g.time)
 slow.stalled=false
 const resync=b.g.time
 slow.s.send(JSON.stringify({seen:slow.n}))
 await waitFor(()=>slow.g.time>=resync&&slow.n>prev+windowSize*2)
 assert.equal(slow.s.readyState,WebSocket.OPEN)
 assert.equal(slow.g.me.human,true)
 console.log('Late client caught up to latest state, other seven kept receiving')
 for(let c of clients.slice(2))c.s.close()
 await delay(650)
 assert.equal(a.g.units.filter(u=>u.human).length,2)
 assert.equal(a.g.units[4].human,false)
 let j=await join(1,'2022')
 assert.equal(j.g.snow,true)
 assert.equal(typeof await join(3,'1314',0,2,3),'string')
 assert.match(await join(1,'2022',0,4,3),/無効/)
 assert.match(await join(1,'2022',0,0,5),/無効/)
 assert.match(await join(1,'2022',0,0,1,3),/無効/)
 const l=await join(2,'8844',0,1,2,1)
 assert.equal(l.g.me.alternate,5)
 assert.ok(l.g.relay);assert.equal(l.g.me.mag,39)
 const q=await join(3,'7777',1,2,2),w=await join(3,'7777',2,2,3,2)
 assert.equal(w.g.me.alternate,6)
 assert.equal(q.id,0);assert.equal(w.id,12)
 assert.ok(q.g.coast&&q.g.rush)
 assert.equal(w.g.me.mod,3);assert.equal(q.g.me.mag,52)
 assert.equal(q.g.flags[0].owner,0);assert.equal(w.g.flags[0].owner,1)
 assert.equal(q.g.flags[2].owner,1);assert.equal(w.g.flags[2].owner,0)
 assert.match(await join(3,'0000',2,0,1),/上限/)
 const send=(a,action)=>{
  const seq=a.seq++
  a.s.send(JSON.stringify({seq,...action}))
  return seq
 }
 async function until(condition,label,timeout=7000){
  const end=Date.now()+timeout
  while(!condition()&&Date.now()<end)await delay(40)
  if(!condition())console.error(label,[q,w].map(({g,id,n,ack,s})=>({id,n,ack,state:s.readyState,t:g.time,drone:g.units[q.id].drone})))
  assert.ok(condition(),label)
 }
 // The eastern lane can spawn behind the tower. A short move in either
 // direction gives the bird a clear climb past a gantry or street lamp.
 await until(()=>q.n>0&&w.n>0,'join')
 for(let tick=0;tick<10&&!q.g.me.drone;tick++){
  // Don't send a second toggle before the previous launch reached the
  // server. A slow renderer must not turn a valid launch into a return.
  const seq=send(q,{drone:true,z:1})
  await until(()=>q.ack>=seq,'flight input')
  if(!q.g.me.drone)await delay(190)
 }
 if(q.g.me.drone){
  await until(()=>w.g.units[q.id].drone,'replicated drone')
  const seq=send(q,{aim:true,lift:true,pressed:true})
  await until(()=>q.ack>=seq,'pulse receipt')
  await until(()=>w.g.units[q.id].drone?.ammo===2,'pulse count')
  send(q,{drone:true})
  await until(()=>!q.g.me.drone&&!w.g.units[q.id].drone,'registered return')
  assert.ok(q.g.me.nextDrone>q.g.time)
 }else throw Error('takeoff failed at '+JSON.stringify([q.g.me.x,q.g.me.z]))
 send(w,{smoke:true})
 await until(()=>w.g.smokes.length&&q.g.smokes.length,'smoke')
 assert.equal(q.g.units[w.id].smokes,0)
 assert.deepEqual(q.g.smokes[0],w.g.smokes[0])
 const late=await join(3,'7777',1,2,2)
 assert.equal(late.g.smokes.length,1)
 console.log('core, relay, attachments, flight, pulse, smoke and late join pass')
 await until(()=>a.g.time>14&&q.g.time>14,'advance simulation',52000)
 if(q.g.core.player>=0&&w.g.core.player===q.g.core.player)assert.equal(w.g.core.side,1-q.g.core.side)
 console.log('round',a.g.time,a.g.tickets,b.g.tickets,a.g.flags.map(f=>f.owner),b.g.flags.map(f=>f.owner))
 assert.ok(a.g.flags.some(f=>f.owner!==-1))
 assert.ok(Math.abs(a.g.tickets[0]-b.g.tickets[1])<4)
 assert.ok(Math.abs(a.g.tickets[1]-b.g.tickets[0])<4)
 for(let i=0;i<3;i++)assert.ok(a.g.flags[i].owner===-1||b.g.flags[i].owner===1-a.g.flags[i].owner)
 console.log('LAN test passed')
}finally{
 for(let s of sockets)s.close()
 server.kill()
}
