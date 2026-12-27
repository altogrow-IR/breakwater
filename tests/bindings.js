import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder=process.argv[2]||'../qa/bindings'
mkdirSync(folder,{recursive:true})
const bundle=await build({stdin:{contents:readFileSync('src/main.js','utf8')+`
window.probe={controls,editor,cfg,
 begin(){mode='battle';menu.hidden=true;game.hidden=false;g=new Battle(cfg);controls.reset();controls.lock()},
 end(){home()},
 get mode(){return mode},
 state(){return controls.read(1/60)}
}
`,resolveDir:process.cwd()+'/src'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--disable-gpu']})
const errors=[]
try{
 const p=await browser.newPage({viewport:{width:1136,height:640},reducedMotion:'reduce'})
 p.setDefaultTimeout(125000)
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,200));console.log(m.text().slice(0,250))}})
 await p.route('**/app.js',r=>r.fulfill({body:bundle.outputFiles[0].text,contentType:'text/javascript'}))
 await p.addInitScript(()=>{
  HTMLCanvasElement.prototype.requestPointerLock=async()=>{throw Error('denied in test')}
  window.AudioContext=undefined
 })
 await p.goto('http://localhost:3000/')
 async function click(selector){await p.locator(selector+':visible').first().click()}
 await click('header [data-page=settings]')
 await click('[data-settings="2"]')
 await click('#editKeys')
 assert.ok(await p.locator('#keyBindings').isVisible())
 const choose=async code=>click('[data-bind="'+code+'"]')
 const key=async code=>p.keyboard.press(code)
 const label=async code=>p.locator('[data-bind="'+code+'"] kbd').textContent()
 await choose('KeyW');await key('i')
 await choose('KeyQ');await key('e')
 assert.equal(await label('KeyW'),'I');assert.equal(await label('KeyE'),'Q')
 await choose('KeyR');await key('F6')
 assert.match(await p.locator('#bindHint').textContent(),/使えません/)
 await key('Escape')
 assert.ok(await p.locator('#keyBindings').isVisible())
 await choose('KeyR')
 await p.screenshot({path:folder+'/keys.jpg',quality:94})
 await key('j');await key('Escape')
 assert.ok(!await p.locator('#keyBindings').isVisible())
 await p.reload()
 await click('header [data-page=how]')
 assert.match(await p.locator('#how').textContent(),/I A S D/)
 await p.evaluate(()=>probe.begin())
 const state=async()=>p.evaluate(()=>probe.state())
 assert.equal(await p.evaluate(()=>probe.controls.dragMode),true)
 await p.keyboard.down('w');assert.equal((await state()).z,0);await p.keyboard.up('w')
 await p.keyboard.down('i');assert.equal((await state()).z,1);await p.keyboard.up('i')
 await key('e');assert.equal((await state()).support,true)
 await key('q');assert.equal((await state()).interact,true)
 await key('j');assert.equal((await state()).reload,true)
 await p.keyboard.down('ArrowLeft');assert.ok((await state()).lookX<-.01);await p.keyboard.up('ArrowLeft')
 await p.mouse.move(400,330);await p.mouse.down({button:'middle'});await p.mouse.move(436,319)
 const drag=await state()
 assert.ok(!drag.aim&&!drag.fire&&drag.lookX>0&&drag.lookY<0,JSON.stringify(drag))
 await p.mouse.up({button:'middle'})
 await key('p')
 assert.equal(await p.evaluate(()=>probe.mode),'pause')
 await click('#options')
 await click('#overlay [data-settings="2"]')
 await click('#editKeys')
 await click('#defaultKeys')
 assert.equal(await label('KeyW'),'W')
 assert.equal(await label('KeyR'),'R')
 for(let [width,height] of [[390,844],[320,565],[740,330],[1114,654]]){
  await p.setViewportSize({width,height})
  assert.ok(await p.evaluate(()=>probe.editor.dialog.scrollWidth-probe.editor.dialog.clientWidth<=1))
 }
 await click('#doneKeys');await click('#pauseBack')
 await click('#exit')
 assert.equal(await p.evaluate(()=>probe.mode),'home')
 console.log('Bindings, key conflicts, escape, reload, pointer lock denied, drag, reset and pause verified.')
 assert.deepEqual(errors,[])
}finally{await browser.close()}
