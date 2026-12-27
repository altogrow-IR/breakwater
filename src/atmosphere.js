import {T} from './mesh.js'

export const positionCode=`
 uniform vec3 viewpoint;
 uniform mat3 orientation;
 uniform vec2 perspective;
 vec3 eyeRay(vec2 uv){
  return orientation*vec3((uv*2.-1.)*perspective,-1.);
 }
`
// Scattering travels only to the visible depth. Sample the sun's static
// shadow cascade in that interval. Run at bloom resolution and filter the
// result with the glow buffer before a depth-weighted composition.
export const scatterCode=positionCode+`
 uniform sampler2D depths;
 uniform sampler2D occluders;
 uniform vec2 clip;
 uniform float scattering;
 uniform vec3 sunshine;
 uniform mat4 sunProjector;
 #include <packing>
 float airborne(){
  if(scattering<.001)return 0.;
  float raw=texture2D(depths,coord).x;
  float eyeDepth=clip.x*clip.y/(clip.y-raw*(clip.y-clip.x));
  vec3 ray=eyeRay(coord);
  float len=min(87.,length(ray)*eyeDepth);
  if(len<1.27)return 0.;
  vec3 d=normalize(ray);
  float a=max(0.,dot(d,sunshine));
  float falloff=.079+.33*pow(a,4.)+.67*pow(a,17.);
  vec3 pos=(sunProjector*vec4(viewpoint,1.)).xyz;
  vec3 delta=(sunProjector*vec4(d*len,0.)).xyz;
  float seed=fract(52.982*fract(.06711056*gl_FragCoord.x+.00583715*gl_FragCoord.y));
  float radiance=0.;
  for(int i=0;i<AIR_SAMPLES;i++){
   float t=(float(i)+seed)/float(AIR_SAMPLES);
   float h=viewpoint.y+d.y*len*t;
   vec3 p=pos+t*delta;
   float light=1.;
   if(p.x>0.&&p.x<1.&&p.y>0.&&p.y<1.&&p.z>0.&&p.z<1.){
    float obstacle=unpackRGBAToDepth(texture2D(occluders,p.xy));
    light=step(p.z-.00052,obstacle);
   }
   float thickness=exp(-.068*max(h,0.))*(1.-t*.291);
   radiance+=light*thickness;
  }
  return min(1.,radiance/float(AIR_SAMPLES)*falloff*scattering*(1.-exp(-len*.046)));
 }
`

const nightPools=`
 vec3 nightLighting(vec3 p,float distanceToEye){
  float x=abs(p.x),z=abs(p.z);
  float block=abs(x-23.);
  vec2 lamp=vec2(x-7.99,min(min(abs(z-7.7),abs(z-35.6)),abs(z-55.)));
  float rr=dot(lamp,lamp)+pow(abs(p.y-4.37)*.84,2.);
  float cyan=exp(-rr*.029);
  float indoor=1.-smoothstep(8.8,11.5,max(block,abs(z-18.)));
  indoor*=float(p.x*p.z<0.)*(1.-smoothstep(4.7,6.,p.y));
  vec3 lit=vec3(.13,.371,.46)*cyan;
  lit+=vec3(.343,.493,.489)*indoor;
  vec2 roof=vec2(abs(x-7.1),z);
  lit+=vec3(.311,.242,.135)*exp(-.032*dot(roof,roof))*(1.-smoothstep(6.,9.,p.y));
  vec2 red=vec2(abs(x-13.92),abs(z-28.41));
  float strip=exp(-.049*dot(red,red))*(1.-smoothstep(4.,10.,p.y));
  lit+=strip*vec3(.681,.111,.049);
  return lit*(1.-smoothstep(24.,74.,distanceToEye));
 }
`

export const relight=positionCode+nightPools+`
 uniform vec3 airTint;
 uniform vec3 mistColor;
 uniform vec3 skyLight;
 uniform vec4 conditions;
 uniform vec2 illumination;
 uniform float cloudCover;
 uniform float inSmoke;
 vec3 medium(vec3 c,vec3 p,vec3 ray,float z,float air){
  float residual=1.-inSmoke;
  float sceneDepth=1.-smoothstep(280.,348.,z);
  float distanceToEye=length(ray)*z;
  float scatter=air*min(1.,z*.35);
  float horizon=pow(max(0.,1.-abs(normalize(ray).y)),5.);
  float heightFog=exp(-.088*max(p.y,0.));
  float groundHaze=heightFog*(1.-exp(-distanceToEye*.0096));
  if(conditions.z>.5){
   if(sceneDepth>0.){
    vec3 light=nightLighting(p,distanceToEye);
    c*=1.+light*residual;
    c+=vec3(.002,.006,.009)*light*residual;
   }
   c=mix(c,vec3(.049,.124,.194),groundHaze*sceneDepth*(.104+.087*cloudCover)*residual);
  }else{
   float tilt=max(0.,dot(normalize(ray),skyLight));
   float glow=pow(tilt,36.);
   float mixFog=groundHaze*sceneDepth*(.105+.168*cloudCover);
   float traces=conditions.y>.5?.123:conditions.w>.5?.157:.296;
   c=mix(c,mistColor,mixFog*residual);
   c+=airTint*residual*(scatter*traces+horizon*glow*illumination.x*.091);
   c+=airTint*glow*.068*residual*(1.-cloudCover)*sceneDepth*smoothstep(3.,62.,distanceToEye);
   if(conditions.y>.5){
    vec2 command=abs(p.xz);
    float inner=(1.-smoothstep(8.85,10.078,max(command.x,command.y)))*(1.-smoothstep(4.4,5.,p.y));
    float line=1.-smoothstep(.71,2.,abs(mod(p.x+2.,4.)-2.));
    c*=1.+vec3(.173,.297,.347)*inner*residual*(.71+.48*line);
   }
  }
  return c;
 }
`

export class Atmosphere{
 constructor(view){
  const {camera}=view
  const orientation=new T.Matrix3()
  const perspective=new T.Vector2()
  const atmosphere=this.fields={
   viewpoint:{value:camera.position},orientation:{value:orientation},perspective:{value:perspective},
   clip:{value:new T.Vector2(camera.near,camera.far)},
   sunshine:{value:view.sun.position.clone().normalize()},
   sunProjector:{value:view.sun.shadow.matrix},
   occluders:{value:null},
   scattering:{value:0}
  }
  this.tone={
   viewpoint:atmosphere.viewpoint,orientation:atmosphere.orientation,perspective:atmosphere.perspective,
   clip:atmosphere.clip,skyLight:atmosphere.sunshine,
   airTint:{value:new T.Vector3(...(view.snow?[.91,1.,1.1]:view.coast?[1.,.92,.751]:[1.,.707,.418]))},
   conditions:{value:new T.Vector4(+(!view.night&&!view.snow&&!view.coast),+view.snow,+view.night,+view.coast)},
   cloudCover:{value:0},mistColor:{value:view.scene.fog.color},
   illumination:{value:new T.Vector2()},inSmoke:{value:0}
  }
 }
 update(view,cam){
  const {tone,fields}=this
  const rain=view.rainfall?.value.y||0
  const sun=view.sun
  fields.occluders.value=sun.shadow.map?.texture||null
  fields.orientation.value.setFromMatrix4(cam.matrixWorld)
  const tangent=Math.tan(cam.fov*Math.PI/360)
  fields.perspective.value.set(tangent*cam.aspect,tangent)
  fields.sunshine.value.copy(sun.position).normalize()
  const strength=view.night||!fields.occluders.value?0:(1.-rain*.867)
  fields.scattering.value=strength
  tone.illumination.value.set(strength,sun.intensity)
  tone.cloudCover.value=rain
  tone.inSmoke.value=view.mist.amount||0
 }
}
