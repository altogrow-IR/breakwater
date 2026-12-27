import {inShop} from './city.js'
import {T,v} from './mesh.js'
import {rng,clamp} from './level.js'
const cloud=new T.Color(0x546977),clear=new T.Color(0xc1c8c9)
const day=new T.Color(0xffdebb),storm=new T.Color(0xb0c5da)
const pale=new T.Color(0x9baabb),white=new T.Color(0xffffff)
export function weather(view){
 const random=rng(782)
 const winter=view.snow
 const count=view.cfg.quality===0?580:1900
 const coords=new Float32Array(count*6),drops=[]
 for(let i=0;i<count;i++)drops.push([random()*42-21,random()*17,random()*42-21,12+random()*6])
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(coords,3).setUsage(T.DynamicDrawUsage))
 const streaks=winter?new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.055,transparent:true,depthWrite:false})):new T.LineSegments(geo,new T.LineBasicMaterial({color:0xd2ecff,transparent:true,opacity:.3,depthWrite:false}))
 streaks.frustumCulled=false;view.scene.add(streaks)
 const sky=view.sky.material
 const hemi=view.scene.children.find(s=>s.isHemisphereLight)
 const sun=view.sun
 const lamp=view.hands.children.find(o=>o.isHemisphereLight)
 const [key,rim]=view.hands.children.filter(o=>o.isDirectionalLight)
 if(winter){
  // Fade the bottom of the snow panorama into the same atmosphere as
  // the terrain. UV height on the sky sphere is invariant to camera pitch.
  sky.onBeforeCompile=program=>{
   program.uniforms.snowHorizon={value:view.scene.fog.color}
   program.fragmentShader='uniform vec3 snowHorizon;\n'+program.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.rgb=mix(snowHorizon,diffuseColor.rgb,smoothstep(.496,.577,vMapUv.y));
   `)
  }
 }
 return g=>{
  const t=g.time,w=g.rain
  const lightning=view.cfg.shake&&g.flash>0?(g.flash>.34?1:g.flash<.24?g.flash*2:0):0
  view.scene.fog.color.copy(clear).lerp(cloud,w).lerp(white,lightning*.36)
  view.scene.fog.density=.0094+w*.0062
  if(winter){
   view.scene.fog.color.set(0xd6e0e8).lerp(pale,w*.53)
   view.scene.fog.density=.006+w*.012
  }
  sun.intensity=2.54-w*1.51+lightning*1.95
  sun.color.copy(winter?white:day).lerp(storm,w)
  hemi.intensity=1.55-w*.25+lightning*1.76
  sky.color.copy(white).lerp(pale,w).multiplyScalar(1+lightning*.55)
  view.flare.material.opacity=.35*(1-w)
  view.sky.rotation.y=winter?-1.07:-.22-t*.00059
  if(g.coast){
   view.scene.fog.color.set(0xb9d7ea).lerp(cloud,w).lerp(white,lightning*.39)
   view.scene.fog.density=.00655+w*.0089
   sun.color.set(0xfff0d4).lerp(storm,w)
   sun.intensity=2.65-1.54*w+lightning*2.2
   hemi.intensity=1.79-.48*w+lightning*1.62
   hemi.groundColor.set(0x9db0b6)
   view.sky.rotation.y=-1.36
   view.flare.material.opacity=.18*(1-w)
   view.channel?.(t,w)
  }
  if(winter){
   lamp.color.set(0xc9ddff);lamp.groundColor.set(0xb6c7d6)
   lamp.intensity=1.75-w*.43;key.color.set(0xfafafa)
   key.intensity=1.98-w*.92;rim.intensity=1.12-.32*w
  }else if(g.night){
   const p=g.me.drone||g.me
   const store=inShop(p)&&p.y<5,roof=Math.abs(p.z)<4.4&&p.y<9
   const light=clamp(.5+.5*Math.cos(p.z*.81+p.x*.31))
   lamp.color.set(0x97c6ec);lamp.groundColor.set(0x606e83)
   lamp.intensity=1.37+.85*lightning
   key.color.set(store?0xffd5aa:0x9bc9f0)
   key.intensity=(store?1.58:roof?.72:1.42)+lightning*1.5
   rim.color.set(0xffad72);rim.intensity=light*(store?1.2:.81)+.31
  }else{
   lamp.intensity=1.55-.4*w+lightning*1.4;key.intensity=2.3-w*1.13+lightning
   key.color.copy(day).lerp(storm,w)
  }
  if(g.night){
   view.scene.fog.color.set(0x284059).lerp(white,lightning*.28)
   view.scene.fog.density=.012+w*.003
   sun.intensity=1.25+lightning*3.2
   sun.color.set(0x96cdef)
   hemi.intensity=1.32+lightning*1.95
   hemi.color.set(0xa6c5e8)
   sky.color.set(0x375276).multiplyScalar(.52+lightning*.89)
   view.flare.material.opacity=0
  }
  streaks.visible=w>.035
  if(!streaks.visible)return
  const p=g.me.drone||g.me
  for(let i=0;i<count;i++){
   let [x0,y0,z0,speed]=drops[i]
   const x=x0+Math.round((p.x-x0)/42)*42,y=(g.me.drone?p.y-5:0)+17-(y0+t*speed)%17,z=z0+Math.round((p.z-z0)/42)*42
   const k=i*6
   if(winter){
    const h=(g.me.drone?p.y-5:0)+17-(y0+t*speed*.16)%17
    coords[k]=x+Math.sin(t+i)*.38-h*.4;coords[k+1]=h;coords[k+2]=z
    coords[k+3]=x+2-h*.21;coords[k+4]=g.me.drone?h+1:(h+7)%17;coords[k+5]=z+.76
    if(Math.abs(z)<10.6&&Math.abs(coords[k])<10.6&&h<4.6)coords[k+1]=-2
    if(Math.abs(z+.76)<10.6&&Math.abs(coords[k+3])<10.6&&coords[k+4]<4.6)coords[k+4]=-2
    continue
   }
   coords[k]=x-y*.145;coords[k+1]=y;coords[k+2]=z
   if(g.night&&((Math.abs(z)<3.85&&y<8.7)||(y<5.2&&inShop({x:coords[k],z})))){
    coords[k+1]=coords[k+4]=-2;coords[k+3]=coords[k];coords[k+5]=z;continue
   }
   coords[k+3]=coords[k]+.065;coords[k+4]=y-.46;coords[k+5]=z
  }
  geo.attributes.position.needsUpdate=true
  streaks.material.opacity=(winter?.78:.26)*w
 }
}
// The port surface uses layered wave normals and reflects the low sun.
export function water(maps,lite){
 const material=new T.ShaderMaterial({uniforms:{time:{value:0},storm:{value:0},
  seaNoise:{value:maps.rough},sky:{value:maps.sky}},
  defines:{HARBOR_DETAIL:lite?0:1},
  vertexShader:`
  varying vec3 wp;
  uniform float time,storm;
  void main(){
   vec4 pos=modelMatrix*vec4(position,1.);
   #if HARBOR_DETAIL
   pos.y+=(sin(pos.x*.48-pos.z*.55+time*.73)*.067+sin(pos.z*.98+pos.x*.273-time*.895)*.053)*(1.+storm*.771);
   #endif
   wp=pos.xyz;
   gl_Position=projectionMatrix*viewMatrix*pos;
  }`,
  fragmentShader:`
  varying vec3 wp;
  uniform float time;
  uniform float storm;
  uniform sampler2D seaNoise,sky;
  float ripples(vec2 p){
   float base=sin(p.x*2.1+time*1.5+p.y*.8)*.049+sin(p.y*5.4+p.x*4.2-time*2.5)*.016+sin(p.x*13.7+p.y*5.2+time*3.2)*.008;
   #if HARBOR_DETAIL
   base+=.206*texture2D(seaNoise,p*vec2(.041,.117)+time*vec2(.004,-.011)).g;
   base+=.26*texture2D(seaNoise,p.yx*vec2(.019,.042)-time*vec2(.002,-.006)).g;
   #endif
   return base;
  }
  void main(){
   vec2 p=wp.xz;
   vec3 ray=normalize(cameraPosition-wp);
   float h=ripples(p);
   vec3 n=normalize(vec3((h-ripples(p+vec2(.05,0.)))*15.,1.,(h-ripples(p+vec2(0.,.05)))*15.));
   vec3 r=reflect(-ray,n);
   float horizon=smoothstep(-.11,.32,r.y);
   vec3 water=mix(vec3(.047,.091,.122),vec3(.48,.60,.72),horizon);
   water=mix(water,vec3(.017,.071,.099),max(.17,dot(n,ray)));
   #if HARBOR_DETAIL
   vec2 skyUV=vec2(.5+atan(r.z,r.x)*.15915494+.035,.5+asin(abs(r.y))*.31830989);
   vec3 image=texture2D(sky,skyUV).rgb;
   // Reflect the nearby hull at the actual waterline. Large ripples reveal
   // the red antifouling paint, individual bays and the light bridge above.
   float t=(77.935-wp.x)/max(.019,r.x);
   vec2 hull=wp.zy+t*r.zy;
   float inside=step(.0,t)*step(.02,r.x)*step(-55.5,hull.x)*step(hull.x,47.5)*step(-2.71,hull.y);
   float gantry=step(abs(hull.x+43.),5.8);
   float cargo=step(-36.,hull.x);
   float edge=step(hull.y,mix(6.31,15.01,gantry+cargo*.683));
   vec3 ship=mix(vec3(.29,.039,.024),vec3(.012,.037,.058),step(.61,hull.y));
   vec2 coord=(hull-vec2(-36.,6.3))/vec2(12.,2.67);
   float seed=fract(sin(dot(floor(coord),vec2(63.211,19.387)))*13851.78);
   vec3 paint=mix(vec3(.042,.11,.152),vec3(.364,.122,.047),seed);
   ship=mix(ship,mix(paint,vec3(.565,.56,.46),gantry),step(6.31,hull.y));
   image=mix(image,ship,inside*edge*.86);
   float fresnel=pow(1.-clamp(dot(n,ray),0.,1.),3.57);
   water=mix(water,vec3(.019,.107,.11),.34);
   water=mix(water,image,(.087+.71*fresnel)*(1.-storm*.32));
   float berth=abs(wp.x-49.33)+max(0.,abs(wp.z)-62.);
   float keel=length(max(abs(wp.xz-vec2(86.,-4.))-vec2(8.09,51.54),vec2(0.)));
   float distanceToEdge=min(berth,keel);
   float foam=texture2D(seaNoise,wp.xz*.165+time*vec2(-.021,.017)).r;
   float roll=sin(time*1.55+distanceToEdge*3.47+h*12.5);
   float margin=1.-smoothstep(.092,1.61+storm*2.,distanceToEdge+roll*.321);
   float froth=margin*(.086+.61*smoothstep(.175,.419,foam+.115*roll+.57*h));
   water*=.51+.49*smoothstep(.11,3.95,distanceToEdge);
   water=mix(water,vec3(.61,.751,.697),froth);
   #endif
   float spec=pow(max(0.,dot(r,normalize(vec3(.7,.79,-.6)))),111.);
   float d=distance(cameraPosition,wp);
   float fog=1.-exp(-d*d*pow(.0076+.0062*storm,2.));
   vec3 sea=(water+spec*vec3(1.,.74,.49))*(1.-.52*storm);
   gl_FragColor=vec4(mix(sea,mix(vec3(.51,.57,.61),vec3(.088,.16,.23),storm),fog),1.);
   #include <colorspace_fragment>
  }`})
 const mesh=new T.Mesh(new T.PlaneGeometry(480,480,lite?1:59,lite?1:67),material)
 mesh.rotation.x=-Math.PI/2;mesh.position.y=-2
 mesh.onBeforeRender=()=>{material.uniforms.time.value=mesh.userData.time||0;material.uniforms.storm.value=mesh.userData.rain||0}
 mesh.name='sea'
 return mesh
}
