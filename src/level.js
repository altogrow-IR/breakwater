export const guns=[
 {name:'AR-36',jp:'アサルトライフル',mag:30,damage:32,delay:.092,reload:1.95,spread:.017,kick:.016,zoom:1.65,rate:1,auto:true,fall:33},
 {name:'VX-9',jp:'サブマシンガン',mag:40,damage:24,delay:.064,reload:1.57,spread:.012,kick:.011,zoom:1.4,rate:1.24,auto:true,fall:21},
 {name:'MR-72',jp:'マークスマンライフル',mag:12,damage:68,delay:.31,reload:2.24,spread:.026,kick:.044,zoom:3.6,rate:.74,auto:false,fall:80},
 {name:'P-15',jp:'ピストル',mag:15,damage:36,delay:.17,reload:1.28,spread:.014,kick:.025,zoom:1.45,rate:1.46,auto:false,fall:23},
 {name:'K-25',jp:'装甲車 機関砲',mag:16,damage:90,delay:.235,reload:3.1,spread:.005,kick:.012,zoom:2.15,rate:.62,auto:true,fall:100},
 {name:'SG-8',jp:'ショットガン',mag:6,damage:17,delay:.87,reload:2.72,spread:.013,kick:.058,zoom:1.32,rate:.9,auto:false,fall:7},
 {name:'L-40',jp:'ロケット発射器',mag:1,damage:174,delay:.54,reload:2.8,spread:.008,kick:.074,zoom:1.87,rate:1,auto:false,fall:76}
]
export const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
export function rng(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export const W=48,D=62
export function port(){
 const objects=[],flags=[[-23,24,'燃料タンク'],[0,0,'積替ヤード'],[23,-24,'第3埠頭']].map(([x,z,name],i)=>({x,z,name,id:'ABC'[i],progress:0,owner:-1,counts:[0,0]}))
 function add(kind,x,z,w,h,d,color,y=0,hp=Infinity){
  objects.push({kind,x,z,w,h,d,color,y,hp,id:objects.length,left:x-w/2,right:x+w/2,near:z-d/2,far:z+d/2,top:y+h})
 }
 const box=(x,z,big=false)=>add('case',x,z,big?2.5:1.35,big?2.1:1.25,big?2:1.35,0x918365,0,big?210:90)
 const drum=(x,z)=>add('drum',x,z,.78,1.15,.78,0xad4326,0,42)
 const wall=(x,z,side=false,len=5)=>add('wall',x,z,side?.75:len,1.08,side?len:.75,0xada998)
 const cans=[0x9d442c,0x285465,0x637665,0xc18437,0x963e27,0x436175,0xaaa891]
 let idx=0
 function container(x,z,side=false,stack=false){
  for(let i=0;i<=(stack?1:0);i++)add('cargo',x,z,side?2.8:11.8,2.8,side?11.8:2.8,cans[idx++%7],i*2.8)
 }
 for(const s of [-1,1]){
  // Base, outward routes and flank lanes
  container(-13*s,51*s,false,true);container(19*s,48*s)
  container(35*s,50*s,true,true);container(-36*s,47*s,true)
  wall(-2*s,44*s);wall(11*s,42*s,true);box(-8*s,39*s,true)
  container(-26*s,39*s);box(-19*s,40*s);drum(-17*s,39*s)
  container(24*s,36*s,true,true);container(32*s,28*s);wall(42*s,34*s,true)
  wall(3*s,33*s,false,6);box(12*s,32*s);box(14*s,31*s,true)
  container(-8*s,25*s,true);wall(-15*s,31*s);wall(-28*s,29*s,true)
  box(-20*s,20*s);wall(-23*s,17*s);box(-30*s,21*s,true);drum(-29*s,19*s)
  wall(-15*s,18*s,true);container(-37*s,11*s,false,true)
  container(19*s,17*s);container(28*s,12*s,true,true);box(35*s,13*s,true);wall(40*s,6*s)
  container(-19*s,9*s);box(-11*s,10*s,true)
  wall(5*s,13*s);box(-3*s,14*s);drum(10*s,14*s)
  container(16*s,-1*s,true);wall(22*s,3*s);box(24*s,-1*s,true)
  for(const x of [-9,9])add('column',x,7*s,.9,7,.9,0xb95d27)
  wall(4*s,5*s);wall(-6*s,1*s,true,4);box(-3*s,5*s)
  for(let i=0;i<4;i++)container((i*13-20)*s,60*s,false,i%2===0)
 }
 for(const [x,z] of [[-39,33],[-39,21],[-37,-22],[-37,-35]])add('tank',x,z,8,9,8,0xbfbfb4)
 for(const z of [-40,-15,17,41])for(const x of [33,44])add('column',x,z,1.5,16,1.5,0xd5742e)
 for(const z of [-43,-25,-6,12,31,48]){wall(47,z,true,17)}
 for(let i=-2;i<=2;i++)add('shed',-47,i*22,4,7,20,0x767b7a)
 for(let x of [-41,-31,31,41])for(let z of [-61,61])wall(x,z,false,10)
 return {objects,flags}
}
// Axis-aligned ray bounds, t in metres for unit vectors.
export function intersect(x,y,z,dx,dy,dz,o,max){
 const ax=(o.left-x)*dx,bx=(o.right-x)*dx,ay=(o.y-y)*dy,by=(o.top-y)*dy,az=(o.near-z)*dz,bz=(o.far-z)*dz
 const enter=Math.max(0,Math.min(ax,bx),Math.min(ay,by),Math.min(az,bz))
 return enter<=Math.min(max,Math.max(ax,bx),Math.max(ay,by),Math.max(az,bz))?enter:Infinity
}
// Transform to the vehicle frame before testing the hull, independent of turret yaw.
export function localCar(car,x,z){
 const c=Math.cos(car.yaw),s=Math.sin(car.yaw),a=x-car.x,b=z-car.z
 return {x:a*c+b*s,z:b*c-a*s}
}
export function carHit(car,x,y,z,dx,dy,dz,max){
 if(!car||car.hp<=0)return Infinity
 const {x:ox,z:oz}=localCar(car,x,z),c=Math.cos(car.yaw),s=Math.sin(car.yaw)
 let ix=1/((dx*c+dz*s)||1e-12),iz=1/((dz*c-dx*s)||1e-12),iy=1/(dy||1e-12)
 let body=intersect(ox,y,oz,ix,iy,iz,{left:-1.52,right:1.52,near:-2.28,far:2.28,y:.13,top:1.64},max)
 let turret=intersect(ox,y,oz,ix,iy,iz,{left:-1,right:1,near:-.86,far:1.21,y:1.64,top:2.21},max)
 return Math.min(body,turret)
}
export function carClear(car,x,z,r){
 if(car.hp<=0||Math.abs(x-car.x)>3+r||Math.abs(z-car.z)>3+r)return true
 const a=localCar(car,x,z)
 return Math.abs(a.x)>=1.59+r||Math.abs(a.z)>=2.3+r
}
export function wallHit(obs,x,y,z,vx,vy,vz,max){
 let obj=null,d=max
 const dx=1/(vx||1e-12),dy=1/(vy||1e-12),dz=1/(vz||1e-12)
 for(const o of obs){
  if(o.hp<=0||o.kind==='edge')continue
  const t=intersect(x,y,z,dx,dy,dz,o,d)
  if(t<d){d=t;obj=o}
 }
 return {obj,d}
}
export function walkable(obs,x,z,r=.42,y=0){
 if(Math.abs(x)>W-r||Math.abs(z)>D-r)return false
 return !obs.some(o=>o.hp>0&&o.y<y+1.85&&o.top>y+.02&&x>o.left-r&&x<o.right+r&&z>o.near-r&&z<o.far+r)
}
// Reverse breadth-first cost fields shared by all soldiers going to a flag.
export class Routes{
 constructor(level){
  this.w=W*2;this.size=4*W*D
  this.free=new Uint8Array(this.size)
  for(let i=0;i<this.size;i++)this.free[i]=+walkable(level.objects,i%this.w-W+.5,Math.floor(i/this.w)-D+.5,.52)
  this.ground=this.free.slice()
  this.rebuild(level)
 }
 rebuild(level){
  const mask=level.cars?.map(c=>c.hp>0&&Math.abs(c.speed)<.4?[c.x.toFixed(1),c.z.toFixed(1),c.yaw.toFixed(1)].join(','):'').join(';')||''
  if(this.mask===mask&&!this.dirty)return
  if(this.dirty){
   // Only newly destroyed scenery can add walkable cells.
   for(const o of level.objects)if(o.hp<=0&&!o.open){
    o.open=true
    for(let x=Math.floor(o.left)-1;x<=Math.ceil(o.right);x++)for(let z=Math.floor(o.near)-1;z<=Math.ceil(o.far);z++){
     if(x>=-W&&x<W&&z>=-D&&z<D)this.ground[this.id({x,z})]=+walkable(level.objects,x+.5,z+.5,.52)
    }
   }
   this.dirty=false
  }
  this.mask=mask
  this.free.set(this.ground)
  for(const c of level.cars||[])if(c.hp>0&&Math.abs(c.speed)<.4){
   const mx=Math.floor(c.x),mz=Math.floor(c.z)
   for(let z=mz-4;z<=mz+4;z++)for(let x=mx-4;x<=mx+4;x++){
    if(x>=-W&&x<W&&z>=-D&&z<D&&!carClear(c,x+.5,z+.5,.56))this.free[this.id({x,z})]=0
   }
  }
  this.fields=level.flags.map(p=>{
   let start=this.id(p)
   if(!this.free[start]){
    let best=Infinity
    for(let x=-5;x<=5;x++)for(let z=-5;z<=5;z++){
     const id=this.id({x:p.x+x,z:p.z+z})
     if(this.free[id]&&x*x+z*z<best){start=id;best=x*x+z*z}
    }
   }
   return this.field(start)
  })
 }
 id(p){return clamp(Math.floor(p.x+W),0,this.w-1)+this.w*clamp(Math.floor(p.z+D),0,D*2-1)}
 field(start){
  const cost=new Uint16Array(this.size).fill(65535),q=new Int32Array(this.size)
  let head=0,tail=0
  q[tail++]=start;cost[start]=0
  while(head<tail){
   const i=q[head++]
   for(let j of [i-1,i+1,i-this.w,i+this.w]){
    if((i%this.w===0&&j===i-1)||(i%this.w===this.w-1&&j===i+1))continue
    if(this.free[j]&&cost[j]>cost[i]+1){cost[j]=cost[i]+1;q[tail++]=j}
   }
  }
  return cost
 }
 next(p,goal,alternate=null){
  const field=alternate||this.fields[goal],w=this.w,k=this.id(p)
  let best=k,cost=field[k],tie=Infinity
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
   let j=k+a+w*b
   if((k%w===0&&a<0)||(k%w===w-1&&a>0))continue
   if(a&&b&&this.free[k]&&(!this.free[k+a]||!this.free[k+w*b]))continue
   if(!this.free[j])continue
   let d=Math.hypot(j%w-W+.5-p.x,Math.floor(j/w)-D+.5-p.z)
   if(field[j]<cost||field[j]===cost&&d<tie){cost=field[j];best=j;tie=d}
  }
  return {x:best%w-W+.5,z:Math.floor(best/w)-D+.5}
 }
}
