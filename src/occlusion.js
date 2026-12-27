import {Sphere,Vector3} from 'three'

// Only these static structures have a closed opaque box inside their mesh.
// Inset cargo and bridge pylons to clear the lowest bevels and corrugations.
// A destroyed partition, glass, irregular rock or two separate half walls
// must never make a target disappear.
const opaque=new Set(['cargo','shed','bunker','deck','post','roof','tower','shop','upper','pier','lintel','pylon','booth'])
const bound=new Sphere(),delta=new Vector3()

// A cone extends from the camera through one solid rectangle. A bounding
// sphere is hidden only when it fits *entirely* behind the face, within all
// four planes. Distances are normalized once per frame, not once per actor.
export class Occlusion{
 constructor(objects){
  this.boxes=[]
  this.planes=[]
  for(const o of objects){
   if(!opaque.has(o.kind)||Number.isFinite(o.hp))continue
   const gap=o.kind==='pylon'?.26:o.kind==='cargo'?.112:.045
   const w=o.w*.5-gap,h=o.h*.5-gap,d=o.d*.5-gap
   if(Math.min(w,h,d)>0)this.boxes.push({x:o.x,y:o.y+o.h*.5,z:o.z,w,h,d})
  }
 }
 prepare(eye){
  this.eye=eye
  const list=this.planes
  let i=0
  const plane=(forward,u,v,axis,du,dv,d,w,h)=>{
   if(d<.12)return
   const p=list[i]??={}
   p.forward=forward;p.u=u;p.v=v;p.sign=axis<0?-1:1;p.d=d
   p.a=(du-w)/d;p.b=(du+w)/d;p.c=(dv-h)/d;p.e=(dv+h)/d
   p.na=Math.sqrt(1+p.a*p.a);p.nb=Math.sqrt(1+p.b*p.b)
   p.nc=Math.sqrt(1+p.c*p.c);p.ne=Math.sqrt(1+p.e*p.e)
   i++
  }
  for(const b of this.boxes){
   const x=b.x-eye.x,y=b.y-eye.y,z=b.z-eye.z
   plane('x','z','y',x,z,y,Math.abs(x)-b.w,b.d,b.h)
   plane('z','x','y',z,x,y,Math.abs(z)-b.d,b.w,b.h)
   plane('y','x','z',y,x,z,Math.abs(y)-b.h,b.w,b.d)
  }
  this.count=i
 }
 covered(sphere){
  delta.subVectors(sphere.center,this.eye)
  const r=sphere.radius
  for(let i=0;i<this.count;i++){
   const p=this.planes[i],depth=p.sign*delta[p.forward]
   if(depth<p.d+r)continue
   const u=delta[p.u],v=delta[p.v]
   if(u-p.a*depth<r*p.na||p.b*depth-u<r*p.nb)continue
   if(v-p.c*depth>=r*p.nc&&p.e*depth-v>=r*p.ne)return true
  }
  return false
 }
 actors(eye,rigs){
  this.prepare(eye)
  for(const {m,skin} of rigs){
   if(!m.visible||!skin)continue
   const actor=skin.body
   const sphere=actor.boundingSphere
   bound.center.copy(sphere.center).applyQuaternion(m.quaternion).add(m.position)
   bound.radius=sphere.radius
   // Only the player camera ignores layer 2. Visible shadows and wet
   // pavement use their own viewpoints, independent of this rejection.
   actor.layers.set(this.covered(bound)?2:0)
  }
 }
}
