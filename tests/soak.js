import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync, mkdirSync,appendFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2]||'../qa/soak'
mkdirSync(out,{recursive:true})
const bundled=await build({stdin:{contents:readFileSync('src/main.js','utf8')+`
import {angle,wallHit} from './level.js'
let tick=0,seed=0,shots=0,checks=0
let driver=0
const bot=()=>{
 const p=g.me
 let input={x:0,z:0,aim:false}
 if(!p.hp)return input
 const targets=g.units.slice(12).filter(u=>u.hp>0&&u.inv<=0&&dist(u,p)<39&&g.visible(p,u,.18))
 targets.sort((a,b)=>dist(a,p)-dist(b,p))
 const enemy=targets[0]
 const f=g.flags.findIndex(f=>f.owner!==0)
 const goal=f>=0?f:1
 const dest=g.routes.next(p,goal)
 if(!p.car&&driver>0&&g.time-driver<12&&seed===0){return {x:1,z:0,aim:false}}
 if(p.car){
  input.z=1
  input.x=Math.sin(g.time*.78)*.3
  if(g.time-driver>9)input.interact=true
 }else if(g.time<1&&seed===0){
  input.x=1
  if(dist(p,g.car)<4.35){input.interact=true;driver=g.time}
 }else{
  if(tick%900===0)input.ability=true
  if(tick%2700===0)input.command=goal
 }
 if(enemy){
  const yaw=Math.atan2(enemy.x-p.x,p.z-enemy.z)
  const pitch=Math.atan2(enemy.eye-.28-p.eye-p.y,dist(p,enemy))
  input.lookX=angle(yaw-p.yaw)*.14
  input.lookY=(p.pitch-pitch)*.14
  if(Math.abs(angle(yaw-p.yaw))<.13){
   input.aim=true;input.fire=true;input.pressed=true
   if(g.support===100)input.support=true
   if(p.frags&&tick%971===0)input.grenade=true
  }
 }else if(!p.car){
  input.lookX=angle(Math.atan2(dest.x-p.x,p.z-dest.z)-p.yaw)*.125
  input.lookY=p.pitch*.12
  input.z=1;input.sprint=true
  if(p.mag<guns[p.gun].mag*.4)input.reload=true
 }
 return input
}
window.soak={
 async start(quality,index,map){
  cfg.map=map
  cfg.quality=quality;cfg.weapon=index%3;cfg.difficulty=index%3;cfg.weather=1
  tick=0;seed=index;shots=0;checks=0
  menu.hidden=true;game.hidden=false;mode='soak'
  g=new Battle(cfg,1574+index*231)
  hud.reset()
  if(!view){view=new View(canvas,cfg);await view.init(g)}else view.reset(g)
  view.renderer.info.autoReset=false
 },
 batch(frames,advance){
  const r=view.renderer,ctx=r.getContext(),data=new Uint8Array(4)
  let start=performance.now()
  for(let f=0;f<frames&&g.winner===null;f++){
   let k
   for(let i=0;i<advance;i++){
    k=bot();g.update(1/90,k);tick++
    if(g.winner!==null)break
   }
   for(const e of g.events){
    if(e.type==='shot')shots++
    view.effect(e,g.me);hud.event(e,g)
   }
   g.events.length=0
   r.info.reset()
   view.render(g,advance/90,k)
   hud.draw(g,view,advance/90,k)
   if(!g.units.every(u=>[u.x,u.y,u.z,u.eye,u.yaw,u.pitch,u.hp,u.aim].every(Number.isFinite)))throw Error('invalid unit')
   checks++
  }
  ctx.readPixels(0,0,1,1,ctx.RGBA,ctx.UNSIGNED_BYTE,data)
  if(ctx.isContextLost())throw Error('lost WebGL context')
  if(ctx.getError()!==0)throw Error('WebGL error')
  const p=g.me
  return {seed,time:g.time.toFixed(2),checks,shots,tickets:g.tickets,weapon:p.primary,k:p.kills,d:p.deaths,c:p.captures,winner:g.winner,ms:Math.round(performance.now()-start),memory:r.info.memory,draws:r.info.render.calls,tri:r.info.render.triangles,particles:view.particles.length}
 }
}
`,resolveDir:process.cwd()+'/src'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:+process.env.W||832,height:+process.env.H||468}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,280));errors.push(m.text().slice(0,200))}})
 await page.route('**/app.js',route=>route.fulfill({body:bundled.outputFiles[0].text,contentType:'text/javascript'}))
 await page.goto('http://localhost:3000/')
 await page.evaluate(()=>document.fonts.ready)
 for(let s=0;s<+(process.env.ROUNDS||3);s++){
  await page.evaluate(args=>soak.start(...args),[+(process.env.Q||0),s,+(process.env.MAP||0)])
  let i=0
  for(;;){
   const data=await page.evaluate(args=>soak.batch(...args),[+(process.env.BATCH||32),+(process.env.ADVANCE||10)])
   appendFileSync(out+'/log.ndjson',JSON.stringify(data)+'\n')
   assert.deepEqual(errors,[])
   assert.ok(data.particles<2000)
   if(i%12===0||data.winner!==null){
    console.log(s,data.time,data.tickets,data.memory)
    await page.screenshot({path:out+'/round'+s+'-'+i+'.jpg',quality:91,timeout:120000})
   }
   if(data.winner!==null){assert.ok(data.shots>100);break}
   i++
  }
 }
}finally{await browser.close()}
