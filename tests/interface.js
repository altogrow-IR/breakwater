import {chromium} from 'playwright-core'
import {mkdirSync,appendFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const base=process.env.URL||'http://localhost:3000/'
const dir=process.argv[2]||'../qa/interface'
mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
const issues=[]
async function probe(size){
 const [width,height,touch]=size
 const page=await browser.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch,deviceScaleFactor:1,reducedMotion:'reduce'})
 page.setDefaultTimeout(80000)
 page.on('pageerror',e=>issues.push({error:e.message,width}))
 page.on('console',m=>{if(m.type()==='error')issues.push({error:m.text().slice(0,200),width})})
 await page.route('**/capabilities',route=>route.fulfill({contentType:'application/json',body:'{"lan":true}'}))
 // Layout test independent of audio and WebGL.
 await page.addInitScript(()=>{window.AudioContext=undefined})
 await page.goto(base)
 await page.evaluate(()=>document.fonts.ready)
 const sections=['home','maps','rules','loadout','lan','how','settings','records']
 if(process.env.FEATURES)sections.splice(1,5,'maps','loadout')
 for(let n of sections){
  if(n!=='home')await page.click('header [data-page='+n+']')
  const data=await page.evaluate(n=>{
   const check=(el)=>{const box=el.getBoundingClientRect();return {x:Math.round(box.x),y:Math.round(box.y),r:Math.round(box.right),b:Math.round(box.bottom),id:el.id||el.dataset.page||el.getAttribute('title')||el.tagName}}
   const p=document.getElementById(n)
   const list=[...document.querySelectorAll('header button,header .brand')].filter(b=>b.clientWidth>0).map(check)
   const bad=list.filter((b,i)=>b.x<0||b.r>innerWidth||i>0&&list[i-1].r>b.x+1)
   const outside=[...p.querySelectorAll('button,input,select,h1,.meta,.row,.choice')].filter(b=>b.clientWidth>0).map(check).filter(r=>r.x<0||r.r>innerWidth)
   const hidden=!!p.hidden,scroll=p.scrollHeight-p.clientHeight,scrollX=p.scrollWidth-p.clientWidth
   return {bad,outside,hidden,scroll,scrollX,p:check(p),header:check(document.querySelector('header')),footer:check(document.querySelector('footer'))}
  },n)
  if(data.bad.length||data.outside.length||data.hidden||data.scrollX>3||data.p.y<data.header.b-1||data.p.b>data.footer.y+2)issues.push({width,height,n,data})
  appendFileSync(dir+'/layout.ndjson',JSON.stringify({width,height,n,...data})+'\n')
  if(width===1366||width===390||width===844||process.env.ALL){
   await page.screenshot({path:dir+'/'+width+'-'+n+'.jpg',quality:89})
  }
 }
 for(let map of [1,2,3,0]){
  await page.click('header [data-page=maps]')
  await page.click('[data-map="'+map+'"]')
  assert.equal(await page.textContent('#op'),'0'+(map+1))
  if(!map)continue
  if(width===1366||width===390)await page.screenshot({path:dir+'/'+width+'-map'+map+'.jpg',quality:92})
 }
 await page.close()
 console.log('checked',width,height)
}
try{
 const sizes=[[1366,768,false],[390,844,true],[844,390,true],[360,800,true],[667,375,true],[768,1024,true],[1920,1080,false],[1280,720,false],[320,600,true]]
 for(const args of sizes)if(!process.env.W||process.env.W.split(',').includes(String(args[0])))await probe(args)
 console.log(JSON.stringify(issues).slice(0,1500))
 assert.equal(issues.length,0)
}finally{await browser.close()}
