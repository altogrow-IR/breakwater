// Explicitly simulate GPU loss. The renderer's scene, CPU simulation,
// selected kit, pending results and the player's control state must survive.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2]||'../qa/recovery'
mkdirSync(out,{recursive:true})
const buildTest=await build({stdin:{contents:readFileSync('src/main.js','utf8')+`
window.test={get mode(){return mode},get lost(){return sceneLost},get g(){return g},get view(){return view},controls}
`,resolveDir:process.cwd()+'/src'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:900,height:506},reducedMotion:'reduce'})
 p.setDefaultTimeout(130000)
 const errors=[]
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(/context lost|context restored/i.test(m.text()))console.log(m.text().slice(0,110))})
 await p.route('**/app.js',r=>r.fulfill({body:buildTest.outputFiles[0].text,contentType:'text/javascript'}))
 await p.addInitScript(({map,quality})=>{window.AudioContext=undefined;localStorage.breakwater=JSON.stringify({map,quality,difficulty:0,weapon:1})},{map:+(process.env.MAP||0),quality:+(process.env.Q||0)})
 await p.goto(process.env.URL||'http://localhost:3000/')
 await p.click('#deploy')
 await p.waitForFunction(()=>test.mode==='battle'&&test.g.time>.05)
 await p.keyboard.down('w')
 await p.evaluate(()=>{
  window.original=test.g;test.g.me.inv=50
  window.resetDevice=test.view.renderer.getContext().getExtension('WEBGL_lose_context')
  if(!resetDevice)throw Error('WEBGL_lose_context not available')
  resetDevice.loseContext()
 })
 await p.waitForFunction(()=>test.lost&&test.mode==='pause')
 const t=await p.evaluate(()=>test.g.time)
 await p.keyboard.up('w')
 await p.keyboard.press('Escape')
 assert.equal(await p.evaluate(()=>test.mode),'pause')
 assert.equal(await p.locator('#resume').count(),0)
 await p.screenshot({path:out+'/lost.jpg'})
 await p.evaluate(()=>resetDevice.restoreContext())
 await p.waitForFunction(()=>!test.lost&&document.querySelector('#resume'))
 assert.deepEqual(await p.evaluate(()=>[test.g.time,test.g===original,!!test.controls.keys.KeyW]),[t,true,false])
 await p.click('#resume')
 await p.waitForFunction(t=>test.g.time>t+.1,t)
 await p.mouse.down()
 await p.waitForFunction(()=>test.g.me.shots>0)
 await p.mouse.up()
 await p.screenshot({path:out+'/restored.jpg'})
 const result=await p.evaluate(()=>[test.mode,test.g===original,test.g.me.primary,test.view.renderer.getContext().isContextLost()])
 assert.deepEqual(result,['battle',true,1,false])
 await p.keyboard.press('p')
 await p.click('#exit')
 await p.waitForSelector('#home')
 assert.deepEqual(errors,[])
 console.log('PASS • restored, resumed and fired without a reset')
}finally{await browser.close()}
