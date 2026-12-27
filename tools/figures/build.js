import fs from 'node:fs'
import {MeshoptEncoder} from 'meshoptimizer'
import {Tailor} from './geometry.js'
import {Pack} from './pack.js'
import {limbs} from './limbs.js'
import {uniform} from './uniform.js'
import {firearm,magazine,specialty,mount} from './equipment.js'
const plain=process.argv.includes('--plain')
const folder=plain?'release/editable':'public/models'
fs.mkdirSync(folder,{recursive:true})
await MeshoptEncoder.ready
for(const [name,levels] of [['patrol',[0,1]],['vanguard',[2]]]){
 const book=new Pack(!plain)
 for(const lod of levels){
  const write=(key,make)=>{
   const b=new Tailor(lod);make(b);book.mesh(key+'_'+lod,b)
  }
  for(const team of [0,1])write('Body'+team,b=>{uniform(b,team);limbs(b,team)})
  for(const id of [0,1,2,3,5,6]){
   write('Gun'+id,b=>firearm(b,id))
   if(id<3){
    write('Mag'+id,b=>magazine(b,id))
    if(lod){
     write('Kit'+id,b=>specialty(b,id))
     write('Long'+id,b=>magazine(b,id,true))
     for(const k of [1,3])write('Mod'+id+k,b=>mount(b,id,k))
    }
   }
  }
 }
 book.write(folder+'/'+name+'.glb')
}
