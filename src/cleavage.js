import {v,T} from './mesh.js'
import {rng,clamp} from './level.js'

const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z
const unitX=v(1,0,0),unitY=v(0,1,0)
const delta=v(),N=v()
const p=(x,y,z)=>v(x,y,z)

// Clip a convex cell by n·x <= distance. Intersections around the missing
// face are sorted in the plane, with an outward winding. This also handles
// cuts through a face whose vertices lie on either side by round-off.
export function clipCell(cell,n,d){
 let above=false,below=false
 for(const face of cell)for(const pt of face){
  if(dot(n,pt)>d)above=true
  else below=true
 }
 if(!above)return cell
 if(!below)return []
 const next=[],rim=[]
 for(const face of cell){
  const loop=[]
  let a=face.at(-1),left=dot(n,a)-d
  for(const b of face){
   const right=dot(n,b)-d
   if((left>0)!==(right>0)){
    const k=left/(left-right),h=a.clone().lerp(b,k)
    if(!rim.some(point=>point.distanceToSquared(h)<1e-12))rim.push(h)
    loop.push(h)
   }
   if(right<=0)loop.push(b)
   a=b;left=right
  }
  if(loop.length>2)next.push(loop)
 }
 if(rim.length>2){
  const center=rim.reduce((sum,pt)=>sum.add(pt),v()).divideScalar(rim.length)
  const axis=v().crossVectors(n,Math.abs(n.y)>.85?unitX:unitY).normalize()
  const up=v().crossVectors(n,axis).normalize()
  function angle(p){delta.subVectors(p,center);return Math.atan2(dot(delta,up),dot(delta,axis))}
  rim.sort((a,b)=>angle(a)-angle(b));next.push(rim)
 }
 return next
}
function envelope(r){
 const a=p(-1,-.22,-1),b=p(1,-.22,-1),c=p(1,-.22,1),d=p(-1,-.22,1)
 const A=p(-1,1,-1),B=p(1,1,-1),C=p(1,1,1),D=p(-1,1,1)
 let cell=[[a,b,c,d],[A,D,C,B],[a,A,B,b],[b,B,C,c],[c,C,D,d],[d,D,A,a]]
 // Just enough taper at the shoulder. The vertical sides and lower reaches
 // are protected to preserve the actual width of walkable routes.
 for(const x of [-1,1])for(const z of [-1,1]){
  const amount=.178+r()*.24
  cell=clipCell(cell,p(x,.15+r()*.29,z),2.11-amount*.479)
 }
 for(let i=0;i<8;i++){
  const x=Math.cos(Math.PI*i/4),z=Math.sin(Math.PI*i/4),m=.33+r()*.27
  const h=i%2?1.293:1
  cell=clipCell(cell,p(m*x,1,m*z),.838+h*m+r()*.107)
 }
 return cell
}
function centerOf(cell){
 const sum=v(),unique=new Set(cell.flat())
 for(const c of unique)sum.add(c)
 return sum.divideScalar(unique.size)
}
function fracture(origin,r,lite){
 // Skew the major fracture planes independently, then chamfer corners.
 const sites=[]
 const nx=origin.w>origin.d*1.56?4:origin.w>=origin.d?3:2
 const nz=origin.d>origin.w*1.56?4:origin.d>=origin.w?3:2
 const kx=origin.w*.5/origin.h,kz=origin.d*.5/origin.h
 for(let j=0;j<(lite?1:2);j++)for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){
  const jitter=()=>.075+.85*r()
  sites.push(v((i+jitter())*2/nx-1,lite?jitter():(j+jitter())*.5,(k+jitter())*2/nz-1))
 }
 const outline=envelope(r)
 const rock=[]
 for(const A of sites){
  let cell=outline
  for(const B of sites){
   if(A===B)continue
   const n=v().subVectors(B,A);n.x*=kx*kx;n.z*=kz*kz
   const m=A.clone().lerp(B,.5)
   cell=clipCell(cell,n,dot(n,m)-n.length()*.0025)
   if(!cell.length)break
  }
  if(!cell.length)continue
  const center=centerOf(cell)
  // Clip the sharpest projecting vertices at oblique angles. Leave
  // discrete escarpments and cast real shadows between adjacent stones.
  const count=lite?3:8+Math.floor(r()*5)
  for(let j=0;j<count;j++){
   const angle=r()*Math.PI*2
   const n=p(Math.cos(angle),r()*2.12-.84,Math.sin(angle)).normalize()
   let furthest=-Infinity
   for(const face of cell)for(const q of face)furthest=Math.max(furthest,dot(q,n))
   const next=clipCell(cell,n,furthest-(furthest-dot(center,n))*(.072+r()*.173))
   if(next.length>3)cell=next
  }
  rock.push({cell,center,seed:r()})
 }
 return rock
}
function lines(c,k){
 return Math.sin(c.z*7.26+c.y*5.4+k)*.027+Math.sin(c.x*8.807-c.y*14.5+k*2.1)*.019
}
export function granite(o,lite=false){
 const r=rng(o.id*7891+307),key=r()*24
 const chunks=fracture(o,r,lite)
 const xyz=[],normal=[],ink=[],idx=[]
 const bump=r()*.032+.018
 for(const {cell,center,seed} of chunks){
  const strength=.48+seed*.43
  const shade=.86+seed*.25
  function relief(q){
   const frac=q.clone().lerp(center,.012+.009*seed)
   const wobble=lines(q,key)
   const x=clamp(frac.x*(1+wobble)+.043*Math.sin(key+q.z*8.24+q.y*2.7),-1,1)
   const height=frac.y*(1+Math.sin(q.z*3.42+key)*bump+.033*Math.sin(q.x*11.21-q.z*8.23))
   const y=clamp(height+wobble*.453,-.26,1)
   const z=clamp(frac.z*(1-wobble)+.039*Math.sin(key+q.y*5.6+q.x*6.3),-1,1)
   return v(o.x+o.w*.5*x,o.y+o.h*y,o.z+o.d*.5*z)
  }
  const tone=v()
  for(const edges of cell){
   if(edges.length<3)continue
   const face=edges.map(relief)
   const mid=face.reduce((c,p)=>c.add(p),v()).divideScalar(face.length)
   const outward=v().subVectors(mid,relief(center)).normalize()
   // The central vertex varies with the face so cut sides are not planar.
   mid.addScaledVector(outward,(r()-.239)*.051*o.h)
   mid.x=clamp(mid.x,o.left,o.right)
   mid.y=clamp(mid.y,o.y-.31*o.h,o.top)
   mid.z=clamp(mid.z,o.near,o.far)
   const strength1=.73+.21*r()
   for(let i=0;i<face.length;i++){
    const b=face[i],c=face[(i+1)%face.length]
    N.crossVectors(delta.subVectors(b,mid),tone.subVectors(c,mid))
    if(N.lengthSq()<1e-14)continue
    N.normalize()
    const off=xyz.length/3
    for(const point of [mid,b,c]){
     xyz.push(point.x,point.y,point.z);normal.push(N.x,N.y,N.z)
     const y=clamp((point.y-o.y)/o.h)
     const fade=.56+.44*clamp(y*4.2)
     ink.push(shade*fade*(point===mid?1.045:strength1),y,strength)
    }
    idx.push(off,off+1,off+2)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('color',new T.Float32BufferAttribute(ink,3))
 g.setIndex(idx)
 return g
}
