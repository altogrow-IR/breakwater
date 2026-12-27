import {launchBrowser} from './browser.js'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
import {once} from 'node:events'
const server=spawn(process.execPath,[process.env.SERVICE||'tools/server.js','--lan'],{cwd:process.env.SERVICE_DIR||process.cwd(),env:{...process.env,REPORT:'1',PORT:3012,BIND:'127.0.0.1'}})
server.stderr.pipe(process.stderr)
let browser
try{
 await once(server.stdout,'data')
 server.stdout.on('data',chunk=>console.log(chunk.toString().trim()))
 browser=await launchBrowser()
 let errors=[]
 const clients=await Promise.all([0,1].map(async index=>{
  const p=await browser.newPage({viewport:{width:720,height:405}})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  p.on('console',m=>{
   if(m.text().startsWith('Closed'))console.log('Client',index,m.text())
   if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,160))}
  })
  p.setDefaultTimeout(360000)
  await p.addInitScript(()=>{window.check={received:0,state:0,players:0,shots:0,frame:0}
  const Native=WebSocket
  window.WebSocket=class extends Native{
   constructor(...args){
    super(...args)
    this.addEventListener('message',e=>{
     const msg=JSON.parse(e.data)
     check.received++
     if(msg.welcome)check.id=msg.id
     if(msg.units){
      check.state++
      check.frame=msg.frame||0
      check.players=Math.max(check.players,msg.units.filter(u=>u.at(-5)).length)
      check.shots+=msg.events.filter(e=>e.type==='shot').length
      check.t=msg.t
     }
    })
    this.addEventListener('close',e=>{check.close=e.code;console.log('Closed',e.code,e.reason)})
   }
  }
  localStorage.breakwater=JSON.stringify({quality:0,volume:0,map:3,rule:2})})
  await p.goto('http://127.0.0.1:3012/')
  let moves=0,lastSnapshot
  p.on('websocket',socket=>socket.on('framereceived',msg=>{
    const d=JSON.parse(msg.payload)
    if(d.units){moves++;lastSnapshot=d.t}
  }))
  await p.click('#lanLink')
  await p.fill('#roomCode','1523')
  if(!index)await p.screenshot({path:'../qa/lan.jpg'})
  await p.click('#join')
  await p.waitForFunction(()=>check.close||document.querySelector('#menu').hidden&&document.querySelector('#overlay').hidden)
  assert.equal(await p.evaluate(()=>check.close),undefined)
  console.log('Ready',index,await p.evaluate(()=>window.check))
  return {p,stats:()=>[moves,lastSnapshot]}
 }))
 await Promise.all(clients.map(async ({p,stats},index)=>{
  await p.waitForFunction(()=>window.check.close||window.check.state>=20&&window.check.players===2,null,{timeout:85000})
  assert.equal(await p.evaluate(()=>check.close),undefined)
  await p.keyboard.down('w')
  await p.mouse.down()
  await p.waitForTimeout(3000)
  await p.mouse.up()
  await p.keyboard.up('w')
  await p.screenshot({path:'../qa/client'+index+'.jpg',quality:91})
  assert.equal(await p.evaluate(()=>check.close),undefined)
  await p.keyboard.press('p')
  await p.waitForSelector('#resume')
  console.log(index,'snapshots and last timestamp',stats())
  const check=await p.evaluate(()=>window.check)
  console.log(check)
  assert.equal(check.players,2)
  assert.ok(check.frame>=20)
  assert.equal(check.close,undefined)
  assert.ok(check.shots>0)
 }))
 await Promise.all(clients.map(async ({p})=>p.click('#exit')))
 assert.deepEqual(errors,[])
 console.log('LAN browser checks complete')
}finally{if(browser)await browser.close();server.kill()}
