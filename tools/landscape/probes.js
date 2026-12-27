// Requires 'npm start' or URL pointing to a local build. The renderer
// runs at build time only. Regenerate after major layout or palette changes.
import {writeFileSync,mkdirSync} from 'node:fs'
import {deflateSync} from 'node:zlib'
import {build} from 'esbuild'
import {chromium} from 'playwright-core'

const size=128,env=process.env
const js=await build({stdin:{contents:`
 import {Battle} from './src/sim.js'
 import {View} from './src/render.js'
 import {preferences} from './src/options.js'
 import {expose} from './tools/landscape/exposure.js'
 window.generate=async function(map){
  const cfg=preferences(false,{quality:1,map,weather:0,adaptive:0},false)
  const b=new Battle(cfg,47)
  const canvas=document.createElement('canvas')
  const v=new View(canvas,cfg)
  await v.init(b)
  v.facilities.update(b,v.camera,true)
  const result=expose(v,map,${size})
  v.dispose()
  return result
 }
 `,resolveDir:process.cwd()},bundle:true,write:false,format:'iife'})
const browser=await chromium.launch({executablePath:env.CHROME||'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
 mkdirSync('public/probes',{recursive:true})
 for(let i of (env.MAPS||'0,1,2,3').split(',').map(Number)){
  const page=await browser.newPage({viewport:{width:400,height:225}})
  const errors=[]
  page.on('console',m=>{if(m.type()==='error'){console.error(m.text());errors.push(m.text())}})
  page.on('pageerror',e=>errors.push(e))
  await page.route('**/app.js',route=>route.fulfill({body:js.outputFiles[0].text,contentType:'text/javascript'}))
  await page.goto(env.URL||'http://127.0.0.1:3000/',{timeout:120000})
  const {width,height,maximum,avg,bytes}=await page.evaluate(i=>generate(i),i)
  if(errors.length)throw errors[0]
  const data=Buffer.from(bytes,'base64')
  if(data.length!==width*height*3||height!==4*size)throw Error('Unexpected probe image')
  const stream=deflateSync(data,{level:9})
  const file='public/probes/'+['port','ridge','neon','strait'][i]+'.bin'
  writeFileSync(file,stream)
  console.log(file,width,height,maximum,avg,stream.length)
  await page.close()
 }
}finally{await browser.close()}
