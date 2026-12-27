// Exercise real DOM pointer events and the Standard Gamepad API in an isolated
// test page. Rendering can be stepped independently of the browser frame rate.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'

const out=process.argv[2]||'../qa/devices'
mkdirSync(out,{recursive:true})
const app=readFileSync('src/main.js','utf8').replaceAll('requestAnimationFrame(frame)','0')
const js=await build({stdin:{contents:app+`
window.lab={
 get mode(){return mode},get p(){return g.me},get g(){return g},get view(){return view},controls,cfg,
 setup(){
  game.hidden=false;menu.hidden=true;mode='battle'
  g=new Battle(cfg,57);hud.reset();g.me.inv=1000
  this.draw()
 },
 draw(){
  for(const e of g.events)hud.event(e,g)
  g.events.length=0
  hud.pad=!!controls.padMode;hud.touch=touch&&!hud.pad;controls.mobile?.draw(g,hud)},
 advance(n=1){
  for(let i=0;i<n;i++){g.update(1/90,controls.read(1/90));this.draw()}
  const p=g.me,air=p.drone
  return {x:p.x,z:p.z,yaw:p.yaw,car:p.car,aim:p.aim,ammo:p.mag,active:!!air,heavy:air?.heavy??false,alt:air?.y,
   shots:p.shots,hp:p.hp,armor:p.armor,order:g.order,primary:p.primary,loadout:p.loadout,droneAmmo:air?.ammo,fire:controls.fire,
   map:controls.map,board:controls.board,pad:controls.padMode,mode}
 },
 snap(){
  if(!view)return
  const k={map:controls.map,board:controls.board}
  view.render(g,1/90,k);hud.draw(g,view,1/90,k)
 }
}
`,resolveDir:process.cwd()+'/src'},format:'iife',write:false,bundle:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
const errors=[]
async function start(width,height,touch=true){
 const p=await browser.newPage({hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce',viewport:{width,height}})
 p.setDefaultTimeout(150000)
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,320));errors.push(m.text().slice(0,180))}})
 await p.route('**/app.js',route=>route.fulfill({contentType:'text/javascript',body:js.outputFiles[0].text}))
 await p.addInitScript(()=>{
  localStorage.breakwater=JSON.stringify({map:3,quality:0,difficulty:0,rule:0,adaptive:0})
  window.AudioContext=undefined
  const pad=window.fakePad={mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:16},()=>({pressed:false,value:0})),index:0,connected:true}
  Object.defineProperty(navigator,'getGamepads',{value:()=>[window.playPad?pad:null]})
  window.togglePad=on=>{
   window.playPad=on
   const e=new Event('gamepad'+(on?'connected':'disconnected'))
   Object.defineProperty(e,'gamepad',{value:pad})
   dispatchEvent(e)
  }
 })
 await p.goto(process.env.BASE||'http://localhost:3000/')
 await p.evaluate(()=>document.fonts.ready)
 return p
}
async function layout(p,tag){
 const result=await p.evaluate(()=>{
  const visible=[...document.querySelectorAll('#touch button')].filter(b=>b.offsetWidth)
  const rect=b=>b.getBoundingClientRect()
  const issues=[]
  for(const b of visible){
   const r=rect(b)
   const owner=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2)
   if(r.x<-.1||r.y<-.1||r.right>innerWidth+.4||r.bottom>innerHeight+.4||owner!==b)issues.push([b.dataset.key,'inaccessible',owner?.dataset.key])
   for(let a of visible){
    if(a.dataset.key>=b.dataset.key)continue
    const q=rect(a)
    const area=Math.max(0,Math.min(q.right,r.right)-Math.max(q.x,r.x))*Math.max(0,Math.min(q.bottom,r.bottom)-Math.max(q.y,r.y))
    if(area>Math.min(q.width*q.height,r.width*r.height)*.16)issues.push([a.dataset.key,b.dataset.key,Math.round(area)])
   }
  }
  return {issues,n:visible.length}
 })
 if(result.issues.length){errors.push([tag,result.issues]);console.log('overlap',tag,result.issues)}
 assert.ok(result.n>=2)
}
async function touch(render=false){
 const p=await start(844,390)
 const step=n=>p.evaluate(n=>lab.advance(n),n)
 const btn=key=>p.locator('#touch [data-key="'+key+'"]')
 const tap=async(key,n=1)=>{await btn(key).tap();return step(n)}
 const shot=async file=>{
  if(render){
   await p.evaluate(()=>lab.snap())
   await p.screenshot({path:out+'/'+file+'.jpg',quality:93})
  }
 }
 if(render){
  await p.tap('#deploy')
  await p.waitForFunction(()=>lab.mode==='battle')
  await p.evaluate(()=>{lab.p.inv=1000;lab.draw()})
 }else await p.evaluate(()=>lab.setup())
 const center=async key=>{
  const b=await btn(key).boundingBox()
  assert.ok(b,'missing '+key)
  return {x:b.x+b.width/2,y:b.y+b.height/2}
 }
 console.log('touch controls ready')
 await shot('ready')
 const sizes=[[667,375],[390,844],[320,568],[1366,1024],[568,320],[720,360],[1024,768],[820,720],[812,660],[600,550],[540,520],[1024,600],[844,390]]
 if(!render)for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.evaluate(()=>lab.draw())
  await layout(p,width+'x'+height)
 }
 assert.ok((await tap('board')).board)
 await tap('board')
 assert.ok((await tap('map')).map)
 await shot('map')
 const order=await tap('b')
 assert.equal(order.order,1)
 assert.equal(order.map,false)
 assert.equal((await tap('ability')).armor,50)
 assert.ok((await tap('interact')).car)
 await layout(p,'driving')
 await shot('drive')
 assert.equal((await tap('interact')).car,false)
 await p.evaluate(()=>Object.assign(lab.p,{x:1,y:0,z:51,yaw:0,grounded:true}))
 const link=await tap('heli')
 assert.equal(link.heavy,true)
 await layout(p,'flying')
 await shot('air')
 const cdp=await p.context().newCDPSession(p)
 const send=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((v,i)=>({id:i+1,...v}))})
 await send('touchStart',[await center('jump')])
 assert.ok((await step(45)).alt>link.alt)
 await send('touchEnd',[])
 assert.equal((await tap('fire')).droneAmmo,35)
 assert.equal((await tap('drone')).active,false)
 assert.equal((await tap('drone')).droneAmmo,3)
 assert.equal((await tap('fire')).droneAmmo,2)
 await tap('drone')
 await step(45)
 const initial=await step(1)
 const move={x:82,y:294},trigger=await center('fire')
 await send('touchStart',[move])
 await send('touchStart',[move,trigger])
 await send('touchMove',[{x:85,y:235},{x:trigger.x+21,y:trigger.y-4}])
 const combined=await step(53)
 assert.ok(combined.shots>0&&combined.ammo<initial.ammo)
 assert.ok(combined.z<initial.z-1&&combined.yaw>initial.yaw+.04,JSON.stringify({combined,initial}))
 await send('touchEnd',[])
 assert.equal((await step(1)).fire,false)
 assert.ok((await tap('aim',18)).aim>.9)
 await tap('aim',22)
 console.log('multitouch',combined.shots,combined.yaw,combined.z)
 await p.evaluate(()=>{lab.p.inv=0;lab.g.damage(lab.p,500,lab.g.units[12]);lab.draw()})
 await shot('down')
 await layout(p,'down')
 assert.equal((await tap('medic')).loadout,1)
 // An AI medic can arrive before the respawn and return this soldier
 // with their current weapon. Check that the queued choice survives,
 // then isolate the actual respawn by preventing a second rescue.
 let after=await step(433)
 if(after.primary!==1){
  const update=await p.evaluate(()=>({raised:lab.g.units.some(u=>!u.team&&u.revives>0),reviver:lab.p.reviver,respawn:lab.p.respawn,loadout:lab.p.loadout,hp:lab.p.hp}))
  console.log('AI aid during class switch',update)
  assert.ok(update.raised||update.reviver>=0)
  assert.equal(update.loadout,1)
  await p.evaluate(()=>{
   if(lab.p.hp){
    lab.p.inv=0;lab.g.damage(lab.p,500,lab.g.units[12])
   }
   lab.p.rescuable=false
  })
  after=await step(500)
 }
 assert.equal(after.primary,1)
 await btn('pause').tap()
 assert.equal(await p.evaluate(()=>lab.mode),'pause')
 await p.tap('#resume')
 assert.equal(await p.evaluate(()=>lab.mode),'battle')
 await p.setViewportSize({width:390,height:844})
 await step(5);await shot('portrait')
 await p.close()
 console.log('touch complete',render?'WebGL':'input')
}
async function controller(){
 const p=await start(960,540,false)
 await p.evaluate(()=>{lab.setup();togglePad(true)})
 const set=async(buttons=[],axes=[0,0,0,0],n=1)=>p.evaluate(async({buttons,axes,n})=>{
  fakePad.buttons.forEach((b,i)=>{b.pressed=buttons.includes(i);b.value=+b.pressed})
  fakePad.axes=axes
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  return lab.mode==='battle'?lab.advance(n):{mode:lab.mode}
 },{buttons,axes,n})
 const move=await set([7,6],[0,-1,.53,.2],54)
 assert.ok(move.z<50&&move.yaw>.26&&move.ammo<30&&move.aim>.91,JSON.stringify(move))
 await set()
 assert.equal((await set([4])).armor,50)
 await set()
 assert.equal((await set([8,12])).order,1)
 await set()
 assert.equal((await set([8,13])).heavy,true)
 await set()
 assert.equal((await set([8,3])).active,false)
 await set()
 assert.equal((await set([9])).mode,'pause')
 await set()
 assert.equal((await set([1])).mode,'battle')
 await set([7]);await p.evaluate(()=>togglePad(false))
 assert.equal(await p.evaluate(()=>lab.mode),'pause')
 assert.ok(await p.evaluate(()=>!lab.controls.pad&&!lab.controls.padMode))
 await p.close()
 console.log('gamepad complete')
}
try{
 if(!process.env.PAD)await touch(!!process.env.SNAP)
 if(!process.env.TOUCH)await controller()
 assert.deepEqual(errors,[])
 console.log('PASS')
}finally{await browser.close()}
