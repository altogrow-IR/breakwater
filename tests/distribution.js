// Verify an unpacked GitHub Pages tree or the same HTTPS site and its
// playable resources. Optional network mode only accepts HTTPS.
import {readFileSync as read,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import assert from 'node:assert/strict'
import {sounds} from '../src/audio.js'
import {surfaceList} from '../src/mesh.js'

const root=process.argv[2]||'../breakwater-pages'
const remote=root.startsWith('https://')
const http=promisify(execFile)
const version=JSON.parse(read('package.json','utf8')).version
const hash=buf=>createHash('sha256').update(buf).digest('hex')
const js=read('dist/app.js'),digest=hash(js),app='app.js?v='+digest.slice(0,12)
const html=read('dist/index.html','utf8')
const jobs=[]
async function get(file){
 if(!remote)return read(join(root,file.split('?')[0],!file||file.endsWith('/')?'index.html':''))
 const url=new URL(file,root)
 if(!url.search)url.searchParams.set('v',digest.slice(0,12))
 const {stdout}=await http('curl',['--fail','--silent','--show-error','--retry','2','--location','--compressed',
  '--max-time','75','--connect-timeout','15',url.href],{encoding:'buffer',maxBuffer:16*1024*1024})
 return stdout
}
const compare=(dest,contents)=>jobs.push(async()=>{
 const expected=hash(contents)
 const actual=hash(await get(dest))
 assert.equal(actual,expected,'Mismatch at '+dest)
 return contents.length
})
compare('version.json',Buffer.from(JSON.stringify({version,app,sha256:digest},null,2)+'\n'))
compare('',Buffer.from(html.replace('src="app.js"','src="'+app+'"')))
compare(app,js)
compare('capabilities',Buffer.from('{"lan":false}\n'))
compare('compare/',read('docs/compare/index.html'))
const listed=new Set()
for(const relative of ['public','docs/compare']){
 for(const item of readdirSync(relative,{recursive:true,withFileTypes:true})){
  if(!item.isFile())continue
  const local=join(item.parentPath,item.name).replaceAll('\\','/')
  const key=local.slice(relative.length+1)
  if(relative==='public'){
   compare(key,read(local))
   listed.add(key)
  }else if(key!=='index.html')compare('compare/'+key,read(local))
 }
}
for(let quality=0;quality<=3;quality++)for(let map=0;map<=4;map++){
 for(const {url,fallback} of surfaceList(map===1,map===3,map===2,map===4,quality)){
  assert(listed.has(url),'Missing '+url)
  if(fallback)assert(listed.has(fallback),'Missing '+fallback)
 }
}
for(const name of sounds)assert(listed.has('audio/'+name+'.mp3'))
for(const name of ['neon','port','ridge','strait'])assert(listed.has('probes/'+name+'.bin'))
for(const name of ['patrol','vanguard'])assert(listed.has('models/'+name+'.glb'))
assert.equal(sounds.length,38)
const total=jobs.length
let count=0,bytes=0,errors=[]
const run=async()=>{
 for(;;){
  const job=jobs.shift()
  if(!job)return
  try{
   const length=await job()
   bytes+=length
   count++
  }
  catch(err){errors.push(err.message.split('\n')[0]);console.error(errors.at(-1))}
 }
}
await Promise.all(Array.from({length:remote?4:1},run))
console.log('BREAKWATER',version,app,count+'/'+total,'assets verified,',bytes,'bytes checked')
assert.equal(errors.length,0)
