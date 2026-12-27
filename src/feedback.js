import {T,v,paint} from './mesh.js'
import {clamp,rng} from './level.js'
const rand=rng(3682)
const front=v(0,0,1)
function smooth(a,b,t){t=clamp((t-a)/(b-a));return t*t*(3-2*t)}
function markTexture(blast){
 return paint(128,128,(g)=>{
  const grad=g.createRadialGradient(64,64,2,64,64,64)
  grad.addColorStop(0,'#15110cfa');grad.addColorStop(.27,'#1a1918ed')
  grad.addColorStop(.35,blast?'#211c1bd4':'#aaa39ac4');grad.addColorStop(.68,'#201d1c47');grad.addColorStop(1,'#161a2100')
  g.fillStyle=grad;g.fillRect(0,0,128,128)
  g.translate(64,64)
  for(let i=0;i<200;i++){
   g.rotate(rand()*6)
   const r=rand()**2*54
   g.fillStyle=rand()>.8&&!blast?'#f6f5da62':'#06060776'
   g.fillRect(r,0,rand()*9+1,rand()*3)
  }
 })
}
export class Feedback{
 constructor(view){
  this.view=view
  this.indices=[0,0];this.counts=[96,16]
  this.matrix=new T.Object3D()
  this.marks=this.counts.map((count,i)=>{
   const mat=new T.MeshBasicMaterial({map:markTexture(i),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})
   const layer=new T.InstancedMesh(new T.PlaneGeometry(),mat,count)
   layer.count=0;layer.frustumCulled=false;layer.renderOrder=2
   view.scene.add(layer);return layer
  })
  this.debris=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),144)
  this.debris.frustumCulled=false;this.debris.count=0;view.scene.add(this.debris)
  this.fragments=[];this.sprint=0;this.lean=0;this.throw=0;this.land=0;this.lastY=0
  this.muzzle=view.sprite(view.hands,0xffecbb,.15,true)
  this.muzzle.visible=false
 }
 reset(){
  this.fragments.length=0;this.debris.count=0
  this.marks.forEach(m=>m.count=0);this.indices=[0,0];this.throw=this.sprint=this.land=this.lastY=0
 }
 impact(point,o,blast=false){
  const index=+blast,layer=this.marks[index],slot=this.indices[index]++%this.counts[index],dummy=this.matrix
  const n=v(0,1,0)
  if(!blast&&o){
   if(isFinite(o.hp)||['tank','rock','radar'].includes(o.kind))return
   const faces=[point.x-o.left,o.right-point.x,point.y-o.y,o.top-point.y,point.z-o.near,o.far-point.z]
   const face=faces.indexOf(Math.min(...faces))
   if(Math.abs(faces[face])>.01)return
   n.set(0,0,0).setComponent(Math.floor(face/2),face%2?1:-1)
  }else if(point.y>.15&&!blast)return
  dummy.position.set(point.x,blast?.025:point.y,point.z).addScaledVector(n,.019)
  dummy.quaternion.setFromUnitVectors(front,n)
  dummy.rotateZ(rand()*6)
  dummy.scale.setScalar(blast?4+rand()*2:.115+rand()*.09)
  dummy.updateMatrix();layer.setMatrixAt(slot,dummy.matrix);layer.count=Math.min(layer.count+1,this.counts[index])
  layer.instanceMatrix.needsUpdate=true
 }
 event(e,p){
  if(e.type==='shot'&&e.solid&&!e.water&&!e.hit&&e.u===p&&!p.car)this.impact(e.point,e.obj)
  if(e.type==='blast'&&e.point.y>=0&&e.point.y<2.8&&(!e.point.air||e.point.y<.12))this.impact(e.point,null,true)
  if(e.type==='throw')this.throw=1
  if(e.type==='blast'&&e.point.y>=0||e.type==='break'){
   const o=e.o||e.point,y=e.o?e.o.h*.43:e.point.y
   const glass=e.o?.kind==='glass',broken=e.o?.structural
   for(let i=0;i<(glass?71:broken?52:e.o?18:26);i++){
    let r=(.034+rand()*.134)*(e.o?1.24:.78)
    const vel=v(rand()-.5,rand()*.8+.1,rand()-.5).multiplyScalar(e.o?6:14)
    const color=e.o?new T.Color(e.o.color).multiplyScalar(.32+.69*rand()):new T.Color(rand()<.4?0x65503d:0x25231d)
    if(broken){
     r*=1.76;vel.multiplyScalar(1.42)
     this.fragments.push({x:o.x+(rand()-.5)*o.w,y:o.y+rand()*o.h,z:o.z+(rand()-.5)*o.d,vel,r,color,spin:rand()*13,t:0})
    }else if(glass){
     r*=.57;vel.y=rand()*3.2-2
     this.fragments.push({x:o.x,y:y+rand()*2.04-1.05,z:o.z+rand()*5.23-2.61,vel,r,color:color.multiplyScalar(1.77),spin:rand()*19,t:0,glass})
    }else this.fragments.push({x:o.x,y,z:o.z,vel,r,color,spin:rand()*8,t:0})
   }
   if(this.fragments.length>144)this.fragments.splice(0,this.fragments.length-144)
  }
 }
 tick(p,dt){
  const mesh=this.debris,m=this.matrix
  let i=0
  for(let a of this.fragments){
   a.t+=dt
   if(a.t>3)continue
   a.vel.y-=15*dt;a.x+=a.vel.x*dt;a.y+=a.vel.y*dt;a.z+=a.vel.z*dt
   if(a.y<a.r*.37){a.y=a.r*.37;a.vel.y*=-.32;a.vel.x*=.68;a.vel.z*=.68;a.spin*=.66}
   m.position.set(a.x,a.y,a.z);m.rotation.set(a.spin*a.t,a.t*a.spin*.92,a.spin*a.t*.54)
   const s=a.r*clamp(3-a.t)
   m.scale.set(s*1.7,s*(a.glass?.08:.56),s);m.updateMatrix();mesh.setMatrixAt(i,m.matrix);mesh.setColorAt(i,a.color)
   this.fragments[i++]=a
  }
  this.fragments.length=i;mesh.count=i
  if(i){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true}
  const delta=this.lastY-p.y;this.lastY=p.y
  this.land+=((p.vy< -3?.046:0)-this.land)*clamp(dt*13)
  this.land=Math.min(.055,this.land)
  if(delta>.16&&delta<.4)this.land=.028
  this.sprint+=(+p.sprint-this.sprint)*clamp(dt*11);this.throw=Math.max(0,this.throw-dt*2.4)
 }
 weapon(p,model,gun,dt){
  const fraction=p.reload?1-p.reload/gun.reload:0
  const f=smooth(0,.19,fraction)*(1-smooth(.7,1,fraction))
  const roll=this.sprint*(1-p.aim)
  const reach=smooth(0,.18,fraction)*(1-smooth(.73,.93,fraction))
  const pull=smooth(.21,.39,fraction)*(1-smooth(.47,.68,fraction))
  const toss=Math.sin(this.throw*Math.PI)
  model.rotation.y+=.47*roll
  model.rotation.x-=.225*roll+.46*toss+Math.sin(fraction*Math.PI*4)*.044*f
  model.position.y+=-.052*roll-.16*toss-this.land+.085*f
  model.position.z-=.1*f
  if(model.support){
   model.support.position.set(-.024*reach,-.127*reach-.23*pull,.19*reach)
   model.support.rotation.z=.24*reach
   if(model.mag){model.mag.position.y=-pull*.31;model.mag.rotation.x=-.22*pull}
  }
  if(model.pump){
   const phase=1-clamp(p.cool/gun.delay)
   const rack=smooth(.21,.38,phase)*(1-smooth(.43,.58,phase))
   model.pump.position.z=rack*.107
   model.rotation.x+=rack*.05
   model.position.y-=rack*.041
   model.rotation.z+=.39*f
   model.rotation.y-=.22*f
  }
  if(model.grasp){
   model.position.x+=.059*(1-p.aim)
   model.position.y-=.035*(1-p.aim)
   model.position.z-=.089
   model.grasp.position.set(-.054*reach,.17*reach,.38*reach)
   model.rotation.z-=f*.97;model.position.y-=f*.146
  }
  const helping=smooth(0,.17,p.aid)*(1-smooth(.91,1,p.aid))
  model.position.y-=.23*helping
  model.rotation.y+=.38*helping
  const vault=p.vault?Math.sin((1-p.vault/.44)*Math.PI):0
  const swing=p.melee?1-p.melee/.64:0
  const draw=smooth(0,.145,swing)*(1-smooth(.145,.31,swing))
  const thrust=smooth(.1,.29,swing)*(1-smooth(.37,.82,swing))
  const slide=smooth(0,.28,p.slide)
  model.position.x+=.088*draw-.104*thrust+.058*vault
  model.position.y+=-.057*draw+.145*thrust-.134*vault-.032*slide
  model.position.z+=.10*draw-.232*thrust-.1*vault
  model.rotation.z+=.58*thrust-.24*vault+.14*slide
  model.rotation.x-=.32*vault+.115*draw-.095*thrust
  if(model.support&&vault)model.support.position.set(-.098*vault,.14*vault,-.063*vault)
 }
 flame(p){
  this.muzzle.visible=this.view.flash.visible&&!this.view.flashQuiet
  if(this.muzzle.visible){
   this.muzzle.position.copy(this.view.flash.position)
   this.muzzle.scale.set(.095,.33+rand()*.16,1).multiplyScalar(p.car?2.8:p.aim>.55?.49:1)
   this.muzzle.material.rotation=rand()*.7-.35
  }
 }
}
