import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder=process.argv[2]||'../qa/replay'
mkdirSync(folder,{recursive:true})
const js=await build({stdin:{contents:readFileSync('src/main.js','utf8')+`
window.replayCase=(map=3,rule=0)=>{
 cfg.map=map;cfg.rule=rule;cfg.mute=1
 g=new Battle(cfg,72)
 menu.hidden=true
 mode='lab'
 historyLog=new BattleLog(g)
 for(let i=0;i<7500&&g.winner===null;i++){
  g.update(1/90,{x:i<142?.54:Math.sin(i*.00273)*.78,z:.91,sprint:i<666,fire:i>613&&i%9===0,lookX:Math.sin(i*.0015)*.0019,drone:i===2056})
  historyLog.record(g,g.events)
  g.events.length=0
 }
 g.winner=g.tickets[0]>g.tickets[1]?0:1
 result()
 return {notes:historyLog.notes.length,total:historyLog.frames.length}
}
window.statusCheck=()=>({mode,record:career.matches,samples:historyLog?.frames.length})
`,resolveDir:process.cwd()+'/src'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--disable-gpu']})
try{
 const p=await browser.newPage({viewport:{width:1440,height:810}})
 const errors=[]
 p.setDefaultTimeout(90000)
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 await p.route('**/app.js',r=>r.fulfill({body:js.outputFiles[0].text,contentType:'text/javascript'}))
 await p.goto('http://localhost:3000/')
 await p.evaluate(()=>document.fonts.ready)
 const screen=name=>p.screenshot({path:folder+'/'+name+'.jpg',quality:94})
 const origin=await p.evaluate(()=>window.replayCase())
 console.log(origin);assert(origin.total>290);assert(origin.notes>0)
 await screen('report')
 await p.click('#openLog')
 assert.equal(await p.evaluate(()=>statusCheck().mode),'replay')
 await p.click('#playLog')
 await p.waitForFunction(()=>+document.querySelector('#seek').value>1)
 await p.click('#playLog')
 await p.click('#speedLog')
 assert.match(await p.textContent('#speedLog'),/16/)
 const seek=value=>p.locator('#seek').evaluate((el,t)=>{el.value=t;el.dispatchEvent(new Event('input',{bubbles:true}))},value)
 await seek(37.53)
 for(const [width,height] of [[1440,810],[960,540],[844,390],[667,375],[568,320],[390,844],[320,568],[768,1024],[1000,1000],[1280,1024],[1920,1080]]){
  await p.setViewportSize({width,height})
  const issue=await p.evaluate(()=>{
   const bad=[]
   const back=document.querySelector('#backLog').getBoundingClientRect()
   if(back.bottom>innerHeight+1)bad.push(['back',back.bottom,innerHeight])
   for(const el of document.querySelectorAll('.replay,.replay-left,.replay-right,.replay-info,.replay-keys,.log-notes,.keylines,.replay button')){
    if(el.scrollWidth>el.clientWidth+2)bad.push([el.id||el.className,el.scrollWidth,el.clientWidth])
   }
   return bad
  })
  if(issue.length)errors.push({width,height,issue})
  await screen(width)
 }
 await p.setViewportSize({width:1280,height:720})
 await p.locator('.log-notes button').last().click()
 assert(await p.locator('.log-notes button').last().evaluate(b=>b.classList.contains('selected')))
 await seek(83.24)
 await p.click('#playLog')
 await p.waitForFunction(()=>document.querySelector('#playLog').textContent.includes('最初から'))
 await p.keyboard.press('Escape')
 assert.equal(await p.evaluate(()=>statusCheck().record),1)
 await p.click('#openLog')
 await p.click('#backLog')
 assert.equal(await p.evaluate(()=>statusCheck().mode),'result')
 assert.equal(await p.evaluate(()=>statusCheck().record),1)
 await p.click('#exit')
 assert.equal(await p.evaluate(()=>statusCheck().samples),undefined)
 for(let i=1;i<=2;i++){
  console.log(await p.evaluate(i=>replayCase(i,i),i))
  await p.click('#openLog')
  await seek(44.81);await screen('rule'+i)
  await p.click('#backLog')
  await p.click('#exit')
 }
 assert.deepEqual(errors,[])
 console.log('Replay, seeks, notes, speed, all three modes, 11 sizes and exit OK')
}finally{await browser.close()}
