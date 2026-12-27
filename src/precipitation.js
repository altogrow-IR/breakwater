import {T,v} from './mesh.js'
import {rng} from './level.js'

// Fixed particle seeds repeated around the camera in world coordinates.
// Motion is continuous across cell boundaries, even in the drone or when
// spectating a teammate. Avoid writing thousands of CPU positions per frame.
const vertex=`
 uniform vec3 eye;
 uniform vec2 climate;
 uniform vec2 field;
 attribute vec4 origin;
 varying vec2 st;
 varying float vis;
 float shelter(vec3 p){
  vec3 a=abs(p);
  #if RIDGE
   if(max(a.x,a.z)<10.69&&p.y<4.78)return 0.;
  #endif
  #if NEON
   if(a.z<3.84&&p.y<9.4)return 0.;
   if(p.x*p.z<0.&&a.x<32.5&&a.x>13.5&&a.z>8.6&&a.z<27.4&&p.y<5.3)return 0.;
  #endif
  #if PORT
   if(abs(a.x-7.)<2.53&&a.z<7.19&&p.y<9.34)return 0.;
  #endif
  return 1.;
 }
 void main(){
  float t=climate.x;
  float storm=climate.y;
  float mass=origin.w;
  float seed=origin.x*3.7+origin.z*1.13;
  float width=field.x;
  float speed=13.85+mass*6.33;
  float spanY=field.y;
  #if RIDGE
   speed=1.73+mass*1.77;
  #endif
  float height=mod(origin.y-t*speed,spanY);
  float baseY=max(.0,eye.y-spanY*.49);
  vec3 world=vec3(origin.x,baseY+mod(height-baseY,spanY),origin.z);
  vec2 wind=vec2(2.14+1.46*storm,.524+.41*sin(.56*t));
  #if RIDGE
   vec2 drift=vec2(cos(seed+t*1.53),sin(seed+t*1.28));
   world.xz+=drift*(.112+.361*mass)+vec2(t*(1.2+mass*1.27),.62*t);
  #else
   world.xz-=wind*height/speed;
  #endif
  world.xz+=floor((eye.xz-world.xz)/width+.5)*width;
  st=uv*2.-1.;
  vec3 rel=world-eye;
  float rangeToEye=length(rel);
  float fade=(1.-smoothstep(.347*width,.495*width,rangeToEye))*smoothstep(.37,1.24,rangeToEye);
  vis=storm*fade*shelter(world)*(.38+.62*mass);
  vec4 mv=viewMatrix*vec4(world,1.);
  #if RIDGE
   float size=(.018+.056*mass)*(.937+.26*sin(seed+t*2.65));
   mv.xy+=st*size*.5;
  #else
   vec3 tilt=normalize(mat3(viewMatrix)*vec3(-wind.x,speed,-wind.y));
   float span=(.23+.32*mass)*(.76+.31*storm);
   float breadth=.0036+.00069*rangeToEye;
   mv.xyz+=tilt*st.y*(span*.5);
   mv.xy+=vec2(-tilt.y,tilt.x)*st.x*breadth;
  #endif
  gl_Position=projectionMatrix*mv;
 }`
const fragment=`
 uniform vec3 tone;
 varying vec2 st;
 varying float vis;
 void main(){
  float k=vis;
  #if RIDGE
   float distance2=dot(st,st);
   k*=1.-smoothstep(.031,.967,distance2);
  #else
   k*=(1.-smoothstep(.011,.962,abs(st.x)))*(1.-smoothstep(.22,1.,abs(st.y)))*(.26-.11*st.y);
  #endif
  if(k<.009)discard;
  gl_FragColor=vec4(tone,k);
  #include <colorspace_fragment>
 }`

export function precipitation(view){
 const rand=rng(782)
 const snow=view.snow
 const count=[693,1993,3144,4768][view.initialQuality]*(snow?1.51:1)|0
 const span=view.initialQuality===0?32:46,length=18
 const seeds=new Float32Array(count*4)
 for(let i=0,k=0;i<count;i++){
  seeds[k++]=(rand()-.5)*span;seeds[k++]=rand()*length
  seeds[k++]=(rand()-.5)*span;seeds[k++]=rand()
 }
 const quad=new T.PlaneGeometry(),geo=new T.InstancedBufferGeometry()
 geo.setIndex(quad.index)
 geo.setAttribute('position',quad.attributes.position)
 geo.setAttribute('uv',quad.attributes.uv)
 geo.setAttribute('origin',new T.InstancedBufferAttribute(seeds,4))
 geo.instanceCount=count
 const climate=new T.Vector2()
 const tone=snow?v(.96,.988,1.12):view.night?v(.325,.599,.786):v(.496,.614,.746)
 const mat=new T.ShaderMaterial({
  vertexShader:vertex,
  fragmentShader:fragment,
  transparent:true,depthWrite:false,side:T.DoubleSide,
  defines:{RIDGE:+snow,NEON:+view.night,PORT:+(!snow&&!view.night&&!view.coast&&!view.range)},
  uniforms:{climate:{value:climate},field:{value:new T.Vector2(span,length)},tone:{value:tone},eye:{value:view.camera.position}}
 })
 mat.forceSinglePass=true
 const mesh=new T.Mesh(geo,mat)
 mesh.layers.set(1)
 mesh.name='weather';mesh.frustumCulled=false;mesh.renderOrder=2
 mesh.visible=false
 view.scene.add(mesh)
 return (g,w)=>{
  mesh.visible=w>.021
  if(!mesh.visible)return
  geo.instanceCount=Math.max(1,Math.round(count*(.164+.836*w)))
  climate.set(g.time,w)
 }
}
