import {launchBrowser} from './browser.js'
import {mkdirSync} from 'node:fs'
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'
const dir=process.env.QA_PATH||'../qa/comparison'
let address=process.env.URL,server
mkdirSync(dir,{recursive:true})
const browser=await launchBrowser()
try{
 if(!address){
  server=createServer(async(req,res)=>{
   try{
    const name=req.url==='/'?'index.html':req.url.slice(1)
    if(name!=='index.html'&&!/^(old|new)\/q2m[0-3]-[a-z]+\.jpg$/.test(name))throw Error()
    const contents=await readFile('docs/compare/'+name)
    res.setHeader('Content-Type',name.endsWith('.jpg')?'image/jpeg':'text/html; charset=utf-8')
    res.end(contents)
   }catch{
    res.writeHead(404);res.end()
   }
  })
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
  address='http://127.0.0.1:'+server.address().port+'/'
 }
 for(const [width,height,mobile] of [[1440,900,false],[390,844,true],[844,390,true],[320,660,true]]){
  const page=await browser.newPage({viewport:{width,height},hasTouch:mobile,isMobile:mobile})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url()+' '+r.status())})
  await page.goto(address+'#detail')
  async function ready(n){
   await page.waitForFunction(n=>document.querySelector('#status').hidden&&Number(document.querySelector('#count').textContent)===n,n)
   const ok=await page.evaluate(()=>{
    const frame=document.getElementById('field').getBoundingClientRect()
    return {fit:document.documentElement.scrollWidth<=innerWidth+1,
     ratio:frame.width/frame.height,
     sizes:[...document.images].map(i=>[i.naturalWidth,i.naturalHeight]),
     active:document.querySelectorAll('#scenes [aria-pressed=true]').length}
   })
   assert.equal(ok.fit,true)
   assert.ok(Math.abs(ok.ratio-16/9)<.01,JSON.stringify(ok))
   assert.deepEqual(ok.sizes,[[1152,648],[1152,648]])
   assert.equal(ok.active,1)
  }
  await ready(1)
  await page.screenshot({path:dir+'/'+width+'-detail.jpg',fullPage:true,quality:94})
  await page.locator('#wipe').focus()
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#wipe').inputValue(),'51')
  for(const [button,value] of [['one','100'],['two','0'],['split','50']]){
   await page.click('#'+button)
   assert.equal(await page.locator('#wipe').inputValue(),value)
   assert.equal(await page.locator('#rail').isVisible(),button==='split')
  }
  const box=await page.locator('#field').boundingBox()
  if(mobile)await page.touchscreen.tap(box.x+box.width*.33,box.y+box.height*.5)
  else{
   await page.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
   await page.mouse.down()
   await page.mouse.move(box.x+box.width*.33,box.y+box.height*.52,{steps:4})
   await page.mouse.up()
  }
  assert.ok(Math.abs(+(await page.locator('#wipe').inputValue())-33)<=3)
  await page.click('#prev')
  await ready(7)
  await page.click('#next')
  await ready(1)
  for(let i=1;i<7;i++){
   await page.locator('nav button').nth(i).click()
   await ready(i+1)
  }
  await page.goBack()
  await ready(6)
  await page.screenshot({path:dir+'/'+width+'-night.jpg',fullPage:true,quality:94})
  assert.deepEqual(errors,[])
  await page.close()
  console.log('PASS',width,height)
 }
}finally{server?.close();await browser.close()}
