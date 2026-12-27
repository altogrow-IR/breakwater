import {attachment,spec,weapon} from './attachments.js'
import {intersect,clamp,guns,dist} from './level.js'
export const positions=[
 [-7.8,43,0],[-4.9,41.2,0],[0,40,0],[4.9,41.2,0],[7.8,43,0],
 [-11,32,0],[10,30,0],[-3.55,27,1.4],[3.55,27,1.4],
 [-12.6,15,2],[0,13,2.7],[12.6,15,2],[-6.1,-2,2.5],[6.1,-2,2.5],
 [-13,-22,4],[0,-25,5],[13,-22,4]
]
const slots=[0,1,2,3,5,6]
export const distanceMarks=[10,20,35,50,75]
// A short solo warmup. All points count from the first press of the
// trigger, so slow hardware or reading the instructions costs no time.
export function practice(){
 const flags=[],objects=[]
 function add(x,z,w,h,d){
  objects.push({x,z,y:0,w,h,d,id:objects.length,kind:'range',left:x-w/2,right:x+w/2,near:z-d/2,far:z+d/2,top:h,hp:Infinity})
 }
 add(0,47.9,34,1.06,.45);add(0,54.5,34,3.7,.8)
 for(let x of [-17,17]){
  add(x,10,1,4.3,90)
  add(x,52,1.2,4.31,5.6)
 }
 add(0,-33,33,5,1)
 return {objects,flags}
}
export function startRange(g){
 g.time=0;g.warmup=true;g.limit=30;g.duration=90;g.active=[]
 g.streak=0;g.highest=0;g.lastHit=-10
 g.targets=positions.map(([x,z,range],i)=>({id:i,x,z,origin:x,range,y:0,show:0,open:false,hit:false,age:0}))
 for(const a of g.cars){a.hp=0;a.respawn=Infinity}
 for(const u of g.units){u.hp=0;u.respawn=0;u.car=false;u.rescuable=false}
 const p=g.me
 Object.assign(p,{x:0,z:50.5,hp:100,inv:Infinity,frags:0,support:0,ammo:[0,1,2,3].map(i=>spec(i,attachment(g.cfg,i)).mag).concat(0,6,1)})
 g.targets[2].show=1;g.targets[2].open=true;g.targets[2].y=0
}
export function rangeGun(p,n,g){
 if(n===p.gun||!guns[n]||!slots.includes(n))return
 p.ammo[p.gun]=p.mag;p.gun=n
 if(n<3){p.primary=n;p.mod=attachment(g.cfg,n)}
 p.mag=p.ammo[n];p.aim=0;p.reload=0;p.cool=.32
 g.emit('equip',{},p)
}
export function rangeStep(g,dt,input){
 const p=g.me
 if(!g.warmup){
  g.time+=dt
  if(g.time>=g.duration){g.time=g.duration;g.winner=p.kills>=g.limit?0:1;g.emit('end');return}
 }
 for(const n of g.targets){
  n.age+=dt
  if(!g.warmup&&n.open&&n.age>6.3){
   n.open=false;n.age=0;g.streak=0
  }
  n.show=clamp(n.show+dt*(n.open?5.3:-8.7))
  n.y=-1.89*(1-n.show)
  n.x=n.origin+n.range*Math.sin(n.id*1.86+g.time*(.78+.14*(g.cfg.difficulty??1)))
 }
 if(!g.warmup){
  const count=g.targets.reduce((sum,a)=>sum+Number(a.open),0)
  if(count<3&&g.nextUp<=g.time){
   const choices=g.targets.filter(a=>a.age>.52&&!a.open&&a.show===0)
   if(choices.length){
    const up=choices[Math.floor(g.rand()*choices.length)]
    up.open=true;up.hit=false;up.age=0
   }
   g.nextUp=g.time+.29
  }
 }
 p.cool-=dt;p.recoil=Math.max(0,p.recoil-dt*7);p.bloom=Math.max(0,p.bloom-dt*3)
 if(p.reload>0&&(p.reload-=dt)<=0){p.reload=0;p.mag=weapon(p).mag}
 if(input.slot!=null)rangeGun(p,slots[input.slot],g)
 else if(input.swap===3)rangeGun(p,slots[(slots.indexOf(p.gun)+1)%slots.length],g)
 else if(input.swap)rangeGun(p,input.swap-1,g)
 let k={...input,command:null,ability:false,interact:false,melee:false,swap:0,grenade:false,support:false,jump:false}
 g.player(dt,k,p)
}
export function beginDrill(g){
 if(g.warmup){
  g.warmup=false;g.nextUp=.1
  g.targets[2].age=0
 }
}
export function plateHit(g,x,y,z,vx,vy,vz,d){
 let hit=null,head=false
 const dx=1/(vx||1e-10),dy=1/(vy||1e-10),dz=1/(vz||1e-10)
 for(const n of g.targets){
  if(!n.open||n.show<.5)continue
  for(const [r,low,high] of [[.39,.51,1.55],[.172,1.55,1.92]]){
   const h=intersect(x,y,z,dx,dy,dz,{left:n.x-r,right:n.x+r,near:n.z-.055,far:n.z+.055,y:n.y+low,top:n.y+high},d)
   if(h<d){d=h;hit=n;head=r<.2}
  }
 }
 return {d,hit,head}
}
export function targetShot(g,p,x,y,z,vx,vy,vz,d,obj){
 beginDrill(g)
 const {d:depth,hit,head}=plateHit(g,x,y,z,vx,vy,vz,d)
 d=depth
 const point={x:x+vx*d,y:y+vy*d,z:z+vz*d}
 g.emit('shot',{u:p,point,gun:p.gun,quiet:weapon(p).quiet,hit:!!hit,solid:d<159,obj:hit?null:obj})
 p.shots++
 scoreTarget(g,p,point,hit,head)
}
export function scoreTarget(g,p,point,hit,head){
 if(hit){
  hit.open=false;hit.hit=true;hit.age=0
  g.streak++;g.highest=Math.max(g.highest,g.streak);g.lastHit=g.time
  const range=Math.round(dist(p,hit)),points=100+(head?50:0)+5*Math.min(10,g.streak-1)+Math.floor(range/10)*5
  p.hits++;p.kills++;p.score+=points
  if(head)p.headshots++
  g.emit('hit',{head,dead:true},p)
  g.emit('plate',{point,range,points,head},p)
 }else g.streak=0
}
