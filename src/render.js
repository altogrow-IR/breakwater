import {Platoon,patrolAssets,loadoutLevel} from './platoon.js'
import {facilities} from './sites.js'
import {grove,snowForest,roadside} from './woodland.js'
import {recoilStation} from './weaponStation.js'
import {bindRig,animateRig,resetStride} from './stride.js'
import {RocketModels} from './exhaust.js'
import {Finish} from './grade.js'
import {surfaces} from './surfaces.js'
import {irradiance} from './illumination.js'
import {fieldFabric,Contacts} from './fieldkit.js'
import {Breaches} from './breach.js'
import {Tracks} from './runninggear.js'
import {Footprints} from './footprints.js'
import {Mist} from './fog.js'
import {density} from './ordnance.js'
import {Uplink} from './objective.js'
import {FlightDeck,sensor} from './airview.js'
import {Particles} from './particles.js'
import {weapon,attachment,loadoutKey} from './attachments.js'
import {Resolution} from './performance.js'
import {makePractice} from './drill.js'
import {makeBridge} from './bridge.js'
import {makeCity} from './district.js'
import {T,v,paint,textures,plain} from './mesh.js'
import {makeRidge,snowHeight} from './alpine.js'
import {makePort} from './port.js'
import {patrolFlight,helicopter,TurretCam} from './tern.js'
import {viewgun,vehicle,soldier} from './models.js'
import {guns,clamp,dist,rng} from './level.js'
import {Transients} from './light.js'
import {Feedback} from './feedback.js'
import {weather} from './weather.js'
import {operator} from './infantry.js'
import {finishMaterial} from './material.js'
const random=rng(429)
function puff(smoke=false){
 return paint(128,128,(c,w)=>{
  if(!smoke){
   let g=c.createRadialGradient(64,64,0,64,64,64)
   for(const [d,a] of [[0,1],[.16,.88],[.3,.45],[.62,.084],[1,0]])g.addColorStop(d,'rgba(255,255,255,'+a+')')
   c.fillStyle=g;c.fillRect(0,0,w,w);return
  }
  for(let i=0;i<97;i++){
   let a=random()*6.28,r=random()*41,x=64+Math.cos(a)*r,y=64+Math.sin(a)*r,s=6+random()*17
   let g=c.createRadialGradient(x,y,0,x,y,s)
   g.addColorStop(0,'rgba(245,240,232,.47)');g.addColorStop(1,'rgba(175,178,177,0)')
   c.fillStyle=g;c.fillRect(x-s,y-s,s*2,s*2)
  }
 })
}
export class View{
 constructor(canvas,cfg){
  this.performance=new Resolution()
  this.cfg=cfg;this.initialQuality=cfg.quality
  this.renderer=new T.WebGLRenderer({canvas,antialias:cfg.quality!==0,alpha:false,powerPreference:'high-performance'})
  const r=this.renderer
  r.autoClear=false;r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap
  r.shadowMap.autoUpdate=false;r.shadowMap.needsUpdate=true
  this.scene=new T.Scene;this.camera=new T.PerspectiveCamera(70,1,.055,360)
  this.hands=new T.Scene;this.lens=new T.PerspectiveCamera(55,1,.032,4)
  this.sun=new T.DirectionalLight(0xffe1ba,2.43)
  this.sun.position.set(56,63,-48)
  Object.assign(this.sun.shadow.camera,{near:1,far:225,top:86,bottom:-86,left:-86,right:86})
  const shadowSize=Math.min(r.capabilities.maxTextureSize,[1024,1536,2048,4096][cfg.quality])
  this.sun.shadow.mapSize.set(shadowSize,shadowSize)
  this.sun.shadow.bias=-.00024;this.sun.shadow.normalBias=cfg.quality===3?.024:.041
  this.sun.shadow.radius=cfg.quality===3?1.89:1.15
  this.sun.castShadow=true
  this.scene.add(new T.HemisphereLight(0xc6ddfc,0x9e938b,1.55),this.sun)
  this.scene.fog=new T.FogExp2(0xc1c8c9,.0094)
  const lit=new T.DirectionalLight(0xffe0b4,2.3);lit.position.set(-2,3,-3)
  const fill=new T.DirectionalLight(0xcadffa,1.18);fill.position.set(3,1,2)
  this.hands.add(new T.HemisphereLight(0xd1e1ff,0x88786b,1.55),lit,fill)
  this.glow=puff();this.smoke=puff(true);this.particles=[];this.traces=[];this.effects=new Particles(this)
  this.screen=new T.Vector3;this.shake=0;this.bob=0;this.sway=0;this.drop=0
  this.flashLight=new T.PointLight(0xff953d,0,1);this.hands.add(this.flashLight)
  this.flash=this.sprite(this.hands,0xffb346,.33,true)
  this.flashQuiet=false;this.flash.visible=false;this.fx=new Feedback(this);this.transients=new Transients(this);this.rocketModels=new RocketModels(this)
  this.flare=this.sprite(this.scene,0xffe4b4,175,true)
  this.flare.material.fog=false;this.flare.material.opacity=.37
  this.loadout=loadoutKey(cfg)
  this.guns=guns.map((g,i)=>{const m=viewgun(i,attachment(cfg,i));this.hands.add(m);return m})
  this.resize()
 }
 resize(){
  let w=innerWidth,h=innerHeight
  const scale=[.55,.92,1.2,1.36][this.cfg.quality??1]
  const maxPixels=[[1152,720],[1920,1152],[2560,1440],[3840,2160]][this.cfg.quality??1]
  this.renderer.setPixelRatio(Math.min(devicePixelRatio*scale,maxPixels[0]/w,maxPixels[1]/h)*this.performance.multiplier)
  this.renderer.setSize(w,h,false)
  this.lens.fov=55+clamp(1.15-w/h)*24
  for(let c of [this.camera,this.lens]){c.aspect=w/h;c.updateProjectionMatrix()}
  this.renderer.shadowMap.enabled=this.cfg.quality!==0&&!this.night
  this.renderer.shadowMap.needsUpdate=true
 }
 sprite(parent,color,size,add=false,map=this.glow){
  const s=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending}))
  s.scale.setScalar(size);parent.add(s);return s
 }
 async init(g,loaded){
  this.rush=g.rush;this.coast=g.coast;this.snow=g.snow;this.night=g.night;this.range=g.range
  if(this.cfg.quality>=2)this.finish=new Finish(this)
  const [maps,bank,probe]=await Promise.all([
   textures(g.snow,g.coast,loaded,this.cfg.quality,g.night,g.range),
   g.range?null:patrolAssets(this.cfg.quality),
   this.initialQuality>=2?irradiance(g):null
  ])
  if(probe)this.scene.environment=this.hands.environment=maps.probe=probe
  loaded?.(.7,'装備を準備中')
  this.maps=maps
  // Sphere stays centred on camera and has no parallax.
  this.sky=new T.Mesh(new T.SphereGeometry(285,36,18),new T.MeshBasicMaterial({map:maps.sky,side:T.BackSide,fog:false}))
  this.sky.material.depthWrite=false;this.sky.renderOrder=-1010
  this.sky.scale.x=-1;this.sky.rotation.y=-.22;this.scene.add(this.sky)
  const lite=this.cfg.quality===0
  if(lite){plain.onBeforeCompile=()=>{};plain.customProgramCacheKey=()=>'basic';plain.needsUpdate=true}
  else finishMaterial(plain,'hull',maps)
  if(g.range)makePractice(this,g,maps)
  else if(g.night){makeCity(this,g,maps,lite);this.sun.castShadow=false;this.renderer.shadowMap.enabled=false}
  else if(g.snow)makeRidge(this.scene,g,maps,lite)
  else if(g.coast)makeBridge(this,g,maps,lite)
  else makePort(this.scene,g,maps,lite)
  this.breaches=new Breaches(this,g,maps,lite)
  if(!g.range){
   const site=this.facilities=facilities(this,g,lite)
   const wind=this.wind={value:new T.Vector2()}
   if(g.snow)snowForest(site,snowHeight,lite,wind)
   if(g.coast)grove(site,this.coastalTrees,false,lite,wind)
   roadside(site,g,lite,wind)
   site.commit()
  }
  if(!lite)this.hands.traverse(m=>{if(m.material?.isMeshPhongMaterial)finishMaterial(m.material,'gun',maps)})
  this.mist=new Mist(this)
  this.weather=weather(this);this.sea=this.scene.getObjectByName('sea')
  this.static=g.objects.map(o=>o.mesh);this.localTeam=+(g.me.id>=12)
  this.flags=g.flags.map(f=>f.cloth)
  if(g.rush)this.uplink=new Uplink(this,g)
  this.vehicles=g.cars.map((c,i)=>{
   const car=vehicle(i,lite)
   if(!lite)car.traverse(m=>{if(m.material?.isMeshPhongMaterial)finishMaterial(m.material,'hull',maps)})
   this.scene.add(car)
   const shadow=new T.Mesh(new T.PlaneGeometry(7.6,10),new T.MeshBasicMaterial({map:this.glow,color:0x141317,transparent:true,depthWrite:false,opacity:.9}))
   shadow.rotation.order='YXZ';shadow.rotation.x=-Math.PI/2;this.scene.add(shadow)
   return {car,shadow}
  })
  if(!g.range&&!lite)this.tracks=new Tracks(this,g)
  if(g.snow&&!g.range&&!lite)this.footprints=new Footprints(this)
  if(!g.range)this.flightDeck=new FlightDeck(this)
  if(!g.range){
   this.heli=helicopter(this);this.scene.add(this.heli)
   this.ternCam=new TurretCam(this)
  }
  let soldiers,high
  if(bank)this.platoon=new Platoon(bank,this)
  else{
   soldiers=[soldier(0),soldier(1)];high=lite?soldiers:[operator(0),operator(1)]
  }
  if(!lite&&!bank){
   const fabric=fieldFabric(this)
   for(const model of [...soldiers,...high])model.traverse(o=>{if(o.isMesh)o.material=fabric})
  }
  if(!lite)this.contacts=new Contacts(this)
  this.troops=g.units.map(u=>{
   const m=new T.Group(),skin=this.platoon?.create(u.team,m)
   const levels=skin?[]:[soldiers[u.team].clone(),high[u.team].clone()]
   for(let detail of levels){
    m.add(bindRig(detail))
   }
   this.scene.add(m)
   let shadow=new T.Mesh(new T.PlaneGeometry(2.3,1.8),new T.MeshBasicMaterial({map:this.glow,color:0x101317,transparent:true,depthWrite:false,opacity:.74}))
   shadow.rotation.x=-Math.PI/2;this.scene.add(shadow)
   return {m,shadow,levels,skin}
  })
  this.clouds=[]
  for(const [x,z] of g.range?[]:g.coast?[[-13,-70],[15,67],[47,-62],[-76,-51]]:g.night?[[-35,-53],[13,-32],[-50,26],[45,50],[46,-23]]:g.snow?[[-34,-58],[32,56]]:[[-42,-52],[34,-49],[-56,28],[61,55],[27,73],[-19,-74]]){
   for(let j=0;j<12;j+=lite?3:1){
    const s=this.effects.acquire(0x292d30,12,false)
    this.clouds.push({x,z,s,t:j/12,off:random()})
   }
   for(let j=0;j<(lite?2:5);j++){
    const s=this.effects.acquire(j%2?0xff6614:0xffb337,7,true)
    this.clouds.push({x:x+random()*6-3,z:z+random()*5-2,s,fire:true,off:random()*23})
   }
  }
  this.grenades=Array.from({length:26},()=>{
   let ball=new T.Mesh(new T.SphereGeometry(.114,8,5),new T.MeshLambertMaterial({color:0x545639}))
   this.scene.add(ball);return ball
  })
  this.fogBank=Array.from({length:lite?15:26},(_,i)=>({
   r:Math.sqrt(random())*3.2,a:i*2.4,k:random(),size:4.56+random()*2.31,
   m:this.effects.acquire(i%2?0x929494:0x74777d,6,false)
  }))
  this.bullet=new T.BoxGeometry(.022,.022,1)
  this.casings=[]
  this.shellGeo=new T.CylinderGeometry(.005,.005,.033,8)
  this.shellMat=new T.MeshPhongMaterial({color:0xd79f47,shininess:30})
  surfaces(this)
  this.finish?.prepare(this)
  if(loaded){
   loaded(.92,'描画を準備中')
   await new Promise(resolve=>requestAnimationFrame(resolve))
  }
  this.reset(g)
 }
 dispose(){
  const resources=new Set([this.glow,this.smoke,this.shellGeo,this.shellMat,this.bullet,...Object.values(this.maps||{})])
  for(let root of [this.scene,this.hands])root.traverse(obj=>{
   if(obj.isInstancedMesh)resources.add(obj)
   if(obj.material){resources.add(obj.material);if(obj.material.map)resources.add(obj.material.map)}
   if(obj.geometry&&!obj.isSprite)resources.add(obj.geometry)
  })
  if(this.sea?.material.uniforms?.waves)resources.add(this.sea.material.uniforms.waves.value)
  for(let resource of resources)resource.dispose()
  this.district?.wet.dispose();this.finish?.dispose()
  this.platoon?.dispose()
  this.sun.shadow.dispose()
  // The canvas outlives the renderer between missions. Reset the pixel
  // unpack flags before three creates fallback array/3D textures on it.
  const gl=this.renderer.getContext()
  if(!gl.isContextLost()){
   gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false)
   gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
   gl.pixelStorei(gl.UNPACK_ALIGNMENT,4)
   gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.BROWSER_DEFAULT_WEBGL)
  }
  this.renderer.resetState()
  this.renderer.dispose()
 }
 reset(g){
  this.performance.reset();this.resize();this.tracks?.reset();this.footprints?.reset()
  for(const arr of [this.particles,this.traces,this.casings]){
   for(const o of arr){this.freeEffect(o)}
   arr.length=0
  }
  for(const rig of this.troops)resetStride(rig)
  this.rise=0;this.skid=0;this.flashTime=0;this.drop=0;this.bob=0;this.fx.reset();this.transients.reset();this.rocketModels.reset()
  this.shake=0;this.lag=0
  for(let o of this.static)if(o)o.visible=true
  this.renderer.shadowMap.needsUpdate=true
  this.render(g,0)
 }
 project(p,h=0){
  let v=this.screen.set(p.x,(p.y||0)+h,p.z).project(this.camera)
  return {x:(v.x+1)*innerWidth/2,y:(1-v.y)*innerHeight/2,front:v.z<1&&v.z>0}
 }
 burst(point,n,scale=1){
  for(let i=0;i<n;i++){
   const dust=i%3===0,s=dust?scale*1.3:scale*.32
   const m=this.effects.acquire(dust?0x80796f:i%2?0xff9027:0xffef90,s,!dust)
   m.position.copy(point)
   const vel=v(random()-.5,random()*.8,random()-.5).multiplyScalar((dust?2:9)*scale)
   this.particles.push({m,vel,dust,size:s,life:dust?.7+random():.15+random()*.29,age:0})
  }
 }
 effect(e,p){
  this.fx.event(e,p);this.transients.event(e,p);this.rocketModels.event(e,p)
  if(e.type==='aerial'){
   const a=v().copy(e.origin),b=v().copy(e.point)
   a.y-=1.34
   a.x+=Math.cos(e.u.drone?.yaw||0)*.41
   const m=new T.Mesh(this.bullet,new T.MeshBasicMaterial({color:0xffc55a,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
   m.position.copy(a);m.lookAt(b)
   m.scale.set(4,4,Math.min(9,a.distanceTo(b)*.27));this.scene.add(m)
   this.traces.push({m,a,b,age:0,life:.124})
   if(e.u===p)this.shake=.023
  }
  if(e.type==='pulse'){
   const a=v().copy(e.origin),b=v().copy(e.point)
   const m=new T.Mesh(this.bullet,new T.MeshBasicMaterial({color:0x6beff5,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
   m.position.copy(a);m.lookAt(b);m.scale.set(5,5,Math.min(6,a.distanceTo(b)*.33));this.scene.add(m)
   this.traces.push({m,a,b,age:0,life:.13})
   if(e.u===p)this.shake=.012
   this.burst(b,14,1.13)
  }
  if(e.type==='signalHit')this.shake=.022
  if(e.type==='shot'){
   const {u,point,gun}=e
   const a=v(u.x,u.y+u.eye-.18,u.z),b=v(point.x,point.y,point.z),len=b.distanceTo(a)
   if(u===p){
    this.flashQuiet=!!e.quiet;this.flashTime=e.quiet?.024:.052
    if(!p.car){
     const m=new T.Mesh(this.shellGeo,this.shellMat);m.position.set(.11,-.142,-.38);this.hands.add(m)
     this.casings.push({m,age:0})
    }
    this.shake=Math.max(this.shake,p.car?.013:gun===5?.0094:.0025)
   }else{
    a.x+=Math.sin(u.yaw)*.85;a.z-=Math.cos(u.yaw)*.85
    let m=this.effects.acquire(0xffb044,1.44,true)
    m.position.copy(a);this.particles.push({m,age:0,life:.083,size:e.quiet?.42:1.44})
   }
   if(e.solid&&!e.water&&dist(p,point)<53)this.burst(b.clone().lerp(a,.004),e.hit?2:4,.63)
   if(len>2){
    if(u===p){a.x+=Math.cos(p.yaw)*.21;a.z+=Math.sin(p.yaw)*.21}
    const m=new T.Mesh(this.bullet,new T.MeshBasicMaterial({color:gun===4?0xffb633:0xffdf93,transparent:true,blending:T.AdditiveBlending,depthWrite:false}))
    m.position.copy(a);m.lookAt(b);m.scale.z=Math.min(6,len*.26);this.scene.add(m)
    this.traces.push({m,a,b,age:0,life:clamp(len/360,.058,.25)})
   }
  }
  if(e.type==='splash'){
   const scale=e.minor?.4:1.85
   for(let i=0;i<(e.minor?6:22);i++){
    const size=scale*(.77+random()),m=this.effects.acquire(0xe2f8ff,size,false)
    m.position.copy(e.point)
    const vel=v(random()-.5,1+random()*3,random()-.5).multiplyScalar(3*scale)
    this.particles.push({m,vel,size,dust:true,life:.4+random()*.23,age:0})
   }
  }
  if(e.type==='blast'){
   this.burst(e.point,e.point.burst?15:e.point.fuel?72:32,e.point.burst?1.34:e.point.fuel?5.31:2.7)
   const width=e.point.burst?6.1:e.point.fuel?26:14,m=this.effects.acquire(0xff9937,width,true);m.position.copy(e.point);m.position.y+=1
   this.particles.push({m,age:0,life:e.point.burst?.23:e.point.fuel?.86:.47,size:width})
   if(!p.drone)this.shake=Math.max(this.shake,.057*clamp(1-dist(p,e.point)/32))
  }
  if(e.type==='break'){if(this.static[e.o.id])this.static[e.o.id].visible=false;this.renderer.shadowMap.needsUpdate=true;this.burst(v(e.o.x,1,e.o.z),e.o.structural?32:9,e.o.structural?2.18:1)}
  if(e.type==='hurt')this.shake=.018
  if(e.type==='equip')this.drop=1
 }
 freeEffect(o){
  if(o.m.layer)this.effects.release(o.m)
  else{ o.m.removeFromParent();if(o.life)o.m.material.dispose() }
 }
 updateEffects(dt){
  for(const arr of [this.particles,this.traces,this.casings]){
   for(let i=arr.length-1;i>=0;i--){
    const o=arr[i],m=o.m,t=(o.age+=dt)/(o.life||.57)
    if(t>1){this.freeEffect(o);arr.splice(i,1);continue}
    if(o.a){
     m.position.lerpVectors(o.a,o.b,.15+t*.71);m.material.opacity=.91*(1-t)
    }else if(o.life){
     if(o.vel){m.position.addScaledVector(o.vel,dt);o.vel.y-=(o.dust?.5:8)*dt}
     m.material.opacity=(1-t)*(o.alpha??(o.dust?.54:1));m.scale.setScalar(o.size*(o.dust?1+t*2:1-t*.35))
    }else{
     m.position.x+=dt*1.33;m.position.y+=dt*(1.2-o.age*7);m.rotation.set(t*9,t*5,t*14)
    }
   }
  }
 }
 render(g,dt,input={}){
  if(g.lan){
   for(const o of g.objects)if(this.static[o.id])this.static[o.id].visible=o.hp>0
  }
  const t=g.time,p=g.me,cam=this.camera,aim=p.aim,gun=weapon(p),dead=p.hp<=0
  const j=this.cfg.shake?this.shake:0
  this.shake*=Math.exp(-dt*8)
  this.skid=(this.skid||0)+(Number(p.slide>0)-(this.skid||0))*clamp(dt*10)
  this.rise=(this.rise||0)+(p.y-(this.rise||0))*clamp(dt*(p.vault?19:24))
  if(dead||Math.abs(this.rise-p.y)>1.1)this.rise=p.y
  this.fx.tick(p,dt)
  this.bob+=p.speed*dt*2.1
  const stride=Math.min(p.speed/5,1)*(1-.86*aim)*(p.car?0:1)
  cam.position.set(p.x,this.rise+(dead?.49:p.eye)+Math.sin(this.bob*2)*.022*stride*Number(this.cfg.shake),p.z)
  cam.rotation.set(p.pitch+(random()-.5)*j,-p.yaw+(random()-.5)*j,dead?-.34:this.cfg.shake?Math.cos(this.bob)*stride*.008+this.skid*.105:0,'YXZ')
  cam.fov=(this.cfg.fov+this.fx.sprint*6+this.skid*5)/(1+aim*(gun.zoom-1))
  if(p.drone)sensor(this,p.drone,t,j)
  this.flightDeck?.draw(g)
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  if(this.sea){this.sea.userData.time=t;this.sea.userData.rain=g.rain}
  this.rainfall?.value.set(t,g.rain)
  this.weather(g);this.mist.update(this,g)
  this.sky.position.copy(cam.position)
  for(let o of this.clouds){
   if(o.fire){
    let f=Math.sin(t*8+o.off)+Math.sin(t*13+o.off)
    o.s.position.set(o.x,3+f*.46,o.z);o.s.material.opacity=.75+f*.12;o.s.scale.set(5,11+f*2,1)
   }else{
    let f=(o.t+t*.045)%1,size=10+f*19
    o.s.position.set(o.x+f*17+Math.sin(f*11+o.off)*2,6+f*36,o.z+o.off*4)
    o.s.material.rotation=o.off*5+f*3;o.s.scale.setScalar(size);o.s.material.opacity=.85*(1-f)
   }
  }
  for(const [i,m] of this.flags.entries()){
   if(!m)continue
   let f=g.flags[i];m.visible=!g.relay||g.live===i
   if(!m.visible)continue
   m.material.color.set([0x4eafe5,0xff5524][f.owner]||0xe6e3da)
   let a=m.geometry.attributes.position
   for(let k=0;k<a.count;k++)a.setZ(k,Math.sin(a.getX(k)*4-t*5)*.115*(1.2+a.getX(k)))
   a.needsUpdate=true
  }
  this.uplink?.draw(g)
  this.breaches.update(g);this.transients.draw(g,dt);this.rocketModels.draw(g,dt)
  this.grenades.forEach((m,i)=>{
   const a=g.grenades[i];m.visible=!!a
   if(a){m.position.copy(a);m.material.color.set(a.smoke?0xb7bdbc:0x545639)}
  })
  for(const cloud of g.smokes){
   const f=density(g,cloud),age=t-cloud.start
   for(const {r,a,k,size,m} of this.fogBank){
    const phase=a+age*(.13+k*.11)
    m.position.set(cloud.x+Math.sin(phase)*r*f,cloud.y+.46+k*2.18*f+age*.03,cloud.z+Math.cos(phase)*r*f)
    m.material.rotation=phase;m.material.opacity=(.81+.17*k)*f
    m.scale.setScalar(size*(.4+.68*f))
    m.layer.add(m)
   }
  }
  for(const [i,c] of g.cars.entries()){
   const {car,shadow}=this.vehicles[i],driver=g.units[c.driver]
   car.roll(c);car.position.copy(c);car.rotation.y=-c.yaw;car.visible=shadow.visible=c.driver!==p.id&&c.hp>0
   car.turret.rotation.y=c.yaw-(driver?.yaw??c.yaw)
   car.cradle.rotation.x=driver?.pitch||0
   car.cradle.position.z=-.82+.12*(driver?.recoil||0)**2
   shadow.position.set(c.x,.035,c.z);shadow.rotation.y=-c.yaw
   if(c.hp>0&&c.hp<115&&random()<dt*5&&car.visible){
    const m=this.effects.acquire(0x262727,2,false)
    m.position.set(c.x,2,c.z)
    this.particles.push({m,vel:v(.34,2.9,.075),dust:true,size:2,age:0,life:2.7})
   }
  }
  this.tracks?.update(g)
  if(!g.range)patrolFlight(this,g)
  this.platoon?.refresh(this.cfg.contrast,g.rain)
  for(let u of g.units){
   const {m,shadow,skin}=this.troops[u.id]
   m.visible=shadow.visible=(u!==p||!!p.drone)&&!u.car&&(u.hp>0||u.rescuable||u.respawn>3)
   if(!m.visible)continue
   const distance=Math.hypot(u.x-cam.position.x,u.y+.98-cam.position.y,u.z-cam.position.z)
   const lod=loadoutLevel(this.cfg.quality,distance,Math.min(4,this.cfg.fov/cam.fov),skin?.level)
   if(skin)this.platoon.equip(skin,u,lod)
   animateRig(this.troops[u.id],u,t,lod>0)
  }
  this.footprints?.draw(g)
  this.contacts?.draw(g)
  this.guns.forEach((m,i)=>m.visible=i===p.gun&&!p.drone)
  this.ternCam?.update(this,p.drone,t)
  for(const shell of this.casings)shell.m.visible=!p.drone
  let model=this.guns[p.gun]
  const f=p.reload?Math.sin(Math.PI*p.reload/gun.reload):0
  this.drop=Math.max(0,this.drop-dt*3.5)
  this.sway+=((input.x||0)*.035-this.sway)*Math.min(1,dt*8)
  const aspect=Math.min(1,cam.aspect/1.23)
  model.position.set((.247*aspect+Math.sin(this.bob)*stride*.014-this.sway)*(1-aim)+.046*f,
   -.296+(.296-model.center)*aim-.03*f-.12*this.drop+(p.car?-.046:0)+Math.cos(this.bob*2)*stride*.008,
   -.185+aim*.162+p.recoil*.034)
  model.rotation.set(.035*(1-aim)+p.recoil*gun.kick*2+.42*f-.32*this.drop,(.16+this.sway)*(1-aim)-.42*f,-.055*(1-aim)+f*.87-this.sway)
  if(p.car)recoilStation(model,p,g.car,this.cfg)
  else this.fx.weapon(p,model,gun,dt)
  if(model.pane)model.pane.material.opacity=.72-.37*aim
  this.flash.visible=this.flashTime>0&&!dead&&!p.drone
  this.flashTime=(this.flashTime||0)-dt
  this.flashLight.intensity=this.flash.visible?(gun.quiet?.047:p.gun===5?.67:p.gun===6?.84:.38):0
  if(this.flash.visible){
   this.flash.position.set(p.car?.457*model.side:0,0,model.muzzle-.116).applyEuler(model.rotation).add(model.position)
   this.flash.scale.setScalar((p.car?1.43:p.gun===6?.85:gun.quiet?.12:.44+random()*.15)*(1-aim*.62));this.flashLight.position.copy(this.flash.position);this.flashLight.position.z+=.33
  }
  this.fx.flame(p)
  this.updateEffects(dt)
  this.effects.draw(this.clouds,this.particles)
  const r=this.renderer
  if(g.range)this.rangeTick(g)
  this.wind?.value.set(g.time,g.rain)
  this.facilities?.update(g,cam)
  this.district?.update(g)
  if(this.finish&&this.cfg.quality>=2)this.finish.draw(this,cam)
  else{r.clear();r.render(this.scene,cam)}
  if(!dead&&(!p.drone&&!(aim>.94&&p.gun===2)||p.drone?.heavy)){r.clearDepth();r.render(this.hands,this.lens)}
 }
}
