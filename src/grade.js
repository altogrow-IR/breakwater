import {T} from './mesh.js'
import {Atmosphere,scatterCode,relight} from './atmosphere.js'
import {MovingShadow,shadowCode} from './moving-shadow.js'

// Optional high-quality path. The HUD and first-person scene stay outside
// the bloom/AO pass. Both are rendered at full display contrast.
const screen=`
 varying vec2 coord;
 void main(){
  coord=uv;
  gl_Position=vec4(position.xy,0.,1.);
 }`
function material(uniforms,code){
 return new T.ShaderMaterial({
  uniforms,vertexShader:screen,depthTest:false,depthWrite:false,
  fragmentShader:'varying vec2 coord;\n'+code
 })
}
const glowPass=scatterCode+`
 uniform sampler2D frame;
 uniform float threshold;
 uniform vec2 pixel;
 vec3 glow(vec2 offset){
  vec3 c=texture2D(frame,coord+offset*pixel).rgb;
  float hot=max(c.r,max(c.g,c.b));
  return min(c,vec3(2.35))*smoothstep(threshold,threshold+.37,hot);
 }
 void main(){
  vec3 c=glow(vec2(-1.1,-1.1))+glow(vec2(1.1,-1.1));
  c+=glow(vec2(-1.1,1.1))+glow(vec2(1.1,1.1));
  c+=glow(vec2(0.))*1.57;
  gl_FragColor=vec4(c/5.57,airborne());
 }`
const blurPass=`
 uniform sampler2D glow;
 uniform vec2 pixel;
 void main(){
  vec4 v=texture2D(glow,coord);
  vec4 taps=texture2D(glow,coord+pixel*1.36)+texture2D(glow,coord-pixel*1.36);
  vec3 rgb=v.rgb*.18+taps.rgb*.226;
  rgb+=(texture2D(glow,coord+pixel*3.32).rgb+texture2D(glow,coord-pixel*3.32).rgb)*.123;
  rgb+=(texture2D(glow,coord+pixel*6.2).rgb+texture2D(glow,coord-pixel*6.2).rgb)*.061;
  gl_FragColor=vec4(rgb,v.a*.638+taps.a*.181);
 }`
const tonePass=relight+shadowCode+`
 uniform sampler2D frame;
 uniform sampler2D depths;
 uniform sampler2D glow;
 uniform vec2 pixel;
 uniform vec2 clip;
 uniform vec3 balance;

 uniform float strength;
 uniform float size;
 const vec3 luma=vec3(.2126,.7152,.0722);
 float depthAt(vec2 pt){
  float z=texture2D(depths,pt).x;
  return clip.x*clip.y/(clip.y-z*(clip.y-clip.x));
 }
 // Symmetric horizon samples cancel sloping ground. Ignore distant walls
 // along silhouettes, restricting contact shadows to nearby geometry.
 float horizon(float center,vec2 offset,float scale){
  float a=center-depthAt(coord-offset);
  float b=center-depthAt(coord+offset);
  float weight=1.-smoothstep(.76,1.98,min(abs(a),abs(b)));
  float x=clamp(a*scale,-1.,1.);
  float y=clamp(b*scale,-1.,1.);
  float pair=max(0.,x+y-.093);
  float nearby=1.-smoothstep(.91,2.24,max(a,b));
  return weight*nearby*pair;
 }
 float ambient(float z){
  if(z>52.)return 1.;
  float r=clamp(size/z,1.66,17.);
  vec2 offset=pixel*r;
  float occ=horizon(z,offset*vec2(.88,.48),5.63);
  occ+=horizon(z,offset*vec2(-.47,.88),5.63);
  occ+=horizon(z,offset*vec2(.48,-.125),7.7);
  occ+=horizon(z,offset*vec2(.115,.476),7.7);
  occ+=horizon(z,offset*vec2(.17,.15),11.);
  occ+=horizon(z,offset*vec2(-.15,.17),11.);
  return 1.-min(.427,occ*.124)*(1.-smoothstep(31.,52.,z));
 }
 vec3 antialias(){
  vec3 c=texture2D(frame,coord).rgb;
  vec3 l=texture2D(frame,coord+vec2(-pixel.x,0.)).rgb;
  vec3 r=texture2D(frame,coord+vec2(pixel.x,0.)).rgb;
  vec3 a=texture2D(frame,coord+vec2(0.,pixel.y)).rgb;
  vec3 b=texture2D(frame,coord-vec2(0.,pixel.y)).rgb;
  float L=dot(l,luma),R=dot(r,luma),A=dot(a,luma),B=dot(b,luma),C=dot(c,luma);
  float top=max(C,max(max(L,R),max(A,B)));
  float low=min(C,min(min(L,R),min(A,B)));
  float diff=top-low;
  vec3 avg=(l+r+a+b)*.25;
  if(diff<max(.024,top*.16))return max(vec3(0.),c+(c-avg)*.165);
  vec2 tangent=vec2(B-A,L-R);
  tangent=tangent/(.001+max(abs(tangent.x),abs(tangent.y)));
  vec3 aa=(texture2D(frame,coord+pixel*tangent*.77).rgb+texture2D(frame,coord-pixel*tangent*.77).rgb)*.5;
  return mix(c,mix(aa,avg,.41),.55);
 }
 void main(){
  vec3 c=antialias();
  float z=depthAt(coord);
  vec4 g=texture2D(glow,coord);
  vec3 ray=eyeRay(coord);
  vec3 world=viewpoint+z*ray;
  c*=ambient(z)*movingOcclusion(world,z);
  c=medium(c,world,ray,z,g.a);
  c+=g.rgb*strength;
  float lum=dot(c,luma);
  float light=smoothstep(.033,.77,lum);
  c=mix(vec3(lum),c,1.034);
  c*=mix(vec3(.981,1.013,1.054),balance,light);
  // Soft highlight shoulder retains detail in snow and sun glints.
  vec3 excess=max(vec3(0.),c-.71);
  c=min(c,vec3(.71))+excess/(vec3(1.)+excess*2.55);
  c=mix(c,pow(max(vec3(.0),c),vec3(1.072)),.68);
  c+=vec3(.0012,.0024,.0031)*(1.-light);
  float grain=fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y))-.5;
  c+=grain*(.0017+.0073*clamp(lum,0.,1.));
  gl_FragColor=vec4(max(vec3(0.),c),1.);
  #include <colorspace_fragment>
 }`
export class Finish{
 constructor(view){
  const r=view.renderer
  const hdr=r.extensions.has('EXT_color_buffer_float')&&r.extensions.has('EXT_float_blend')
  const field=this.field=new T.WebGLRenderTarget(8,8,{type:hdr?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true})
  field.depthTexture=new T.DepthTexture(8,8,T.UnsignedIntType)
  const a=this.a=new T.WebGLRenderTarget(8,8,{depthBuffer:false})
  const b=this.b=a.clone()
  const geo=this.geometry=new T.PlaneGeometry(2,2)
  this.camera=new T.OrthographicCamera(-1,1,1,-1,0,1)
  this.scene=new T.Scene()
  const pixel=this.pixel=new T.Vector2()
  const src={value:field.texture}
  this.air=new Atmosphere(view)
  this.start=material({...this.air.fields,depths:{value:field.depthTexture},frame:src,pixel:{value:pixel},threshold:{value:view.night?.312:view.snow?.77:.62}},glowPass)
  this.start.defines.AIR_SAMPLES=view.initialQuality===3?18:9
  this.blur=material({glow:{value:a.texture},pixel:{value:new T.Vector2()}},blurPass)
  const warm=view.coast?[1.045,1.017,.97]:view.snow?[1.026,1.013,1.023]:view.night?[1.12,1.025,.956]:[1.092,1.016,.928]
  this.tone=material({
   frame:src,depths:{value:field.depthTexture},glow:{value:a.texture},pixel:{value:pixel},
   ...this.air.tone,strength:{value:view.night?.44:view.coast?.118:view.snow?.09:.165},
   balance:{value:new T.Vector3(...warm)},size:{value:220}
  },tonePass)
  this.mesh=new T.Mesh(geo,this.start)
  this.mesh.frustumCulled=false;this.scene.add(this.mesh)
  this.size=new T.Vector2()
 }
 prepare(view){
  this.shadows=new MovingShadow(view,this.tone.uniforms)
 }
 draw(view,cam){
  const r=view.renderer,buf=r.getDrawingBufferSize(this.size),w=buf.x,h=buf.y
  const a=this.a,b=this.b,bl=this.blur.uniforms
  this.field.setSize(w,h)
  const x=Math.max(1,Math.floor(w/4)),y=Math.max(1,Math.floor(h/4))
  a.setSize(x,y);b.setSize(x,y)
  this.pixel.set(1/w,1/h)
  this.tone.uniforms.size.value=h*.378/Math.tan(cam.fov*Math.PI/360)
  const pass=(target,mat)=>{
   this.mesh.material=mat
   r.setRenderTarget(target)
   r.render(this.scene,this.camera)
  }
  this.shadows.draw()
  r.setRenderTarget(this.field)
  r.clear();r.render(view.scene,cam)
  this.air.update(view,cam)
  pass(a,this.start)
  bl.glow.value=a.texture;bl.pixel.value.set(1/x,0);this.blur.uniformsNeedUpdate=true
  pass(b,this.blur)
  bl.glow.value=b.texture;bl.pixel.value.set(0,1/y);this.blur.uniformsNeedUpdate=true
  pass(a,this.blur)
  pass(null,this.tone)
 }
 dispose(){
  this.shadows?.dispose()
  for(const obj of [this.field,this.a,this.b,this.start,this.blur,this.tone,this.geometry])obj.dispose()
 }
}
