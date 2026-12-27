// Regression test for WebGL context creation attributes. The initial
// context cannot change its antialias flag, even if three is reconstructed.
// Use real menu selections, pointer events and simulation steps.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const {env}=process
const app=readFileSync('src/main.js','utf8').replaceAll('requestAnimationFrame(frame)','0')
const bundle=await build({stdin:{contents:app+`
window.device={
 get mode(){return mode}, get canvas(){return canvas},
 get quality(){return view.initialQuality}, get aim(){return controls.aim},
 get walk(){return controls.mobile?.walk!=null}, get lost(){return sceneLost},
 get aa(){return view.renderer.getContext().getContextAttributes().antialias},
 get active(){return controls.canvas===canvas&&canvas===document.getElementById('world')},
 get valid(){const ctx=view.renderer.getContext();return !ctx.isContextLost()&&ctx.getError()===0},
 get ready(){return !!(view?.finish?.field&&view.scene.environment)},
 step(){
  const key=controls.read(1/90)
  g.update(1/90,key)
  for(const e of g.events)view.effect(e,g.me)
  g.events.length=0
  view.render(g,1/90,key)
  return {fire:key.fire,shots:g.me.shots}
 },
 stats(){return {quality:this.quality,aa:this.aa,valid:this.valid,lost:sceneLost,ready:this.ready,active:this.active}}
}
`,resolveDir:process.cwd()+'/src'},bundle:true,format:'iife',write:false})
const browser=await chromium.launch({executablePath:env.CHROME||'/usr/bin/chromium',args:env.NATIVE?[]:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
 const errors=[]
 for(const mobile of (env.MOBILE?[true]:env.DESKTOP?[false]:[false,true])){
  const page=await browser.newPage({isMobile:mobile,hasTouch:mobile,viewport:{width:680,height:390},reducedMotion:'reduce'})
  page.setDefaultTimeout(240000)
  page.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
  page.on('console',m=>{if(m.type()==='error'||m.text().includes('INVALID_')){console.error(m.text().slice(0,280));errors.push(m.text())}})
  await page.route('**/app.js',r=>r.fulfill({body:bundle.outputFiles[0].text,contentType:'text/javascript'}))
  await page.addInitScript(()=>{
   window.AudioContext=undefined
   localStorage.breakwater=JSON.stringify({quality:0,adaptive:0,weather:0,difficulty:0,shake:0,mute:1})
  })
  await page.goto(env.URL||'http://127.0.0.1:3000/')
  const touch=mobile?await page.context().newCDPSession(page):null
  let previous
  for(const quality of (env.QUALITIES||'0,2,1,0').split(',').map(Number)){
   await page.click('[data-page=settings]')
   await page.click('#settings [data-settings="1"]')
   await page.selectOption('#settings [data-value=quality]',String(quality))
   await page.click('#settings .back')
   await page.click('#practice')
   await page.waitForFunction(()=>device.mode==='battle')
   const state=await page.evaluate(()=>{
    const value={...device.stats(),same:window.last===device.canvas}
    window.last=device.canvas
    return value
   })
   console.log(mobile?'touch':'mouse',state)
   assert.equal(state.quality,quality)
   assert.ok(state.active&&state.valid&&!state.lost)
   if(!env.NATIVE)assert.equal(state.aa,quality>0)
   if(quality>1)assert.ok(state.ready)
   if(previous!=null)assert.equal(state.same,(previous===0)===(quality===0))
   previous=quality
   if(mobile){
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:164,y:213,id:5}]})
    assert.ok(await page.evaluate(()=>device.walk))
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
    assert.equal(await page.evaluate(()=>device.walk),false)
   }else{
    await page.mouse.move(345,182)
    await page.mouse.down({button:'right'})
    assert.ok(await page.evaluate(()=>device.aim))
    await page.mouse.up({button:'right'})
    await page.mouse.down()
    const input=await page.evaluate(()=>device.step())
    await page.mouse.up()
    assert.ok(input.fire&&input.shots>0)
   }
   await page.keyboard.press('p')
   await page.click('#exit')
   await page.waitForFunction(()=>device.mode==='home')
   assert.deepEqual(errors,[])
  }
  await page.close()
 }
}finally{await browser.close()}
