import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.env.QA_PATH||'../qa/inspection'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
const errors=[]
try{
 for(const [width,height,mobile] of [[1366,768,false],[390,844,true],[844,390,true]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile,reducedMotion:'reduce'})
  p.setDefaultTimeout(140000)
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID/.test(m.text())){errors.push(m.text());console.error(m.text().slice(0,220))}})
  await p.addInitScript(()=>window.AudioContext=undefined)
  await p.goto(process.env.URL||'http://localhost:3000/')
  await p.evaluate(()=>document.fonts.ready)
  await p.click('header [data-page=loadout]')
  const shot=async name=>{
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   await p.screenshot({path:out+'/'+width+'-'+name+'.jpg',quality:94})
  }
  const open=async()=>{
   await p.click('.inspect-actor')
   await p.waitForSelector('#actors[open] [role=status][hidden]',{state:'attached'})
   assert.ok(await p.evaluate(()=>{
    const d=document.getElementById('actors'),c=document.getElementById('inspect')
    return d.contains(c)&&d.scrollWidth-d.clientWidth<3&&d.scrollHeight-d.clientHeight<3&&c.clientHeight>100
   }))
  }
  await p.waitForFunction(()=>document.getElementById('inspect')?.width>100)
  await shot('loadout')
  await open()
  await shot('ready')
  assert.equal(await p.locator('#actors [data-play]').textContent(),'再生')
  await p.click('#actors [data-side="1"]')
  await p.click('#actors [data-zoom="2"]')
  await shot('head')
  const stored=await p.evaluate(()=>localStorage.breakwater)
  await p.click('#actors [data-theater="1"]')
  await p.click('#actors [data-zoom="1"]')
  assert.equal(await p.locator('#actors').getAttribute('data-light'),'1')
  await shot('winter')
  await p.click('#actors [data-theater="2"]')
  await shot('neon')
  await p.click('#actors [data-theater="3"]')
  await p.click('#actors [data-theater="0"]')
  assert.equal(await p.evaluate(()=>localStorage.breakwater),stored)
  assert.equal(await p.locator('#actors [data-theater][aria-pressed=true]').count(),1)
  if(!mobile){
   await p.click('#actors [data-action="2"]')
   await p.click('#actors [data-zoom="0"]')
   await p.keyboard.press('ArrowLeft')
   await shot('duck')
   await p.click('#actors [data-zoom="1"]')
   await p.click('#actors [data-action="4"]')
   const b=await p.locator('#inspect').boundingBox()
   await p.mouse.move(b.x+b.width*.5,b.y+b.height*.4)
   await p.mouse.down()
   await p.mouse.move(b.x+b.width*.46,b.y+b.height*.44,{steps:2})
   await p.mouse.up()
   await shot('reload')
   await p.dblclick('#inspect')
   await p.click('#actors [data-play]')
   await shot('playing')
   await p.click('#actors [data-play]')
   await p.keyboard.press('Escape')
  }else await p.tap('#actors [data-close]')
  await p.waitForSelector('.display #inspect')
  await p.click('[data-gun="2"]')
  await open()
  await p.click('#actors [data-action="1"]')
  await shot('run')
  await p.click('#actors [data-close]')
  await p.waitForSelector('.display #inspect')
  await p.close()
  console.log(width,'ok')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
