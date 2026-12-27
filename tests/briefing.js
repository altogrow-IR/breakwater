import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder=process.argv[2]||'../qa/briefing'
mkdirSync(folder,{recursive:true})
const js=await build({stdin:{contents:readFileSync('src/main.js','utf8')+`
window.check=(map,rule,range=false)=>{
 const local={...cfg,map,rule,weapon:2,mod2:3}
 const done=briefing(overlay,local,levels[local.map],range,map===2?'7359':'')
 done(.7,'装備を準備中',map===2?1:0)
}
`,resolveDir:process.cwd()+'/src'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--disable-gpu']})
const issues=[]
try{
 const p=await browser.newPage({reducedMotion:'reduce'})
 p.setDefaultTimeout(95000)
 p.on('pageerror',e=>issues.push(e.message))
 await p.route('**/app.js',r=>r.fulfill({body:js.outputFiles[0].text,contentType:'text/javascript'}))
 await p.goto(process.env.URL||'http://localhost:3000/')
 await p.evaluate(()=>document.fonts.ready)
 const maps=[[0,0],[1,1],[2,2],[3,0],[0,0,true]]
 for(const [width,height] of [[1366,768],[1024,768],[1280,576],[960,540],[852,393],[744,337],[667,375],[568,320],[360,740],[320,568],[820,1180],[1080,1080],[1280,1000],[2390,780]]){
  await p.setViewportSize({width,height})
  for(const a of maps){
   await p.evaluate(a=>check(...a),a)
   const errors=await p.evaluate(()=>{
    const box=cls=>document.querySelector(cls).getBoundingClientRect()
    const kit=box('.briefing-kit'),text=box('.briefing-copy'),chart=box('.briefing-chart')
    const head=box('.briefing-head'),bottom=box('.briefing-load'),legend=box('.briefing-legend')
    let problems=[]
    if(text.top+1<head.bottom||chart.top+1<head.bottom)problems.push('top')
    if(Math.max(text.bottom,chart.bottom)>bottom.top+1)problems.push('bottom')
    if(kit.right>innerWidth+1||chart.right>innerWidth+1)problems.push('right')
    if(chart.left+1<text.right&&chart.top+1<text.bottom)problems.push('overlap')
    const legendElement=document.querySelector('.briefing-legend')
    if(legend.width+2<legendElement.scrollWidth)problems.push('legend')
    return problems
   })
   if(errors.length)issues.push({width,height,a,errors})
   if(width===1366||width===360&&a[0]===1||width===852&&a[0]===2||width===568&&a[0]===2||errors.length&&a[0]===1){
    await p.screenshot({path:folder+'/'+width+'-'+(a[2]?'range':a[0])+'.jpg',quality:94})
   }
  }
 }
 console.log(JSON.stringify(issues))
 assert.deepEqual(issues,[])
}finally{await browser.close()}
