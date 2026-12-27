import test from 'node:test'
import assert from 'node:assert/strict'
import {T,v,surfaceList} from '../src/mesh.js'
import {preferences,options} from '../src/options.js'
import {Resolution} from '../src/performance.js'
import {decodeProbe} from '../src/illumination.js'
import {aimShadow} from '../src/moving-shadow.js'
import {surfaces} from '../src/surfaces.js'
import {finishMaterial} from '../src/material.js'
import {readFileSync,statSync} from 'node:fs'

test('the hosted backgrounds retain the dimensions and transparency of the art masters',()=>{
 let total=0,master=0
 const sheet=readFileSync('src/style.css','utf8')
 const offline=readFileSync('tools/build.js','utf8')
 for(const name of ['key','blackrain','sunbreak','whiteout','peaks','strait','canopy']){
  const src=readFileSync('art/masters/'+name+'.png')
  const dst=readFileSync('public/'+name+'.webp')
  assert.equal(dst.toString('ascii',8,12),'WEBP')
  const field=dst.toString('ascii',12,16)
  const info=field==='VP8X'?[dst.readUIntLE(24,3)+1,dst.readUIntLE(27,3)+1]:[dst.readUInt16LE(26),dst.readUInt16LE(28)]
  assert.deepEqual(info,[src.readUInt32BE(16),src.readUInt32BE(20)])
  if(name==='canopy')assert.ok(field==='VP8X'&&(dst[20]&16))
  if(['key','blackrain','sunbreak','whiteout'].includes(name)){
   assert.ok(sheet.includes('url('+name+'.webp)'))
   assert.ok(offline.includes("'"+name+".webp'"))
  }
  total+=dst.length;master+=src.length
 }
 assert.ok(total<master*.22)
})

test('high and ultra load only their own detail maps and expose valid display settings',()=>{
 for(const q of [0,1,2,3]){
  const cfg=preferences(false,{quality:q})
  assert.equal(cfg.quality,q)
  assert.match(options(cfg,1),new RegExp('value="'+q+'" selected'))
  const samples=new Resolution()
  for(let i=0;i<150;i++)samples.sample(1/16,true,q)
  assert.ok(samples.multiplier>=.55&&samples.multiplier<1)
  for(let i=0;i<5;i++)samples.sample(.9,true,q)
  assert.ok(samples.multiplier>=.55&&samples.multiplier<1)
  samples.sample(.02,false,q)
  assert.equal(samples.multiplier,1)
  for(let map=0;map<5;map++){
   const list=surfaceList(map===1,map===3,map===2,map===4,q)
   const names=list.map(o=>o.name)
   assert.ok(names.includes('sky')&&names.includes('wall')&&names.includes('steel'))
   assert.equal(names.includes('ribs'),map===0)
   assert.equal(names.includes('rock'),map===1||map===3)
   assert.equal(names.includes('needles'),map===1)
   assert.equal(names.includes('canopy'),map===3)
   assert.equal(names.includes('groundNR'),map!==1&&q>1)
   assert.ok(list.every(a=>q>1||!a.url.includes('surfaces/')))
   assert.equal(list.length,new Set(list.map(a=>a.url)).size)
   for(const item of list){
    if(item.linear)assert.ok(item.name.endsWith('NR')&&item.repeat)
    for(const url of [item.url,item.fallback].filter(Boolean))assert.ok(statSync('public/'+url).size>2048)
   }
  }
 }
})
test('four baked probes round-trip radiance into a linear, filterable 128px CubeUV atlas',async()=>{
 const means=[.1382,.2515,.0406,.1815]
 for(const [i,key] of ['port','ridge','neon','strait'].entries()){
  const bytes=readFileSync('public/probes/'+key+'.bin')
  assert.ok(bytes.length<300000)
  const probe=await decodeProbe(new Blob([bytes]).stream())
  assert.equal(probe.mapping,T.CubeUVReflectionMapping)
  assert.equal(probe.colorSpace,T.LinearSRGBColorSpace)
  assert.equal(probe.magFilter,T.LinearFilter)
  assert.equal(probe.image.width,384)
  assert.equal(probe.image.height,512)
  let peak=0,sum=0
  for(let word of probe.image.data){
   const scale=2**((word>>>27)-24)
   for(let c=0;c<3;c++){
    const value=(word>>>(c*9)&511)*scale
    peak=Math.max(value,peak)
    sum+=value
   }
  }
  const avg=sum/(probe.image.data.length*3)
  assert.ok(peak>1&&peak<=32)
  assert.ok(Math.abs(avg-means[i])<.02)
 }
})
test('materials reuse the original UV mapping and survive a missing optional channel',()=>{
 const scene=new T.Scene(),hands=new T.Scene()
 const maps={ground:new T.Texture(),groundNR:new T.Texture(),steel:new T.Texture(),rough:new T.Texture(),debris:new T.Texture()}
 const road=new T.MeshLambertMaterial({map:maps.ground})
 finishMaterial(road,'road',maps)
 const railing=finishMaterial(new T.MeshPhongMaterial({vertexColors:true}),'structure',maps)
 const a=new T.Mesh(new T.PlaneGeometry(),road),b=a.clone()
 const c=new T.Mesh(new T.BoxGeometry(),railing)
 scene.add(a,b,c)
 const view={scene,hands,initialQuality:1,maps}
 surfaces(view)
 assert.equal(a.material,road)
 view.initialQuality=2;surfaces(view)
 assert.equal(a.material,b.material)
 assert.ok(a.material.isMeshStandardMaterial)
 assert.equal(c.material,railing)
 const shader={...T.ShaderLib.standard,uniforms:{}}
 a.material.onBeforeCompile(shader)
 assert.equal(shader.uniforms.relief.value,maps.groundNR)
 assert.equal(shader.uniforms.rainfall,view.rainfall)
 assert.match(shader.fragmentShader,/rippleNormal/)
 assert.match(shader.fragmentShader,/pooled/)
 assert.match(shader.fragmentShader,/bwNoise/)
})
test('directional shadow follows a texel grid for all zoom levels',()=>{
 const sun=v(56,63,-48),eye=v(.23,1.62,41.66),focus=v(.22,.03,-1).normalize()
 for(let [span,px] of [[32,768],[48,1536]]){
  const cam=new T.OrthographicCamera(-span/2,span/2,span/2,-span/2,.1,160)
  let last
  for(let i=0;i<200;i++){
   aimShadow(cam,sun,eye,focus,span,px)
   const p=eye.clone().addScaledVector(focus,6).project(cam)
   assert.ok(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)
   const origin=v().project(cam)
   if(last)for(let axis of ['x','y']){
    const offset=(origin[axis]-last[axis])*px/2
    assert.ok(Math.abs(offset-Math.round(offset))<1e-6)
   }
   last=origin;eye.x+=.0141;eye.z+=.0072
  }
 }
})
