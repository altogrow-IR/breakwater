import {MotionBuffer} from './interpolation.js'
import {attachment} from './attachments.js'
import {angle,clamp} from './level.js'
// Shared snapshot schema. Simulation state never travels from client to server.
const fields='alternate reserve tags nextDrone taggedUntil x y z yaw pitch hp armor eye gun primary mod mag aim reload speed sprint crouch step recoil bloom car heal inv cool respawn downAt kills deaths captures score slide vault melee vy assists shots hits headshots objective revives rescuable reviver reviving aid loadout smokes frags human support scan deployAt abilityTime'.split(' ')
const quantize=value=>typeof value==='number'?Math.round(value*1000)/1000:value
export function wireInput(raw){
 const n=(v,max=1)=>Number.isFinite(v)?clamp(v,-max,max):0
 let k={x:n(raw.x),z:n(raw.z),lookX:n(raw.lookX,4),lookY:n(raw.lookY,3)}
 for(let key of ['aim','fire','crouch','sprint','use','jump','reload','pressed','grenade','smoke','support','interact','ability','melee','drone','heli','lift'])if(raw[key]===true)k[key]=true
 if([1,2,3].includes(raw.swap))k.swap=raw.swap
 if([0,1,2].includes(raw.kit)){k.kit=raw.kit;k.mod=[0,1,2,3].includes(raw.mod)?raw.mod:0}
 if([0,1,2].includes(raw.deploy))k.deploy=raw.deploy
 if([-1,0,1,2].includes(raw.command))k.command=raw.command
 return k
}
export function combine(prev,k){
 if(!prev)return k
 let result={...prev,...k}
 for(let key of ['aim','fire','crouch','sprint','use','lift'])result[key]=!!k[key]
 result.lookX=clamp(prev.lookX+k.lookX,-6,6);result.lookY=clamp(prev.lookY+k.lookY,-5,5)
 return result
}
export function held(k){
 return {x:k.x,z:k.z,lookX:0,lookY:0,lift:!!k.lift,use:!!k.use,fire:!!k.fire,aim:!!k.aim,sprint:!!k.sprint,crouch:!!k.crouch}
}
export function snapshot(g){
 let pack=e=>{
  const {u,b,source,f,o,obj,...other}=e
  return {...other,u:u?.id,b:b?.id,source:source?.id,f:f?.id,o:o?.id,obj:obj?.id}
 }
 return {
  t:g.time,core:g.core,tickets:g.tickets,rotation:[g.live,g.next,g.period,g.countdown],weather:[g.rain,g.flash],orders:g.orders,cars:g.cars,
  flags:g.flags.map(f=>[f.owner,quantize(f.progress),...f.counts]),
  air:g.units.filter(u=>u.drone).map(u=>u.drone),
  units:g.units.map(u=>fields.map(k=>quantize(u[k]))),
  objects:g.objects.filter(o=>Number.isFinite(o.hp)).map(o=>o.hp<=0?[o.id,0,quantize(o.brokenAt)]:[o.id,quantize(o.hp)]),
  rockets:g.rockets,smokes:g.smokes,grenades:g.grenades,events:g.events.map(pack),end:g.winner
 }
}
export function applySnapshot(g,data,id){
 const side=+(id>=12)
 const relative=t=>side&&t!==-1&&t!==null?1-t:t
 if(data.core)g.core={...data.core,side:relative(data.core.side)}
 if(data.rotation){[g.live,g.next,g.period,g.countdown]=data.rotation}
 g.me=g.units[id];g.time=data.t;g.winner=relative(data.end)
 g.tickets=side?[data.tickets[1],data.tickets[0]]:data.tickets
 g.rain=data.weather[0];g.flash=data.weather[1];g.orders=side?[data.orders[1],data.orders[0]]:data.orders
 for(const c of data.cars)Object.assign(g.cars[relative(c.team)],c,{team:relative(c.team)})
 for(const [i,row] of data.units.entries()){
  const u=g.units[i]
  for(let j=0;j<fields.length;j++)u[fields[j]]=row[j]
  u.drone=data.air?.find(a=>a.by===i)||null
  u.team=relative(+(i>=12))
  if(u.homeName==null)u.homeName=i===0?'ROOK':u.name
  u.name=i===id?'YOU':u.human?'P-'+String(i+1).padStart(2,'0'):u.homeName
 }
 for(const [i,[owner,progress,a,b]] of data.flags.entries()){
  Object.assign(g.flags[i],{owner:relative(owner),progress:side?-progress:progress,counts:side?[b,a]:[a,b]})
 }
 for(const [index,hp,at] of data.objects){g.objects[index].hp=hp;g.objects[index].brokenAt=at??-1}
 g.rockets=data.rockets||[];g.smokes=data.smokes||[];g.grenades=data.grenades;g.airborne=!!data.air?.length
 for(const e of data.events){
  if(e.to!=null&&e.to!==id||e.team!=null&&e.team!==side)continue
  g.events.push({...e,u:g.units[e.u],b:g.units[e.b],source:g.units[e.source],f:g.flags.find(f=>f.id===e.f),o:g.objects[e.o],obj:g.objects[e.obj]})
 }
}
export class Client{
 constructor(game,code,disconnect){
  this.motion=new MotionBuffer(game);this.g=game;this.code=code;this.disconnect=disconnect;this.seq=0;this.pending=[];this.time=0;this.closed=false
 }
 async connect(){
  return new Promise((resolve,reject)=>{
   const url=new URL('/match',location.href)
   url.protocol=location.protocol==='https:'?'wss:':'ws:'
   const cfg=this.g.cfg
   const socket=this.socket=new WebSocket(url)
   let joined=false,timer=setTimeout(()=>{this.close();reject(Error('接続がタイムアウトしました'))},8000)
   socket.onopen=()=>socket.send(JSON.stringify({join:this.code,map:cfg.map,weapon:cfg.weapon,sidearm:cfg.sidearm||0,mod:attachment(cfg),rule:cfg.rule||0}))
   socket.onmessage=({data})=>{
    const msg=JSON.parse(data)
    if(msg.error){clearTimeout(timer);reject(Error(msg.error));this.close();return}
    if(msg.welcome){
     this.id=msg.id;this.g.lan=true;this.g.code=this.code
     applySnapshot(this.g,msg.state,this.id)
     this.g.events=[];joined=true;clearTimeout(timer);resolve();return
    }
    const now=performance.now(),ack=this.pending.find(k=>k.seq===msg.ack)
    if(ack){
     const latency=clamp(now-ack.sentAt,0,999)
     this.g.ping=this.g.ping==null?latency:this.g.ping*.82+latency*.18
    }
    this.motion.capture(msg.t,now)
    this.pending=this.pending.filter(k=>k.seq>msg.ack)
    const g=this.g
    const wasAlive=g.me.hp>0,wasDrone=!!g.me.drone
    applySnapshot(g,msg,this.id)
    // Acknowledge on receipt, independent of rendering, focus and input.
    // Old servers do not send frame numbers and need no acknowledgment.
    if(msg.frame&&msg.frame%2===0&&socket.readyState===WebSocket.OPEN)
     socket.send(JSON.stringify({seen:msg.frame}))
    if(wasAlive&&g.me.hp>0&&wasDrone===!!g.me.drone)for(const k of this.buffer?[...this.pending,this.buffer]:this.pending){
     const pov=g.me.drone||g.me
     pov.yaw+=k.lookX;pov.pitch=clamp(pov.pitch-k.lookY,g.me.drone?-1.53:g.me.car?-.48:-1.46,g.me.drone?.54:g.me.car?.76:1.46)
    }
    if(g.events.length>128)g.events.splice(0,g.events.length-128)
    if(g.winner!==null){this.finished=true;this.onend?.()}
   }
   socket.onclose=()=>{
    clearTimeout(timer)
    if(!joined)reject(Error('LANサーバーに接続できません'))
    else if(!this.closed&&!this.finished)this.disconnect()
   }
  })
 }
 loading(progress){
  const stage=progress>=.92?3:progress>=.7?2:progress>=.26?1:0
  if(!stage||stage<=(this.stage||0)||this.closed||this.socket.readyState!==WebSocket.OPEN)return
  this.socket.send(JSON.stringify({stage}))
  this.stage=stage
 }
 ready(){this.socket.send('{"ready":true,"flow":1}')}
 send(k,dt,force=false){
  if(this.closed||this.socket.readyState!==WebSocket.OPEN)return
  const u=this.g.me
  if(u.hp>0){
   const pov=u.drone||u
   pov.yaw+=k.lookX||0;pov.pitch=clamp(pov.pitch-(k.lookY||0),u.drone?-1.53:u.car?-.48:-1.46,u.drone?.54:u.car?.76:1.46)
  }
  this.buffer=combine(this.buffer,wireInput(k))
  this.time+=dt
  if(!force&&this.time<1/60)return
  const input=this.buffer
  input.seq=++this.seq
  this.socket.send(JSON.stringify(input))
  input.sentAt=performance.now()
  this.pending.push(input);this.buffer=null;this.time=force?0:Math.max(0,Math.min(1/60,this.time-1/60))
  if(this.pending.length>300)this.pending.shift()
 }
 close(){
  this.closed=true
  this.socket?.close()
 }
}
