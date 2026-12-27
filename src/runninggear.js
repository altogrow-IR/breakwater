import {Batch,paint,T,v} from './mesh.js'
import {clamp,rng} from './level.js'

const axle=[-1.55,-.49,.56,1.57],pi=Math.PI
// One wheel geometry, eight transforms, one draw call per carrier.
export function runningGear(car,panel,hull,lite){
 const b=new Batch
 b.mat=hull
 const disc=(color,x,r,d,n=16)=>b.cyl(color,x,0,0,r,d,n,0,pi*.5)
 disc(0x161819,0,.501,.396,lite?16:28)
 disc(0x222325,.18,.46,.089)
 disc(0x0d1012,.218,.358,.074)
 disc(panel,.233,.322,.069)
 disc(0x343a36,.279,.167,.074,10)
 if(!lite){
  disc(0x535953,.306,.109,.062,10)
  for(let i=0;i<21;i++){
   const a=i*pi/10.5
   b.box(i%3?0x27292a:0x2d2c29,0,.517*Math.sin(a),.517*Math.cos(a),.432,.109,.058,-a,.15*(i%2?1:-1))
  }
  for(let i=0;i<9;i++){
   const a=i*pi/4.5
   b.cyl(0x858575,.28,.238*Math.sin(a),.238*Math.cos(a),.025,.036,6,0,pi*.5)
   b.box(0x3d473d,.276,.296*Math.sin(a),.296*Math.cos(a),.028,.044,.037,-a)
  }
  b.box(0xe1b861,.231,.375,0,.019,.037,.096)
 }
 const wheel=b.finish(null,false).children[0]
 const wheels=new T.InstancedMesh(wheel.geometry,hull,8)
 wheels.instanceMatrix.setUsage(T.DynamicDrawUsage)
 wheels.boundingSphere=new T.Sphere(v(0,.55,0),2.89)
 wheels.name='carrier-wheels'
 car.add(wheels)
 const part=new T.Object3D
 let previousTravel,previousYaw
 car.roll=(c)=>{
  if(c.travel===previousTravel&&previousYaw===c.yaw)return
  previousTravel=c.travel;previousYaw=c.yaw
  let i=0
  for(const side of [-1,1])for(const z of axle){
   part.position.set(1.37*side,.55,z)
   const roll=(c.yaw*side*1.37-c.travel)/.546
   part.rotation.set(roll,side<0?pi:0,0,'XYZ')
   part.updateMatrix();wheels.setMatrixAt(i++,part.matrix)
  }
  wheels.instanceMatrix.needsUpdate=true
 }
}

const rand=rng(6111)
const trackMap=()=>paint(96,144,(c,w,h)=>{
 c.fillStyle='#ffffff3f'
 c.fillRect(4,0,86,h)
 c.fillStyle='#fffd'
 for(let j=-5;j<15;j++){
  c.save();c.translate(44,j*16)
  c.rotate(j%2===0?-.13:.13)
  c.fillRect(-39,0,82,9);c.restore()
 }
 c.globalCompositeOperation='destination-out';c.fillStyle='#fff6'
 for(let i=0;i<360;i++)c.fillRect(rand()*w,rand()*h,2+rand()*5,1+rand()*2)
})

// Tracks are laid down in world space and recycled so a long round never
// allocates an unbounded number of decals. The network can skip whole frames.
export class Tracks{
 constructor(view,g){
  this.view=view
  const material=new T.MeshBasicMaterial({color:g.snow?0x465057:0x120f0e,map:trackMap(),transparent:true,opacity:g.snow?.53:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
  this.mesh=new T.InstancedMesh(new T.PlaneGeometry(),material,224)
  this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  this.mesh.layers.set(1)
  this.mesh.frustumCulled=false
  this.mesh.renderOrder=0
  this.pivot=new T.Object3D
  view.scene.add(this.mesh)
  this.reset()
 }
 reset(){
  this.history=[];this.prev=[];this.mesh.count=0
 }
 update(g){
  const t=g.time,view=this.view,life=g.night?10:24
  for(const car of g.cars){
   const last=this.prev[car.team]
   const moved=last?Math.hypot(last.x-car.x,last.z-car.z):0
   const a=car.yaw,s=Math.sin(a),c=Math.cos(a)
   const ref=car.team
   if(!car.hp){this.prev[ref]=null;continue}
   if(car.hp>0&&Math.abs(car.speed)>1.8&&t>=(last?.puff||0)){
    const size=clamp(.19+Math.abs(car.speed)*.071)
    const wet=g.night||g.rain>.54
    const dir=Math.sign(car.speed)
    for(const side of [-1,1]){
     const m=view.effects.acquire(g.snow?0xe0edfa:wet?0x95acbc:0x8c8170,size,false)
     m.position.set(car.x+1.37*c*side-s*1.97*dir,.19,car.z+1.37*s*side+c*1.97*dir)
     m.material.rotation=rand()*pi
     view.particles.push({m,dust:true,vel:v(.4*side*c-s*dir,.47+rand(),.4*side*s+c*dir),alpha:wet?.31:.46,size,age:0,life:wet?.56:.82})
    }
    if(last)last.puff=t+.085
   }
   if(last&&moved<.66&&Math.abs(last.yaw-a)<.21)continue
   this.prev[ref]={x:car.x,z:car.z,yaw:a,puff:last?.puff??0}
   if(!last||moved>3||Math.abs(last.yaw-a)>.84)continue
   for(const side of [-1,1]){
    const dx=side*1.37,x1=last.x+dx*Math.cos(last.yaw),z1=last.z+dx*Math.sin(last.yaw)
    const x=car.x+dx*c,z=car.z+dx*s,len=Math.hypot(x-x1,z-z1)
    this.history.push({x:(x+x1)*.5,z:(z+z1)*.5,a:Math.atan2(x-x1,z-z1),len,t})
   }
  }
  while(this.history.length>224||this.history[0]?.t+life<t)this.history.shift()
  let i=0
  const p=this.pivot
  for(const m of this.history){
   if(Math.abs(m.x-view.camera.position.x)>60||Math.abs(m.z-view.camera.position.z)>60)continue
   const fade=clamp((life-t+m.t)*.26)
   p.position.set(m.x,.022,m.z)
   p.rotation.set(-pi*.5,m.a,0,'YXZ');p.scale.set(.46*fade,m.len+.032,1)
   p.updateMatrix();this.mesh.setMatrixAt(i++,p.matrix)
  }
  this.mesh.count=i;this.mesh.instanceMatrix.needsUpdate=i>0
 }
}
