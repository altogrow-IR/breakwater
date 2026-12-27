// Included by the offline capture harness only. All shots use the game engine.
import {patrol as aircraftPos} from './airlift.js'
const output=document.createElement('canvas')
output.width=innerWidth;output.height=innerHeight
const brush=output.getContext('2d',{alpha:false,willReadFrequently:true})
let plan=null, p, ticks=0, k={}, fps, cut, offset, events=[]
function glide(a,b,x){return a+(b-a)*x}
function ramp(x){x=clamp(x);return x*x*(3-2*x)}
function look(c,x,y,z,a,b,d,f=56,roll=0){
 c.position.set(x,y,z);c.lookAt(a,b,d);c.fov=f;c.rotateZ(roll)
}
function frameCamera(c,t,q){
 if(cut==='strait'){
  look(c,-64+29*q,12.8+8.7*q,52-16*q,0,11.6+q*.77,9-16*q,54,.017-.043*q)
 }
 if(cut==='armor'){
  const a=g.cars[0]
  look(c,a.x-4.85+q*.61,.67+1.1*ramp(q*2),a.z-4.4+q*3.41,a.x,1.39,a.z-.22,53+4*q,-.057+.036*q)
 }
 if(cut==='ridge'){
  look(c,19-10*q,5.9+2.7*q,24-1*q,0,11.25+q*.61,0,54,-.041+.079*q)
 }
 if(cut==='train'){
  look(c,-3.7+q*5.9,2.1+.36*q,29.4-7.3*q,1-3*q,9.32-q*2.8,0,57,-.023+.076*q)
 }
 if(cut==='exit'){
  const a=aircraftPos(g)
  look(c,a.x-16.1+4.1*q,a.y+2.9-3.6*q,a.z+8.3+2*q,a.x+.1,a.y+.38,a.z,46-.93*q,-.048-.052*q)
 }
}
function receive(visible=true,record=true){
 for(const e of g.events){
  if(visible){view.effect(e,p);hud.event(e,g)}
  if(record&&['shot','hit','kill','blast','break','aerial','hurt','thunder'].includes(e.type)){
   events.push({at:+(offset+ticks/90).toFixed(4),type:e.type,u:e.u?.id,target:e.b?.id,gun:e.gun,
    d:e.u?Math.round(dist(p,e.u)):e.point?Math.round(dist(p,e.point)):null,kind:e.o?.kind,fuel:e.point?.fuel})
  }
 }
 g.events.length=0
}
function advance(n,k={}){
 for(let i=0;i<n;i++){
  g.update(1/90,k);receive(i>=n-6,false)
 }
}
function frameStep(){
 const t=ticks/90,q=t/plan.sec
 k={z:0,x:0}
 if(cut==='armor'){k.z=.94;p.yaw=-.027+q*.187}
 if(cut==='sortie'){
  const a=p.drone
  if(a){
   a.pitch=-Math.atan2(a.y-1.4,Math.max(2.3,a.z+.8+3.5*Math.cos(q*3.1)));a.yaw=Math.atan2(-a.x+Math.sin(q*8)*1.02-.3,Math.max(2,a.z))
   k.z=.35;k.x=.155;k.fire=t>=1.81&&t<2.879;k.aim=t>=1.38
  }
 }
 if(cut==='watch'){
  p.yaw=1.281-.817*ramp(q*1.324);p.pitch=.017-.117*ramp(q*1.4)
  k.aim=q>.56;k.pressed=ticks===Math.floor(plan.sec*.85*90)
 }
 if(cut==='dusk'){
  p.yaw=-.028+.126*ramp(q*1.52)-.053*ramp((q-.76)*4.17)
  p.pitch=.009+Math.sin(q*11)*.004
  k.z=t<1.17?.66:.07;k.x=-.15;k.aim=t>1.34;k.fire=t>1.57&&t<2.26||t>2.54
 }
 if(cut==='push'){
  p.yaw=.042+.094*ramp(q*1.26)-.044*ramp((q-.73)*3.75)
  p.pitch=-.03+.052*ramp(q*2)
  k.z=t<1.46?.63:.17;k.x=.126;k.fire=t>1.156&&t<1.52||t>2.22&&t<3.23
 }
 if(cut==='fuel'){
  const a=plan.o
  p.yaw=Math.atan2(a.x-p.x,p.z-a.z)-.36*(1-ramp(q*2.19))
  p.pitch=.12+.107*ramp(q*2)
  k.z=q<.37?.29:0
  k.pressed=ticks===211
 }
 g.update(1/90,k)
 receive()
 ticks++
}
window.take={
 async start(d){
  window.takeCam=null
  cut=d.id;plan=d;offset=d.start;fps=d.fps;ticks=0;events=[]
  Object.assign(cfg,{quality:d.quality,range:false,rule:0,map:d.map,weapon:cut==='watch'||cut==='fuel'?2:0,weather:cut==='watch'?2:1,adaptive:0,tips:0})
  menu.hidden=true;game.hidden=false;mode='lab'
  Math.random=rng(902491)
  g=new Battle(cfg,57)
  if(!view){view=new View(canvas,cfg);await view.init(g)}
  else view.reset(g)
  view.renderer.setPixelRatio(d.pixel)
  view.renderer.setSize(innerWidth,innerHeight,false)
  hud.reset()
  p=g.me;p.inv=300
  if(cut==='strait'){g.time=2.06}
  if(cut==='armor'){g.interact();advance(38,{z:.94});if(!p.car)throw Error('No car')}
  if(cut==='sortie'){advance(945);p.support=100;advance(1,{heli:true});if(!p.drone)throw Error('No TERN');advance(135,{z:1,lift:true,sprint:true})}
  if(cut==='ridge'){g.time=3.17;p.x=16;p.z=24}
  if(cut==='watch'){advance(1020);Object.assign(p,{x:-26,y:3.6,z:15,yaw:1.38,pitch:-.043})}
  if(cut==='train'){g.time=5.63;p.z=26}
  if(cut==='dusk'||cut==='push'){
   Object.assign(p,{x:1,z:17,yaw:.03})
   advance(cut==='push'?1248:1271)
  }
  if(cut==='fuel'){
   const o=plan.o=g.objects.find(o=>o.kind==='tank'&&o.z===21)
   Object.assign(p,{x:o.x+16,z:o.z+10,yaw:Math.atan2(-16,10)-.36,pitch:.12})
   g.units.slice(1).forEach(u=>{u.hp=0;u.respawn=300})
   o.hp=10
  }
  if(cut==='exit'){g.time=32.7}
  await Promise.all(['124px Teko','20px Raj','22px Barlow'].map(f=>document.fonts.load(f)))
  await document.fonts.ready
  return [view.renderer.domElement.width,view.renderer.domElement.height,p.gun]
 },
 next(i){
  let q=i/(fps*plan.sec),t=i/fps
  window.takeCam=plan.fp?null:c=>frameCamera(c,t,q)
  const n=Math.round((i+1)/fps*90)
  while(ticks<n)frameStep()
  const dt=1/fps
  view.render(g,dt,k)
  brush.drawImage(canvas,0,0,innerWidth,innerHeight)
  if(plan.hud){hud.draw(g,view,dt,k);brush.drawImage(hud.canvas,0,0)}
  return {data:output.toDataURL('image/jpeg',.968).split(',')[1],p:[p.x,p.y,p.z,p.hp,p.mag,p.drone?.ammo,plan.o?.hp],e:events.splice(0)}
 }
}
