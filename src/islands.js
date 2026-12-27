import {directionFor} from './skydome.js'
import {tileField,waveGrid} from './horizon.js'
import {shoreField,shoals,shoreProfile,cliffBands,breakers} from './littoral.js'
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
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:true,uniforms:{time:{value:0},storm:{value:0},sunBeam:{value:directionFor({coast:true}).vector},waves:{value:noise},shore:{value:maps.shore=shoreField(lite?256:512)}},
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
 uniform sampler2D waves,shore;
 uniform vec3 sunBeam;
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
  float sun=pow(max(0.,dot(ref,sunBeam)),117.);
  ocean+=vec3(1.,.97,.92)*sun*1.2*dark;
  ${breakers}
  ocean*=1.-storm*.61;
  float haze=1.-exp(-l*l*pow(.0043+storm*.009,2.));
  gl_FragColor=vec4(mix(ocean,mix(vec3(.17,.35,.53),vec3(.081,.138,.19),storm),haze),1.-smoothstep(106.,235.,l));
  #include <colorspace_fragment>
 }`})
 const mesh=new T.Mesh(waveGrid(lite),mat)
 mesh.renderOrder=-420
 mesh.name='sea';mesh.rotation.x=-Math.PI*.5;mesh.position.y=-14.3
 mesh.onBeforeRender=()=>{mat.uniforms.time.value=mesh.userData.time||0;mat.uniforms.storm.value=mesh.userData.rain||0}
 return tileField(mesh,134,p=>Math.hypot(p.x,p.y)>318,.79)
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
export function headlands(scene,lite,maps,spots){
 const r=rng(5012)
 const b=new Batch,green=new Batch
 const cliff=new T.MeshLambertMaterial({map:maps.rock,vertexColors:true})
 cliff.userData.surface='island'
 cliff.onBeforeCompile=shader=>{
  const vars='varying vec3 islandPos; varying vec3 islandNormal;\n'
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nislandPos=position; islandNormal=normal;')
  shader.fragmentShader=vars+shader.fragmentShader.replace('#include <map_fragment>',`
    vec3 ax=abs(normalize(islandNormal));
    vec3 mixWeight=pow(ax,vec3(4.));
    mixWeight/=max(.001,mixWeight.x+mixWeight.y+mixWeight.z);
    vec3 p=islandPos*vec3(.117,.091,.117);
    p.y+=.257*p.x+.169*p.z+.062*sin(p.x*1.21);
    vec3 rock=texture2D(map,p.zy).rgb*mixWeight.x+texture2D(map,p.xz).rgb*mixWeight.y+texture2D(map,p.xy).rgb*mixWeight.z;
    float horizon=smoothstep(-13.,-6.,islandPos.y);
    float moss=smoothstep(.39,.92,islandNormal.y)*smoothstep(-8.,6.,islandPos.y);
    vec3 color=mix(vec3(.60,.56,.46),vec3(.162,.252,.066),moss);
    float strat=.84+.16*sin(p.y*32.+rock.g*11.3+p.z);
    float occlusion=.429+.571*smoothstep(.029,.231,rock.g);
    float splash=1.-smoothstep(-14.3,-12.4,islandPos.y-.617*rock.r);
    vec3 earth=color*clamp(.136+rock*2.659,.061,1.64)*(.56+.44*horizon)*strat*occlusion;
    diffuseColor.rgb=mix(earth,vec3(.259,.37,.366),splash*.52);
  `)
 }
 green.mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true})
 function island(x,z,sx,sz,height,light=false){
  const steps=lite?21:44
  const surface=new T.PlaneGeometry(sx*2.32,sz*2.32,steps,steps)
  surface.rotateX(-Math.PI/2)
  const pos=surface.attributes.position
  for(let i=0;i<pos.count;i++){
   const dx=pos.getX(i),dz=pos.getZ(i)
   pos.setY(i,shoreProfile(dx,dz,sx,sz,height,light))
  }
  surface.computeVertexNormals()
  const rocks=new Batch()
  rocks.mat=cliff
  rocks.add(surface,0xc9cecd,x,0,z,1,1,1)
  const bands=cliffBands(x,z,sx,sz,height,light,lite)
  rocks.add(bands,null,0,0,0,1,1,1)
  rocks.finish(scene,false)
  // Sample actual vertices, keeping each trunk below its patch of soil.
  for(let i=0;i<(lite?45:123);i++){
   const j=Math.floor(r()*pos.count)
   const dx=pos.getX(j),dz=pos.getZ(j),top=pos.getY(j)
   if(top< -5||light&&Math.hypot(dx,dz)<6.5||surface.attributes.normal.getY(j)<.48)continue
   const w=(r()*5.5+6)*(lite?1.34:1),h=w*(.76+r()*.4)
   const rot=Math.atan2(x+dx,z+dz)+(r()-.5)*.79
   spots.push([x+dx,top-.121*h,z+dz,h,rot,w])
  }
 }
 for(const group of shoals)island(...group)
 for(const s of [-1,1]){
  b.box(0x676862,0,-3,91*s,52,6.12,24)
  for(let j=0;j<(lite?7:15);j++)palm(green,(j%2?-1:1)*(18+r()*8),0,(80+r()*17)*s,7+r()*10,r)
  for(let j=0;j<19;j++){
   let w=r()*9+5,h=10+r()*28
   b.box(j%2?0x798791:0xa59984,r()*94-47,h*.5,148*s+r()*27,w,h,w)
  }
 }
 beacon(b,-81,14,-32)
 b.finish(scene,false);green.finish(scene,false)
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
