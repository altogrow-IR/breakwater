import {build} from 'esbuild'
import fs from 'node:fs'
import path from 'node:path'
const out='dist'
fs.mkdirSync(out,{recursive:true})
fs.cpSync('public',out,{recursive:true})
const bundle=await build({entryPoints:['src/main.js'],format:'iife',bundle:true,minify:true,write:false,legalComments:'inline'})
const js=bundle.outputFiles[0].text
let html=fs.readFileSync('src/index.html','utf8').replace('/*style*/',()=>fs.readFileSync('src/style.css','utf8'))
fs.writeFileSync(out+'/app.js',js)
fs.writeFileSync(out+'/index.html',html.replace('<!--js-->','<script src="app.js"></script>'))
if(process.argv.includes('--standalone')){
 // Only the hosted game can be installed. Keep the portable HTML self-contained.
 html=html.replace(/<link rel="(?:manifest|apple-touch-icon)"[^>]*>/g,'')
 const assets={}
 for(const file of fs.readdirSync('public',{recursive:true})){
  if(/^icon-\d+\.png$/.test(file))continue
  let mime={'.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.glb':'model/gltf-binary','.bin':'application/octet-stream'}[path.extname(file)]
  if(mime)assets[file.replaceAll('\\','/')] = 'data:'+mime+';base64,'+fs.readFileSync('public/'+file).toString('base64')
 }
 // Custom-property values containing multi-megabyte base64 URLs exceed
 // CSS parser limits on some browsers. Use short, document-local blob URLs.
 const images={'key.webp':'port','whiteout.webp':'ridge','blackrain.webp':'city','sunbreak.webp':'coast'}
 html=html.replace(/url\(([-\w.]+)\)/g,(_,s)=>images[s]?'none':'url('+(assets[s]||s)+')')
 for(const k of Object.keys(assets))if(k.endsWith('.woff2'))delete assets[k]
 function mount(assets,images){
  window.assets=assets
  for(const [name,data] of Object.entries(assets)){
   const start=data.indexOf(','),base64=data.slice(start+1)
   const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(base64):(()=>{
    const inData=atob(base64),out=new Uint8Array(inData.length)
    for(let i=0;i<out.length;i++)out[i]=inData.charCodeAt(i)
    return out
   })()
   const link=URL.createObjectURL(new Blob([bytes],{type:data.slice(5,data.indexOf(';'))}))
   assets[name]=link
   if(images[name])document.documentElement.style.setProperty('--'+images[name],'url("'+link+'")')
  }
  document.currentScript?.remove()
 }
 const entry='<script>('+mount.toString()+')('+JSON.stringify(assets)+','+JSON.stringify(images)+')</script>'
 html=html.replace('<style>',()=>entry+'<style>')
 const license=fs.readdirSync('public').filter(f=>f.endsWith('.txt')).map(f=>fs.readFileSync('public/'+f,'utf8')).join('\n')
 fs.writeFileSync('BREAKWATER.html',html.replace('<!--js-->',()=>'<script>'+js.replace(/<\/script/gi,'<\\/script')+'</script>\n<!--'+license+'-->'))
}
