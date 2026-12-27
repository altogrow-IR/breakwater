import {T,v} from './mesh.js'

const center=v(),side=v(),up=v(),zaxis=v(),snap=v(),look=v()
// Position the shadow in a sun-oriented frame and advance in integer
// texels. Sub-texel camera movement otherwise makes the penumbra shimmer.
export function aimShadow(cam,sun,eye,focus,span,pixels){
 zaxis.copy(sun).normalize()
 side.crossVectors(cam.up,zaxis).normalize()
 up.crossVectors(zaxis,side)
 center.copy(eye).addScaledVector(focus,span*.177)
 center.y=Math.min(12,Math.max(1,center.y))
 const step=span/pixels
 const round=n=>Math.round(n/step)*step
 snap.copy(side).multiplyScalar(round(side.dot(center)))
 snap.addScaledVector(up,round(up.dot(center)))
 snap.addScaledVector(zaxis,zaxis.dot(center))
 cam.position.copy(snap).addScaledVector(zaxis,82)
 cam.lookAt(snap)
 cam.updateMatrixWorld()
}

// A second, small depth map for moving silhouettes. The stationary sun
// shadow only needs to be re-baked when cover is blown away. Soldiers reuse
// their animated skeleton and the indexed patrol mesh at its cheapest LOD.
export class MovingShadow{
 constructor(view,uniforms){
  this.view=view
  const ultra=view.initialQuality===3
  const span=this.span=ultra?48:32
  const pixels=this.pixels=ultra?1536:768
  this.cam=new T.OrthographicCamera(-span*.5,span*.5,span*.5,-span*.5,.1,160)
  const depth=new T.DepthTexture(pixels,pixels,T.UnsignedIntType)
  depth.compareFunction=T.LessEqualCompare
  depth.minFilter=depth.magFilter=T.LinearFilter
  this.target=new T.WebGLRenderTarget(pixels,pixels,{depthTexture:depth,depthBuffer:true,stencilBuffer:false})
  const depthOnly=this.material=new T.MeshDepthMaterial({colorWrite:false,side:T.FrontSide,depthTest:true})
  this.scene=new T.Scene()
  this.matrix=new T.Matrix4()
  this.params=new T.Vector2(1/pixels,0)
  Object.assign(uniforms,{motionDepth:{value:depth},shadowProjection:{value:this.matrix},motionInfo:{value:this.params}})
  this.proxies=[]
  const layers=new Map()
  const layer=(key,make)=>{
   if(layers.has(key))return layers.get(key)
   const proxy=make()
   proxy.matrixAutoUpdate=false;proxy.matrixWorldAutoUpdate=false
   this.scene.add(proxy)
   layers.set(key,proxy)
   return proxy
  }
  if(view.platoon){
   for(const {skin,m} of view.troops){
    const body=layer(m,()=>{
     const o=new T.SkinnedMesh(skin.body.geometry,depthOnly)
     o.bind(skin.skeleton,new T.Matrix4())
     o.boundingSphere=new T.Sphere(v(0,1,0),1.65)
     return o
    })
    this.proxies.push(()=>{
     body.visible=m.visible
     if(!m.visible)return
     center.set(0,.98,0).applyQuaternion(m.quaternion).add(m.position).applyMatrix4(this.matrix)
     const margin=3.4/this.span
     if(Math.max(Math.abs(center.x),Math.abs(center.y))>1+margin){body.visible=false;return}
     m.updateMatrixWorld(true)
     body.geometry=skin.silhouette
     body.matrixWorld.copy(m.matrixWorld)
     body.bindMatrixInverse.copy(m.matrixWorld).invert()
    })
   }
  }
  // Use the live transform even for the independent gun cradle, wheels
  // and rotor. Spare submeshes that are purely transparent or luminous.
  for(const root of [...view.vehicles.map(o=>o.car),view.heli].filter(Boolean)){
   const meshes=[]
   root.traverse(o=>{
    if(!o.isMesh||o.material.transparent||o.material.isMeshBasicMaterial)return
    const proxy=layer(o,()=>{
     if(o.isInstancedMesh){
      const copy=new T.InstancedMesh(o.geometry,depthOnly,o.count)
      copy.instanceMatrix=o.instanceMatrix
      return copy
     }
     return new T.Mesh(o.geometry,depthOnly)
    })
    meshes.push([o,proxy])
   })
   this.proxies.push(()=>{
    if(root.visible)root.updateMatrixWorld(true)
    for(let [o,proxy] of meshes){
     proxy.visible=o.visible&&root.visible
     if(proxy.visible)proxy.matrixWorld.copy(o.matrixWorld)
    }
   })
  }
 }
 draw(){
  const {view,cam,scene,target}=this
  const r=view.renderer,camera=view.camera
  const quality=view.cfg.quality
  this.params.y=quality>1?(view.night?.231:.497-.298*(view.rainfall?.value.y||0))*(1.-view.mist.amount):0
  if(!this.params.y)return
  camera.getWorldDirection(look)
  aimShadow(cam,view.sun.position,camera.position,look,this.span,this.pixels)
  this.matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)
  for(const sync of this.proxies)sync()
  const old=r.getRenderTarget(),oldShadow=r.shadowMap.needsUpdate
  // A pass with no lighting must not consume a pending static map update.
  r.shadowMap.needsUpdate=false
  r.setRenderTarget(target);r.clearDepth()
  r.render(scene,cam)
  r.setRenderTarget(old)
  r.shadowMap.needsUpdate=oldShadow
 }
 dispose(){
  this.target.dispose()
  this.material.dispose()
  for(let o of this.scene.children)if(o.isInstancedMesh)o.dispose()
 }
}

export const shadowCode=`
 uniform highp sampler2DShadow motionDepth;
 uniform mat4 shadowProjection;
 uniform vec2 motionInfo;
 float movingOcclusion(vec3 world,float eyeDepth){
  vec3 p=(shadowProjection*vec4(world,1.)).xyz*.5+.5;
  float fade=1.-smoothstep(.353,.492,max(abs(p.x-.5),abs(p.y-.5)));
  if(fade<=.0||p.z>=1.||p.z<=.0||eyeDepth>78.)return 1.;
  // World-space tolerance includes the quantisation of a perspective
  // depth buffer and the difference between the live and LOD silhouettes.
  p.z-=.000584+.00000112*eyeDepth;
  float r=motionInfo.x*.687;
  float v=texture(motionDepth,p+vec3( r, .5*r,0.));
  v+=texture(motionDepth,p+vec3(-r,-.5*r,0.));
  v+=texture(motionDepth,p+vec3(-.5*r, r,0.));
  v+=texture(motionDepth,p+vec3( .5*r,-r,0.));
  return 1.-fade*(1.-v*.25)*motionInfo.y;
 }
`
