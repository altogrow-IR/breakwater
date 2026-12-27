import {T,paint,v} from './mesh.js'
import {rng,clamp} from './level.js'
import {finishMaterial} from './material.js'

// A tileable, nested field print. Downsampled mip levels suppress the small
// stitches, preserving readable silhouettes when a soldier is far away.
export function fieldPrint(view){
 const random=rng(2851)
 const map=paint(512,512,c=>{
  c.fillStyle='#c5c5c5';c.fillRect(0,0,512,512)
  const stipple=(x,y,n,k,col)=>{
   c.fillStyle=col
   for(let i=0;i<n;i++){
    const a=random()*Math.PI*2,r=random()*n*.79
    const p=Math.round(x+Math.cos(a)*r)*k,q=Math.round(y+Math.sin(a)*r*.67)*k
    const w=(1+Math.floor(random()*4.35))*k,h=(1+Math.floor(random()*2.45))*k
    for(let u=-1;u<=1;u++)for(let v=-1;v<=1;v++){
     const X=p+u*512,Y=q+v*512
     if(X<512&&Y<512&&X+w>=0&&Y+h>=0)c.fillRect(X,Y,w,h)
    }
   }
  }
  for(const [total,tile,tones] of [[80,8,['#7e7e7e','#909090','#e7e7e7','#777777','#4f4f4f']],[310,4,['#6d6d6d','#949494','#dddddd','#ededed','#404040']],[350,2,['#525252','#e2e2e2']]]){
   for(let j=0;j<total;j++)stipple(random()*512/tile,random()*512/tile,Math.floor(random()*12+3),tile,tones[Math.floor(random()*tones.length)])
  }
  for(let y=0;y<512;y+=3){
   c.fillStyle='#30303028';c.fillRect(0,y,512,1)
   c.fillStyle='#ffffff28';c.fillRect(y,0,1,512)
  }
 })
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.colorSpace=T.NoColorSpace
 view.maps.print=map
}
export function fieldFabric(view){
 fieldPrint(view)
 return finishMaterial(new T.MeshPhongMaterial({vertexColors:true,shininess:13,specular:0x0d0d12}),'cloth',view.maps)
}

// One shadow layer for all feet and running gear. Opacity follows contact
// with the ground, with a long soft projection in the sun direction.
export class Contacts{
 constructor(view){
  this.vw=view
  this.lite=!view.initialQuality
  const geo=new T.PlaneGeometry(1,1)
  geo.rotateX(-Math.PI/2)
  const texture=paint(128,128,c=>{
   let grad=c.createRadialGradient(64,64,1,64,64,64)
   for(const [r,a] of [[0,.82],[.32,.72],[.48,.48],[.65,.19],[.88,.042],[1,0]])grad.addColorStop(r,'rgba(10,12,15,'+a+')')
   c.fillStyle=grad;c.fillRect(0,0,128,128)
  })
  const mat=new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,opacity:.73,polygonOffset:true,polygonOffsetFactor:-1})
  this.mesh=new T.InstancedMesh(geo,mat,256)
  this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  this.mesh.name='contact'
  this.mesh.layers.set(1)
  this.mesh.renderOrder=1;this.mesh.frustumCulled=false
  this.tmp=new T.Object3D()
  view.scene.add(this.mesh)
 }
 plot(x,y,z,yaw,w,l){
  const m=this.tmp
  m.position.set(x,y,z);m.rotation.y=-yaw;m.scale.set(w,1,l)
  m.updateMatrix();this.mesh.setMatrixAt(this.i++,m.matrix)
 }
 draw(g){
  this.i=0
  const eye=g.me.drone||g.me
  const dusk=!this.lite&&!g.night&&(!this.vw.finish||this.vw.cfg.quality<2)&&(1-g.rain*.63)
  const dir=this.vw.sun.position,azimuth=Math.atan2(dir.x,dir.z)
  const dx=Math.sin(azimuth),dz=Math.cos(azimuth)
  const span=Math.min(1.62,Math.hypot(dir.x,dir.z)/Math.max(dir.y,1))*.51
  for(const u of g.units){
   const rig=this.vw.troops[u.id]
   if(!rig.m.visible||Math.abs(u.x-eye.x)>75||Math.abs(u.z-eye.z)>75||u.vy>0||u.vy<-.03)continue
   const x=u.x,z=u.z,y=u.y+.029,a=u.yaw
   if(rig.casualty?.weight>0){
    const k=rig.casualty.weight
    this.plot(x,y,z,-rig.m.rotation.y,1.07,1.19+1.24*k)
    continue
   }
   if(!u.hp){this.plot(x-.56*Math.sin(a),y,z+.56*Math.cos(a),a,1.02,2.37);continue}
   this.plot(x,y,z,a,1.18,1.21)
   if(this.lite||Math.hypot(u.x-eye.x,u.z-eye.z)>38)continue
   if(dusk)this.plot(x-dx*span*dusk,y,z-dz*span*dusk,-azimuth,.79,2.97*span*dusk)
   for(const f of rig.feet){
    if(f.pressure>.06)this.plot(f.x,y,f.z,a,.345*f.pressure,.62*f.pressure)
   }
  }
  for(let a of g.cars){
   if(!a.hp||a.driver===g.me.id)continue
   this.plot(a.x,.035,a.z,a.yaw,5.58,8.21)
   if(this.lite)continue
   const s=Math.sin(a.yaw),c=Math.cos(a.yaw)
   for(const z of [-1.55,-.49,.56,1.57]){
    for(const i of [-1,1])this.plot(a.x+1.38*c*i-s*z,.038,a.z+1.38*s*i+c*z,a.yaw,.97,1.26)
   }
   if(dusk)this.plot(a.x-dx*span,.034,a.z-dz*span,a.yaw,5.75,6.85)
  }
  if(g.coast||g.night)for(const o of g.objects){
   if(o.hp<=0||o.kind!=='sedan'&&o.kind!=='van')continue
   this.plot(o.x,.031,o.z,0,o.w*1.55,o.d*1.55)
  }
  this.mesh.count=this.i;this.mesh.visible=!!this.i
  this.mesh.instanceMatrix.clearUpdateRanges()
  if(this.i){
   this.mesh.instanceMatrix.addUpdateRange(0,this.i*16)
   this.mesh.instanceMatrix.needsUpdate=true
  }
 }
}

export function lens(mr){
 const map=paint(256,256,c=>{
  const grad=c.createRadialGradient(128,128,3,128,128,mr?131:168)
  grad.addColorStop(0,'#4c899310');grad.addColorStop(.27,'#558b9b14')
  grad.addColorStop(.59,'#629cab32');grad.addColorStop(.81,'#91bcca52')
  grad.addColorStop(.97,'#173842ba');grad.addColorStop(1,'#17262fda')
  c.fillStyle=grad;c.fillRect(0,0,256,256)
  c.save();c.rotate(-.51)
  const cast=c.createLinearGradient(0,0,0,132)
  cast.addColorStop(0,'#adeaff4a');cast.addColorStop(.72,'#ffddb850');cast.addColorStop(.77,'#77d8f137');cast.addColorStop(1,'#7ac6cf00')
  c.fillStyle=cast;c.fillRect(-146,-8,512,166)
  c.fillStyle='#e8fafc25';c.fillRect(-146,107,512,6);c.restore()
  const rand=rng(871)
  for(let i=0;i<116;i++){
   const x=rand()*255,y=rand()*255
   if(Math.hypot(x-128,y-128)>93){c.fillStyle='#ddd9ab55';c.fillRect(x,y,1+rand()*2,1+rand())}
  }
 })
 const mat=new T.MeshBasicMaterial({map,transparent:true,opacity:mr?.77:.62,depthWrite:false,side:T.DoubleSide})
 const m=new T.Mesh(mr?new T.CircleGeometry(.069,32):new T.PlaneGeometry(.11,.109),mat)
 m.position.set(0,.172,mr?-.267:-.312)
 return m
}
