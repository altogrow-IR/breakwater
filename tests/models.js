// Reload the optional DCC files through a standard glTF loader. No custom
// shader, game-side skeleton loader or meshopt decoder is attached here.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {clips,factions,roles} from '../tools/figures/studio.js'
import {joints} from '../tools/figures/skeleton.js'
import {parsePatrol,Platoon} from '../src/platoon.js'
import {inspectPose,sequence} from '../src/inspection.js'
import {resetStride} from '../src/stride.js'
const read=file=>{
 const bytes=fs.readFileSync(file)
 return bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength)
}
const bank=await parsePatrol(read('public/models/patrol.glb'))
Object.assign(bank.parts,(await parsePatrol(read('public/models/vanguard.glb'))).parts)
const platoon=new Platoon(bank,{},[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()])
for(const [team,side] of factions.entries())for(const [role,kit] of roles.entries()){
 const {scene,animations}=await new GLTFLoader().parseAsync(read('release/assembled/'+side+'-'+kit+'.glb'),'')
 assert.deepEqual(animations.map(c=>c.name),clips)
 const meshes=scene.children.filter(m=>m.isSkinnedMesh)
 assert.deepEqual(meshes.map(m=>m.name),['Body'+team,'Gun'+role,'Kit'+role,'Mag'+role].map(k=>k+'_2'))
 for(const part of meshes){
  assert.equal(part.skeleton.bones.length,29)
  assert.equal(part.geometry.index.count,bank.parts[part.name].index.count)
  assert.equal(part.geometry.attributes._surface.count,part.geometry.attributes.position.count)
  assert.equal(part.geometry.attributes.color.count,part.geometry.attributes.position.count)
 }
 const m=new T.Group(),rig={m,skin:platoon.create(team,m)}
 const u={id:1,hp:100,x:0,y:0,z:0,yaw:0,pitch:0,gun:role,primary:role,mod:0,aim:0,
  eye:1.62,reviving:-1,reload:0,vy:0,speed:0,recoil:0}
 const mixer=new T.AnimationMixer(scene)
 for(const [id,clip] of animations.entries()){
  assert(clip.validate())
  assert(Math.abs(clip.duration-sequence(u,id))<1e-5)
  const track=clip.tracks[0],mid=track.times[Math.floor(track.times.length*.4)]
  for(const tr of clip.tracks){
   assert(tr.values.every(Number.isFinite))
   if(id<4)for(let i=0;i<tr.getValueSize();i++)
    assert(Math.abs(tr.values[i]-tr.values[tr.values.length-tr.getValueSize()+i])<1e-5)
  }
  mixer.clipAction(clip).reset().play()
  mixer.setTime(mid)
  scene.updateMatrixWorld(true)
  resetStride(rig)
  platoon.equip(rig.skin,u,2)
  inspectPose(rig,u,id,mid)
  rig.m.updateMatrixWorld(true)
  for(const [key] of joints){
   const got=scene.getObjectByName(key),expected=rig.skin.joints[key]
   const diff=got.matrixWorld.elements.map((v,i)=>Math.abs(v-expected.matrixWorld.elements[i]))
   assert(Math.max(...diff)<2e-5,kit+' / '+clip.name+' / '+key+' '+Math.max(...diff))
  }
  mixer.stopAllAction()
 }
 console.log('PASS',side,kit,animations.length,'clips, 29 joints')
}
platoon.dispose()
