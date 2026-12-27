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
export async function textures(winter=false,coast=false,loaded){
 const list=winter?['snow_04','concrete_wall_004','peaks','green_metal_rust','snow_02','rough_concrete','rock_face_03']:['asphalt_02','concrete_wall_004',coast?'strait':'sky','green_metal_rust','worn_corrugated_iron','rough_concrete','concrete_debris'],loader=new T.TextureLoader()
 if(coast)list.push('rock_face_03','canopy')
 if(winter)list.push('forest/needles','forest/crown')
 let complete=0
 const [ground,wall,sky,steel,ribs,rough,debris,cliff,canopy]=await Promise.all(list.map(async n=>{
  const url=n+(['peaks','strait','canopy'].includes(n)||n.startsWith('forest/')?'.png':'.jpg'),t=await loader.loadAsync(window.assets?.[url]||url)
  loaded?.(.26+.41*(++complete/list.length))
  t.colorSpace=T.SRGBColorSpace;t.anisotropy=2
  if(!n.startsWith('forest/')&&n!=='canopy')t.wrapS=t.wrapT=T.RepeatWrapping
  return t
 }))
 ground.repeat.set(16,20)
 wall.repeat.set(1,1)
 return {ground,wall,sky,steel,ribs,rough,debris,snowRoad:ground,rock:coast?cliff:debris,canopy:coast?canopy:wall,snow:ribs,
  ...(winter?{needles:cliff,trees:canopy}:{})}
}
