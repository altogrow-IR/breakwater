import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import path from 'node:path'
import fs from 'node:fs'
const url=process.env.URL||''
const folder=process.env.QA_PATH||'../qa'
fs.mkdirSync(folder,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
const page=await browser.newPage({viewport:{width:+process.env.W||1280,height:+process.env.H||720},hasTouch:!!process.env.TOUCH,isMobile:!!process.env.TOUCH})
let errors=[]
page.setDefaultTimeout(120000)
page.on('request',req=>{if((!url||url.startsWith('file:'))&&/^https?:/.test(req.url()))errors.push('non-local request '+req.url())})
await page.addInitScript(()=>{
 window.decodes=0
 const decode=AudioContext.prototype.decodeAudioData
 AudioContext.prototype.decodeAudioData=function(...args){
  const result=decode.apply(this,args)
  result.then(()=>window.decodes++)
  return result
 }
})
page.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.type(),m.text().slice(0,230))})
if(url)await page.goto(url)
else{
 // The default run exercises the standalone page in a blank document.
 // No local or external resources are available for missing assets.
 await page.goto('about:blank')
 await page.setContent(fs.readFileSync(path.resolve('BREAKWATER.html'),'utf8'))
}
await page.evaluate(()=>document.fonts.ready)
async function snap(n){await page.screenshot({path:folder+'/'+ (process.env.PREFIX||'')+n+'.jpg',quality:93,timeout:120000})}
if(!url||url.startsWith('file:')){
 const loaded=await page.evaluate(async()=>{
  const names=['port','ridge','city','coast']
  const dims=[]
  for(const name of names){
   const raw=getComputedStyle(document.documentElement).getPropertyValue('--'+name)
   const img=new Image()
   img.src=raw.match(/url\(["']?([^)"']+)/)?.[1]||''
   await img.decode()
   dims.push(img.naturalWidth)
  }
  const background=getComputedStyle(document.querySelector('#menu')).backgroundImage
  return {dims,bg:background.includes('blob:')}
 })
 console.log('Offline backgrounds',loaded)
 assert(loaded.dims.every(w=>w>=1024)&&loaded.bg)
}
await snap('home')
for(const n of ['loadout','how','settings']){
 await page.click('[data-page='+n+']')
 await snap(n)
}
await page.click('[data-page=home]')
if(!process.env.MENU){
 console.time('deploy')
 await page.click('#deploy')
 await page.waitForFunction(()=>document.querySelector('#overlay').hidden&&document.querySelector('#menu').hidden,null,{timeout:150000})
 console.timeEnd('deploy')
 await snap('play')
 await page.keyboard.down('w');await page.mouse.down()
 await page.waitForTimeout(1150)
 await page.mouse.up();await page.keyboard.up('w')
 await snap('shoot')
 await page.mouse.down({button:'right'})
 await page.waitForTimeout(600)
 await snap('aim')
 await page.mouse.up({button:'right'})
 await page.keyboard.press('p')
 await page.waitForSelector('#resume',{timeout:60000})
 await snap('pause')
 await page.click('#resume')
 await page.waitForTimeout(650)
 await page.keyboard.press('p')
 await page.click('#exit')
 assert(await page.isVisible('#home'))
 await page.waitForFunction(()=>window.decodes>=((matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=3)?35:38))
 console.log('Audio decoded',await page.evaluate(()=>window.decodes))
}
assert.deepEqual(errors,[])
console.log('PASS',url||'standalone (no HTTP requests)')
}finally{await browser.close()}
