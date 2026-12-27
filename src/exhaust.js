import {T,v,Batch,unlit} from './mesh.js'
import {clamp,rng} from './level.js'

const rnd=rng(507),look=v()
function projectile(){
 const b=new Batch()
 b.cyl(0x364435,0,0,0,.068,.39,9,Math.PI*.5)
 b.cyl(0x1f2624,0,0,.244,.069,.125,9,Math.PI*.5,0,.09)
 for(let i=0;i<4;i++){
  const a=i*Math.PI*.5
  b.box(0x434641,Math.cos(a)*.073,Math.sin(a)*.073,-.144,.115,.014,.163,0,0,a)
 }
 b.cyl(0xffbf64,0,0,-.288,.048,.19,8,Math.PI*.5,0,.79,unlit)
 return b.finish(null,false)
}
// Smoke is placed along the path, never once per frame, so a slow display
// and a fast one show the same trail between received rocket positions.
export class RocketModels{
 constructor(view){
  this.view=view;this.frames=new Map()
  this.base=projectile()
  this.base.visible=false;view.scene.add(this.base)
 }
 reset(){
  for(const actor of this.frames.values()){
   actor.m.visible=false;actor.prev=null
  }
 }
 draw(g,dt){
  const {scene,effects,particles}=this.view
  for(const a of this.frames.values())a.m.visible=false
  for(const r of g.rockets){
   let actor=this.frames.get(r.by)
   if(!actor){
    const m=this.base.clone()
    scene.add(m)
    actor={m,prev:null,flame:effects.acquire(0xffb65a,1.41,true)}
    this.frames.set(r.by,actor)
   }
   const {m,flame,prev}=actor
   m.visible=true
   m.position.set(r.x,r.y,r.z)
   m.lookAt(look.set(r.x+r.vx,r.y+r.vy,r.z+r.vz))
   flame.position.set(r.x-r.vx*.007,r.y-r.vy*.007,r.z-r.vz*.007)
   flame.scale.setScalar(.92+rnd()*.48)
   flame.material.opacity=.8+rnd()*.2;flame.layer.add(flame)
   const d=prev?prev.distanceTo(m.position):0
   if(!prev||r.life>actor.life||d>13){
    actor.prev=m.position.clone()
   }else{
    const count=Math.floor(d/.377)
    for(let i=0;i<count;i++){
     const size=.15+rnd()*.23
     const s=effects.acquire(i%2?0xe0e2e6:0xc8b5a1,size,false)
     s.position.lerpVectors(prev,m.position,i*.377/d);s.material.rotation=rnd()*6.28
     const vel=v(.31+rnd()*.16,.31+rnd()*.47,(rnd()-.5)*.36)
     particles.push({m:s,size,vel,dust:true,alpha:.61,age:0,life:.556+rnd()*.358})
    }
    if(count)actor.prev.lerp(m.position,clamp(count*.377/d))
   }
   actor.life=r.life
  }
  for(const a of this.frames.values())if(!a.m.visible)a.prev=null
 }
 event(e,p){
  const {view}=this
  if(e.type==='launch'){
   if(e.u===p){view.flashTime=.136;view.flashQuiet=false;view.shake=.017}
   const a=e.origin,d=e.direction
   for(let i=0;i<13;i++){
    const size=.17+rnd()*.51
    const m=view.effects.acquire(0xdad4cd,size,false)
    const length=.75+rnd()*.94
    m.position.set(a.x+d.x*length,a.y+d.y*length-.17,a.z+d.z*length)
    const vel=v((rnd()-.5)*1.51+2.1*d.x,rnd()+2.1*d.y,(rnd()-.5)*1.51+2.1*d.z)
    view.particles.push({m,vel,size,dust:true,alpha:.44,life:.45+rnd()*.38,age:0})
   }
  }
  if(e.pellets)for(const hit of e.pellets){
   if(hit.solid&&!hit.water){
    const at=v().copy(hit.point)
    if(at.distanceToSquared(view.camera.position)<2500)view.burst(at,hit.hit?1:3,.59)
   }
  }
 }
}
