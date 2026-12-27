import {T} from './mesh.js'
import {density,smokeRadius} from './ordnance.js'
import {clamp} from './level.js'

// The smoke column occludes the world before the first-person pass. Only
// the small amount of haze at arm's length is allowed to wash over the weapon.
export class Mist{
 constructor(view){
  const m=new T.ShaderMaterial({
   transparent:true,depthTest:false,depthWrite:false,
   uniforms:{
    cloud:{value:view.smoke},density:{value:0},look:{value:new T.Vector2()},
    time:{value:0},aspect:{value:1},light:{value:1}
   },
   vertexShader:`
    varying vec2 pos;
    void main(){
     pos=uv;
     gl_Position=vec4(2.*position.xy,0.,1.);
    }`,
   fragmentShader:`
    uniform sampler2D cloud;
    uniform float density,aspect,time,light;
    uniform vec2 look;
    varying vec2 pos;
    void main(){
     vec2 p=(pos-.5)*vec2(aspect,1.)+look;
     float fog=texture2D(cloud,fract(p*.53+time*vec2(.059,-.047))).a;
     fog+=texture2D(cloud,fract(p.yx*vec2(-.69,.68)+time*vec2(-.073,.047))).a;
     fog+=texture2D(cloud,fract(p*1.18+time*vec2(-.032,-.125))).a*.37;
     vec3 tint=vec3(.146,.158,.176)+vec3(.043,.043,.041)*fog+.052*pos.y;
     gl_FragColor=vec4(light*tint,mix(.82,1.,density)*density);
     #include <colorspace_fragment>
    }`
  })
  const quad=this.mesh=new T.Mesh(new T.PlaneGeometry(1,1),m)
  quad.frustumCulled=false;quad.renderOrder=110;quad.visible=false
  view.scene.add(quad)
 }
 update(view,g){
  let amount=0
  const cam=view.camera
  for(const c of g.smokes){
   const {x,y,z}=cam.position
   const d=Math.hypot(x-c.x,z-c.z,(y-c.y-1.44)*1.24)
   amount=Math.max(amount,clamp((smokeRadius*density(g,c)-d)*.56))
  }
  this.mesh.visible=amount>0
  this.amount=amount
  if(amount>0){
   const u=this.mesh.material.uniforms
   u.density.value=amount;u.aspect.value=cam.aspect;u.time.value=g.time
   u.look.value.set(-cam.rotation.y*.56,cam.rotation.x*.62)
   u.light.value=g.night?.54:g.snow?1.38:1-.23*g.rain
  }
 }
}
