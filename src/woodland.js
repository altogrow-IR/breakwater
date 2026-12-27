import {T,v} from './mesh.js'
import {rng} from './level.js'

const tau=Math.PI*2
const up=v(0,1,0),A=v(),B=v(),C=v(),D=v(),color=new T.Color()

// Each strip is indexed, with a bend weight and a normal independent of
// card orientation to keep bundles of needles from turning black edge-on.
class Crown{
 constructor(){this.pos=[];this.norm=[];this.uv=[];this.rgb=[];this.index=[];this.flex=[]}
 point(p,n,u,t,c,k,drag){
  this.pos.push(p.x,p.y,p.z)
  this.norm.push(n.x,n.y,n.z)
  this.uv.push(u,t)
  color.set(c)
  this.rgb.push(color.r*k,color.g*k,color.b*k)
  this.flex.push(drag)
 }
 quad(a,b,c,d,n,shade,k=1,bend=1,base=0,tip=1,wind0=.3,wind1=1){
  const i=this.flex.length
  this.point(a,n,0,base,shade,k*.84,bend*wind0)
  this.point(b,n,1,base,shade,k*.84,bend*wind0)
  this.point(c,n,0,tip,shade,k,bend*wind1)
  this.point(d,n,1,tip,shade,k,bend*wind1)
  this.index.push(i,i+1,i+2,i+2,i+1,i+3)
 }
 get geometry(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(this.norm,3))
  g.setAttribute('color',new T.Float32BufferAttribute(this.rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2))
  g.setAttribute('drag',new T.Float32BufferAttribute(this.flex,1))
  g.setIndex(this.index);g.computeBoundingSphere()
  return g
 }
}
// Dimensions are normalized by height. Each supporting stem carries a
// second fan at a different angle, so a crown has depth from overhead too.
export function fir(seed=0,far=false){
 const tree=new Crown(),r=rng(7721+seed*1946)
 const n=far?2:10,width=.263+r()*.077
 if(far){
  for(let j=0;j<n;j++){
   const a=j*tau/4,c=Math.cos(a),s=Math.sin(a)
   tree.quad(A.set(-width*c,0,width*s),B.set(width*c,0,-width*s),
    C.set(-width*c,1,width*s),D.set(width*c,1,-width*s),up,0xd6e1e1,.91,1,0,1,0,1)
  }
  return tree.geometry
 }
 for(let row=0;row<n;row++){
  const f=row/n,y=.213+f*.802,rad=width*(1-.93*f)
  const count=8-Math.floor(f*3)
  const spin=r()*tau
  for(let j=0;j<count;j++){
   const a=spin+(j+r()*.21)*tau/count,c=Math.cos(a),s=Math.sin(a)
   const length=rad*(.733+.36*r())
   const spill=(.81-f)*(.044+.089*r())-.016*f
   const Y=y+.052*r(),twist=(r()-.5)*.076
   const side=length*.576+.007
   const nrm=v(c*.682,.754,s*.682).normalize()
   const tint=[0xeceff2,0xc3d1d3,0xe2ecf1,0xcddad7][Math.floor(r()*4)]
   const strength=.84+.411*f+.211*r()
   for(let k=0;k<2;k++){
    const t=k/2,u=(k+1)/2
    const edge=(pt,l,sgn)=>{
     const wd=side*(.76+.28*Math.sin(l*4))*sgn
     return pt.set(c*l*length+s*wd,Y-l*spill-.03*Math.sin(l*3)+sgn*twist*l,s*l*length-c*wd)
    }
    tree.quad(edge(A,t,-1),edge(B,t,1),edge(C,u,-1),edge(D,u,1),
     nrm,tint,strength,1,t,u,.041+t*.705,.041+u*.705)
   }
   const end=Y-spill
   tree.quad(A.set(c*.003,Y-.047,s*.003),B.set(c*.004,Y+.058,s*.004),
    C.set(c*length,end-.039,s*length),D.set(c*length,end+.048,s*length),nrm,tint,strength,1,0,1,.04,.9)
  }
 }
 return tree.geometry
}

export function evergreen(seed,far=false){
 const r=rng(75121+seed),tree=new Crown()
 const tint=seed%3===0?0xb8d3a1:seed%3===1?0xb4bd85:0xa7b492
 if(far){
  for(let k=0;k<2;k++){
   const yaw=k*Math.PI*.5,c=Math.cos(yaw)*.529,s=Math.sin(yaw)*.529
   tree.quad(A.set(-c,0,s),B.set(c,0,-s),C.set(-c,1,s),D.set(c,1,-s),
    up,tint,.971,.88,0,1,0,1)
  }
  return tree.geometry
 }
 // Branching clusters, including planar caps viewed by aircraft.
 for(let i=0;i<15;i++){
  const a=i*2.399963+seed,rad=.07+.284*Math.sqrt(1-i/15)
  const x=rad*Math.cos(a),z=rad*Math.sin(a)
  const w=.181+r()*.138,h=.269+r()*.208
  const y=.203+i*.026+r()*.098
  const n=v(Math.cos(a),.69+i*.1,Math.sin(a)).normalize()
  const k=.52+.031*i+r()*.206
  for(let j=0;j<2;j++){
   const tilt=a+Math.PI*.5*j
   const dx=Math.cos(tilt)*w,dz=Math.sin(tilt)*w
   tree.quad(A.set(x-dx,y,z-dz),B.set(x+dx,y,z+dz),C.set(x-dx*.89,y+h,z-dz*.89),D.set(x+dx*.89,y+h,z+dz*.89),n,tint,k,1,.394,.994,.48,1)
  }
  tree.quad(A.set(x-w,y+h*.21,z-w),B.set(x+w,y+h*.695,z-w),C.set(x-w,y+h*.715,z+w),D.set(x+w,y+h*.556,z+w),n,tint,k,1,.26,.963,.51,.81)
 }
 return tree.geometry
}
export function grass(seed=0){
 const r=rng(6183+seed)
 const tufts=new Crown()
 for(let j=0;j<29;j++){
  const a=r()*tau,L=.285+r()*.55,radius=.35*r()
  const direction=v(Math.cos(a),0,Math.sin(a))
  const base=direction.clone().multiplyScalar(radius)
  const tip=direction.clone().multiplyScalar(.198+r()*.37).add(base)
  const width=.013+r()*.035
  const edge=v(direction.z,0,-direction.x).multiplyScalar(width)
  const center=base.clone().lerp(tip,.44)
  center.y=.637*L
  tip.y=L
  const tone=[0x878246,0x796a3f,0x606b36,0xaa9b66,0x939552][j%5]
  const n=v(direction.x,.68,direction.z).normalize()
  const i=tufts.flex.length
  tufts.point(A.copy(base).sub(edge),n,0,0,tone,.36,0)
  tufts.point(B.copy(base).add(edge),n,1,0,tone,.36,0)
  tufts.point(C.copy(center).addScaledVector(edge,-.73),n,0,.57,tone,.83,.34)
  tufts.point(D.copy(center).addScaledVector(edge,.73),n,1,.57,tone,.83,.34)
  tufts.point(tip,n,.46,1,tone,1.18,1)
  tufts.index.push(i,i+1,i+2,i+2,i+1,i+3,i+2,i+3,i+4)
 }
 return tufts.geometry
}
export function leaves(view,map,snow,wind){
 const mat=new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:map?.39:0,side:T.DoubleSide})
 mat.onBeforeCompile=shader=>{
  shader.uniforms.gust=wind
  shader.vertexShader='uniform vec2 gust;attribute float drag;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vec3 anchor=instanceMatrix[3].xyz;
   vec2 wave=anchor.xz*.18+position.xz*1.16;
   float phase=wave.x+wave.y*.59;
   float sway=sin(phase+gust.x*1.56)+.54*sin(phase*2.41+gust.x*2.);
   float flutter=sin(13.*position.z+gust.x*5.363+phase)*.38;
   float force=drag*(.011+gust.y*.027);
   transformed.x+=force*(sway+flutter);
   transformed.z+=force*(.173*sway+.27*flutter);
   transformed.y+=force*flutter*.53;
  `)
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   float veil=1.-max(0.,abs(dot(normal,normalize(vViewPosition))));
   outgoingLight+=diffuseColor.rgb*vec3(.12,.163,.141)*(.71+veil);
   ${snow?'outgoingLight+=smoothstep(.091,.64,diffuseColor.g)*vec3(.23,.29,.32);':''}

   #include <opaque_fragment>
  `)
 }
 mat.customProgramCacheKey=()=> 'foliage-gust'+snow
 return mat
}

function stem(b,pine){
 const bark=0x483c2e
 b.rod(bark,[0,-.104,0],[0,.906,0],pine?.015:.034,7,true,.005)
 if(!pine)for(let i=0;i<9;i++){
  const a=2.39996*i,r=.293-.008*i
  b.rod(i%3?0x493a29:0x4c4234,[0,.16+.052*i,0],[Math.cos(a)*r,.36+.039*i,Math.sin(a)*r],.014,5,false,.004)
 }
}
export function grove(site,spots,snow,lite,wind){
 const {view}=site
 const near=snow?view.maps.needles:view.maps.canopy
 const far=snow?view.maps.trees:view.maps.canopy
 const materials=[leaves(view,near,snow,wind),leaves(view,far,snow,wind)]
 const variety=snow?3:4
 const forms=materials.map((material,k)=>Array.from({length:variety},(_,i)=>({
  geometry:(snow?fir:evergreen)(i,k>0),material
 })))
 // Identical bounds for both levels give exactly one crown at the cutoff.
 for(const group of forms)for(const form of group)form.geometry.boundingSphere=new T.Sphere(v(0,.5,0),.925)
 const limit=snow?40:75
 for(let i=0;i<spots.length;i++){
  const [x,y,z,h,a,w=h]=spots[i]
  const id=i%variety
  site.place('canopy'+id,forms[0][id],x,y,z,a,limit,null,w,h,w)
  site.place('treeline'+id,forms[1][id],x,y,z,a,255,null,w,h,w,0,0,limit)
  site.place('bark',b=>stem(b,snow),x,y,z,a,limit+8,null,w,h,w)
 }
}

export function snowForest(site,height,lite,wind){
 const r=rng(897),spots=[]
 for(let i=0;i<(lite?274:602);i++){
  const angle=r()*tau,rad=.813+r()*.736
  let x=Math.cos(angle)*rad*84,z=Math.sin(angle)*rad*96
  const edge=Math.max(Math.abs(x)-51,Math.abs(z)-65)
  if(edge<0||edge>65)continue
  const h=3.86+r()**1.23*10.2
  spots.push([x,height(x,z)-.121,z,h,r()*tau,h*(.778+r()*.452)])
 }
 for(let s of [-1,1])for(let i=0;i<(lite?10:19);i++){
  const z=r()*122-61,x=(50.71+r()*7.42)*s
  const h=4.74+r()*6.48
  spots.push([x,height(x,z)-.036,z,h,r()*tau,h*.871])
 }
 grove(site,spots,true,lite,wind)
}

export function roadside(site,g,lite,wind){
 if(lite||g.coast)return
 const r=rng(8472)
 const material=leaves(site.view,null,g.snow,wind)
 const grassSets=Array.from({length:3},(_,i)=>({material,geometry:grass(i)}))
 for(const o of g.objects){
  if(!['shed','cargo','pier','rock','tower','bunker','column'].includes(o.kind)||o.y)continue
  for(let i=0;i<(o.kind==='rock'?6:g.night?3:2);i++){
   const width=.164+r()*.286
   const h=(g.snow?.41:.23)+.151*r()
   const side=r()>.5?1:-1
   const x=o.x+side*(o.w*.5+.17),z=o.z+(r()-.5)*o.d
   site.place('rushes'+i%3,grassSets[i%3],x,g.snow?.047:.008,z,r()*tau,17,null,width,h,width)
  }
 }
}
