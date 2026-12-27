// Open an unmodified distribution and perform the same actions as on a phone.
import {launchBrowser} from './browser.js'
import {devices,webkit} from 'playwright-core'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
const {env}=process
const out=env.QA_PATH||'../qa/mobile-match'
mkdirSync(out,{recursive:true})
const browser=env.WEBKIT?await webkit.launch({headless:true}):await launchBrowser()
try{
 const errors=[]
 const page=await browser.newPage({...devices['iPhone 13'],deviceScaleFactor:1,
  viewport:{width:390,height:708},reducedMotion:'reduce'})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,400))})
 page.on('console',m=>{if(m.type()==='error')console.log(m.type(),m.text().slice(0,250))})
 page.setDefaultTimeout(120000)
 await page.addInitScript(()=>{
  localStorage.breakwater=JSON.stringify({map:1,quality:0,rule:0,adaptive:1,mute:1})
  window.AudioContext=undefined
  window.longPress=[]
  document.addEventListener('touchstart',e=>{
   if(e.target.closest('#touch button'))longPress.push([e.target.closest('button').dataset.key||'display',e.defaultPrevented])
  })
 })
 await page.goto(env.URL||'http://127.0.0.1:3000/')
 const check=await page.evaluate(async()=>{
  const link=document.querySelector('link[rel=manifest]')
  const manifest=await (await fetch(link.href)).json()
  const icons=await Promise.all([document.querySelector('link[rel=apple-touch-icon]').href,...manifest.icons.map(i=>i.src)].map(async path=>{
   const icon=new Image();icon.src=path;await icon.decode();return [icon.naturalWidth,icon.naturalHeight]
  }))
  return {icons,scope:new URL(manifest.start_url,link.href).href,base:new URL('./',location.href).href,
   display:manifest.display,fullscreen:!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)}
 })
 console.log(check)
 assert.equal(check.base,check.scope)
 assert.equal(check.display,'standalone')
 assert.deepEqual(check.icons,[[180,180],[192,192],[512,512]])
 const shot=name=>page.screenshot({path:out+'/'+name+'.jpg',quality:92})
 await page.tap('#deploy')
 await page.waitForSelector('#touch[data-state=fighting]')
 console.log('Deployed')
 const aim=page.locator('[data-key=aim]')
 const send=env.WEBKIT?null:await page.context().newCDPSession(page)
 if(send){
  const b=await aim.boundingBox()
  await send.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:b.x+b.width/2,y:b.y+b.height/2,id:1}]})
  await page.waitForTimeout(1200)
  await send.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 }else await aim.tap()
 await page.waitForSelector('[data-key=aim].on')
 assert.equal(await page.evaluate(()=>String(getSelection())),'')
 await shot('aim')
 await aim.tap()
 await page.tap('[data-key=fire]')
 console.log('Aim and fire')
 const button='#touch [data-fullscreen]'
 await page.tap(button)
 if(check.fullscreen){
  await page.waitForSelector(button+'[aria-pressed=true]')
  assert.ok(await page.evaluate(()=>document.fullscreenElement===document.documentElement))
  await page.setViewportSize({width:844,height:390})
  await page.evaluate(()=>{
   document.documentElement.style.cssText+=';--cut-left:47px;--cut-right:47px;--cut-bottom:21px;'
   window.dispatchEvent(new Event('resize'))
  })
  await page.waitForFunction(()=>document.querySelector('[data-key=map]').getBoundingClientRect().left>=47)
  await shot('landscape')
  await page.tap('[data-key=pause]')
  await page.tap('#overlay [data-fullscreen][aria-pressed=true]')
  await page.waitForSelector('#overlay [data-fullscreen][aria-pressed=false]')
 }else{
  await page.waitForSelector('#screenHelp[open]')
  assert.match(await page.innerText('#screenSteps'),/ホーム画面に追加/)
  await shot('guide')
  await page.tap('#screenHelp button')
 }
 const presses=await page.evaluate(()=>longPress)
 console.log(presses)
 assert.ok(presses.some(([key,blocked])=>key==='aim'&&blocked))
 assert.ok(presses.some(([key,blocked])=>key==='fire'&&blocked))
 assert.ok(presses.some(([key,blocked])=>key==='display'&&!blocked))
 await page.tap('#resume')
 await page.waitForSelector('#overlay',{state:'hidden'})
 await page.tap('[data-key=pause]')
 await page.tap('#exit')
 await page.waitForSelector('#home')
 assert.deepEqual(errors,[])
 console.log('PASS full mobile match input and fullscreen')
}finally{await browser.close()}
