import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {mkdirSync,writeFileSync} from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/chromium',args:['--disable-gpu']})
try{
 const page=await browser.newPage()
 const lib=await build({entryPoints:['tools/landscape/fir.js'],bundle:true,write:false,format:'iife',globalName:'atlas'})
 await page.addScriptTag({content:lib.outputFiles[0].text})
 mkdirSync('public/forest',{recursive:true})
 for(const far of [false,true]){
  const png=await page.evaluate(far=>atlas.needles(far),far)
  const data=Buffer.from(png.split(',')[1],'base64')
  const file='public/forest/'+(far?'crown':'needles')+'.png'
  writeFileSync(file,data)
  console.log(file,data.length)
 }
}finally{await browser.close()}
