import {T,v} from './mesh.js'
import {signAtlas,atlasRows} from './lettering.js'

const box=new T.BoxGeometry(),plane=new T.PlaneGeometry(),forms=new Map()
const directions=new T.Vector3(0,1,0),a=v(),b=v(),s=v(),p=v(),normal=v()
const q=new T.Quaternion(),angle=new T.Euler(),mat=new T.Matrix4(),nmat=new T.Matrix3(),color=new T.Color()
const tau=Math.PI*2

// A fixture is modelled once, facing local +Z. The site repeats the indexed
// geometry, and an independent instance list supplies transforms and damage.
// Small bevels, cable bends, handles and printing share one material.
export class Fixture{
 constructor(){
  this.pos=[];this.normal=[];this.ink=[];this.uv=[];this.idx=[]
 }
 add(geo,c,x,y,z,w=1,h=1,d=1,rx=0,ry=0,rz=0,gain=0,tile=-1){
  const {position:xyz,normal:n,uv}=geo.attributes,offset=this.pos.length/3
  if(!ry?.isQuaternion)q.setFromEuler(angle.set(rx,ry,rz,'YXZ'))
  else q.copy(ry)
  mat.compose(p.set(x,y,z),q,s.set(w,h,d))
  nmat.getNormalMatrix(mat)
  color.set(c)
  for(let i=0;i<xyz.count;i++){
   p.fromBufferAttribute(xyz,i).applyMatrix4(mat)
   normal.fromBufferAttribute(n,i).applyNormalMatrix(nmat)
   const k=.87+.13*Math.max(-1,Math.min(1,2*xyz.getY(i)))
   this.pos.push(p.x,p.y,p.z)
   this.normal.push(normal.x,normal.y,normal.z)
   this.ink.push(color.r*k,color.g*k,color.b*k)
   if(tile>=0)this.uv.push((tile%4+.008+.984*uv.getX(i))/4,1-(Math.floor(tile/4)+.016+.968*(1-uv.getY(i)))/atlasRows,gain)
   else this.uv.push(-1,-1,gain)
  }
  if(geo.index)for(let i of geo.index.array)this.idx.push(i+offset)
  else for(let i=0;i<xyz.count;i++)this.idx.push(i+offset)
  return this
 }
 box(...params){return this.add(box,...params)}
 plate(tile,x,y,z,w,h,gain=0,ry=0,rx=0,rz=0,c=0xffffff){
  return this.add(plane,c,x,y,z,w,h,1,rx,ry,rz,gain,tile)
 }
 rod(c,start,end,r,n=7,cap=false,r2=r){
  const key=n+':'+cap+':'+r2/r
  if(!forms.has(key))forms.set(key,new T.CylinderGeometry(r2/r,1,1,n,1,!cap))
  a.set(...start);b.set(...end).sub(a)
  const l=b.length()
  if(l<.0001)return this
  a.addScaledVector(b,.5)
  const rot=q.setFromUnitVectors(directions,b.normalize())
  return this.add(forms.get(key),c,a.x,a.y,a.z,r,l,r,0,rot)
 }
 cable(c,points,r,n=5,subdivisions=points.length*2){
  const path=new T.CatmullRomCurve3(points.map(a=>v(...a)))
  return this.add(new T.TubeGeometry(path,subdivisions,r,n,false),c,0,0,0)
 }
 hoop(c,x,y,z,r,width,n=14,rx=0,ry=0){
  const key='r'+r+':'+width+':'+n
  if(!forms.has(key))forms.set(key,new T.TorusGeometry(r,width,5,n))
  return this.add(forms.get(key),c,x,y,z,1,1,1,rx,ry)
 }
 make(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3))
  g.setAttribute('normal',new T.Int16BufferAttribute(this.normal.map(n=>Math.round(n*32767)),3,true))
  g.setAttribute('color',new T.Uint8BufferAttribute(this.ink.map(c=>Math.round(255*Math.min(1,c))),3,true))
  g.setAttribute('printing',new T.Float32BufferAttribute(this.uv,3))
  g.setIndex(this.idx)
  g.computeBoundingSphere()
  return g
 }
}
function finish(view){
 const material=new T.MeshPhongMaterial({vertexColors:true,shininess:21,specular:0x222120})
 const atlas=view.maps.inscriptions=signAtlas(view.initialQuality)
 const wet={value:0}
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{stencils:{value:atlas},grit:{value:view.maps.rough},corrosion:{value:view.maps.steel},wet})
  const vars='varying vec3 inkUV; varying vec3 objectPosition;varying vec3 objectNormal;\n'
  shader.vertexShader=vars+'attribute vec3 printing;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    inkUV=printing;objectPosition=(instanceMatrix*vec4(position,1.)).xyz;
    objectNormal=normalize(mat3(instanceMatrix)*normal);
  `)
  shader.fragmentShader=vars+'uniform sampler2D stencils,grit,corrosion; uniform float wet;\n'+shader.fragmentShader
   .replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 N=abs(objectNormal);
    vec2 p=N.y>.68?objectPosition.xz:vec2(N.x>.68?objectPosition.z:objectPosition.x,objectPosition.y);
    float shade=smoothstep(-.17,.75,objectPosition.y);
    if(inkUV.x>0.){
     diffuseColor.rgb*=texture2D(stencils,inkUV.xy).rgb;
    }else{
     vec3 stain=texture2D(corrosion,p*.39).rgb;
     float gritValue=texture2D(grit,p*.92).r;
     float rust=smoothstep(.032,.127,stain.r-stain.g);
     diffuseColor.rgb*=clamp(.62+stain.g*1.87+gritValue*.97,.36,1.51);
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.19,.068,.023),rust*.48);
    }
    diffuseColor.rgb*=mix(.52,1.,shade)*(1.-wet*.11);
    totalEmissiveRadiance+=diffuseColor.rgb*inkUV.z;
   `)
 }
 material.customProgramCacheKey=()=> 'site-finishes-2'
 material.userData.wet=wet
 material.userData.surface='hardware'
 return material
}

// A cheap room behind storefront glass. Intersect the view ray with the back,
// side walls, ceiling and floor of a unit room. Each bay carries a repeatable
// floor plan. Built-in fog applies to all four light schemes.
function windowGlass(view){
 const material=new T.MeshBasicMaterial()
 const vars='varying vec3 ray; varying vec2 st; varying float seed;\n'
 material.onBeforeCompile=shader=>{
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   mat3 basis=mat3(instanceMatrix);
   vec3 delta=(instanceMatrix*vec4(position,1.)).xyz-cameraPosition;
   ray=(delta*basis)/vec3(dot(basis[0],basis[0]),dot(basis[1],basis[1]),dot(basis[2],basis[2]));
   seed=fract(sin(dot(instanceMatrix[3].xz,vec2(12.9898,78.233)))*437.585);
   st=uv;`)
  shader.fragmentShader=vars+'uniform sampler2D smudges; uniform float night;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   vec3 r=normalize(ray);
   vec3 p=vec3(st,.999);
   vec3 wall=(step(0.,r)-p)/(sign(r)*max(abs(r),vec3(.00001))+vec3(.0000001));
   float t=min(wall.z,min(wall.x,wall.y));
   vec3 interior=p+r*max(.0,t);
   vec3 cool=mix(vec3(.19,.29,.32),vec3(.11,.28,.36),night);
   vec3 light=mix(cool,vec3(.59,.35,.15),step(.69,seed));
   float lamps=mix(.16,1.,step(.39,seed))*(.50+night*.68);
   float back=step(interior.z,.001);
   float side=step(.998,abs(interior.x-.5)*2.);
   float roof=step(.999,interior.y);
   float floorLine=1.-smoothstep(.02,.10,interior.y);
   vec2 tile=vec2(mix(interior.x,interior.z,side),interior.y);
   float ribs=step(.973,fract(tile.x*5.));
   vec3 room=light*(.16+.32*back+.10*roof+.08*side)*(.48+.52*interior.y)*(.79+.21*ribs);
   float strip=step(.11,interior.x)*step(interior.x,.88)*step(.29,fract(interior.z*3.))*step(fract(interior.z*3.),.42);
   room+=light*strip*roof*3.;
   room*=1.-.61*floorLine;
   // A separate shelf plane occludes the far wall as the viewer moves.
   vec2 front=p.xy+r.xy*(-.36/min(-.0001,r.z));
   float objects=step(.04,front.x)*step(front.x,.96)*step(.01,front.y);
   float blocks=step(front.y,.18+.17*fract(sin(floor(front.x*11.)*19.5+seed*73.)*731.));
   room=mix(room,vec3(.012,.023,.028)+light*front.y*.11,blocks*objects);
   float panel=step(.19,front.y)*step(front.y,.26)*step(.16,front.x)*step(front.x,.28);
   room+=vec3(.23,.64,.92)*panel;
   float blind=smoothstep(.31,.90,seed)*.84;
   float slats=1.-smoothstep(.28,.39,abs(fract(st.y*24.)-.5));
   float blindShade=mix(slats,.57,smoothstep(.35,1.,fwidth(st.y)*24.));
   room=mix(room,cool*.31,step(1.-blind,st.y)*blindShade*.88);
   float fres=pow(1.-max(0.,-r.z),2.);
   float frame=1.-smoothstep(.0,.048,min(min(st.x,st.y),min(1.-st.x,1.-st.y)));
   vec3 sky=mix(vec3(.033,.047,.054),mix(vec3(.43,.61,.76),vec3(.09,.19,.27),night),smoothstep(-.13,.05,r.y));
   sky+=vec3(.22,.26,.29)*step(.87,fract((r.x+r.y*1.7)*4.))*night*.23;
   float dirt=texture2D(smudges,st*vec2(.73,1.6)).g;
   diffuseColor.rgb=(room*lamps+sky*(.126+.29*fres)+vec3(.009,.018,.019))*(.87+dirt*.39)*(1.-.68*frame);
  `)
  Object.assign(shader.uniforms,{smudges:{value:view.maps.rough},night:{value:+view.night}})
 }
 material.customProgramCacheKey=()=> 'room-parallax'
 return material
}
const matrix=new T.Matrix4(),frustum=new T.Frustum()
const instance=new T.Object3D(),mirrorBound=new T.Sphere()

// Cull whole modules on the CPU. Draw each unique visible fixture with one
// WebGL call. Upload matrices only when membership changes. Decorations are
// never registered as cover and use the owning simulation object's ID.
export class Site{
 constructor(view,materials){
  this.view=view
  this.groups=new Map()
  this.materials=materials||{fixture:finish(view),glass:windowGlass(view)}
  this.materials.fixture.userData.wet??={value:0}
 }
 place(name,builder,x,y,z,ry=0,range=42,owner=null,w=1,h=1,d=1,rx=0,rz=0,minRange=0){
  const group=this.groups.get(name)||this.define(name,builder)
  instance.position.set(x,y,z);instance.scale.set(w,h,d)
  instance.rotation.set(rx,ry,rz,'YXZ')
  instance.updateMatrix()
  const transform=instance.matrix.clone()
  const sphere=group.geometry.boundingSphere.clone().applyMatrix4(transform)
  group.list.push({id:owner?.id,broken:owner?.broken,damage:owner?.damage,range,sphere,transform,minRange})
 }
 define(name,builder){
  const shape=new Fixture()
  let geometry,material=this.materials.fixture
  if(builder?.geometry){({geometry,material}=builder)}
  else {builder(shape);geometry=shape.make()}
  if(!geometry.boundingSphere)geometry.computeBoundingSphere()
  const group={geometry,material,list:[]}
  this.groups.set(name,group)
  return group
 }
 glass(x,y,z,ry,w,h,depth=1.3){
  this.place('glass',{geometry:plane,material:this.materials.glass},x,y,z,ry,63,null,w,h,depth)
 }
 commit(){
  for(const [name,group] of this.groups){
   const {geometry,material,list}=group
   const mesh=group.mesh=new T.InstancedMesh(geometry,material,list.length)
   mesh.name='fixture/'+name
   mesh.count=0;mesh.frustumCulled=false
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
   mesh.castShadow=!!group.base
   mesh.receiveShadow=true
   if(!group.base&&this.view.night&&material!==this.materials.glass){
    const print=geometry.attributes.printing
    let emissive=false
    if(print)for(let i=0;i<print.count;i++)if(print.getZ(i)>.36){emissive=true;break}
    if(!emissive)mesh.layers.set(1)
   }
   this.view.scene.add(mesh)
  }
  return this
 }
 update(g,camera,full=false){
  this.materials.fixture.userData.wet.value=g.rain||0
  const detail=[.55,.82,1,1.34][this.view.cfg.quality]||1
  const zoom=Math.min(3,Math.max(1,this.view.cfg.fov/camera.fov||1))
  frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
  // On a static sun-map refresh all intact cover can cast shadows, even
  // outside the frustum. On other frames cull the batch for the player and,
  // on the wet street, for a camera reflected across ground level.
  const shadow=this.view.renderer?.shadowMap
  if(shadow?.enabled&&!shadow.needsUpdate){
   for(const group of this.groups.values())if(group.base){
    for(const item of group.list)if(item.alive!==(g.objects[item.id].hp>0)){
     shadow.needsUpdate=true
     break
    }
   }
  }
  const cast=full||shadow?.enabled&&shadow.needsUpdate
  const mirrored=this.view.night&&this.view.initialQuality!==0
  for(const {mesh,list,base} of this.groups.values()){
   let n=0,changed=false
   for(const item of list){
    const o=item.id===undefined?null:g.objects[item.id]
    if(base){
     item.alive=o.hp>0
     if(!item.alive)continue
     if(!cast&&!frustum.intersectsSphere(item.sphere)){
      if(!mirrored)continue
      mirrorBound.copy(item.sphere)
      mirrorBound.center.y*=-1
      if(!frustum.intersectsSphere(mirrorBound))continue
     }
    }else{
     if(o&&(item.damage?o.hp<=0||o.hp>.68*o.capacity:!!item.broken!==(o.hp<=0)))continue
     const sphere=item.sphere,r=item.range*detail*zoom+sphere.radius
     const d2=camera.position.distanceToSquared(sphere.center)
     if(d2>r*r||item.minRange&&d2<=(item.minRange*detail*zoom+sphere.radius)**2||!frustum.intersectsSphere(sphere))continue
    }
    if(mesh.userData[n]!==item){
     mesh.setMatrixAt(n,item.transform)
     if(item.paint)mesh.setColorAt(n,item.paint)
     mesh.userData[n]=item;changed=true
    }
    n++
   }
   mesh.visible=n>0
   mesh.count=n
   if(changed){
    mesh.instanceMatrix.clearUpdateRanges()
    mesh.instanceMatrix.addUpdateRange(0,16*n)
    mesh.instanceMatrix.needsUpdate=true
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true
   }
  }
 }
}
export const half=tau/4
