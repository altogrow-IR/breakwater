// Rebuild the packed OpenGL surface textures from the listed Poly Haven
// CC0 sources. No downloads or external services are needed by the game.
import {execFileSync} from 'node:child_process'
import {existsSync,readFileSync,statSync,mkdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import path from 'node:path'

const sourceDir=process.env.SURFACE_INPUT||'release/surface-input'
const out=process.env.SURFACE_OUTPUT||'public/surfaces'
mkdirSync(sourceDir,{recursive:true})
mkdirSync(out,{recursive:true})
const manifest=readFileSync(new URL('textures.tsv',import.meta.url),'utf8').trim().split('\n').map(line=>line.split('\t'))
const sources=new Set()
for(const [file,url,length,checksum] of manifest){
 const source=path.join(sourceDir,file)
 if(!existsSync(source))execFileSync('curl',['--fail','--location','--retry','3','--output',source,url])
 const data=readFileSync(source)
 // Poly Haven's published byte count and content identifier.
 if(data.length!==+length||createHash('md5').update(data).digest('hex')!==checksum)throw Error('Asset mismatch '+source)
 sources.add(file.split('-')[0])
}

function convert(args,input){
 return execFileSync('magick',['-limit','thread','2',...args],{input,maxBuffer:32*1024*1024})
}
function raw(name,id,n){
 return convert([path.join(sourceDir,name+'-'+id+'.jpg'),'-filter','Triangle','-resize',n+'x'+n+'!','-depth','8','rgb:-'])
}
for(const name of sources){
 const detail=existsSync(path.join(sourceDir,name+'-Diffuse.jpg'))
 const n=detail?2048:1024,packed=path.join(out,name+'_nr.jpg')
 const normal=raw(name,'nor_gl',n),arm=raw(name,'arm',n)
 const albedo=detail?raw(name,'Diffuse',n):null
 if(normal.length!==n*n*3||arm.length!==normal.length)throw Error('Invalid raw map '+name)
 for(let i=0;i<normal.length;i+=3){
  // R/G hold tangent-space X/Y. Z is reconstructed on the GPU.
  // The third channel stores roughness. Keep the encoded components in
  // linear data space and never chroma-subsample them independently.
  const occlusion=arm[i]/255
  normal[i+2]=Math.min(255,Math.round(arm[i+1]+16*(1-occlusion)))
  if(albedo){
   const shade=.74+.26*occlusion
   for(let j=0;j<3;j++)albedo[i+j]=Math.round(albedo[i+j]*shade)
  }
 }
 const args=['-size',n+'x'+n,'-depth','8','rgb:-','-strip']
 convert([...args,'-sampling-factor','4:4:4','-quality',detail?'74':'82',packed],normal)
 console.log(packed,n,statSync(packed).size)
 if(detail){
  const diffuse=path.join(out,name+'_ao.jpg')
  convert([...args,'-sampling-factor','4:2:0','-quality','81',diffuse],albedo)
  console.log(diffuse,n,statSync(diffuse).size)
 }
}
