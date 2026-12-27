import {refill} from './secondary.js'
import {setupCore} from './core.js'
import {dist,clamp} from './level.js'
export const rules=[
 {name:'コンクエスト',label:'CONQUEST',minutes:7,limit:180,brief:'3つの拠点を取り合い、敵の戦力を先に0にする。',detail:'敵の撃破と拠点の優勢で敵軍の戦力を削ります。味方を蘇生すると戦力が1戻ります。'},
 {name:'リレー',label:'RELAY',minutes:5.25,limit:120,brief:'45秒で切り替わる目標を確保し、先に120点を獲得せよ。',detail:'指定拠点に味方だけがいると1秒につき1点。目標は45秒ごとに移り、敵が入ると得点が止まります。'},
 {name:'コアラッシュ',label:'CORE RUSH',minutes:6,limit:3,brief:'中央のコアを奪い、敵陣の端末へ運べ。3回送信したチームが勝利。',detail:'歩兵でコアを拾うとシールドが発動。敵の端末で1.2秒守ると送信完了。運搬者を倒すと奪えます。'}
]
export const rotation=[1,0,2,1,2,0,1,0,2],zoneDuration=45
export function setupRules(g,mode){
 g.rule=mode===2&&!g.range?2:mode===1?1:0
 g.limit=rules[g.rule].limit;g.duration=rules[g.rule].minutes*60
 g.rush=g.rule===2;g.relay=g.rule===1;g.conquest=!g.rush&&!g.relay;g.period=0;g.countdown=zoneDuration
 g.live=g.relay?rotation[0]:-1;g.next=g.relay?rotation[1]:-1;g.bank=[0,0]
 g.tickets=g.conquest?[g.limit,g.limit]:[0,0]
 if(g.rush)setupCore(g)
}
function broadcast(g,owner,f){
 for(const u of g.units)if(u.hp>0&&u.team===owner&&dist(u,f)<8){
  u.captures++;u.score+=125
  if(u.human){u.support=clamp(u.support+18,0,100);refill(u)}
 }
 g.emit('flag',{f})
}
export function relayStep(g,dt){
 const phase=Math.floor((g.time+1e-8)/zoneDuration)
 g.countdown=Math.max(0,zoneDuration*(phase+1)-g.time)
 if(phase!==g.period){
  g.period=phase;g.live=rotation[phase%rotation.length]
  g.next=phase===6?-1:rotation[(phase+1)%rotation.length]
  for(const f of g.flags){f.owner=-1;f.progress=0}
  for(const u of g.units)u.plan=0
  g.emit('relay',{f:g.flags[g.live]})
 }
 for(const [i,f] of g.flags.entries()){
  f.counts=[0,0]
  for(const u of g.units)if(u.hp>0&&dist(u,f)<8)f.counts[u.team]++
  if(i!==g.live)continue
  const [a,b]=f.counts
  const side=a&&!b?0:b&&!a?1:-1
  if(side<0)continue
  const direction=side===0?1:-1
  if(f.owner!==side){
   f.progress=clamp(f.progress+direction*dt*.93,-1,1)
   if(f.owner>=0&&direction*f.progress>=0)f.owner=-1
   if(f.progress===direction){f.owner=side;broadcast(g,side,f)}
   else continue
  }
  g.bank[side]+=dt
  if(g.bank[side]>=1-1e-8){
   g.bank[side]-=1
   g.tickets[side]++
   for(const u of g.units)if(u.hp>0&&u.team===side&&dist(u,f)<8){
    u.score+=12;u.objective++
    if(u.human)u.support=Math.min(100,u.support+2)
   }
  }
 }
}
export function finished(g){
 if(!g.conquest){
  if(Math.max(...g.tickets)<g.limit&&g.time+1e-8<g.duration)return false
 }else if(Math.min(...g.tickets)>0&&g.time+1e-8<g.duration)return false
 g.tickets=g.tickets.map(n=>clamp(n,0,g.limit))
 g.winner=g.tickets[0]===g.tickets[1]?-1:+(g.tickets[0]<g.tickets[1])
 g.emit('end')
 return true
}
