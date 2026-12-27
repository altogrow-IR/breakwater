import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const out=process.argv[2]||'../qa/arsenal'
mkdirSync(out,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
const errors=[]
try{
 for(const [width,height,ismobile] of [[1366,768,false],[390,844,true],[844,390,true],[1920,1080,false],[960,540,false]]){
  let p=await browser.newPage({viewport:{width,height},hasTouch:ismobile,isMobile:ismobile,reducedMotion:'reduce'})
  p.setDefaultTimeout(95000)
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,160))}})
  await p.addInitScript(()=>window.AudioContext=undefined)
  await p.goto('http://localhost:3000/')
  await p.evaluate(()=>document.fonts.ready)
  await p.click('header [data-page=loadout]')
  const shot=async name=>{
   await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
   await p.screenshot({path:out+'/'+width+name+'.jpg',quality:92})
  }
  await p.waitForFunction(()=>document.getElementById('inspect')?.width>100)
  await shot('ar')
  const data=await p.evaluate(()=>{
   const e=document.querySelector('#loadout'),w=document.getElementById('inspect')
   return {x:e.scrollWidth-e.clientWidth,y:e.scrollHeight-e.clientHeight,canvas:[w.width,w.height],fallback:!!document.querySelector('.fallback')}
  })
  console.log(width,JSON.stringify(data))
  assert.ok(!data.fallback&&data.x<5)
  if(width===1366||width===390){
   if(!ismobile){
    let b=await p.locator('#inspect').boundingBox()
    await p.mouse.move(b.x+b.width*.2,b.y+b.height*.4)
    await p.mouse.down()
    await p.mouse.move(b.x+b.width*.51,b.y+b.height*.54,{steps:3})
    await p.mouse.up()
    await shot('turn')
    await p.dblclick('#inspect')
   }
   await p.click('[data-armory=side]')
   for(let i=0;i<3;i++){
    await p.click('[data-sidearm="'+i+'"]')
    await shot(['pistol','sg','rl'][i])
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.breakwater).sidearm),i)
    assert.equal(await p.locator('.display.fallback').count(),0)
    assert.equal(await p.locator('.gunmark b').textContent(),['P-15','SG-8','L-40'][i])
   }
   await p.click('[data-armory=main]')
   for(const [id,mod,name] of [[2,3,'mr'],[1,1,'smg'],[0,2,'mag']]){
    await p.click('[data-gun="'+id+'"]')
    await p.click('[data-mod="'+mod+'"]')
    await shot(name)
    const cfg=await p.evaluate(()=>JSON.parse(localStorage.breakwater))
    assert.equal(cfg.weapon,id)
    assert.equal(cfg['mod'+id],mod)
   }
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
