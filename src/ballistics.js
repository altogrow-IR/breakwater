import * as T from 'three'
import {Batch} from './batch.js'

// Single camera-facing luminous strip per tracer. Transform both endpoints
// in the active camera, including for the night map's horizontal reflection.
// Minimum pixel coverage keeps distant fire legible through a zoom lens.
function streak(){
 const geometry=new T.PlaneGeometry()
 const material=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
  uniforms:{fogFactor:{value:0},onePixel:{value:.001}},
  vertexShader:`
   uniform float onePixel;
   varying vec2 plane;
   varying float eye;
   varying vec3 tint;
   void main(){
    mat4 tr=modelViewMatrix*instanceMatrix;
    vec3 core=(tr*vec4(0.,0.,position.y,1.)).xyz;
    vec2 projected=tr[2].xy*core.z-core.xy*tr[2].z;
    vec2 side=vec2(-projected.y,projected.x);
    float l=length(side);
    side=l<1e-6?vec2(0.,1.):side/l;
    float radius=length(tr[0].xyz);
    float minimum=max(.0001,-core.z*onePixel/projectionMatrix[1][1]);
    float spread=max(radius,minimum*1.36);
    plane=uv;
    eye=-core.z;
    core.xy+=side*spread*(position.x*2.);
    gl_Position=projectionMatrix*vec4(core,1.);
    tint=instanceColor*clamp(radius/spread,.46,1.);
   }`,
  fragmentShader:`
   uniform float fogFactor;
   varying vec2 plane;
   varying vec3 tint;
   varying float eye;
   void main(){
    float blur=abs(plane.x*2.-1.);
    float hot=1.-smoothstep(.014,.24,blur);
    float cone=.078+.22*plane.y;
    float haze=eye*fogFactor;
    float k=mix((1.-smoothstep(cone,1.,blur))*.37,1.,hot);
    float tail=smoothstep(0.,.86,plane.y)*(1.-smoothstep(.88,1.,plane.y));
    gl_FragColor=vec4(tint*(1.+hot*.56),k*tail*exp(-haze*haze));
    #include <colorspace_fragment>
   }`
 })
 return {geometry,material}
}

function cartridge(){
 const b=new Batch()
 b.cyl(0xb78945,0,0,0,.0056,.029,10)
 b.cyl(0xe3b05e,0,-.0155,0,.00598,.0024,10)
 b.cyl(0x4b3a29,0,-.0132,0,.0057,.0011,10)
 b.cyl(0xf0bd65,0,.015,0,.0055,.0031,10,0,0,.76)
 b.cyl(0x231d14,0,.0167,0,.0034,.0009,10)
 const geometry=b.finish(null,false).children[0].geometry
 const material=new T.MeshPhongMaterial({vertexColors:true,shininess:45,specular:0xd9ae62})
 return {geometry,material}
}
function instances(parent,{geometry,material},n,name){
 const m=new T.InstancedMesh(geometry,material,n)
 m.instanceMatrix.setUsage(T.DynamicDrawUsage)
 m.name=name;m.frustumCulled=false;m.count=0;m.visible=false
 parent.add(m)
 return m
}
const axis=new T.Vector3(0,0,1)
const s=new T.Vector3(),p=new T.Vector3(),mat=new T.Matrix4()
const rot=new T.Quaternion(),spin=new T.Euler(),tint=new T.Color()
function upload(mesh,n){
 mesh.visible=n>0
 mesh.count=n
 if(!n)return
 for(const attr of [mesh.instanceMatrix,mesh.instanceColor]){
  if(!attr)continue
  attr.clearUpdateRanges()
  attr.addUpdateRange(0,n*attr.itemSize)
  attr.needsUpdate=true
 }
}

export class Ballistics{
 constructor(scene,hands){
  this.mesh=instances(scene,streak(),96,'tracers')
  this.mesh.setColorAt(0,tint)
  this.mesh.instanceColor.setUsage(T.DynamicDrawUsage)
  this.mesh.renderOrder=5
  this.shell=instances(hands,cartridge(),16,'ejecta')
  this.traces=Array.from({length:96},()=>({a:new T.Vector3(),dir:new T.Vector3(),r:new T.Quaternion(),color:new T.Color()}))
  this.shells=Array.from({length:16},()=>({}))
  this.scene=scene
  this.reset()
 }
 reset(){
  upload(this.mesh,0);upload(this.shell,0)
  this.fired=this.ejected=0
 }
 trace(a,b,color,radius,length,life){
  if(this.fired>=this.traces.length)return
  const item=this.traces[this.fired]
  item.a.copy(a)
  item.dir.subVectors(b,a)
  const distance=item.dir.length()
  if(distance<.05)return
  this.fired++
  item.dir.multiplyScalar(1/distance)
  item.r.setFromUnitVectors(axis,item.dir)
  item.radius=radius;item.len=Math.min(distance*.47,length)
  item.range=distance-item.len;item.life=life;item.age=0
  item.color.set(color)
 }
 eject(gun){
  if(this.ejected>=this.shells.length||gun===6||gun===4)return
  const item=this.shells[this.ejected++]
  item.age=0;item.size=[1,.62,1.24,.63,0,1.44][gun]||1
 }
 draw(dt,drone,height){
  this.mesh.material.uniforms.fogFactor.value=this.scene.fog?.density||0
  this.mesh.material.uniforms.onePixel.value=2/Math.max(1,height)
  for(let i=0;i<this.fired;){
   const o=this.traces[i]
   // A newly spawned streak still gets one frame on a slow display.
   o.age+=o.age?dt:Math.min(dt,.32*o.life)
   const t=o.age/o.life
   if(t>=1){
    this.traces[i]=this.traces[--this.fired];this.traces[this.fired]=o
    continue
   }
   p.copy(o.a).addScaledVector(o.dir,o.len*.5+o.range*(.11+t*.89))
   mat.compose(p,o.r,s.set(o.radius,o.radius,o.len))
   this.mesh.setMatrixAt(i,mat)
   this.mesh.setColorAt(i,tint.copy(o.color).multiplyScalar(1.-t*t))
   i++
  }
  for(let i=0;i<this.ejected;){
   const o=this.shells[i],t=o.age+=dt
   if(t>.57){
    this.shells[i]=this.shells[--this.ejected];this.shells[this.ejected]=o
    continue
   }
   p.set(.11+t*1.33,-.142+t*(1.2-t*3.5),-.38+t*.162)
   rot.setFromEuler(spin.set(t*15.7,t*8.77,t*24.56))
   mat.compose(p,rot,s.set(o.size,.41+.59*o.size,o.size))
   this.shell.setMatrixAt(i++,mat)
  }
  upload(this.mesh,this.fired)
  upload(this.shell,drone?0:this.ejected)
 }
}
