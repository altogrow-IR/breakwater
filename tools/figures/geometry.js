import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {index,rest} from './skeleton.js'

const vec=(...a)=>new T.Vector3(...a)
const pi=Math.PI
const box=new T.BoxGeometry(1,1,1),label=new T.PlaneGeometry()
const knee=(x,a,b)=>T.MathUtils.smoothstep(x,a,b)
export const fade=(a,b,t)=>t<.001?a:t>.999?b:[a,b,t]
export const blend=(a,b,y,r=.06)=>(x,h)=>fade(a,b,knee(h,y-r,y+r))
export const styles={
 // Flags are consumed by the equipment shader. Colour is linear in glTF.
 cotton:1,cordura:2,hardware:3,visor:4,iff:5,patch:6,sole:7,print:8,mask:9,signal:10
}
export class Tailor{
 constructor(lod){
  this.lod=lod;this.high=lod===2;this.mid=lod>0
  this.pos=[];this.norm=[];this.ink=[];this.surf=[];this.weights=[];this.joints=[];this.tri=[]
  this.set('Pelvis')
 }
 set(bone,style='cordura',origin=typeof bone==='string'?bone:null){
  this.bone=bone;this.style=style
  this.off=rest[origin]||[0,0,0]
  return this
 }
 add(g,c,x=0,y=0,z=0,w=1,h=1,d=1,rx=0,ry=0,rz=0){
  const [ox,oy,oz]=this.off
  const a=g.attributes.position,n=g.attributes.normal
  const v=vec(),m=vec(),q=ry?.isQuaternion?ry:new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
  const col=new T.Color(c)
  const base=this.pos.length/3
  for(let i=0;i<a.count;i++){
   v.set(a.getX(i)*w,a.getY(i)*h,a.getZ(i)*d).applyQuaternion(q)
   m.set(n.getX(i)/w,n.getY(i)/h,n.getZ(i)/d).applyQuaternion(q).normalize()
   const X=v.x+x,Y=v.y+y,Z=v.z+z
   const weight=typeof this.bone==='function'?this.bone(X,Y,Z):this.bone
   const [joint,other,alpha]=Array.isArray(weight)?weight:[weight,null,0]
   if(index[joint]==null||other&&index[other]==null||!Number.isFinite(X+Y+Z+m.x+m.z+alpha))throw Error('Invalid joint or point: '+weight)
   const p=Math.round(alpha*255)
   this.pos.push(X+ox,Y+oy,Z+oz)
   this.norm.push(...m.toArray())
   this.joints.push(p===255?0:index[joint],p?index[other]:0,0,0)
   this.weights.push(255-p,p,0,0)
   this.ink.push(col.r,col.g,col.b)
   this.surf.push(styles[this.style],0,0,0)
  }
  if(g.index)for(const k of g.index.array)this.tri.push(k+base)
  else for(let k=0;k<a.count;k++)this.tri.push(k+base)
 }
 // Spare bytes in the packed glTF surface attribute address a grid
 // of 4 by 4 patches. Inset UVs keep neighbouring ink out of lower mips.
 mark(tile,x,y,z,w,h,ry=0,rx=0,rz=0){
  if(!this.high)return
  const original=this.style
  this.style='print'
  this.add(label,0xffffff,x,y,z,w,h,1,rx,ry,rz)
  const uv=label.attributes.uv
  const first=this.surf.length-uv.count*4
  for(let i=0;i<uv.count;i++){
   this.surf[first+4*i+2]=(tile%4)*64+3+57*uv.getX(i)
   this.surf[first+4*i+3]=(3-Math.floor(tile/4))*64+3+57*uv.getY(i)
  }
  this.style=original
 }
 box(c,x,y,z,w,h,d,rx,ry,rz){
  this.add(box,c,x,y,z,w,h,d,rx,ry,rz)
 }
 pad(c,x,y,z,w,h,d,r=.009,rx,ry,rz){
  if(!this.high&&Math.min(w,h,d)<.045||!this.mid)return this.box(c,x,y,z,w,h,d,rx,ry,rz)
  this.add(new RoundedBoxGeometry(w,h,d,1,r),c,x,y,z,1,1,1,rx,ry,rz)
 }
 oval(c,x,y,z,w,h,d,rx=0,ry=0,rz=0,n=12){
  const count=this.high?n:this.mid?Math.max(6,Math.round(n*.63)):6
  this.add(new T.SphereGeometry(.5,count,Math.max(4,Math.round(count*.57))),c,x,y,z,w,h,d,rx,ry,rz)
 }
 tube(c,a,b,r,top=r,n=8){
  const start=vec(...a),end=vec(...b)
  const dir=end.clone().sub(start),len=dir.length()
  const spin=new T.Quaternion().setFromUnitVectors(vec(0,1,0),dir.normalize())
  const mid=start.lerp(end,.5)
  this.add(new T.CylinderGeometry(top,r,len,this.high?n:Math.max(5,Math.round(n*.6))),c,...mid.toArray(),1,1,1,0,spin)
 }
 cord(c,pts,r,n=5){
  const curve=new T.CatmullRomCurve3(pts.map(p=>vec(...p)))
  this.add(new T.TubeGeometry(curve,Math.max(4,pts.length*2),r,n,false),c)
 }
 // Horizontal sections run from the bottom of the garment to the top.
 // Control rings carry the ellipse radii, centre and optional tilt.
 loft(c,rows,n=16,power=1,wrinkle=0,deform){
  n=this.high?n:this.mid?Math.max(7,Math.round(n*.58)):Math.max(5,Math.round(n*.35))
  const p=[],idx=[]
  const expo=x=>Math.sign(x)*Math.pow(Math.abs(x),power)
  for(const [j,[y,w,d,x=0,z=0,tilt=0]] of rows.entries()){
   for(let k=0;k<n;k++){
    const a=k*2*pi/n,ca=Math.cos(a),sa=Math.sin(a)
    const drape=Math.sin(a*3+y*42+.25*Math.sin(y*78))+Math.cos(5*a+y*17)*.5
    const pinch=Math.cos(a*2.0-y*38)*.56+Math.sin(a*4+y*63)*.52
    const l=wrinkle*(this.high?1:.49)
    let point=[x+expo(sa)*(w+l*drape),y+ca*tilt+l*pinch,z+expo(ca)*(d+l*drape)]
    if(deform)point=deform(point,sa,ca,j)
    p.push(...point)
    if(j){
     const lo=(j-1)*n+k,hi=(j-1)*n+(k+1)%n
     idx.push(lo,hi,lo+n,hi,hi+n,lo+n)
    }
   }
  }
  const top=(rows.length-1)*n
  for(let k=1;k<n-1;k++)idx.push(0,k+1,k,top,top+k,top+k+1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(idx);g.computeVertexNormals()
  this.add(g,c)
 }
 // Weld exact duplicates including skin weights and hard normals.
 build(){
  const lookup=new Map,indices=[],position=[],normal=[],skinIndex=[],skinWeight=[],color=[],surface=[]
  for(const j of this.tri){
   const xyz=this.pos.slice(j*3,j*3+3).map(x=>Math.round(x*8192)/8192)
   const norm=this.norm.slice(j*3,j*3+3).map(x=>Math.round(x*127))
   const rgb=this.ink.slice(j*3,j*3+3)
   const bones=this.joints.slice(j*4,j*4+4)
   const weights=this.weights.slice(j*4,j*4+4)
   const flags=this.surf.slice(j*4,j*4+4)
   const key=[...xyz,...norm,...rgb,...bones,...weights,...flags].join()
   let i=lookup.get(key)
   if(i===undefined){
    i=position.length/3
    lookup.set(key,i);position.push(...xyz);normal.push(...norm,0)
    skinIndex.push(...bones);skinWeight.push(...weights)
    color.push(...rgb);surface.push(...flags)
   }
   indices.push(i)
  }
  return {position,normal,skinIndex,skinWeight,color,surface,indices}
 }
}
