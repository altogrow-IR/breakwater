import {T,v} from './mesh.js'

// Keep the WebGL object and instance buffers alive across matches. A camera
// facing quad is generated in view space for each particle, including when
// viewed by the reflected camera in the station district.
class Layer{
 constructor(scene,map,count,add,order){
  this.capacity=count
  this.count=0
  const base=new T.PlaneGeometry()
  const geo=new T.InstancedBufferGeometry()
  geo.setIndex(base.index)
  for(let [k,attr] of Object.entries(base.attributes))geo.setAttribute(k,attr)
  for(let [key,size] of [['center',3],['extent',3],['rgba',4]]){
   const attr=new T.InstancedBufferAttribute(new Float32Array(count*size),size)
   attr.setUsage(T.DynamicDrawUsage);geo.setAttribute(key,attr)
  }
  geo.instanceCount=0
  this.geo=geo
  this.material=new T.ShaderMaterial({
   uniforms:{atlas:{value:map},fogTone:{value:scene.fog.color},fogDensity:{value:scene.fog.density}},
   vertexShader:`
    attribute vec3 center;
    attribute vec3 extent;
    attribute vec4 rgba;
    varying vec2 texUV;
    varying vec4 tint;
    varying float distanceToEye;
    void main(){
     vec4 p=modelViewMatrix*vec4(center,1.);
     float s=sin(extent.z),c=cos(extent.z);
     p.xy+=mat2(c,s,-s,c)*(position.xy*extent.xy);
     distanceToEye=max(0.,-p.z);
     gl_Position=projectionMatrix*p;
     texUV=uv;
     tint=rgba;
    }`,
   fragmentShader:`
    uniform sampler2D atlas;
    uniform vec3 fogTone;
    uniform float fogDensity;
    varying vec2 texUV;
    varying vec4 tint;
    varying float distanceToEye;
    void main(){
     vec4 p=texture2D(atlas,texUV)*tint;
     if(p.a<.002)discard;
     float f=distanceToEye*fogDensity;
     p.rgb=mix(p.rgb,fogTone,1.-exp(-f*f));
     gl_FragColor=p;
     #include <colorspace_fragment>
    }`,
   transparent:true,depthWrite:false,
   blending:add?T.AdditiveBlending:T.NormalBlending
  })
  const mesh=this.mesh=new T.Mesh(geo,this.material)
  mesh.frustumCulled=false;mesh.renderOrder=order
  scene.add(mesh)
 }
 add(p){
  if(!p.visible||this.count>=this.capacity)return
  const k=this.count++,m=p.material,c=m.color
  const {center,extent,rgba}=this.geo.attributes
  center.setXYZ(k,p.position.x,p.position.y,p.position.z)
  extent.setXYZ(k,p.scale.x,p.scale.y,m.rotation)
  rgba.setXYZW(k,c.r,c.g,c.b,m.opacity)
 }
 flush(fog){
  this.geo.instanceCount=this.count
  this.mesh.visible=this.count>0
  this.material.uniforms.fogDensity.value=fog
  if(this.count)for(let key of ['center','rgba','extent']){
   const attr=this.geo.attributes[key]
   attr.clearUpdateRanges();attr.addUpdateRange(0,this.count*attr.itemSize)
   attr.needsUpdate=true
  }
  this.count=0
 }
}
const colorBook=new Map()
function color(name){
 if(!colorBook.has(name))colorBook.set(name,new T.Color(name))
 return colorBook.get(name)
}
export class Particles{
 constructor(view){
  this.scene=view.scene
  this.smoke=new Layer(view.scene,view.smoke,512,false,3)
  this.light=new Layer(view.scene,view.glow,768,true,4)
  this.lamps=new Layer(view.scene,view.glow,112,true,1)
  this.objects=[]
  this.pool=[]
 }
 acquire(tint,size,add){
  const s=this.pool.pop()||{position:v(),scale:v(),material:{},visible:true}
  const m=s.material
  s.layer=add?this.light:this.smoke
  s.scale.setScalar(size)
  s.visible=true
  m.rotation=0;m.opacity=1;m.color=color(tint)
  return s
 }
 lamp(x,y,z,tint,size,opacity){
  const s=this.acquire(tint,size,true)
  s.position.set(x,y,z);s.material.opacity=opacity;s.layer=this.lamps
  this.objects.push(s)
 }
 release(p){
  if(this.pool.length<800)this.pool.push(p)
 }
 draw(ambient,list){
  for(let p of this.objects)p.layer.add(p)
  for(let p of ambient)p.s.layer.add(p.s)
  for(let p of list)p.m.layer.add(p.m)
  this.smoke.flush(this.scene.fog.density)
  this.light.flush(this.scene.fog.density*.61)
  this.lamps.flush(0)
 }
}
