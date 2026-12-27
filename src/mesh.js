import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
export {T}
export const v=(x,y,z)=>new T.Vector3(x,y,z)
export const plain=new T.MeshLambertMaterial({vertexColors:true})
export const unlit=new T.MeshBasicMaterial({vertexColors:true})
const cache=new Map()
const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(.5,12,8)
export class Batch{
 constructor(){this.groups=new Map;this.mat=plain}
 add(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat=this.mat){
  if(![x,y,z,w,h,d,rx,ry,rz].every(Number.isFinite))throw Error("Invalid model transform "+[x,y,z,w,h,d,rx,ry,rz])
  let g=geo.index?geo.toNonIndexed():geo.clone()
  g.scale(w,h,d)
  if(rx||ry||rz)g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ')))
  const col=new T.Color(c),a=g.attributes.position,colors=new Float32Array(a.count*3)
  for(let i=0;i<a.count;i++){
   const y0=a.getY(i),fac=.85+.15*Math.min(1,Math.max(-1,2*y0/h))
   colors[i*3]=col.r*fac;colors[i*3+1]=col.g*fac;colors[i*3+2]=col.b*fac
  }
  g.setAttribute('color',new T.BufferAttribute(colors,3));g.translate(x,y,z)
  if(!this.groups.has(mat))this.groups.set(mat,[])
  this.groups.get(mat).push(g)
  return g
 }
 box(...args){return this.add(cube,...args)}
 round(c,x,y,z,w,h,d,r,...args){
  let key=[w,h,d,r].join(':')
  if(!cache.has(key))cache.set(key,new RoundedBoxGeometry(w,h,d,1,r))
  return this.add(cache.get(key),c,x,y,z,1,1,1,...args)
 }
 ball(...args){return this.add(sphere,...args)}
 cyl(c,x,y,z,r,h,n=12,rx=0,rz=0,top=1,mat){
  let key=n+':'+top
  if(!cache.has(key))cache.set(key,new T.CylinderGeometry(top,1,1,n))
  return this.add(cache.get(key),c,x,y,z,r,h,r,rx,0,rz,mat)
 }
 rod(c,a,b,r,n=6){
  const dir=v(...b).sub(v(...a)),center=v(...a).add(v(...b)).multiplyScalar(.5)
  const g=this.cyl(c,0,0,0,r,dir.length(),n)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(v(0,1,0),dir.normalize())).translate(...center.toArray())
 }
 finish(parent,shadow=true){
  const group=new T.Group
  for(const [m,geos] of this.groups){
   const mesh=new T.Mesh(mergeGeometries(geos,false),m)
   mesh.castShadow=mesh.receiveShadow=shadow
   group.add(mesh)
  }
  this.groups.clear()
  parent?.add(group);return group
 }
}
export function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=1
 return tex
}
export function label(text,color,bg,w=512,h=128){
 return new T.MeshLambertMaterial({transparent:!bg,alphaTest:.25,map:paint(w,h,(ctx)=>{
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.floor(h*.76)+'px sans-serif'
  ctx.fillStyle=color;ctx.fillText(text,w/2,h*.54,w*.9)
 })})
}
export function surfaceList(winter,coast,night,range,quality){
 const list={
  ground:winter?'snow_04':'asphalt_02',wall:'concrete_wall_004',
  sky:winter?'peaks':coast?'strait':'sky',steel:'green_metal_rust',
  rough:'rough_concrete'
 }
 if(!winter)list.debris='concrete_debris'
 if(!winter&&!coast&&!night&&!range)list.ribs='worn_corrugated_iron'
 if(coast||winter)list.rock='rock_face_03'
 if(coast)list.canopy='canopy'
 if(winter)Object.assign(list,{snow:'snow_02',needles:'forest/needles',trees:'forest/crown'})
 const entries=[]
 for(const [name,asset] of Object.entries(list)){
  const png=['peaks','strait','canopy'].includes(asset)||asset.startsWith('forest/')
  const url=asset+(png?'.png':'.jpg')
  const extra=quality>=2&&['snow_02','rock_face_03','asphalt_02','concrete_wall_004','worn_corrugated_iron','green_metal_rust'].includes(asset)
  const twoK=extra&&['asphalt_02','snow_02','rock_face_03'].includes(asset)
  entries.push({name,url:twoK?'surfaces/'+asset+'_ao.jpg':url,fallback:twoK?url:null,repeat:!png||name==='sky'})
  if(extra)entries.push({name:name+'NR',url:'surfaces/'+asset+'_nr.jpg',linear:true,repeat:true})
 }
 return entries
}
export async function textures(winter=false,coast=false,loaded,quality=1,night=false,range=false){
 const list=surfaceList(winter,coast,night,range,quality)
 const loader=new T.TextureLoader(),maps={}
 const load=url=>loader.loadAsync(window.assets?.[url]||url)
 let complete=0
 await Promise.all(list.map(async ({name,url,fallback,linear,repeat})=>{
  let t
  try{t=await load(url)}
  catch(error){
   if(fallback)t=await load(fallback)
   else if(!linear)throw error
   else console.warn('Surface detail unavailable.',name)
  }
  loaded?.(.26+.41*(++complete/list.length))
  if(!t)return
  t.name=name
  t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace
  t.anisotropy=repeat&&quality>=2?quality===3?8:4:2
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  maps[name]=t
 }))
 maps.ground.repeat.set(16,20)
 if(winter)maps.snowRoad=maps.ground
 return maps
}
