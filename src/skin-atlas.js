import * as T from 'three'

// A loadout only changes which triangles reference a single set of skinned
// vertices. Store one copy per LOD even when all 24 kits differ. The GLB
// normal has a fourth byte of padding for GPU alignment, kept as-is.
function atlas(parts,level){
 const sources=Object.entries(parts).filter(([key])=>key.endsWith('_'+level))
 const vertices=sources.reduce((n,[,geo])=>n+geo.attributes.position.count,0)
 if(vertices>=65535)throw Error('Too many infantry vertices at LOD '+level)
 const attributes={}
 for(const [key,first] of Object.entries(sources[0][1].attributes)){
  const stride=first.data?.stride||first.itemSize
  const values=new first.array.constructor(vertices*stride)
  let start=0
  for(const [,geo] of sources){
   const attr=geo.attributes[key]
   if(attr.count*stride!==attr.array.length||attr.offset>0)throw Error('Mismatched attribute '+key)
   values.set(attr.array,start)
   start+=attr.array.length
  }
  attributes[key]=first.isInterleavedBufferAttribute?
   new T.InterleavedBufferAttribute(new T.InterleavedBuffer(values,stride),first.itemSize,0,first.normalized):
   new T.BufferAttribute(values,first.itemSize,first.normalized)
 }
 const ranges=new Map()
 let start=0
 for(let [name,geometry] of sources){
  const index=geometry.index.array
  const copy=new Uint16Array(index.length)
  for(let i=0;i<copy.length;i++)copy[i]=index[i]+start
  ranges.set(name.slice(0,-2),copy)
  start+=geometry.attributes.position.count
 }
 return {attributes,ranges}
}

export class SkinAtlas{
 constructor(parts){
  this.parts=parts
  this.lods=[]
  this.variants=new Map()
 }
 get(level,team,gun,role,mod=0){
  if(gun>2||!level)mod=0
  if(!level)role=0
  const id=((((level*2+team)*7+gun)*3+role)*4)+mod
  let variant=this.variants.get(id)
  if(variant)return variant
  const set=this.lods[level]??=atlas(this.parts,level)
  const pieces=['Body'+team,'Gun'+gun]
  if(level)pieces.push('Kit'+role)
  if(gun<3)pieces.push((mod===2?'Long':'Mag')+gun)
  if(mod===1||mod===3)pieces.push('Mod'+gun+mod)
  const length=pieces.reduce((n,name)=>n+set.ranges.get(name).length,0)
  const index=new Uint16Array(length)
  let cursor=0
  for(const name of pieces){
   const indices=set.ranges.get(name)
   index.set(indices,cursor)
   cursor+=indices.length
  }
  variant=new T.BufferGeometry()
  variant.attributes={...set.attributes}
  variant.setIndex(new T.BufferAttribute(index,1))
  variant.name='infantry/'+level+'/'+pieces.join('+')
  variant.userData={pieces,level}
  this.variants.set(id,variant)
  return variant
 }
 dispose(){
  for(const variant of this.variants.values())variant.dispose()
  this.variants.clear()
  this.lods.length=0
 }
}
