// Drive real touch contacts through the game's Input and Touch classes.
// This check needs Chromium, but no running server or GPU.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {build} from 'esbuild'
import {launchBrowser} from './browser.js'

const js=await build({
 stdin:{contents:`
 import {Input} from './src/input.js'
 window.playing=true
 window.controls=new Input(document.querySelector('#world'),{},true,()=>playing,()=>{window.playing=false},()=>({hp:100}))
 document.querySelector('[data-fullscreen]').onclick=()=>{window.clicked=true}
 window.touches=[]
 document.addEventListener('touchstart',e=>touches.push(e.defaultPrevented))
 window.prevented=(target,type)=>!target.dispatchEvent(new Event(type,{bubbles:true,cancelable:true}))
 `,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'
})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({isMobile:true,hasTouch:true,viewport:{width:390,height:844}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<style>'+readFileSync('src/style.css','utf8')+'</style>'+
  '<div id="game"><canvas id="world"></canvas><canvas id="hud"></canvas><div id="touch"></div>'+
  '<button data-fullscreen style="position:absolute;top:10px;left:45%">全画面</button></div>'+
  '<div id="overlay" hidden><input id="roomCode" value="1234"></div>')
 await page.addScriptTag({content:js.outputFiles[0].text})
 const cdp=await page.context().newCDPSession(page)
 const send=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 const at=async(key,id)=>{
  const {x,y,width,height}=await page.locator('[data-key="'+key+'"]').boundingBox()
  return {x:x+width/2,y:y+height/2,id}
 }
 assert.ok(await page.evaluate(()=>{
  const btn=document.querySelector('[data-key=aim]')
  return getComputedStyle(btn).userSelect==='none'&&
   ['selectstart','contextmenu','dragstart','copy'].every(type=>prevented(btn,type))
 }))
 for(const [width,height] of [[390,844],[844,390]]){
  await page.setViewportSize({width,height})
  const aim=await at('aim',1),fire=await at('fire',2),stick={x:60,y:height*.75,id:3}
  const old=await page.evaluate(()=>controls.aim)
  await send('touchStart',aim)
  await page.waitForTimeout(950)
  assert.equal(await page.evaluate(()=>controls.aim),!old)
  assert.equal(await page.evaluate(()=>getSelection().toString()),'')
  await send('touchStart',aim,fire)
  await send('touchStart',aim,fire,stick)
  await send('touchMove',aim,{...fire,x:fire.x+18},{...stick,y:stick.y-55})
  await page.waitForFunction(()=>controls.mz>.5&&controls.dx>0)
  assert.ok(await page.evaluate(()=>controls.fire&&touches.length===3&&touches.every(Boolean)))
  await send('touchEnd')
  assert.ok(await page.evaluate(()=>!controls.fire&&!controls.mz&&!Object.keys(controls.pointers).length))
  await page.evaluate(()=>{touches.length=0})
  console.log('PASS long press and simultaneous aim, fire and movement',width,height)
 }
 await page.tap('[data-fullscreen]')
 assert.ok(await page.evaluate(()=>window.clicked&&touches[0]===false))
 // Model a WebKit selection that bypassed selectstart.
 await page.evaluate(()=>{
  const btn=document.querySelector('[data-key=aim]')
  btn.style.userSelect='text'
  getSelection().selectAllChildren(btn)
  document.dispatchEvent(new Event('selectionchange'))
 })
 assert.equal(await page.evaluate(()=>getSelection().rangeCount),0)
 await page.tap('[data-key=pause]')
 assert.ok(await page.evaluate(()=>{
  document.querySelector('#overlay').hidden=false
  const code=document.querySelector('#roomCode')
  return !playing&&['touchstart','selectstart','contextmenu','dragstart','copy'].every(type=>!prevented(code,type))
 }))
 await page.locator('#roomCode').selectText()
 assert.equal(await page.evaluate(()=>getSelection().toString()),'1234')
 assert.deepEqual(errors,[])
 console.log('PASS click controls and native editing outside battle')
}finally{await browser.close()}
