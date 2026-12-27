// Exercise native fullscreen, the Safari home screen guide and our game's
// pause/resume paths without requiring the GPU for every viewport.
import {launchBrowser} from './browser.js'
import {webkit,devices} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import {build} from 'esbuild'
import assert from 'node:assert/strict'

const {env}=process
const safari=!!env.WEBKIT
const url=env.URL||'http://127.0.0.1:3000/'
const out=env.QA_PATH||'../qa/fullscreen'
mkdirSync(out,{recursive:true})
const entry=readFileSync('src/main.js','utf8').replaceAll('requestAnimationFrame(frame)','0')
const js=await build({stdin:{contents:entry+`
window.matchTest={
 start(){
  g=new Battle(cfg,57)
  menu.hidden=true;game.hidden=false;mode='battle'
  this.draw()
 },
 draw(){controls.mobile?.draw(g,hud)},
 get mode(){return mode},get aim(){return controls.aim}
}
`,resolveDir:process.cwd()+'/src'},format:'iife',write:false,bundle:true})
const browser=safari?await webkit.launch({headless:true}):await launchBrowser()
const errors=[]
const active='[aria-pressed=true]'
const home='#fullscreen'
const battle='#touch [data-fullscreen]'
const pause='#overlay [data-fullscreen]'
async function start(kind='normal',phone=true){
 const p=await browser.newPage({
  ...(phone?devices['iPhone 13']:{}),hasTouch:phone,isMobile:phone,reducedMotion:'reduce',deviceScaleFactor:1,
  viewport:phone?{width:390,height:844}:{width:1366,height:768}
 })
 p.setDefaultTimeout(25000)
 p.on('pageerror',e=>{console.error(e.stack);errors.push(e.message)})
 await p.route('**/app.js*',r=>r.fulfill({contentType:'text/javascript',body:js.outputFiles[0].text}))
 await p.addInitScript(kind=>{
  window.AudioContext=undefined
  const redefine=(obj,key,value)=>Object.defineProperty(obj,key,{configurable:true,value})
  if(kind==='deny')redefine(Element.prototype,'requestFullscreen',()=>Promise.reject(new Error('Denied')))
  if(kind==='installed'||kind==='prefix'){
   redefine(Element.prototype,'requestFullscreen',undefined)
   redefine(Document.prototype,'exitFullscreen',undefined)
   redefine(Document.prototype,'fullscreenEnabled',undefined)
   if(kind==='installed'){
    redefine(navigator,'standalone',true)
    redefine(Element.prototype,'webkitRequestFullscreen',undefined)
   }else{
    redefine(Element.prototype,'webkitRequestFullscreen',function(){
     redefine(document,'webkitFullscreenElement',this)
     document.dispatchEvent(new Event('webkitfullscreenchange'))
    })
    redefine(Document.prototype,'webkitExitFullscreen',function(){
     redefine(document,'webkitFullscreenElement',null)
     document.dispatchEvent(new Event('webkitfullscreenchange'))
    })
   }
  }
 },kind)
 await p.goto(url)
 await p.waitForFunction(()=>window.matchTest)
 await p.evaluate(()=>document.fonts.ready)
 return p
}
async function shot(p,name){await p.screenshot({path:out+'/'+name+'.jpg',quality:93})}
async function size(p,width,height){
 await p.setViewportSize({width,height})
 await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
}
async function usable(p,selector){
 const report=await p.locator(selector).evaluate(b=>{
  const r=b.getBoundingClientRect()
  const el=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
  return {hit:el===b||b.contains(el),width:r.width,height:r.height,inside:r.left>=0&&r.top>=0&&r.right<=innerWidth+1&&r.bottom<=innerHeight+1}
 })
 assert.ok(report.hit&&report.inside&&report.width>=20&&report.height>=26,selector+' '+JSON.stringify(report))
}
async function toggle(p,selector,desired){
 await usable(p,selector)
 await p.tap(selector)
 await p.waitForFunction(desired=>!!(document.fullscreenElement||document.webkitFullscreenElement)===desired,desired)
 await p.waitForSelector(selector+'[aria-pressed='+desired+']')
 assert.equal(await p.locator(selector+' use').getAttribute('href'),desired?'#shrink':'#full')
}
try{
 const p=await start()
 const api=await p.evaluate(()=>!!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen))
 console.log(browser.version(),'native API',api)
 for(const [w,h] of [[320,568],[375,667],[390,708],[568,320],[667,375],[844,390],[1024,768],[390,844]]){
  await size(p,w,h)
  await usable(p,home)
  await usable(p,'#deploy')
  await usable(p,'[data-page=settings]')
  await shot(p,'menu-'+w+'x'+h)
 }
 if(api){
  await toggle(p,home,true)
  await p.evaluate(()=>document.exitFullscreen())
  await p.waitForSelector('#fullscreen[aria-pressed=false]')
 }else{
  await p.tap(home)
  await p.waitForSelector('#screenHelp[open]')
  assert.match(await p.innerText('#screenSteps'),/ホーム画面に追加/)
  await shot(p,'guide')
  await p.tap('#screenHelp button')
  await p.waitForSelector('#screenHelp',{state:'hidden'})
 }
 await p.evaluate(()=>matchTest.start())
 await usable(p,battle)
 await p.tap('[data-key=aim]')
 assert.equal(await p.evaluate(()=>matchTest.aim),true)
 const style=await p.locator('[data-key=aim]').evaluate(b=>{
  const css=getComputedStyle(b)
  return {select:css.webkitUserSelect||css.userSelect,touch:css.webkitTouchCallout}
 })
 assert.equal(style.select,'none')
 if(style.touch)assert.equal(style.touch,'none')
 if(api){
  await toggle(p,battle,true)
  assert.equal(await p.evaluate(()=>matchTest.mode),'battle')
  await p.tap('[data-key=pause]')
  await p.waitForSelector(pause+active)
  await shot(p,'pause-active')
  await toggle(p,pause,false)
 }else{
  await p.tap(battle)
  await p.waitForSelector('#screenHelp[open]')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#screenHelp',{state:'hidden'})
 }
 assert.equal(await p.evaluate(()=>matchTest.mode),'pause')
 await usable(p,pause)
 await shot(p,'pause')
 await size(p,844,390)
 await usable(p,pause)
 if(!api){
  await p.tap(pause)
  await shot(p,'guide-wide')
  await p.tap('#screenHelp button')
 }
 await p.tap('#resume')
 assert.equal(await p.evaluate(()=>matchTest.mode),'battle')
 await p.evaluate(()=>matchTest.draw())
 await usable(p,battle)
 await p.tap('[data-key=aim]')
 assert.equal(await p.evaluate(()=>matchTest.aim),true)
 await p.close()
 console.log('PASS menu, battle, pause and resume')
 const app=await start('installed')
 await app.tap(home)
 assert.match(await app.innerText('#screenTitle'),/起動中/)
 await app.tap('#screenHelp button')
 await app.evaluate(()=>matchTest.start())
 assert.ok(await app.isHidden(battle))
 await app.close()
 if(!safari){
  const pc=await start('normal',false)
  await shot(pc,'desktop')
  await pc.keyboard.press('Alt+Enter')
  await pc.waitForSelector(home+active)
  assert.equal(await pc.evaluate(()=>matchTest.mode),'home')
  await pc.keyboard.press('Alt+Enter')
  await pc.waitForSelector(home+'[aria-pressed=false]')
  await pc.close()
  const legacy=await start('prefix')
  await toggle(legacy,home,true)
  await toggle(legacy,home,false)
  await legacy.close()
  const denied=await start('deny',false)
  await denied.click(home)
  await denied.waitForSelector('#screenHelp[open]')
  await denied.keyboard.press('Escape')
  assert.equal(await denied.evaluate(()=>matchTest.mode),'home')
  await denied.close()
  console.log('PASS Alt+Enter, prefixed WebKit and denied requests')
 }
 assert.deepEqual(errors,[])
 console.log('PASS installed display')
}finally{await browser.close()}
