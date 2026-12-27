import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import {networkInterfaces} from 'node:os'
import {attachLan} from './lan.js'
const base=path.resolve(process.env.BW_PORTABLE==='1'?__dirname:process.cwd(),'dist')
const server=http.createServer((req,res)=>{
 if(req.url==="/capabilities"){res.writeHead(200,{"Content-Type":"application/json","Cache-Control":"no-store"});res.end(JSON.stringify({lan}));return}
 const file=path.resolve(base,'.'+(req.url.split('?')[0] === '/'?'/index.html':req.url.split('?')[0]))
 if(!file.startsWith(base+path.sep)||!fs.statSync(file,{throwIfNoEntry:false})?.isFile()){res.writeHead(404);res.end();return}
 res.setHeader('Content-Type',({'.html':'text/html; charset=utf-8','.webmanifest':'application/manifest+json','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.jpg':'image/jpeg','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.txt':'text/plain'})[path.extname(file)]||'application/octet-stream')
 res.setHeader('Cache-Control','no-cache')
 fs.createReadStream(file).on('error',()=>res.destroy()).pipe(res)
})
const lan=process.argv.includes('--lan')
if(lan)attachLan(server)
const port=Number(process.env.PORT||3000)
const bind=process.env.BIND||'0.0.0.0'
server.on('error',error=>{
 console.error(error.code==='EADDRINUSE'?'Port '+port+' is already in use. Stop the other server or choose a different PORT.':error.message)
 process.exitCode=1
})
server.listen(port,bind,()=>{
 console.log('BREAKWATER',lan?'LAN':'SOLO','    http://127.0.0.1:'+port+'/')
 if(lan&&bind==='0.0.0.0'){
  console.log('On your trusted local network, teammates can open one of these addresses:')
  for(const items of Object.values(networkInterfaces()))for(const net of items||[]){
   if(!net.internal&&net.family==='IPv4')console.log('    http://'+net.address+':'+port+'/')
  }
 }
 console.log('Press Ctrl+C to stop the server.')
})
