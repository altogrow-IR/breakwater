import {alternate,ammoSlot,refill,scheduleRocket,stepRockets,buckshot} from './secondary.js'
import {callTern} from './airlift.js'
import {enableBreach,erode,blastScenery} from './breakage.js'
import {throwGrenade,ordnance,lob,obscured,floorRange} from './ordnance.js'
import {coreStep,assignment,releaseCore,trackCore,coreMove} from './core.js'
import {takeOff,fly,hitAircraft,firstAircraft,endFlight,intercept,flightSpace,eyeOf} from './drone.js'
import {attachment,spec,weapon} from './attachments.js'
import {practice,startRange,rangeStep,targetShot} from './practice.js'
import {setupRules,relayStep,finished} from './modes.js'
import {strait} from './strait.js'
import {city,underRoof} from './city.js'
import {clearHull,carrier,mountable,interact,drive,leave,prepareCrew,armoredBot,vehicleTick,damageHull} from './armor.js'
import {casualty,assist,cancelAid,casualtyUpdate} from './rescue.js'
import {seekCover,assess,respond} from './tactics.js'
import {guns,clamp,dist,angle,rng,port,Routes,intersect,wallHit,walkable,carHit,carClear} from './level.js'
import {moveInfantry,resetMotion,swing} from './locomotion.js'
import {ridge} from './ridge.js'
const calls=['YOU','KITE','SABLE','NOVA','ORCA','LYNX','WOLF','JUNO','REED','DUNE','CROW','BECK','HOUND','HAWK','ONYX','VIPER','GHOST','AXEL','FLINT','EMBER','BISHOP','COBRA','RAVEN','ECHO']
export const kits=[
 {name:'突撃兵',ability:'装甲プレート',detail:'追加装甲 50 を装着',cd:26},
 {name:'衛生兵',ability:'救急パック',detail:'周囲 12 m の味方と自分を回復',cd:19},
 {name:'偵察兵',ability:'広域スキャン',detail:'周囲 55 m の敵を 10 秒間マップに表示',cd:29}
]
const R=8
const square=x=>x*x
export class Battle{
 constructor(cfg={},seed=57){
  this.range=!!cfg.range;this.snow=!this.range&&cfg.map===1;this.night=!this.range&&cfg.map===2;this.coast=!this.range&&cfg.map===3
  Object.assign(this,this.range?practice():this.snow?ridge():this.night?city():this.coast?strait():port())
  enableBreach(this)
  this.airspace=flightSpace(this);this.airborne=false;this.rand=rng(seed)
  this.cars=[carrier(0),carrier(1)]
  this.routes=new Routes(this)
  this.cfg=cfg;this.time=0;this.rain=cfg.weather===2?1:this.night&&cfg.weather===1?.82:0;this.flash=0;this.lightning=10;setupRules(this,cfg.rule);this.tickAt=2;this.winner=null;this.events=[]
  this.nextLob=[9,10.2];this.smokes=[];this.grenades=[];this.rockets=[];this.shells=[];this.orders=[{index:-1,time:0},{index:-1,time:0}]
  this.navigationAt=.56
  this.units=Array.from({length:24},(_,id)=>({id,name:calls[id],tags:0,nextDrone:0,drone:null,team:+(id>=12),assists:0,shots:0,hits:0,headshots:0,kills:0,deaths:0,revives:0,objective:0,captures:0,score:0,hp:0,human:!id,support:0,scan:0,deployAt:-1,abilityTime:0}))
  this.me=this.units[0]
  for(const u of this.units)this.spawn(u,true)
  if(this.range)startRange(this)
  else if(cfg.difficulty===0)this.me.support=100
  this.events=[]
 }
 get car(){return this.cars[this.me?.team||0]}
 get order(){return this.orders[this.me.team].index}
 get orderTime(){return this.orders[this.me.team].time}
 get support(){return this.me.support}
 set support(value){this.me.support=value}
 get scan(){return this.me.scan}
 get abilityTime(){return this.me.abilityTime}
 set abilityTime(value){this.me.abilityTime=value}
 get deployAt(){return this.me.deployAt}
 emit(type,data={},to=null){this.events.push({type,...data,to:to?.id??null})}
 setHuman(id,human,loadout=0,loadMod=0,sidearm=0){
  const u=this.units[id]
  if(this.rush)releaseCore(this,u)
  if(u.drone)endFlight(this,u,'切断')
  if(u.car)leave(this.cars[u.team])
  Object.assign(u,{human,loadout,loadMod,sidearm,tags:0,nextDrone:0,name:human?'P-'+String(id+1).padStart(2,'0'):calls[id]||'AI',score:0,assists:0,shots:0,hits:0,headshots:0,kills:0,deaths:0,revives:0,objective:0,captures:0,support:0,abilityTime:0,scan:0,deployAt:-1})
  if(!human&&!id)u.name='ROOK'
  for(let target of this.units)target.assistors.delete(id)
  this.spawn(u,false)
 }
 spawn(u,initial=false){
  const s=u.team?-1:1,me=u.human
  let base={x:0,z:s*53}
  const friendly=!this.conquest?[]:this.flags.filter(f=>f.owner===u.team&&!f.counts[1-u.team])
  if(!initial&&friendly.length&&(me||this.rand()<.74)){
   friendly.sort((a,b)=>s*(a.z-b.z))
   base=(me&&friendly.includes(this.flags[u.deployAt])?this.flags[u.deployAt]:friendly[Math.floor(this.rand()*friendly.length)])
  }
  let x,z
  for(let i=0;i<100;i++){
   x=base.x+(this.rand()-.5)*(base.name?11:38);z=base.z+s*(base.name?this.rand()*7:(this.rand()-.5)*9)
   if(initial&&me){x=1;z=51;break}
   if(initial&&u.id%12>0&&u.id%12<5){
    const lead=u.id%12
    x=[0,-4,3.6,9,-13][lead]*s;z=[0,42,40,38,43][lead]*s
    if(walkable(this.objects,x,z,.54))break
    x=1.5*lead*s;z=46*s
   }
   if(walkable(this.objects,x,z,.65)&&clearHull(this,x,z,.65)&&!this.units.some(b=>b.hp>0&&dist({x,z},b)<1.3))break
   if(i===90)base={x:0,z:s*54}
  }
  if(!walkable(this.objects,x,z,.36)){
   x=0;z=s*54
  }
  const primary=me?(u.loadout??this.cfg.weapon??0):Math.floor(this.rand()*3)
  const mod=me?(u.loadMod??attachment(this.cfg,primary)):0
  const mag=spec(primary,mod).mag
  Object.assign(u,{x,z,y:0,vy:0,drone:null,skyReady:0,skyCheck:0,skyTarget:null,taggedUntil:0,armor:0,hp:100,eye:1.62,yaw:s===1?0:Math.PI,pitch:0,inv:initial?1.2:2.3,heal:0,
   primary,gun:primary,mod,mag,ammo:[mag,0,0,15,16,6,1],alternate:alternate(me?u.sidearm??this.cfg.sidearm:0),reserve:1,reload:0,cool:0,smokes:1,frags:2,aim:0,sprint:false,crouch:false,
   speed:0,step:0,recoil:0,returnKick:0,bloom:0,think:this.rand()*.25,target:null,goal:-1,plan:0,burst:0,car:false,attack:0,strafe:1,respawn:0})
  resetMotion(u)
  Object.assign(u,{assistors:new Map(),reviver:-1,reviving:-1,aid:0,rescuable:false,patient:null,cover:null,avoid:null,coverAt:0})
  if(!me&&!initial)prepareCrew(this,u)
  if(me){u.loadout=primary;u.loadMod=mod;u.deployAt=-1;this.emit('spawn',{},u)}
 }
 switch(n,u=this.me){
  if(u.hp<=0||u.car||u.gun===n||u.vault||u.melee)return
  if(n!==u.primary&&n!==u.alternate)return
  u.ammo[ammoSlot(u.gun)]=u.mag;u.gun=n;u.mag=u.ammo[ammoSlot(n)];u.cool=n===6?.55:n===5?.39:.27;u.reload=0;u.aim=0
  this.emit('equip',{},u)
 }
 reload(u=this.me){
  if(u.hp<=0||u.reload||u.melee||u.vault||u.mag>=weapon(u).mag)return
  if(u.gun===6&&!this.range&&!u.reserve)return
  u.reload=weapon(u).reload
  if(u.human)this.emit('reload',{},u)
 }
 move(u,dx,dz,r=.36){
  const elevation=u.human&&!u.car&&u.vy<=0?.26:0
  if((clearHull(this,u.x+dx,u.z,r))&&walkable(this.objects,u.x+dx,u.z,r,u.y+elevation))u.x+=dx
  if((clearHull(this,u.x,u.z+dz,r))&&walkable(this.objects,u.x,u.z+dz,r,u.y+elevation))u.z+=dz
 }
 visible(a,b,offset=.03){
  const y=a.y+a.eye,x=b.x-a.x,z=b.z-a.z,h=b.y+b.eye-offset-y
  for(const c of this.cars)if(c.driver!==a.id&&c.driver!==b.id&&carHit(c,a.x,y,a.z,x,h,z,1)<1)return false
  return !obscured(this,a.x,y,a.z,x,h,z)&&!wallHit(this.objects,a.x,y,a.z,x,h,z,1).obj
 }
 canEnter(u=this.me){return mountable(this,u)}
 interact(u=this.me){return interact(this,u)}
 drive(u,input,dt){return drive(this,u,input,dt)}
 fits(x,z,yaw){
  // Separating axis test against the four horizontal face normals.
  const c=Math.cos(yaw),s=Math.sin(yaw),a=Math.abs(c),b=Math.abs(s),w=1.58,d=2.32
  const ex=w*a+d*b,ez=w*b+d*a
  if(Math.abs(x)+ex>48||Math.abs(z)+ez>62)return false
  for(const o of this.objects){
   if(o.hp<=0||o.y>2.4)continue
   const dx=o.x-x,dz=o.z-z,hx=o.w*.5,hz=o.d*.5
   if(Math.abs(dx)>ex+hx||Math.abs(dz)>ez+hz)continue
   if(Math.abs(c*dx+s*dz)<=w+hx*a+hz*b&&Math.abs(c*dz-s*dx)<=d+hz*a+hx*b)return false
  }
  return true
 }
 command(index,p=this.me){
  if(index===-1){
   let best=Infinity
   for(let i=0;i<this.flags.length;i++){
    const f=this.flags[i],diff=Math.abs(angle(Math.atan2(f.x-eyeOf(p).x,eyeOf(p).z-f.z)-eyeOf(p).yaw))
    if(diff<best){index=i;best=diff}
   }
  }
  const order=this.orders[p.team]
  order.index=index===order.index&&order.leader===p.id?-1:index
  order.leader=p.id
  order.time=order.index===-1?0:35
  for(const b of this.units)if(b.team===p.team&&b.id%12>=1&&b.id%12<=3)b.plan=0
  this.emit('order',{f:this.flags[order.index],team:p.team})
 }
 ability(p=this.me){
  if(!p.hp||p.abilityTime>0||p.car)return
  if(p.primary===0){
   if(p.armor>=50)return
   p.armor=50
  }
  if(p.primary===1){
   let healed=0
   for(let u of this.units)if(u.team===p.team&&u.hp>0&&u.hp<100&&dist(u,p)<12){
    u.hp=100;healed++
    if(u!==p){p.score+=40;p.support=Math.min(100,p.support+5)}
   }
   if(!healed){this.emit('status',{msg:'周囲に負傷者がいません'},p);return}
   this.emit('status',{msg:healed+' 名を回復'},p)
  }
  if(p.primary===2)p.scan=10
  p.abilityTime=kits[p.primary].cd
  this.emit('ability',{kit:kits[p.primary]},p)
 }
 player(dt,k,p=this.me){
  if(p.drone){fly(this,p,k,dt);return}
  if(k.heli&&!this.range&&callTern(this,p))return
  if(k.drone&&!this.range){takeOff(this,p);if(p.drone)return}
  p.yaw+=k.lookX||0;p.pitch=clamp(p.pitch-(k.lookY||0),-1.46,1.46)
  const recovery=p.returnKick*Math.min(1,dt*8)
  p.pitch-=recovery;p.returnKick-=recovery
  const ally=k.use&&!k.fire&&!k.jump?casualty(this,p):null
  if(ally&&assist(this,p,ally,dt)){
   k={x:0,z:0,aim:false,crouch:true}
  }else{
   if(p.reviving>=0)cancelAid(this,p)
   if(k.interact&&!ally)this.interact(p)
  }
  if(k.command!=null)this.command(k.command,p)
  if(k.ability)this.ability(p)
  if(k.swap)this.switch(k.swap===1?p.primary:k.swap===2?p.alternate:p.gun===p.alternate?p.primary:p.alternate,p)
  if(k.reload)this.reload(p)
  p.sprint=!p.car&&!!k.sprint&&!k.aim&&!k.fire&&k.z>0&&!k.crouch
  p.aim+=(+(!!k.aim&&!p.reload&&!p.vault&&!p.melee)-p.aim)*Math.min(1,dt*weapon(p).ads)
  if(p.car)this.drive(p,k,dt)
  else{
   swing(this,p,dt,k)
   moveInfantry(this,p,k,dt)
   if(k.grenade||k.smoke)throwGrenade(this,p,!!k.smoke)
  }
  if(k.support&&p.support>=100)this.strike(p)
  const gun=weapon(p)
  if(!p.reload&&p.cool<=0&&((gun.auto&&k.fire)||k.pressed)&&p.mag>0){
   p.inv=0;p.cool=gun.delay;p.mag--
   const spread=gun.spread*(1-p.aim*.965)*(p.slide?1.7:p.crouch?.64:1)*(1+p.speed*.055+p.bloom)
   const yaw=p.yaw+(this.rand()-.5)*spread*2,pitch=p.pitch+(this.rand()-.5)*spread*2
   this.shot(p,yaw,pitch)
   p.recoil=1;p.bloom=Math.min(1.4,p.bloom+.46)
   const kick=gun.kick*(p.crouch?.72:1)*(1-p.aim*.29)
   p.returnKick+=kick*.8;p.pitch+=kick;p.yaw+=(this.rand()-.48)*kick*.65
  }
  if(!p.mag&&p.cool<=0)this.reload(p)
 }
 shot(u,yaw,pitch){
  const me=u.human,g=weapon(u),x=u.x,y=u.y+u.eye,z=u.z
  const dx=Math.sin(yaw)*Math.cos(pitch),dy=Math.sin(pitch),dz=-Math.cos(yaw)*Math.cos(pitch)
  if(u.gun===6)return scheduleRocket(this,u,dx,dy,dz)
  if(u.gun===5)return buckshot(this,u,yaw,pitch)
  let {obj,d}=wallHit(this.objects,x,y,z,dx,dy,dz,floorRange(this,x,y,z,dx,dy,dz,160))
  if(this.range){targetShot(this,u,x,y,z,dx,dy,dz,d,obj);return}
  if(me)u.shots++
  let vehicle=null
  for(const c of this.cars){
   const carD=c.driver===u.id?Infinity:carHit(c,x,y,z,dx,dy,dz,d)
   if(carD<d){vehicle=c;obj=null;d=carD}
  }
  let target=null,head=false
  for(const b of this.units){
   if(b.team===u.team||b.hp<=0||b.car)continue
   const r=.34
   const at=intersect(x,y,z,1/(dx||1e-9),1/(dy||1e-9),1/(dz||1e-9),{left:b.x-r,right:b.x+r,near:b.z-r,far:b.z+r,y:b.y,top:b.y+b.eye+.24},d)
   if(at<d){d=at;target=b;head=!b.car&&y+dy*at>b.y+b.eye-.18}
  }
  if(this.airborne){
   const {operator,d:hit}=firstAircraft(this,u.team,x,y,z,dx,dy,dz,d)
   if(operator&&!wallHit(this.airspace,x,y,z,dx,dy,dz,hit).obj){
    const point={x:x+dx*hit,y:y+dy*hit,z:z+dz*hit}
    this.emit('shot',{u,point,gun:u.gun,quiet:g.quiet,hit:true,solid:true,obj:null})
    if(me)u.hits++
    hitAircraft(this,operator,u.car?100:me?g.damage:12,u);return
   }
  }
  if(vehicle&&!target&&vehicle.occupied&&vehicle.team!==u.team)target=this.units[vehicle.driver]
  if(me&&target&&target.inv<=0)u.hits++
  const point={x:x+dx*d,y:y+dy*d,z:z+dz*d}
  this.emit('shot',{u,point,gun:u.gun,quiet:g.quiet,hit:!!target,solid:d<159,obj,water:point.y<-14})
  if(point.y< -14){this.emit('splash',{point,minor:!u.car});return}
  if(u.car){this.explode({x:point.x-dx*.055,y:point.y-dy*.055,z:point.z-dz*.055},4.4,u.human?125:62,u,'K-25');return}
  if(target){
   let damage=me?g.damage*(head?2.2:1)*clamp(1-(d-g.fall)*.009,.6,1):target.human?[9,14,21][this.cfg.difficulty??1]:23
   this.damage(target,damage,u,head)
  }else if(obj&&(me||obj.kind==='glass'))this.break(obj,g.damage,u)
 }
 break(o,amount,source){erode(this,o,amount,source,false)}
 damage(b,amount,u,head=false,origin=null){
  if(b.inv>0||b.hp<=0)return
  if(u.team!==b.team&&amount>0&&u.human){
   const old=b.assistors.get(u.id)
   b.assistors.set(u.id,{until:this.time+7,damage:amount+(old?.until>this.time?old.damage:0)})
  }
  if(b.car){
   if(!damageHull(this,b,amount,u))return
   amount=200
  }
  if(this.core?.player===b.id&&this.core.shield>0){
   const absorbed=Math.min(this.core.shield,amount)
   this.core.shield-=absorbed;amount-=absorbed
  }
  if(b.armor>0){
   const absorb=Math.min(b.armor,amount)
   b.armor-=absorb;amount-=absorb
  }
  b.hp=Math.max(0,b.hp-amount);b.heal=5
  if(b.drone)endFlight(this,b,'操縦者が被弾')
  if(b.human)this.emit('hurt',{source:u},b)
  if(u.human&&b!==u)this.emit('hit',{head,dead:!b.hp},u)
  if(!b.human&&b.hp)seekCover(this,b,u)
  if(!b.hp){
   if(this.rush)releaseCore(this,b)
   casualtyUpdate(this,b)
   b.deaths++;b.downAt=this.time;b.respawn=b.human?4.6:5+this.rand()*3;if(this.conquest)this.tickets[b.team]--
   if(b!==u){if(head)u.headshots++;u.kills++;u.score+=100+(head?25:0);if(u.human)u.support=clamp(u.support+(u.drone?.heavy?4:20),0,100)}
   for(const [id,record] of b.assistors){
    const helper=this.units[id]
    if(record.until<this.time||helper===u||!helper.human||helper.team===b.team||record.damage<15)continue
    helper.assists++;helper.score+=50;helper.support=Math.min(100,helper.support+8)
    this.emit('assist',{b},helper)
   }
   b.assistors.clear()
   // Keep the impact source even if the player swaps weapons or is
   // respawned before the next snapshot. Only hitscan weapons give a range.
   const cause=origin??guns[u.gun]?.name??'射撃'
   const meters=origin==null&&u!==b?Math.round(dist(u,b)):null
   this.emit('kill',{u,b,head,cause,meters})
  }
 }
 explode(point,r,force,source,cause='爆発'){
  this.emit('blast',{point})
  if(point.y< -1)return
  for(const b of this.units){
   if((b!==source&&b.team===source.team)||b.hp<=0)continue
   if(point.overhead&&this.night&&underRoof(b))continue
   if(point.overhead&&this.snow&&Math.abs(b.x)<10.5&&Math.abs(b.z)<10.5)continue
   let d=Math.hypot(b.x-point.x,b.z-point.z,b.y+1-point.y)
   if(d>=r)continue
   let blocked=wallHit(this.objects,point.x,point.y,point.z,b.x-point.x,b.y+1-point.y,b.z-point.z,1).obj
   const damage=force*(1-square(d/r))*(b===source?.58:1)*(blocked?.24:1)
   this.damage(b,damage,source,false,cause)
  }
  blastScenery(this,point,r,force,source)
 }
 strike(p=this.me){
  let vx=Math.sin(p.yaw),vz=-Math.cos(p.yaw)
  const range=clamp((p.y+p.eye)/Math.max(.015,-Math.tan(p.pitch)),10,68)
  const t=wallHit(this.objects,p.x,p.y+p.eye,p.z,vx,Math.tan(p.pitch),vz,range)
  const x=p.x+vx*(t.d-.1),z=p.z+vz*(t.d-.1)
  p.support=0
  for(let i=0;i<8;i++)this.shells.push({by:p.id,x:x+(this.rand()-.5)*10,z:z+(this.rand()-.5)*10,y:.5,overhead:true,t:1.6+i*.33})
  this.emit('strike',{x,z},p)
 }
 ordnance(dt){ordnance(this,dt)}
 bot(b,dt){
  const rand=this.rand
  if((b.plan-=dt)<=0){
   let best=Infinity
   for(let i=0;i<3;i++){
    let f=this.flags[i],cost=dist(b,f)*.42+rand()*19+f.counts[b.team]*3
    if(f.owner===b.team&&!f.counts[1-b.team])cost+=32
    if((b.id%4===0&&i===1)||(b.id%4===1&&i===b.team*2))cost-=22
    if(cost<best){best=cost;b.goal=i}
   }
   b.plan=5+rand()*6
   if(this.relay){
    b.goal=this.next>=0&&this.countdown<6&&b.id%4===2?this.next:this.live
    b.plan=1.4+rand()
   }
   if(b.id%12>=1&&b.id%12<=3&&this.orders[b.team].index>=0)b.goal=this.orders[b.team].index
   if(this.rush){b.goal=assignment(this,b);b.plan=.72+rand()*.49}
  }
  if((b.think-=dt)<=0){
   b.think=.15+rand()*.16
   let target=null,nearest=46
   for(const u of this.units){
    if(u.team===b.team||!u.hp||u.inv>0)continue
    const d=dist(b,u)*(this.core?.player===u.id?.93:1)
    if(d>nearest||!this.visible(b,u,.14))continue
    nearest=d;target=u
   }
   if(target!==b.target){b.burst=0;b.cool=.28+rand()*.52;b.target=target;b.strafe=rand()>.5?1:-1}
   assess(this,b)
   lob(this,b)
  }
  const enemy=b.target?.hp>0?b.target:null
  const flag=this.flags[b.goal],df=dist(b,flag)
  let dest=this.routes.next(b,b.goal),yaw=Math.atan2(dest.x-b.x,b.z-dest.z),speed=4.3
  if(df<5){
   const phase=b.id*2.41+this.time*.22
   yaw=Math.atan2(flag.x+Math.cos(phase)*3.8-b.x,b.z-flag.z-Math.sin(phase)*3.8);speed=1.55
  }
  if(enemy){
   let d=dist(b,enemy),look=Math.atan2(enemy.x-b.x,b.z-enemy.z)
   b.yaw+=angle(look-b.yaw)*Math.min(1,dt*14)
   b.pitch=Math.atan2(enemy.y+(enemy.car?1.14:enemy.eye-.31)-b.eye,d)
   if(!b.crouch&&!b.reload&&b.mag>0&&b.cool<=0&&Math.abs(angle(b.yaw-look))<.25){
    const spread=(enemy.human?[.094,.071,.052][this.cfg.difficulty??1]:.058)+.17/(d+1)
    this.shot(b,look+(rand()-.5)*spread*2,b.pitch+(rand()-.5)*spread*1.65)
    b.mag--;if(!b.mag)this.reload(b)
    b.recoil=1;b.burst++;b.cool=.12+rand()*.05
    if(b.burst>3){b.burst=0;b.cool=.64+rand()*.8;b.strafe*=-1}
   }
   speed=2.1
   if(d<10||df<6){yaw=look+b.strafe*1.56;speed=1.45}
  }else b.pitch=0
  const carrying=this.core?.player===b.id
  if(this.rush&&(carrying||!enemy||b.goal===1&&dist(b,this.core)>5.2||this.core.player<0&&b.goal===1)){
   const direct=coreMove(this,b)
   yaw=direct.yaw;speed=direct.speed
  }
  if(carrying){b.cover=null;b.patient=null}
  const response=respond(this,b,dt,yaw,speed)
  yaw=response.yaw;speed=response.speed
  if(!enemy)b.yaw+=angle(yaw-b.yaw)*Math.min(1,dt*9)
  if(b.id%3!==1)intercept(this,b,dt)
  let dx=Math.sin(yaw)*speed*dt,dz=-Math.cos(yaw)*speed*dt
  for(const v of this.units){
   if(v===b||!v.hp)continue
   const x=b.x-v.x,z=b.z-v.z,s=x*x+z*z
   if(s<4){dx+=x*dt*(4-s)*.61;dz+=z*dt*(4-s)*.61}
  }
  const x=b.x,z=b.z
  for(const car of this.cars)if(!carClear(car,b.x,b.z,1.12)){
   const ax=b.x-car.x,az=b.z-car.z,r=Math.max(.1,Math.hypot(ax,az))
   const side=Math.sign(dx*az-dz*ax)||1
   dx+=dt*(ax+az*side*3.45)/r
   dz+=dt*(az-ax*side*3.45)/r
  }
  this.move(b,dx,dz,.32);b.speed=Math.hypot(b.x-x,b.z-z)/dt;b.step+=b.speed*dt*3
 }
 capture(dt){
  if(this.rush){coreStep(this,dt);return}
  if(this.relay){relayStep(this,dt);return}
  const owns=[0,0]
  for(const f of this.flags){
   f.counts=[0,0]
   for(const u of this.units)if(u.hp>0&&dist(u,f)<R)f.counts[u.team]++
   const [a,b]=f.counts
   if(a!==b){
    f.progress=clamp(f.progress+Math.sign(a-b)*dt*.145*Math.min(2.5,1+.42*(Math.abs(a-b)-1)),-1,1)
    if(f.owner!==-1&&(f.owner===0?f.progress<=0:f.progress>=0)){f.owner=-1;this.emit('neutral',{f})}
    if(Math.abs(f.progress)===1&&f.owner===-1){
     f.owner=+(f.progress<0)
     for(const u of this.units)if(u.hp>0&&u.team===f.owner&&dist(u,f)<R){
      u.captures++;u.score+=250;if(u.human){u.support=clamp(u.support+40,0,100);refill(u)}
     }
     this.emit('flag',{f})
    }
   }
   if(f.owner>=0)owns[f.owner]++
  }
  if(this.time+1e-8>=this.tickAt){
   this.tickAt+=2
   if(owns[0]!==owns[1])this.tickets[+(owns[0]>owns[1])]-=Math.abs(owns[0]-owns[1])
  }
 }
 update(dt,input={},peers=null){
  if(this.winner!==null)return
  const k={x:0,z:0,aim:false,...input}
  if(this.range){rangeStep(this,dt,k);stepRockets(this,dt);return}
  this.time+=dt
  const weather=this.cfg.weather===2?1:this.cfg.weather===1&&this.night?.61+.35*Math.cos(this.time*.037):this.cfg.weather===1?clamp((this.time-54)/35)*clamp((206-this.time)/49):0
  this.rain+=(weather-this.rain)*dt*1.8
  this.flash=Math.max(0,this.flash-dt)
  if(!this.snow&&this.rain>.5&&(this.lightning-=dt)<0){
   this.flash=.47;this.lightning=12+Math.sin(this.time)*5;this.emit('thunder')
  }
  for(const [team,order] of this.orders.entries())if(order.index>=0&&(order.time-=dt)<=0)this.command(order.index,this.units[order.leader??team*12])
  this.airborne=this.units.some(u=>u.drone)
  vehicleTick(this,dt)
  if(this.time>=this.navigationAt){this.navigationAt=this.time+.56;this.routes.rebuild(this)}
  if(this.rush)trackCore(this)
  for(const u of this.units){
   const state=peers?(peers.get(u.id)||{x:0,z:0}):k
   if(u.human){
    if(!u.hp&&[0,1,2].includes(state.kit)){
     u.loadout=state.kit
     u.loadMod=[0,1,2,3].includes(state.mod)?state.mod:attachment(this.cfg,state.kit)
    }
    u.abilityTime=Math.max(0,u.abilityTime-dt)
    u.scan=Math.max(0,u.scan-dt)
    if(this.conquest&&u.hp<=0&&state.deploy!=null){
     const f=this.flags[state.deploy]
     if(f?.owner===u.team&&!f.counts[1-u.team])u.deployAt=state.deploy
    }
   }
   if(u.hp<=0){
    if(u.reviver>=0&&this.units[u.reviver].reviving===u.id)u.respawn=Math.max(u.respawn,.13)
    if((u.respawn-=dt)<=0)this.spawn(u)
    continue
   }
   u.cool-=dt;u.inv-=dt;u.heal-=dt;u.recoil=Math.max(0,u.recoil-dt*7);u.bloom=Math.max(0,u.bloom-dt*3)
   if(u.heal<=0)u.hp=Math.min(100,u.hp+dt*16)
   if(u.reload>0&&(u.reload-=dt)<=0){
    u.reload=0
    if(u.gun===6){if(u.reserve>0){u.reserve--;u.mag=1}}
    else u.mag=weapon(u).mag
   }
   if(u.human)this.player(dt,state,u)
   else if(u.car)armoredBot(this,u,dt)
   else this.bot(u,dt)
  }
  stepRockets(this,dt);this.ordnance(dt);this.capture(dt)
  finished(this)
 }
}
