import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'

const {W=1280,H=720,FPS=24,Q=2,PIXEL=1,PROOF,TAKES,RESUME,MAX,OUTPUT,EVERY}=process.env
const shots=[
 ['strait',3,0,4],['armor',3,4,6],['sortie',3,6,9,true,true],
 ['ridge',1,9,10.5],['watch',1,10.5,12.5,true,true],
 ['train',2,12.5,15],['dusk',2,15,18,true,true],
 ['push',0,18,21.5,true,true],['fuel',0,21.5,26,true,false],
 ['exit',0,26,29]
]
const dir=OUTPUT||'../qa/'+(PROOF?'proof':'frames')
mkdirSync(dir,{recursive:true})
const js=await build({stdin:{contents:readFileSync('src/main.js','utf8')+'\n'+readFileSync('tests/footage.js','utf8'),resolveDir:process.cwd()+'/src'},
 plugins:[{name:'lens',setup(b){b.onLoad({filter:/\/render\.js$/},({path})=>({contents:readFileSync(path,'utf8')
 .replace('this.flightDeck?.draw(g)','if(window.takeCam)window.takeCam(cam);this.flightDeck?.draw(g)')
 .replace('if(!dead&&(!p.drone','if(!window.takeCam&&!dead&&(!p.drone')
 .replace('c.driver!==p.id&&c.hp>0','(window.takeCam||c.driver!==p.id)&&c.hp>0')}))}}],
 format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
 let page,last=-1,started=Date.now(),errors=[]
 for(let [id,map,start,end,fp=false,hud=false] of shots){
  if(TAKES&&!TAKES.split(',').includes(id))continue
  let frames=Math.round((end-start)*FPS)
  const file=i=>dir+'/'+String(Math.round(start*FPS)+i).padStart(5,'0')+'.jpg'
  if(RESUME&&existsSync(file(frames-1))&&existsSync(dir+'/'+id+'.json'))continue
  if(map!==last){
   await page?.close()
   page=await browser.newPage({viewport:{width:+W,height:+H}})
   page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
   page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,300));errors.push(m.text().slice(0,150))}})
   await page.route('**/app.js',route=>route.fulfill({body:js.outputFiles[0].text,contentType:'text/javascript'}))
   await page.goto(process.env.BASE||'http://localhost:3000/')
   last=map
  }
  const config={id,map,start,sec:end-start,fps:+FPS,quality:+Q,pixel:+PIXEL,fp,hud}
  console.log('init',id,await page.evaluate(d=>take.start(d),config))
  const checkpoints=[.04,.5,.926].map(t=>Math.floor(t*frames))
  const log=[],st=Date.now()
  let count=0
  for(let i=0;i<frames;i++){
   if(PROOF&&!checkpoints.includes(i))continue
   if(EVERY&&i%+EVERY)continue
   const {data,p,e}=await page.evaluate(i=>take.next(i),i)
   if(!RESUME||!existsSync(file(i)))writeFileSync(file(i),Buffer.from(data,'base64'))
   log.push(...e);count++
   if(PROOF||i%12===0||i===frames-1){
    console.log(id,i,p.map(x=>x==null?'':+x.toFixed(2)).join('/'),((Date.now()-st)/count).toFixed(1),'ms each',((Date.now()-started)/1000).toFixed(1),'total')
   }
   if(MAX&&i+1>=+MAX)break
  }
  writeFileSync(dir+'/'+id+'.json',JSON.stringify(log))
  assert.deepEqual(errors,[])
 }
}finally{await browser.close()}
