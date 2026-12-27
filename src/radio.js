import {danger} from './ordnance.js'
import {dist,angle} from './level.js'
// Cues are offsets in one recording. Only one call can be on air at once.
export const lines=[
 [0.11,2.82,'全隊、前進。港を確保せよ。'],
 [3.41,6.23,'尾根を押さえ、レーダーを守れ。'],
 [6.91,9.73,'駅を突破しろ。屋上に注意。'],
 [10.41,13.03,'稼働中の中継点を確保し、守り抜け。'],
 [13.86,15.68,'拠点 A を確保。'],
 [16.51,18.33,'拠点 B は我々のものだ。'],
 [19.21,20.93,'拠点 C を確保した。'],
 [21.91,23.88,'敵軍が拠点 A を確保。'],
 [24.71,26.58,'拠点 B が敵の手に渡った。'],
 [27.46,29.28,'拠点 C が陥落。'],
 [30.16,32.68,'次の中継点に移動せよ。'],
 [33.61,35.83,'支援砲撃、要請可能。'],
 [36.66,38.43,'了解。砲撃を開始する。'],
 [39.36,41.58,'味方の残存戦力が少ない。'],
 [42.41,44.88,'敵が後退している。このまま押せ。'],
 [45.76,47.53,'残り 1 分。'],
 [48.36,50.63,'正面に敵の装甲車。'],
 [51.56,53.58,'全拠点を確保した。'],
 [0.13,3.16,'全隊、橋を確保。両側を守れ。','dispatch'],
 [3.71,7.18,'コアを奪い、敵の端末へ運べ。','dispatch'],
 [7.72,9.64,'コアを手に入れた。前進！','dispatch'],
 [10.33,12.68,'味方の運搬者を護衛しろ。','dispatch'],
 [13.31,15.51,'敵がコアを持っている。迎撃せよ！','dispatch'],
 [16.20,18.28,'コアが落ちた。回収しろ。','dispatch'],
 [19.00,21.37,'送信完了。よくやった。','dispatch'],
 [21.97,24.24,'敵に得点を許した。立て直せ。','dispatch'],
 [24.98,27.18,'コアが戻った。中央へ。','dispatch'],
 [27.83,29.85,'ドローン接続。偵察を開始。','dispatch'],
 [30.55,32.22,'通信が途絶えた。','dispatch'],
 [32.95,34.67,'ドローン帰還。','dispatch'],
 [35.31,37.63,'真上に敵のドローン。','dispatch'],
 [38.29,39.99,'手榴弾だ！ 退避！','dispatch'],
 [40.58,42.89,'衛生兵、急げ！','dispatch'],
 [43.53,45.54,'救助に成功。前進を続けろ。','dispatch'],
 [46.18,48.82,'装甲車の準備完了。搭乗せよ。','dispatch'],
 [49.46,51.82,'あと1点。攻撃を続けろ。','dispatch'],
 [52.36,54.90,'敵はあと1点。端末を守れ。','dispatch']
]
export class Radio{
 constructor(mix){this.mix=mix;this.reset()}
 reset(){
  this.current=null;this.queue=[];this.next=0;this.last=new Map()
  this.alert=0;this.returning=false;this.uav=0;this.ready=false;this.armor=0;this.low=false;this.advantage=false;this.minute=false
 }
 push(id,priority,t,expiry=3.1){
  if(this.queue.some(c=>c.id===id)||(this.last.get(id)??-9)>t-8)return
  this.queue.push({id,priority,until:t+expiry})
  this.queue.sort((a,b)=>b.priority-a.priority)
  if(this.queue.length>4)this.queue.pop()
 }
 start(g){
  this.reset()
  if(!g.range&&g.time<10)this.push(g.rush?19:g.relay?3:g.coast?18:g.cfg.map||0,5,g.time,5)
 }
 event(e,g){
  if(g.range)return
  if(e.type==='carry')this.push(e.u===g.me?20:e.u.team?22:21,4,g.time,2.25)
  if(e.type==='drop')this.push(23,2,g.time,1.83)
  if(e.type==='upload')this.push(e.u.team?25:24,5,g.time)
  if(e.type==='resetCore')this.push(26,3,g.time)
  if(e.type==='link'&&!e.heavy)this.push(e.active?27:e.msg.includes('帰還')?29:28,4,g.time,1.2)
  if(e.type==='rescue'&&e.u===g.me)this.push(33,2,g.time,2)
  if(e.type==='kill'&&e.b===g.me&&e.b.rescuable)this.push(32,2,g.time,1.42)
  if(e.type==='relay')this.push(10,4,g.time)
  if(e.type==='strike')this.push(12,5,g.time,1.1)
  if(e.type==='flag'&&e.f.owner!==-1&&!g.relay){
   const index=g.flags.indexOf(e.f)
   if(index===-1)return
   if(g.flags.every(f=>f.owner===0))this.push(17,4,g.time)
   else this.push((e.f.owner===0?4:7)+index,e.f.owner===0?2:1,g.time)
  }
 }
 tick(g,dt){
  if(g.range)return
  const t=g.time,p=g.me
  if(this.current&&this.current.until<t)this.current=null
  const live=danger(g)
  if(live&&this.alert<=t&&live.t>.54){
   this.alert=t+6
   this.mix.cue('warning')
   this.push(31,8,t,.39)
   if(this.queue[0]?.id===31)this.next=t
  }
  if(!g.car.hp)this.returning=true
  if(this.returning&&g.car.hp>0){
   this.returning=false
   if(!g.car.occupied&&dist(p,g.car)<38)this.push(34,2,t,2.38)
  }
  if(!this.minute&&g.duration-t<=60){this.minute=true;this.push(15,2,t)}
  if(g.rush){
   if(!this.low&&g.tickets[1]===2){this.low=true;this.push(36,3,t,7)}
   if(!this.advantage&&g.tickets[0]===2){this.advantage=true;this.push(35,3,t,7)}
  }
  if(g.conquest){
   if(!this.low&&g.tickets[0]<39){this.low=true;this.push(13,2,t)}
   if(!this.advantage&&g.tickets[1]<39){this.advantage=true;this.push(14,2,t)}
  }
  if(!this.ready&&g.support===100)this.push(11,3,t,5)
  this.ready=g.support===100
  if((this.armor-=dt)<=0){
   const vehicle=g.cars[1]
   this.armor=.41
   if(vehicle.occupied&&p.hp>0&&dist(vehicle,p)<35&&Math.abs(angle(Math.atan2(vehicle.x-p.x,p.z-vehicle.z)-p.yaw))<.28&&g.visible(p,g.units[vehicle.driver])){
    this.armor=29;this.push(16,4,t,1.5)
   }
  }
  if(t>this.uav&&g.airborne&&p.hp>0&&!p.drone&&g.units.some(u=>u.team&&u.drone&&!u.drone.heavy&&dist(u.drone,p)<18)){
   this.uav=t+28;this.push(30,3,t,1.7)
  }
  if(this.next>t||!this.queue.length)return
  const id=this.queue.shift()
  if(id.until<t)return
  if(id.id===31&&!live)return
  if(id.id===11&&!this.ready)return
  if(id.id>=4&&id.id<10&&g.flags[(id.id-4)%3].owner!==+(id.id>=7))return
  if(id.id>=20&&id.id<=22){
   const holder=g.units[g.core?.player]
   if(!holder||id.id!== (holder===p?20:holder.team?22:21))return
  }
  if(id.id===23&&(!g.core||!g.core.reset||g.core.player>=0))return
  if(id.id===27&&(!p.drone||p.drone.heavy)||id.id===32&&p.hp>0)return
  const [begin,end,caption,file]=lines[id.id]
  this.next=t+(end-begin)+1.06
  this.current={caption,until:this.next-.58}
  this.last.set(id.id,t)
  this.mix.transmit(begin,end-begin,file)
 }
}
