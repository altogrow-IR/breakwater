import fs from 'node:fs'
import {parsePatrol} from '../../src/platoon.js'
import {operator,factions,roles} from './studio.js'

const out='release/assembled'
fs.mkdirSync(out,{recursive:true})
async function load(name){
 const glb=fs.readFileSync('release/editable/'+name+'.glb')
 return parsePatrol(glb.buffer.slice(glb.byteOffset,glb.byteOffset+glb.byteLength))
}
const [bank,near]=await Promise.all([load('patrol'),load('vanguard')])
Object.assign(bank.parts,near.parts)
for(const [team,side] of factions.entries())for(const [role,name] of roles.entries()){
 const pack=operator(bank,team,role)
 pack.write(out+'/'+side+'-'+name+'.glb')
}
