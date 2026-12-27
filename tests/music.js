import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const assembly=await build({stdin:{contents:readFileSync('src/main.js','utf8')+'\nwindow.probe={mix,cfg,listening}',resolveDir:process.cwd()+'/src'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
try{
 const errors=[]
 for(const [width,height,mobile] of [[1366,768,false],[390,844,true],[844,390,true],[320,600,true]]){
  const p=await browser.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'})
  p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
  p.on('console',msg=>{if(msg.type()==='error'){console.log(msg.text().slice(0,320));errors.push(msg.text())}})
  await p.route('**/app.js',r=>r.fulfill({body:assembly.outputFiles[0].text,contentType:'text/javascript'}))
  await p.goto(process.env.URL||'http://localhost:3000/')
  await p.evaluate(()=>document.fonts.ready)
  await p.click('aside [data-page=settings]')
  await p.click('button[data-settings="4"]')
  assert.equal(await p.locator('button.song').count(),7)
  await p.evaluate(async()=>await probe.mix.prepared)
  const n=await p.evaluate(()=>Object.keys(probe.mix.buffers).length)
  assert.equal(n,mobile?35:38)
  for(const i of [0,1,2,3,4,5,6]){
   const el=p.locator('[data-track="'+i+'"]')
   await el.click()
   await p.waitForFunction(()=>!!probe.mix.preview&&probe.mix.preview.gain.gain.value>.1)
   assert.equal(await p.evaluate(()=>probe.listening.playing),i)
   if(i===2)await p.screenshot({path:'../qa/music'+width+'.jpg',quality:96})
   if(i===4){
    await el.click()
    assert.equal(await p.evaluate(()=>probe.mix.preview),null)
   }
  }
  const layout=await p.evaluate(()=>{
   const el=document.getElementById('settings'),ctx=probe.mix.ctx
   return {w:el.scrollWidth-el.clientWidth,rate:ctx.sampleRate,tracks:Object.keys(probe.mix.buffers).length,failures:probe.mix.failures,seconds:ctx.currentTime}
  })
  assert.ok(layout.w<3);assert.deepEqual(layout.failures,[])
  await p.keyboard.press('Escape')
  assert.ok(await p.evaluate(()=>probe.listening.playing===-1&&!probe.mix.preview&&probe.mix.scene==='menu'))
  console.log(width,layout)
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
