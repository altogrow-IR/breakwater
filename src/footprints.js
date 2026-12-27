import {T,paint} from './mesh.js'
import {rng,clamp} from './level.js'

// Canvas top is the toe (world -Z before yaw). Pale raised edges and
// a soft, blue inner lip surround the individual chevrons of the sole.
function tread(){
 return paint(128,256,c=>{
  const outline=new Path2D('M 64,17 Q 112,17 110,74 L 104,128 Q 96,146 100,170 L 102,219 Q 99,239 67,241 Q 23,239 24,215 L 28,160 Q 29,147 20,116 Q 0,17 64,17')
  c.shadowBlur=6;c.shadowColor='#667e9866';c.strokeStyle='#98b0c859';c.lineWidth=8;c.stroke(outline)
  c.save()
  c.clip(outline);c.fillStyle='#6a89a491';c.fillRect(0,0,128,256)
  c.strokeStyle='#263e5fc7';c.shadowColor='#283d61';c.lineWidth=12;c.stroke(outline)
  c.shadowBlur=1;c.translate(0,1)
  for(let i=0;i<2;i++){
   c.strokeStyle=i?'#273955bd':'#bcceded0'
   c.lineWidth=7
   for(let j=0;j<=10;j++){
    const y=35+j*18+(j>=6?17:0)
    if(j===6)continue
    c.beginPath()
    c.moveTo(21,y-6);c.lineTo(41,y+2);c.lineTo(59,y-4)
    c.moveTo(67,y-4);c.lineTo(82,y+2);c.lineTo(103,y-5);c.stroke()
   }
   c.translate(0,-4)
  }
  c.restore()
  const r=rng(328)
  for(let i=0;i<240;i++){
   const x=r()*128,y=r()*256
   c.fillStyle=r()<.46?'#ffffff67':'#3f649645'
   c.fillRect(x,y,r()*3.67,r()*3.03)
  }
 })
}

const capacity=256
export class SnowTrail{
 constructor(){
  this.reset()
 }
 reset(){
  this.marks=[];this.prev=[]
 }
 stamp(u,x,z,side,t){
  if(Math.abs(x)<10.5&&Math.abs(z)<10.5)return
  const a=u.yaw+side*.091
  this.marks.push({x:x+Math.sin(a)*.051,z:z-Math.cos(a)*.051,a,side,t})
 }
 step(g,troops){
  const {time:t}=g
  for(const u of g.units){
   if(!u.hp||u.y>.014||u.car||u.vault||u.slide||Math.abs(u.vy)>.01||u.drone){
    this.prev[u.id]=null
    continue
   }
   const last=this.prev[u.id],dist=last?Math.hypot(last.x-u.x,last.z-u.z):0
   if(!last||dist>2.75||last.t>t||t-last.t>.6){
    this.prev[u.id]={x:u.x,z:u.z,t,side:1,distance:0,planted:[true,true]}
    continue
   }
   last.x=u.x;last.z=u.z;last.t=t
   if(dist<.00001)continue
   if(u===g.me){
    // The local player has no rendered legs. Accumulate actual distance,
    // including strafe and reverse, instead of advancing a timer at a wall.
    last.distance+=dist
    const stride=.507+.421*clamp(u.speed/7)
    if(last.distance<stride)continue
    last.distance%=stride
    const direction=last.side*-.124
    last.side*=-1
    this.stamp(u,u.x+Math.cos(u.yaw)*direction,u.z+Math.sin(u.yaw)*direction,last.side,t)
   }else{
    const rig=troops[u.id]
    if(rig.time!==t)continue
    for(let j=0;j<2;j++){
     const foot=rig.feet[j]
     if(!last.planted[j]&&foot.pressure>=.965)this.stamp(u,foot.x,foot.z,j?1:-1,t)
     if(foot.pressure<.871)last.planted[j]=false
     else if(foot.pressure>=.965)last.planted[j]=true
    }
   }
  }
  const life=30-16*g.rain
  while(this.marks.length>capacity||this.marks[0]?.t+life<t)this.marks.shift()
  return life
 }
}

export class Footprints extends SnowTrail{
 constructor(view){
  super()
  this.view=view
  const material=new T.MeshLambertMaterial({map:tread(),transparent:true,opacity:.49,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
  // A positive scale is needed for instancing, so both soles share a print.
  const mesh=this.mesh=new T.InstancedMesh(new T.PlaneGeometry(.207,.381),material,capacity)
  mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=1;mesh.receiveShadow=true
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  this.dummy=new T.Object3D()
  view.scene.add(mesh)
 }
 draw(g){
  const life=this.step(g,this.view.troops),eye=this.view.camera.position
  let n=0
  for(const {x,z,a,t} of this.marks){
   const dist=(x-eye.x)**2+(z-eye.z)**2
   if(dist>24**2)continue
   const p=this.dummy
   p.position.set(x,.019,z)
   p.rotation.set(-Math.PI*.5,-a,0,'YXZ')
   p.scale.setScalar(Math.min(1,(life+t-g.time)*.17,(24**2-dist)*.004))
   p.updateMatrix();this.mesh.setMatrixAt(n++,p.matrix)
  }
  this.mesh.count=n;this.mesh.visible=n>0
  if(n){
   this.mesh.instanceMatrix.clearUpdateRanges()
   this.mesh.instanceMatrix.addUpdateRange(0,n*16)
   this.mesh.instanceMatrix.needsUpdate=true
  }
 }
}
