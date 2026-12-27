// Play the real 20s sequence. This is a UI and rendering test. An emulated
// graphics device is not a representative FPS measurement for a user GPU.
import {launchBrowser} from './browser.js'
import assert from 'node:assert/strict'
import {mkdirSync,readFileSync} from 'node:fs'
const env=process.env,out=env.QA_PATH||'../qa/benchmark'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
try{
 const errors=[]
 const p=await browser.newPage({viewport:{width:+(env.W||790),height:+(env.H||458)},reducedMotion:'reduce',hasTouch:!!env.TOUCH})
 p.setDefaultTimeout(180000)
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_')){console.error(m.text().slice(0,1200));errors.push(m.text())}})
 await p.addInitScript(({quality,map})=>{
  window.AudioContext=undefined
  localStorage.breakwater=JSON.stringify({quality,map,weather:2,adaptive:1,weapon:2,rule:1,mute:1,stats:1})
 },{quality:+(env.Q||0),map:+(env.MAP||0)})
 await p.goto(env.URL||'http://127.0.0.1:3000/')
 const shot=async name=>p.screenshot({path:out+'/'+name+'.jpg',quality:95})
 await p.click('[data-page=settings]')
 await p.click('[data-settings="1"]')
 await p.waitForSelector('#benchStart')
 const original=await p.evaluate(()=>JSON.stringify({...localStorage}))
 await shot('settings')
 await p.click('#benchStart')
 await p.waitForSelector('#benchCancel')
 await p.keyboard.press('Escape')
 await p.waitForSelector('#benchStart')
 console.log('Cancelled during loading, returned to settings')
 await p.click('#benchStart')
 await p.waitForFunction(()=>document.querySelector('.bench-status output')?.textContent.includes('計測中'),null,{polling:50})
 console.log('Measuring')
 await shot('measuring')
 await p.waitForSelector('#benchAgain')
 const result=await p.locator('.bench-result').innerText()
 console.log('Result',result)
 assert.match(result,/PERFORMANCE/)
 assert.match(result,/1% Low/)
 assert.match(result,/自動調整オフ/)
 assert.match(result,/\d+ 回/)
 assert.ok(await p.locator('.bench-plot rect').count()>0)
 assert.equal(await p.locator('.bench-plot rect').first().evaluate(b=>getComputedStyle(b).stroke),'none')
 const [download]=await Promise.all([p.waitForEvent('download'),p.click('#benchSave')])
 assert.match(download.suggestedFilename(),/^BREAKWATER-.*\.csv$/)
 const csv=readFileSync(await download.path(),'utf8')
 assert.ok(csv.startsWith('\uFEFF戦場,画質,天候,内部解像度'))
 assert.equal(csv.trim().split('\r\n').length,1+Number(result.match(/([\d,]+)\s*フレーム\s*\//)[1].replaceAll(',','')))
 assert.equal(await p.evaluate(()=>JSON.stringify({...localStorage})),original)
 console.log('Local CSV saved and checked')
 const sizes=[[1366,768],[390,844],[844,390],[375,667],[667,375]]
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await shot('result-'+width)
  const noClip=await p.evaluate(()=>{
   const strip=document.querySelector('.bench-result')
   return strip.scrollWidth<=strip.clientWidth+1&&[...strip.querySelectorAll('button')].every(b=>b.offsetWidth>=86)
  })
  assert.ok(noClip,'horizontal overflow at '+width)
 }
 await p.click('#benchAgain')
 await p.waitForFunction(()=>document.querySelector('.bench-status output')?.textContent.includes('計測中'),null,{polling:50})
 await p.click('#benchCancel')
 await p.waitForSelector('#benchStart')
 assert.equal(await p.evaluate(()=>JSON.stringify({...localStorage})),original)
 assert.equal(await p.locator('[data-value=adaptive]').inputValue(),'1')
 console.log('Retry and cancel preserved preferences and records')
 if(!env.SKIPPLAY){
  await p.click('#settings .back')
  await p.click('#deploy')
  await p.waitForFunction(()=>document.querySelector('#overlay').hidden&&document.querySelector('#menu').hidden)
  await shot('play')
  await p.keyboard.press('p')
  await p.waitForSelector('#resume')
  await p.click('#exit')
  await p.waitForSelector('#deploy')
  console.log('Gameplay returned to normal')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
