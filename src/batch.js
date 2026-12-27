import * as T from 'three'
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export const plain=new T.MeshLambertMaterial({vertexColors:true})
export const unlit=new T.MeshBasicMaterial({vertexColors:true})
const cache=new Map()
const cube=new T.BoxGeometry(1,1,1),sphere=new T.SphereGeometry(.5,12,8)
const quat=new T.Quaternion(),euler=new T.Euler(),local=new T.Vector3()
const up=new T.Vector3(0,1,0),dir=new T.Vector3(),rotate=new T.Matrix3()
const matrix=new T.Matrix4(),color=new T.Color()

// Keep primitives indexed. Record only their transforms, then reserve one
// contiguous allocation per attribute and write each vertex exactly once.
// Vertex order remains stable for the destructible cover ranges.
function combine({entries,vertices,count}){
 const pos=new Float32Array(vertices*3),normal=new Int16Array(vertices*3)
 const uv=new Float32Array(vertices*2),tints=new Uint16Array(vertices*3)
 const index=vertices<65535?new Uint16Array(count):new Uint32Array(count)
 let base=0,offset=0
 for(const obj of entries){
  const {geo,x,y,z,w,h,d,rx,ry,rz,rod,c}=obj
  const {position:xyz,normal:n,uv:st,color:ink}=geo.attributes
  if(rod)quat.setFromUnitVectors(up,dir.set(rx,ry,rz))
  else quat.setFromEuler(euler.set(rx,ry,rz,'YXZ'))
  matrix.makeRotationFromQuaternion(quat)
  rotate.setFromMatrix4(matrix)
  const a=rotate.elements
  const u=1/w,v=1/h,t=1/d
  if(c!=null)color.set(c)
  for(let i=0;i<xyz.count;i++){
   const k=(i+base)*3
   const X=xyz.getX(i)*w,Y=xyz.getY(i)*h,Z=xyz.getZ(i)*d
   const height=a[1]*X+a[4]*Y+a[7]*Z
   pos[k]=x+a[0]*X+a[3]*Y+a[6]*Z
   pos[k+1]=y+height
   pos[k+2]=z+a[2]*X+a[5]*Y+a[8]*Z
   if(st){
    uv[2*(i+base)]=st.getX(i);uv[2*(i+base)+1]=st.getY(i)
   }
   local.set(n.getX(i)*u,n.getY(i)*v,n.getZ(i)*t).applyMatrix3(rotate).normalize()
   normal[k]=Math.round(local.x*32767)
   normal[k+1]=Math.round(local.y*32767)
   normal[k+2]=Math.round(local.z*32767)
   if(c==null){
    tints[k]=Math.round(Math.min(1,ink.getX(i))*65535)
    tints[k+1]=Math.round(Math.min(1,ink.getY(i))*65535)
    tints[k+2]=Math.round(Math.min(1,ink.getZ(i))*65535)
   }else{
    const ratio=rod?xyz.getY(i):height/h
    const gain=(.85+.15*Math.min(1,Math.max(-1,2*ratio)))*65535
    tints[k]=Math.round(Math.min(65535,color.r*gain))
    tints[k+1]=Math.round(Math.min(65535,color.g*gain))
    tints[k+2]=Math.round(Math.min(65535,color.b*gain))
   }
  }
  if(geo.index){
   const ids=geo.index.array
   for(let j=0;j<ids.length;j++)index[offset++]=base+ids[j]
  }else for(let j=0;j<xyz.count;j++)index[offset++]=base+j
  base+=xyz.count
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.BufferAttribute(pos,3))
 g.setAttribute('color',new T.BufferAttribute(tints,3,true))
 g.setAttribute('normal',new T.BufferAttribute(normal,3,true))
 g.setAttribute('uv',new T.BufferAttribute(uv,2))
 g.setIndex(new T.BufferAttribute(index,1))
 return g
}

function cylinder(n,top){
 const key=n+':'+top
 if(!cache.has(key))cache.set(key,new T.CylinderGeometry(top,1,1,n))
 return cache.get(key)
}
export class Batch{
 constructor(){this.groups=new Map();this.mat=plain}
 count(){return this.groups.get(this.mat)?.vertices||0}
 add(geo,c,x,y,z,w,h,d,rx=0,ry=0,rz=0,mat=this.mat,rod=false){
  if(!Number.isFinite(x+y+z+w+h+d+rx+ry+rz)||!w||!h||!d)throw Error('Invalid model transform '+[x,y,z,w,h,d,rx,ry,rz])
  let group=this.groups.get(mat)
  if(!group){
   group={entries:[],vertices:0,count:0}
   this.groups.set(mat,group)
  }
  group.entries.push({geo,c:c?.isColor?c.clone():c,x,y,z,w,h,d,rx,ry,rz,rod})
  group.vertices+=geo.attributes.position.count
  group.count+=geo.index?.count||geo.attributes.position.count
 }
 box(...args){this.add(cube,...args)}
 round(c,x,y,z,w,h,d,r,...args){
  const key=[w,h,d,r].join(':')
  if(!cache.has(key))cache.set(key,mergeVertices(new RoundedBoxGeometry(w,h,d,1,r),1e-6))
  this.add(cache.get(key),c,x,y,z,1,1,1,...args)
 }
 ball(...args){this.add(sphere,...args)}
 cyl(c,x,y,z,r,h,n=12,rx=0,rz=0,top=1,mat){
  this.add(cylinder(n,top),c,x,y,z,r,h,r,rx,0,rz,mat)
 }
 rod(c,a,b,r,n=6){
  dir.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const len=dir.length()
  if(len<.000001)return
  dir.multiplyScalar(1/len)
  this.add(cylinder(n,1),c,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,
   r,len,r,dir.x,dir.y,dir.z,this.mat,true)
 }
 finish(parent,shadow=true){
  const group=new T.Group()
  for(const [m,entries] of this.groups){
   const mesh=new T.Mesh(combine(entries),m)
   mesh.castShadow=mesh.receiveShadow=shadow
   group.add(mesh)
  }
  this.groups.clear()
  parent?.add(group)
  return group
 }
}
