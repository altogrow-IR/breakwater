import {T,v,paint} from './mesh.js'
import {rng} from './level.js'
import {wear} from './pavement.js'
// Hand-painted road markings and ambient contact around each building.
function markings(level){
 const rand=rng(17)
 return paint(2048,2048,c=>{
  c.scale(2048/126,2048/150);c.translate(63,75)
  c.fillStyle='#bbbbad'
  for(let s of [-1,1]){
   for(let z of [-67,9]){
    c.fillRect(s*10.6,z,.13,58);c.fillRect(s*10.9,z,.13,58)
    for(let j=0;j<56;j+=5)c.fillRect(s*5.3,z+j,.13,2.54)
    c.fillStyle='#b08745';c.fillRect(s*.17,z,.14,58);c.fillStyle='#a5a8a2'
   }
   for(let x=-10;x<=10;x+=1.37)c.fillRect(x,8.27*s,.69,3.77*s)
   for(let z=-6;z<7;z+=1.12)c.fillRect(11.9*s,z,2.94*s,.52)
   for(let x of [-63,15]){
    c.fillRect(x,6.4*s,48,.21)
    for(let j=0;j<=44;j+=5)c.fillRect(x+j,0,2.54,.16)
   }
   for(let x of [-7.9,-2.56,2.56,7.9]){
    c.save()
    c.translate(x,16.2*s);if(s<0)c.rotate(Math.PI)
    c.fillRect(-.22,-1.37,.44,3.65)
    c.beginPath();c.moveTo(-.87,-.56);c.lineTo(.87,-.56);c.lineTo(0,-2.35);c.closePath();c.fill();c.restore()
   }
   for(let i=0;i<5;i++)for(let z=-50;z<60;z+=14){
    c.fillStyle='#12191c';c.fillRect(10*s,z+i*.12,.44,.055)
   }
  }
  for(const f of level.flags){
   c.beginPath();c.strokeStyle='#ffd07695';c.setLineDash([1.18,.54]);c.lineWidth=.113;c.arc(f.x,f.z,8,0,Math.PI*2);c.stroke()
  }
  for(const o of level.objects)if(!o.y&&!isFinite(o.hp)){
   c.fillStyle='#02071115'
   for(let i=0;i<9;i++){let k=i*i*.014;c.fillRect(o.left-k,o.near-k,o.w+2*k,o.d+2*k)}
  }
  wear(c,99,125,7872)
  c.globalCompositeOperation='destination-out';c.fillStyle='#0006'
  for(let i=0;i<29000;i++)c.fillRect(rand()*104-52,rand()*130-65,.016+rand()*.122,.018+rand()*.18)
 })
}
// The road projects the actual buildings and passing train rendered from
// below the ground. A roughness texture breaks up the long reflections.
export function wetStreet(view,g,maps,lite){
 const target=new T.WebGLRenderTarget(384,216,{depthBuffer:true,stencilBuffer:false})
 const camera=new T.PerspectiveCamera(),projector=new T.Matrix4()
 camera.layers.enable(2)
 const uniform={
  asphalt:{value:maps.ground},debris:{value:maps.debris},stencil:{value:markings(g)},
  surface:{value:maps.groundNR||null},
  sceneLight:{value:target.texture},projector:{value:projector},
  storm:{value:g.rain},time:{value:0},
  flares:{value:[new T.Vector4(),new T.Vector4()]}
 }
 const material=new T.ShaderMaterial({
  uniforms:uniform,defines:{LOCAL_REFLECTION:lite?0:1,SURFACE_DETAIL:maps.groundNR?1:0},
  vertexShader:`
    varying vec3 world;
    varying vec2 uv0;
    varying vec4 projected;
    uniform mat4 projector;
    void main(){
     vec4 wp=modelMatrix*vec4(position,1.);
     world=wp.xyz;uv0=uv;
     projected=projector*wp;
     gl_Position=projectionMatrix*viewMatrix*wp;
    }`,
  fragmentShader:`
    uniform sampler2D asphalt;
    uniform sampler2D surface;
    uniform sampler2D debris;
    uniform sampler2D stencil;
    uniform sampler2D sceneLight;
    uniform float storm;
    uniform float time;
    uniform vec4 flares[2];
    varying vec4 projected;
    varying vec3 world;
    varying vec2 uv0;
    float spot(vec2 p,vec2 axis){vec2 a=(p-axis)*vec2(.14,.11);return 1./(1.+dot(a,a));}
    void main(){
     vec2 p=world.xz;
     vec3 v=normalize(cameraPosition-world);
     vec3 pavement=texture2D(asphalt,p*.116).rgb;
     vec3 line=texture2D(stencil,uv0).rgb;
     float cover=texture2D(stencil,uv0).a;
     vec3 gravel=texture2D(debris,p*.092).rgb;
     vec3 pool=texture2D(debris,p*.031+vec2(.26,.09)).rgb;
     float water=smoothstep(.1,.285,pool.g+storm*.084);
     #if SURFACE_DETAIL
     vec3 sampleNR=texture2D(surface,p*.116).rgb;
     vec2 normalXY=sampleNR.rg*2.-1.;
     float slick=smoothstep(.087,.303,pool.g+.14*storm-.084*sampleNR.b);
     water=max(water,slick*.737);
     pavement*=.95+.093*sampleNR.b+.33*normalXY.y;
     #endif
     bool inside=(p.x*p.y<0.&&abs(abs(p.x)-23.)<9.39&&abs(abs(p.y)-18.)<9.26);
     if(inside){
      vec2 tile=abs(fract(p*1.32)-.5);
      float edge=smoothstep(.473,.493,max(tile.x,tile.y));
      float tone=.61+.44*gravel.g;
      pavement=mix(vec3(.41,.48,.5)*tone,vec3(.051),edge*.77);
      float guide=smoothstep(.27,.29,abs(abs(p.x)-23.));
      if(guide<1.)pavement=mix(vec3(.59,.37,.067)*(.71+sin(p.y*82.)*.12),pavement,guide);
      cover=0.;water=.64;
      #if SURFACE_DETAIL
      normalXY=vec2(edge*.21+gravel.r*.011,gravel.g*.016);
      #endif
     }
     float flicker=sin(time*1.6+gravel.g*74.+p.x*7.2+p.y*6.9);
     float rough=dot(gravel,vec3(.63,2.,.55));
     vec3 surface=mix(pavement*.61,line*.53,cover*.88);
     surface*=.51+rough*.64;
     vec3 light=vec3(.104,.159,.24);
     light+=vec3(.06,.34,.44)*(spot(p,vec2(-13.,18.))+spot(-p,vec2(-13.,18.)));
     light+=vec3(.47,.091,.038)*(spot(p,vec2(15.,28.))+spot(-p,vec2(15.,28.)));
     light+=vec3(.23,.28,.28)*(spot(p,vec2(-4.,3.))+spot(-p,vec2(-4.,3.)));
     light+=vec3(.088,.24,.27)*(spot(p,vec2(-10.,46.))+spot(-p,vec2(-10.,46.)));
     #if LOCAL_REFLECTION
     for(int i=0;i<2;i++){
      vec4 lamp=flares[i];
      vec3 delta=lamp.xyz-world;
      float d2=dot(delta,delta);
      float attenuation=lamp.w/(1.+d2);
      float angle=clamp(delta.y*inversesqrt(max(d2,.02)),0.,1.);
      light+=vec3(.74,.29,.09)*attenuation*angle;
     }
     #endif
     vec3 color=surface*light;
     if(inside)color*=vec3(1.4,1.12,.86);
     float fresnel=pow(1.-abs(v.y),2.6);
     #if LOCAL_REFLECTION
     vec2 m=projected.xy/projected.w*.5+.5;
     vec2 bump=vec2(gravel.r-gravel.b,gravel.g-.19)*(.083-.055*water);
     bump.y+=.0016*storm*flicker;
     #if SURFACE_DETAIL
     bump+=normalXY*(.134-.086*water);
     if(storm>.07&&!inside){
      vec2 uv=p*2.853;
      vec2 flow=fract(uv)-.5;
      float id=fract(sin(dot(floor(uv),vec2(33.379,25.638)))*713.366);
      float t=fract(id+time*1.86);
      float phase=length(flow)-t*.468;
      float ripple=(1.-smoothstep(.009,.158,abs(phase)))*sin(phase*53.);
      float wake=water*(1.-t)*ripple*storm;
      bump+=wake*flow*.066;
      color+=vec3(.019,.041,.052)*abs(wake);
     }
     #endif
     vec2 stretch=vec2(0.,.0035+.009*(1.-water));
     vec3 shine=texture2D(sceneLight,m+bump).rgb*.52;
     shine+=texture2D(sceneLight,m+bump+stretch).rgb*.24;
     shine+=texture2D(sceneLight,m+bump-stretch).rgb*.24;
     float fades=smoothstep(0.,.09,min(min(m.x,1.-m.x),min(m.y,1.-m.y)));
     color+=shine*(.048+.37*fresnel)*(.48+.59*water)*(.42+.7*storm)*fades;
     #else
     color+=light*water*rough*.105*fresnel;
     #endif
     float fog=1.-exp(-.000145*dot(world-cameraPosition,world-cameraPosition));
     color=mix(color,vec3(.025,.056,.091),fog);
     gl_FragColor=vec4(color,1.);
     #include <colorspace_fragment>
    }`
 })
 const ground=new T.Mesh(new T.PlaneGeometry(126,150),material)
 const cityFloor=new T.Mesh(new T.PlaneGeometry(424,424),new T.MeshBasicMaterial({color:0x17232a}))
 cityFloor.position.y=-.65;cityFloor.rotation.x=-Math.PI*.5;view.scene.add(cityFloor)
 ground.rotation.x=-Math.PI/2;view.scene.add(ground)
 const look=v(),up=v(),y=new T.Vector3(0,1,0)
 let last=-1,prevYaw=0,prevPitch=0
 const size=new T.Vector2(),lastEye=v()
 const actors=[]
 return {
  update(b){
   uniform.storm.value=b.rain;uniform.time.value=b.time
   for(let i=0;i<2;i++){
    const f=view.transients.lamps[i]
    const p=uniform.flares.value[i]
    if(f)p.set(f.position.x,f.position.y,f.position.z,f.intensity)
    else p.set(0,0,0,0)
   }
   if(lite||view.cfg.quality===0)return
   const r=view.renderer,cam=view.camera
   const hi=view.cfg.quality>=2,ultra=view.cfg.quality===3
   const motion=Math.abs(cam.rotation.y-prevYaw)+Math.abs(cam.rotation.x-prevPitch)
   const interval=ultra?0:hi?1/32:.066
   if(b.time>last&&b.time-last<interval&&motion<(hi?.016:.034)&&lastEye.distanceToSquared(cam.position)<.047)return
   lastEye.copy(cam.position)
   last=b.time;prevYaw=cam.rotation.y;prevPitch=cam.rotation.x
   r.getDrawingBufferSize(size)
   const scale=Math.min(ultra?.631:hi?.53:.34,(ultra?1408:920)/size.x)
   target.setSize(Math.max(176,Math.round(size.x*scale)),Math.max(108,Math.round(size.y*scale)))
   camera.position.copy(cam.position).reflect(y)
   cam.getWorldDirection(look).reflect(y)
   up.set(0,1,0).applyQuaternion(cam.quaternion).reflect(y)
   camera.up.copy(up)
   camera.lookAt(look.add(camera.position))
   camera.projectionMatrix.copy(cam.projectionMatrix)
   camera.updateMatrixWorld()
   projector.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   const old=r.getRenderTarget()
   ground.visible=cityFloor.visible=false
   // Broad, rough road reflections cannot resolve finger or pocket detail.
   // Keep the exact animation and weapon but use the silhouette index set.
   for(const rig of view.troops){
    if(!rig.m.visible||!rig.skin)continue
    const range=rig.m.position.distanceToSquared(cam.position)
    const {body,silhouette}=rig.skin
    if(range>4096){body.visible=false;actors.push(body);continue}
    if(body.geometry===silhouette||ultra&&range<16)continue
    body.streetOriginal=body.geometry
    body.geometry=silhouette
    actors.push(body)
   }
   try{
    r.setRenderTarget(target);r.clear();r.render(view.scene,camera)
   }finally{
    for(const body of actors){
     if(!body.visible)body.visible=true
     else{body.geometry=body.streetOriginal;body.streetOriginal=null}
    }
    actors.length=0
    r.setRenderTarget(old);ground.visible=cityFloor.visible=true
   }
  },
  dispose(){target.dispose();uniform.stencil.value.dispose()}
 }
}
