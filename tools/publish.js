// Prepare a static GitHub Pages working tree. No remote operations, commits,
// or deletes. Old names are left intact for clients with cached v1 HTML.
import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {execFileSync} from 'node:child_process'

if(!process.argv[2])throw Error('Specify the path of an existing gh-pages checkout')
const dest=path.resolve(process.argv[2])
const git=(...args)=>execFileSync('git',['-C',dest,...args],{encoding:'utf8'}).trim()
if(git('branch','--show-current')!=='gh-pages'||git('rev-parse','--show-toplevel')!==dest)
 throw Error('Expected a gh-pages checkout at '+dest)
if(git('status','--porcelain'))throw Error('The target contains local changes')
execFileSync(process.execPath,['tools/build.js'],{stdio:'inherit'})
const version=JSON.parse(fs.readFileSync('package.json','utf8')).version
const js=fs.readFileSync('dist/app.js')
const hash=createHash('sha256').update(js).digest('hex')
const app='app.js?v='+hash.slice(0,12)
const html=fs.readFileSync('dist/index.html','utf8')
if(!html.includes('src="app.js"'))throw Error('Missing bundle reference')
const copy=(from,to)=>fs.cpSync(from,path.join(dest,to),{recursive:true})
copy('public','.')
copy('docs/compare','compare')
copy('dist/app.js','app.js')
fs.writeFileSync(path.join(dest,'index.html'),html.replace('src="app.js"','src="'+app+'"'))
fs.writeFileSync(path.join(dest,'capabilities'),'{"lan":false}\n')
fs.writeFileSync(path.join(dest,'.nojekyll'),'')
fs.writeFileSync(path.join(dest,'version.json'),JSON.stringify({version,app,sha256:hash},null,2)+'\n')
console.log('Prepared static game',version,app,'at',dest)
