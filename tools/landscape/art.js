// Re-encode the original backgrounds at their native size. Only the
// delivery formats are included in hosted and standalone builds.
import {execFileSync} from 'node:child_process'
import {statSync} from 'node:fs'

const masters=['blackrain','key','peaks','strait','sunbreak','whiteout','canopy']
let original=0,output=0
for(const name of masters){
 const src='art/masters/'+name+'.png',dst='public/'+name+'.webp'
 execFileSync('magick',[src,'-define','webp:method='+(name==='canopy'?4:6),'-define','webp:use-sharp-yuv=true','-define','webp:alpha-quality=100','-quality','92',dst])
 const size=file=>execFileSync('magick',['identify','-format','%wx%h',file],{encoding:'utf8'})
 if(size(src)!==size(dst))throw Error('Changed image dimensions: '+dst)
 if(name==='canopy'){
  const opacity=file=>execFileSync('magick',[file,'-alpha','extract','-depth','8','gray:-'],{maxBuffer:2097152})
  if(!opacity(src).equals(opacity(dst)))throw Error('Changed tree opacity')
 }
 original+=statSync(src).size;output+=statSync(dst).size
 console.log(dst,size(dst),statSync(dst).size)
}
console.log('Total bytes',original,'→',output)
