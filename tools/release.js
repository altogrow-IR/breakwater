// Reproducible layout for the portable LAN host and project archive.
// Requires Node 22.8+, esbuild, and the system zip utility.
import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {execFileSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {roles,factions} from './figures/studio.js'

execFileSync(process.execPath,['tools/build.js','--standalone'],{stdio:'inherit'})
for(const args of [['tools/figures/build.js','--plain'],['tools/figures/export.js']]){
 execFileSync(process.execPath,args,{stdio:'inherit'})
}
execFileSync(process.execPath,['tests/models.js'],{stdio:'inherit'})
const destination=path.resolve('release')
fs.mkdirSync(destination,{recursive:true})
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'breakwater-pack-'))
function folder(name,files){
 const out=path.join(temp,name)
 fs.mkdirSync(out)
 for(const file of files)fs.cpSync(file,path.join(out,file),{recursive:true})
 return out
}
function pack(dir){
 const filename=path.basename(dir)+'.zip'
 execFileSync('zip',['-q','-r','-6','-X',filename,path.basename(dir)],{cwd:temp})
 fs.copyFileSync(path.join(temp,filename),path.join(destination,filename))
 return 'release/'+filename
}
function launcher(dir,lan){
 const tag=lan?'LAN':'SOLO',command='node server.cjs'+(lan?' --lan':'')
 const windows=[
  '@echo off','setlocal','cd /d "%~dp0"','where node >nul 2>nul','if errorlevel 1 (',
  '  echo Node.js is required. Please install Node.js 22 or 24 LTS from https://nodejs.org/','  pause','  exit /b 1',')',
  command,'if errorlevel 1 pause','endlocal',''
 ]
 const mac=[
  '#!/bin/sh','cd "$(dirname "$0")" || exit 1','if ! command -v node >/dev/null; then',
  '  echo "Please install Node.js 22 or 24 LTS from https://nodejs.org/"','  exit 1','fi','exec '+command,''
 ]
 fs.writeFileSync(path.join(dir,'START-'+tag+'.cmd'),windows.join('\r\n'))
 fs.writeFileSync(path.join(dir,'START-'+tag+'.command'),mac.join('\n'),{mode:0o755})
}
try{
 const dir=folder('BREAKWATER-LAN',['README.md','docs'])
 const pub=path.join(dir,'dist')
 fs.cpSync('public',pub,{recursive:true})
 for(const name of ['app.js','index.html'])fs.copyFileSync('dist/'+name,path.join(pub,name))
 await build({entryPoints:['tools/server.js'],bundle:true,platform:'node',format:'cjs',target:'node20',
  define:{'process.env.BW_PORTABLE':'"1"'},outfile:path.join(dir,'server.cjs'),legalComments:'inline'})
 launcher(dir,true);launcher(dir,false)
 fs.writeFileSync(path.join(dir,'START-HERE.txt'),'\uFEFF'+fs.readFileSync('tools/start.txt','utf8').replace(/\r?\n/g,'\r\n'))
 const lan=pack(dir)
 const offline=folder('BREAKWATER-Solo',['BREAKWATER.html','README.md','docs'])
 fs.writeFileSync(path.join(offline,'START-HERE.txt'),'\uFEFF'+
  'すべてのファイルを展開し、BREAKWATER.html を Chrome または Edge で開きます。\r\n'+
  '操作は docs/BREAKWATER-FieldGuide.pdf、画質設定は docs/GRAPHICS.md を参照してください。\r\n')
 const solo=pack(offline)
 const models=folder('BREAKWATER-Models',['README.md','docs'])
 fs.cpSync('public/models',path.join(models,'compressed'),{recursive:true})
 const assembled=factions.flatMap(team=>roles.map(kit=>team+'-'+kit))
 for(const [name,entries] of [['assembled',assembled],['editable',['patrol','vanguard']]]){
  fs.mkdirSync(path.join(models,name))
  for(const key of entries){
   const file=path.join(name,key+'.glb')
   fs.copyFileSync(path.join(destination,file),path.join(models,file))
  }
 }
 for(const name of fs.readdirSync('public').filter(n=>n.endsWith('.txt')))fs.copyFileSync('public/'+name,path.join(models,name))
 fs.writeFileSync(path.join(models,'START-HERE.txt'),'\uFEFF'+
  '3D編集ソフトで assembled/Tide-Assault.glb を開くと、装備した突撃兵が1体表示されます。\r\n'+
  '6体の兵士に7種類ずつの動作を収録しました。各動作はアニメーション一覧で切り替えられます。\r\n'+
  'editable には全パーツ、compressed にはゲーム用の圧縮版を収録しています。\r\n'+
  '編集方法とゲーム内の見た目との違いは docs/GRAPHICS.md を参照してください。\r\n')
 const figures=pack(models)
 const source=pack(folder('BREAKWATER-Source',['README.md','docs','art','package.json','package-lock.json','public','src','tools','tests']))
 const checks=['BREAKWATER.html',solo,lan,figures,source].map(file=>{
  const data=fs.readFileSync(file)
  console.log(file,(data.length/1048576).toFixed(1)+' MiB')
  return createHash('sha256').update(data).digest('hex')+'  '+path.basename(file)
 })
 fs.writeFileSync(path.join(destination,'SHA256SUMS.txt'),checks.join('\n')+'\n')
 fs.copyFileSync('BREAKWATER.html',path.join(destination,'BREAKWATER.html'))
 fs.copyFileSync('docs/VALIDATION.md',path.join(destination,'TEST-REPORT.md'))
}finally{
 fs.rmSync(temp,{recursive:true,force:true})
}
