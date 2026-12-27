import {T,Batch,v,paint,unlit} from './mesh.js'
import {rng} from './level.js'
// A multi-scale wave field in world space. The bridge, foam around the
// pilings, reflected sunlight and distant haze respond to the same storm.
export function channel(maps,lite){
 const r=rng(708)
 const noise=paint(256,256,(c,w,h)=>{
  const im=c.createImageData(w,h)
  for(let i=0;i<im.data.length;i+=4){
   im.data[i]=255*r();im.data[i+1]=255*r();im.data[i+2]=255*r();im.data[i+3]=255
  }
  c.putImageData(im,0,0)
 })
 noise.colorSpace=T.NoColorSpace
 noise.wrapT=noise.wrapS=T.RepeatWrapping
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:true,uniforms:{time:{value:0},storm:{value:0},waves:{value:noise}},
 vertexShader:`
  varying vec3 wp;
  uniform float time,storm;
  void main(){
   vec4 p=modelMatrix*vec4(position,1.);
   p.y+=(sin(p.z*.47+p.x*.31+time*.93)*.23+sin(p.x*.77+p.z*.22-time*1.26)*.12)*(1.+storm);
   wp=p.xyz;
   gl_Position=projectionMatrix*viewMatrix*p;
  }`,
 fragmentShader:`
 varying vec3 wp;
 uniform float time,storm;
 uniform sampler2D waves;
 float height(vec2 p){
  vec2 uv=p*.0045;
  float v=texture2D(waves,uv+vec2(-.0013,.001)*time).x;
  uv=mat2(.85,.51,-.51,.85)*uv;
  v+=texture2D(waves,uv*vec2(2.2,3.9)+vec2(.003,.0011)*time).y*.34;
  v+=texture2D(waves,uv*vec2(4.8,11.3)+vec2(.0008,.0032)*time).z*.149;
  return v;
 }
 void main(){
  vec2 p=wp.xz;
  vec3 view=normalize(cameraPosition-wp);
  float l=length(cameraPosition-wp);
  if(l>247.)discard;
  float h=height(p);
  float slope=.23+storm*.19;
  vec3 n=normalize(vec3((h-height(p+vec2(.11,0.)))*slope,.16,(h-height(p+vec2(0.,.11)))*slope));
  vec3 ref=reflect(-view,n);
  float fres=pow(1.-max(0.,dot(n,view)),3.);
  float dark=smoothstep(13.,27.,abs(wp.x+11.));
  vec3 sky=vec3(.63,.78,.86)*max(.28,.71+ref.y*.4);
  vec3 ocean=mix(vec3(.008,.109,.15),vec3(.018,.381,.39),clamp(h-.31,0.,1.));
  ocean=mix(ocean,sky,.095+fres*.81)*(.51+.49*dark);
  float sun=pow(max(0.,dot(ref,normalize(vec3(.65,.52,-.46)))),117.);
  ocean+=vec3(1.,.97,.92)*sun*1.2*dark;
  float foam=smoothstep(1.28-storm*.07,1.47,h);
  float island=length((p-vec2(-81.,-32.))*vec2(.84,1.07));
  float around=1.-smoothstep(23.,33.,island);
  foam=max(foam,around*smoothstep(.52,1.23,h));
  ocean=mix(ocean,vec3(.78,.95,.97),foam*.92);
  ocean*=1.-storm*.61;
  float haze=1.-exp(-l*l*pow(.0043+storm*.009,2.));
  gl_FragColor=vec4(mix(ocean,mix(vec3(.17,.35,.53),vec3(.081,.138,.19),storm),haze),1.-smoothstep(106.,235.,l));
  #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(536,536,lite?44:138,lite?44:138),mat)
 mesh.renderOrder=-420
 mesh.name='sea';mesh.rotation.x=-Math.PI*.5;mesh.position.y=-14.3
 mesh.onBeforeRender=()=>{mat.uniforms.time.value=mesh.userData.time||0;mat.uniforms.storm.value=mesh.userData.rain||0}
 return mesh
}
const dark=0x233039,white=0xe9e0c7,gray=0x62717b,red=0xc74526
function beacon(b,x,y,z){
 b.cyl(0x818681,x,y+.26,z,5.64,1.25,16)
 b.cyl(white,x,y+9.36,z,3.41,17.26,16,0,0,.54)
 b.cyl(white,x,y+17.68,z,2.07,2.42,16,0,0,1.39)
 b.cyl(dark,x,y+18.98,z,3,.21,16)
 b.cyl(dark,x,y+20.53,z,1.84,2.96,12)
 b.cyl(0xffe19e,x,y+20.66,z,1.96,1.91,12,0,0,1,unlit)
 b.cyl(dark,x,y+22.32,z,2.14,.98,12,0,0,.31)
 b.cyl(dark,x,y+23.85,z,.09,2.9)
 for(let i=0;i<12;i++){
  let a=i*Math.PI/6
  b.cyl(dark,x+1.93*Math.cos(a),y+20.67,z+1.93*Math.sin(a),.098,2.1,6)
  b.cyl(dark,x+2.89*Math.cos(a),y+19.52,z+2.89*Math.sin(a),.056,1.07,6)
  b.rod(dark,[x+2.9*Math.cos(a),y+20.05,z+2.9*Math.sin(a)],[x+2.9*Math.cos(a+Math.PI/6),y+20.05,z+2.9*Math.sin(a+Math.PI/6)],.055)
 }
 for(let i=1;i<5;i++)b.box(dark,x+3.38-i*.32,y+i*3.41,z,.42,1.33,.76)
 b.box(white,x+4.6,y+1.5,z+2,5.5,4.03,4.21)
 b.box(red,x+4.6,y+3.38,z+2,6.1,.52,4.9)
}
function palm(b,x,y,z,size,r){
 const stem=0x614a32
 const top=v(x,y+size,z)
 let prev=v(x+size*.14,y,z-size*.055)
 for(let n=1;n<=5;n++){
  let t=n/5
  const next=v(x+size*.14*(1-t*t),y+size*t,z-size*.055*(1-t))
  b.rod(stem,prev.toArray(),next.toArray(),size*(.027-t*.012))
  prev=next
 }
 for(let i=0;i<10;i++){
  const a=2.4*i+r()*.4,reach=size*(.26+r()*.2),curve=.19+r()*.13,tip=.12-r()*.28
  const c=[0x345525,0x4e712b,0x6d8a37,0x445d2b][i%4]
  const pts=[]
  for(let j=0;j<=5;j++){
   const t=j/5,w=(.14+Math.sin(t*Math.PI*.94))*size*.067
   const cx=x+Math.sin(a)*reach*t,cz=z+Math.cos(a)*reach*t,cy=top.y+size*t*(tip+curve*(1-t)*2.3)
   pts.push([cx,cy,cz],[cx+Math.cos(a)*w,cy-w*.44,cz-Math.sin(a)*w],[cx-Math.cos(a)*w,cy-w*.69,cz+Math.sin(a)*w])
  }
  const positions=[]
  for(let j=0;j<5;j++){
   const k=j*3
   for(const d of [1,2]){
    for(let ord of [[k,k+3,k+d],[k+3,k+3+d,k+d]]){
     if(d===1)ord.reverse()
     for(let key of ord)positions.push(...pts[key])
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('uv',new T.BufferAttribute(new Float32Array(positions.length/3*2),2))
  geo.computeVertexNormals()
  b.add(geo,c,0,0,0,1,1,1)
 }
}
function patrol(){
 const b=new Batch()
 b.box(dark,0,1,0,5.8,2.81,18.4)
 for(let s of [-1,1]){
  b.box(gray,s*1.49,1.36,-10.85,3.18,2.26,6.33,0,-s*.34)
  b.box(white,s*2.86,1.91,1.33,.21,.28,15.63)
  b.box(red,s*2.95,1.81,4.1,.07,.63,2.22)
  for(let j=-4;j<6;j++)b.cyl(dark,s*2.71,2.98,j*1.82,.043,1.25,5)
  b.box(gray,s*2.73,3.4,1.16,.09,.07,16.44)
 }
 b.box(gray,0,3,1.1,4.4,2.6,9)
 b.box(0x23333f,0,4.81,-.27,4.36,1.27,5.36)
 b.box(white,0,5.56,-.27,4.8,.32,5.81)
 b.cyl(gray,0,3,-7,1,1.51,8,0,0,.73)
 b.rod(dark,[0,3.31,-7],[0,3.38,-10.31],.14)
 b.cyl(gray,0,7.23,1,.17,5.27)
 b.box(white,0,9.34,1,3.17,.36,.56)
 b.cyl(gray,1,6.42,-1.38,.075,2.83)
 b.cyl(white,1,7.6,-1.38,.47,.66)
 return b.finish()
}
export function headlands(scene,lite,maps){
 const r=rng(5012),stone=new T.IcosahedronGeometry(1,0),block=new T.DodecahedronGeometry(1)
 const b=new Batch,green=new Batch,rocks=new Batch
 const canopy=new T.MeshBasicMaterial({map:maps.canopy,side:T.DoubleSide,alphaTest:.42,vertexColors:true})
 const leaves=new T.PlaneGeometry(1,1)
 const cliff=new T.MeshLambertMaterial({map:maps.rock,vertexColors:true})
 cliff.onBeforeCompile=shader=>{
  const vars='varying vec3 islandPos; varying vec3 islandNormal;\n'
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nislandPos=position; islandNormal=normal;')
  shader.fragmentShader=vars+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 ax=abs(normalize(islandNormal));
    vec3 mixWeight=pow(ax,vec3(4.));
    mixWeight/=max(.001,mixWeight.x+mixWeight.y+mixWeight.z);
    vec3 p=islandPos*vec3(.075,.049,.075);
    vec3 rock=texture2D(map,p.zy).rgb*mixWeight.x+texture2D(map,p.xz).rgb*mixWeight.y+texture2D(map,p.xy).rgb*mixWeight.z;
    float horizon=smoothstep(-13.,-6.,islandPos.y);
    float moss=smoothstep(.39,.92,islandNormal.y)*smoothstep(-8.,6.,islandPos.y);
    vec3 color=mix(vec3(.73,.66,.51),vec3(.11,.19,.042),moss);
    diffuseColor.rgb=color*clamp(.23+rock*2.56,.13,1.38)*(.59+.41*horizon);
  `)
 }
 rocks.mat=cliff
 green.mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 function island(x,z,sx,sz,height,light=false){
  const h=height+14,steps=lite?19:34
  const surface=new T.PlaneGeometry(sx*2.32,sz*2.32,steps,steps)
  surface.rotateX(-Math.PI/2)
  function summit(dx,dz){
   const nx=dx/sx,nz=dz/sz
   const d=Math.hypot(nx,nz)
   const a=Math.atan2(nx,nz)
   const r=1+Math.sin(5*a+2)*.065+Math.sin(12*a+nx)*.049+Math.sin(2*a+nz*7)*.036
   const cut=Math.min(1,d/r)
   // Raised terraces with eroded shorelines and a flat plinth for the beacon.
   const rise=Math.min(1,Math.max(0,(.98-cut)*2.8)),ledge=(1-Math.pow(cut,1.7))
   const fissures=(Math.sin(.72*dx+.61*dz)+Math.sin(.43*dx-.27*dz)+Math.cos(1.61*dx-.19*dz))*.036
   const high=h*(ledge*.55+rise*.45+fissures*Math.min(1,cut*3))
   return light&&d<.18?height:-14+high-5*Math.pow(cut,13)
  }
  const pos=surface.attributes.position
  for(let i=0;i<pos.count;i++){
   const dx=pos.getX(i),dz=pos.getZ(i)
   pos.setY(i,summit(dx,dz))
  }
  surface.computeVertexNormals()
  rocks.add(surface,0xb7af9e,x,0,z,1,1,1)
  // Slabs at the foot of the cliffs vary in size and lean toward the sea.
  for(let i=0;i<(lite?18:42);i++){
   const a=r()*6.28,d=.72+r()*.35
   const dx=Math.cos(a)*d*sx,dz=Math.sin(a)*d*sz
   const sy=Math.max(3,summit(dx,dz)+17),rx=1.36+r()*2.6
   rocks.add(i%3?block:stone,0xd2c59d,x+dx,-15.7,z+dz,rx,sy,rx*1.2,r()*.27,r()*3,r()*.22)
  }
  // Sample actual vertices, keeping each trunk below its patch of soil.
  for(let i=0;i<(lite?45:123);i++){
   const j=Math.floor(r()*pos.count)
   const dx=pos.getX(j),dz=pos.getZ(j),top=pos.getY(j)
   if(top< -8||light&&Math.hypot(dx,dz)<6.5||surface.attributes.normal.getY(j)<.3)continue
   const w=(r()*5.5+6)*(lite?1.34:1),h=w*(.76+r()*.4),tint=new T.Color().setHSL(.28+r()*.056,.18+r()*.27,.54+r()*.36)
   const rot=Math.atan2(x+dx,z+dz)+(r()-.5)*.79
   green.add(leaves,tint,x+dx,top+h*.29,z+dz,w,h,1,0,rot,0,canopy)
   if(!lite)green.add(leaves,tint,x+dx,top+h*.23,z+dz,w*.9,h*.91,1,0,rot+1.57,0,canopy)
  }
 }
 island(-81,-32,26,27,14,true)
 island(-77,83,33,32,23)
 island(82,64,34,31,15)
 island(78,-76,33,26,24)
 for(const s of [-1,1]){
  island(-17*s,116*s,36,29,18)
  island(35*s,110*s,26,26,23)
  b.box(0x676862,0,-3,91*s,52,6.12,24)
  for(let j=0;j<(lite?7:15);j++)palm(green,(j%2?-1:1)*(18+r()*8),0,(80+r()*17)*s,7+r()*10,r)
  for(let j=0;j<19;j++){
   let w=r()*9+5,h=10+r()*28
   b.box(j%2?0x798791:0xa59984,r()*94-47,h*.5,148*s+r()*27,w,h,w)
  }
 }
 beacon(b,-81,14,-32)
 b.finish(scene,false);green.finish(scene,false);rocks.finish(scene,false)
 const boat=patrol();scene.add(boat)
 // Patrol vessel tracks through the clear channel under the bridge.
 const gulls=[]
 const gull=new Batch()
 for(let s of [-1,1]){
  gull.box(0x3d4547,s*.51,0,0,1.2,.06,.29,0,0,s*.35)
  gull.box(0x464b49,s*1.24,.06,.12,.58,.047,.21,0,-s*.34,-s*.49)
 }
 const model=gull.finish(null,false)
 for(let i=0;i<(lite?3:7);i++){let g=model.clone();scene.add(g);gulls.push(g)}
 return (t,w)=>{
  const a=t*.0349-2.15
  boat.position.set(Math.sin(a)*48,-14.23+.21*Math.sin(t*1.75),Math.cos(a)*31)
  boat.rotation.set(.033*Math.cos(t*.7),Math.atan2(-48*Math.cos(a),31*Math.sin(a)),.064*Math.sin(t*1.3),'YXZ')
  for(let i=0;i<gulls.length;i++){
   const f=t*.17+2.72+i*.23
   gulls[i].position.set(-41+Math.cos(f)*(21+i*2),22+Math.sin(f*2)*4.1+i*.78,-16+Math.sin(f)*41)
   gulls[i].rotation.set(.05,Math.PI-f,.29*Math.sin(t*3.1+i),'YXZ')
  }
 }
}
