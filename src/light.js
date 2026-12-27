import {T,v} from './mesh.js'
import {clamp,rng} from './level.js'

const random=rng(1517)
const gold=0xffb456,ember=0xff7628
// A constant number of scene lights avoids creating shader variants in a
// firefight. Short-lived sources compete for slots by distance and energy.
export class Transients{
 constructor(view){
  this.view=view
  this.lamps=[]
  this.flashes=[]
  this.targets=[]
  for(let i=0;i<(view.cfg.quality===2?2:view.cfg.quality===1?1:0);i++){
   const lamp=new T.PointLight(0xffb564,0,1,1.66)
   this.lamps.push(lamp)
   view.scene.add(lamp)
  }
  if(this.lamps.length){
   this.bounce=new T.DirectionalLight(0xffb36d,0)
   view.hands.add(this.bounce)
  }
 }
 reset(){
  for(const l of this.lamps)l.intensity=0
  if(this.bounce)this.bounce.intensity=0
  this.flashes.length=0
 }
 add(x,y,z,intensity,radius,lifetime,large=false){
  if(this.flashes.length>=56)this.flashes.shift()
  this.flashes.push({x,y,z,intensity,radius,lifetime,large,age:0})
 }
 event(e,p){
  if(!this.lamps.length)return
  if(e.type==='blast'&&e.point.y>=-.1){
   const b=e.point,charge=b.fuel?3:b.burst?.45:1
   this.add(b.x,b.y+.81*charge,b.z,115*charge**1.45,11.7*charge**.77,.39*charge**.77,true)
   if(!b.burst)this.plume(b)
  }
  if(e.type==='launch'){
   const a=e.origin,v=e.direction
   this.add(a.x+v.x,a.y+v.y,a.z+v.z,11.8,4.5,.146)
  }
  if(e.type==='shot'&&!e.quiet&&this.view.cfg.shake){
   const u=e.u,g=u.car?2.85:.88,self=u===p
   const flat=Math.cos(u.pitch)*g
   this.add(u.x+flat*Math.sin(u.yaw),u.y+u.eye-.13+Math.sin(u.pitch)*g,u.z-flat*Math.cos(u.yaw),
     u.car?42:self?4.8:5.7,u.car?7.4:3.45,u.car?.103:.063)
  }
 }
 plume(b){
  const size=b.fuel?2.22:1
  const {effects,particles}=this.view
  for(let i=0;i<(b.fuel?22:12);i++){
   const a=i*2.40,k=.36+random()*.77
   const s=size*(1.37+random()*2.16)
   const m=effects.acquire(i%3?0xff6b16:0xffba4a,s,true)
   const vel=v(Math.sin(a)*k,.22+random()*1.33,Math.cos(a)*k).multiplyScalar(size*5.1)
   m.position.set(b.x,b.y+.18,b.z).addScaledVector(vel,.045)
   particles.push({m,vel,size:s,alpha:.63,age:0,life:(.23+random()*.36)*size**.55})
  }
  if(b.y>2.7)return
  const n=b.fuel?23:14
  for(let i=0;i<n;i++){
   const a=i*6.283/n,vel=v(Math.cos(a),.05+random()*.1,Math.sin(a)).multiplyScalar((4.4+random()*3.05)*size**.45)
   const s=(.9+random()*1.7)*size
   const m=effects.acquire(i%2?0xb49574:0x827967,s,false)
   m.position.set(b.x,.24,b.z).addScaledVector(vel,.11)
   particles.push({m,vel,size:s,dust:true,alpha:.45,age:0,life:(.73+random()*.47)*size**.76})
  }
 }
 draw(g,dt){
  if(!this.lamps.length)return
  const {camera,breaches,cfg}=this.view
  const {position:eye}=camera
  const targets=this.targets
  targets.length=0
  let write=0
  for(let f of this.flashes){
   const t=f.age/f.lifetime
   if(t>=1)continue
   f.intensityNow=f.intensity*(1-t)**(f.large?2.45:1.14)*(cfg.shake?1:.21)
   f.tint=f.large&&t>.19?ember:gold
   f.age+=dt
   targets.push(f)
   this.flashes[write++]=f
  }
  this.flashes.length=write
  for(const group of breaches.groups){
   const o=g.objects[group.id]
   if(o.hp>0)continue
   const t=g.time-o.brokenAt,fade=clamp((44-t)/17)
   if(!fade||t<.54)continue
   const amount=18.7+(cfg.shake?3.6*Math.sin(t*11)+1.6*Math.cos(t*7.2):0)
   targets.push({x:o.x,y:2.48,z:o.z,radius:10.8,intensityNow:amount*fade,tint:ember,large:true})
  }
  for(const f of targets){
   f.distance=(f.x-eye.x)**2+(f.y-eye.y)**2+(f.z-eye.z)**2
   f.priority=f.intensityNow/(12+f.distance)
  }
  targets.sort((a,b)=>b.priority-a.priority)
  let index=0,hand=false
  this.bounce.intensity=0
  for(const l of this.lamps){
   const f=targets[index++]
   if(!f||f.distance>6800||!cfg.quality){l.intensity=0;continue}
   l.position.set(f.x,f.y,f.z)
   l.distance=f.radius;l.intensity=f.intensityNow;l.color.setHex(f.tint)
   if(!hand&&f.large&&f.distance<f.radius*f.radius){
    hand=true
    this.bounce.position.copy(l.position).applyMatrix4(camera.matrixWorldInverse)
    this.bounce.color.copy(l.color)
    this.bounce.intensity=Math.min(f.priority,.98)*1.37*clamp(1-f.distance/f.radius**2)
   }
  }
 }
}
