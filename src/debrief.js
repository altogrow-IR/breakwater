import {clamp} from './level.js'

// A four-Hz history for the post-match map only. Render-only data never
// modifies the battle. Nothing is sent or persisted to local storage.
const samplePeriod=.25,stride=3
const friendly='#67d9fb',opposing='#ff7553',own='#ffb643'
const position=(a,i)=>a.coords[i*stride]/50
const depth=(a,i)=>a.coords[i*stride+1]/50
const status=(a,i)=>a.coords[i*stride+2]
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export class BattleLog{
 constructor(game){
  this.frames=[]
  this.notes=[]
  this.next=0
  this.id=game.me.id
  this.teams=game.units.map(u=>u.team)
  this.record(game,[],true)
 }
 get last(){return this.frames[this.frames.length-1]}
 get first(){return this.frames[0]}
 add(t,msg,side=-1){
  this.notes.push({t,msg,side})
 }
 record(g,events,force=false){
  const p=g.me,t=g.time
  let changed=false
  for(const e of events){
   let msg,side=-1
   if(e.type==='kill'){
    if(e.b===p){msg=e.u===p?'自爆':'戦闘不能　'+e.u.name;side=1}
    else if(e.u===p){msg=(e.head?'頭部命中　':'撃破　')+e.b.name;side=0}
   }else if(e.type==='flag'&&e.f.owner!==-1){
    side=e.f.owner
    msg=(side?'敵軍':'自軍')+'が '+e.f.id+' を確保'
   }else if(e.type==='relay')msg='目標変更　'+e.f.id
   else if(e.type==='upload'){side=e.u.team;msg=(side?'敵軍':'自軍')+'がコアを送信'}
   else if(e.type==='carry'&&e.u===p)msg='コアを回収'
   else if(e.type==='rescue'&&e.u===p){msg='蘇生　'+e.b.name;side=0}
   else if(e.type==='rescue'&&e.b===p){msg=e.u.name+' が蘇生';side=0}
   else if(e.type==='strike')msg='支援砲撃を要請'
   else if(e.type==='link'&&e.active)msg=e.heavy?'支援ヘリを操縦':'ドローンを発進'
   if(msg){this.add(t,msg,side);changed=true}
  }
  if(!force&&!changed&&t+1e-6<this.next)return
  if(force&&this.last?.time===t)this.frames.pop()
  const coords=new Int16Array(g.units.length*stride)
  for(const u of g.units){
   const offset=u.id*stride
   coords[offset]=Math.round(u.x*50);coords[offset+1]=Math.round(u.z*50)
   coords[offset+2]=u.hp>0?u.car?2:1:0
  }
  this.frames.push({time:t,points:g.tickets.slice(),owners:g.flags.map(f=>f.owner),live:g.live,
   coords,drone:p.drone?[p.drone.x,p.drone.z,p.drone.heavy]:null,
   core:g.core&&g.core.ready<=t?[g.core.x,g.core.z,g.core.side]:null})
  this.next=t+samplePeriod
 }
 index(time){
  let low=0,high=this.frames.length
  while(low+1<high){
   const mid=low+high>>1
   if(this.frames[mid].time<=time)low=mid;else high=mid
  }
  return low
 }
}
function background(g){
 const base=document.createElement('canvas')
 base.width=base.height=816
 const c=base.getContext('2d')
 c.fillStyle='#091721';c.fillRect(0,0,816,816)
 c.translate(408,408)
 c.fillStyle='#132936';c.fillRect(-48*6,-62*6,96*6,124*6)
 for(const o of g.objects){
  if(o.kind==='roof'||o.y>2)continue
  c.fillStyle=o.kind==='edge'?'#113449':o.h>2?'#48606a':'#293e4a'
  if(o.kind==='tank'||o.kind==='drum'){
   c.beginPath();c.arc(o.x*6,o.z*6,o.w*3,0,Math.PI*2);c.fill()
  }else c.fillRect(o.left*6,o.near*6,o.w*6,o.d*6)
 }
 c.strokeStyle='#c9e6ea20';c.lineWidth=1.4
 for(let i=-60;i<=60;i+=10){
  c.beginPath();c.moveTo(i*6,-408);c.lineTo(i*6,408);c.moveTo(-408,i*6);c.lineTo(408,i*6);c.stroke()
 }
 c.fillStyle='#bfdae9';c.font='bold 26px Raj,sans-serif'
 c.fillText('N',350,-354)
 c.fillRect(-384,380,120,3);c.fillText('20 m',-354,367)
 return base
}
function plot(c,base,g,log,t,colors){
 const at=log.index(t),a=log.frames[at],b=log.frames[at+1]||a
 const v=clamp((t-a.time)/Math.max(.001,b.time-a.time))
 const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 const line=(x1,y1,x2,y2,col,width=1.65)=>{
  c.strokeStyle=col;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke()
 }
 c.drawImage(base,0,0);c.save();c.translate(408,408)
 c.font='32px Raj,sans-serif';c.textAlign='center';c.textBaseline='middle'
 const id=log.id
 c.strokeStyle=own;c.lineWidth=3;c.lineJoin='round';c.lineCap='round'
 const start=log.index(t-24)
 c.beginPath()
 for(let n=start;n<=at;n++){
  const f=log.frames[n],prior=log.frames[n-1]
  const x=position(f,id)*6,z=depth(f,id)*6
  if(n===start||!status(f,id)||!status(prior,id)||Math.hypot(x-position(prior,id)*6,z-depth(prior,id)*6)>60)c.moveTo(x,z)
  else c.lineTo(x,z)
 }
 c.stroke()
 for(const [i,f] of g.flags.entries()){
  if(g.rush&&i===1)continue
  const col=colors[a.owners[i]]||'#d0dce1'
  c.save();c.translate(f.x*6,f.z*6)
  if(g.relay&&i!==a.live)c.globalAlpha=.32
  c.strokeStyle=g.relay&&i===a.live?own:col
  c.lineWidth=3.4;c.beginPath();c.arc(0,0,48,0,Math.PI*2);c.stroke()
  c.rotate(Math.PI*.25);c.fillStyle='#06121d';c.fillRect(-17,-17,34,34);c.strokeRect(-17,-17,34,34)
  c.rotate(-Math.PI*.25);c.fillStyle=col;c.fillText(f.id,0,3);c.restore()
 }
 const coords=i=>{
  const x=position(a,i),z=depth(a,i),dx=position(b,i)-x,dz=depth(b,i)-z
  const f=status(b,i)===status(a,i)&&Math.hypot(dx,dz)<9?v:0
  return [(x+f*dx)*6,(z+f*dz)*6]
 }
 for(const [i,team] of log.teams.entries()){
  if(i===id||!status(a,i))continue
  const [x,z]=coords(i)
  if(status(a,i)===2){c.fillStyle='#041620';c.fillRect(x-12,z-16,24,32);c.fillStyle=colors[team];c.fillRect(x-9,z-12,18,24)}
  else{dot(x,z,9.5,'#081520');dot(x,z,6.5,colors[team])}
 }
 if(a.core){
  const [x,z,s]=a.core
  c.strokeStyle=colors[s]||own;c.lineWidth=6;c.strokeRect(x*6-12,z*6-12,24,24)
 }
 const [x,z]=coords(id)
 if(a.drone){
  const [ax,az,heavy]=a.drone
  c.setLineDash([6,7]);line(x,z,ax*6,az*6,own,2.6);c.setLineDash([])
  c.strokeStyle=own;c.lineWidth=4;c.beginPath();c.arc(ax*6,az*6,heavy?21:13,0,Math.PI*2);c.stroke()
  dot(ax*6,az*6,5,own)
 }
 if(status(a,id)){
  dot(x,z,15,'#0f171e');dot(x,z,11,own);dot(x,z,5,'#fffbef')
 }else{line(x-9,z-9,x+9,z+9,own,6);line(x-9,z+9,x+9,z-9,own,6)}
 c.restore()
 return a
}
export function debrief(overlay,log,g,title,rule,back){
 const duration=log.last.time,begin=log.first.time
 const colors=g.cfg.contrast?['#55beff','#ffe644']:[friendly,opposing]
 const entries=log.notes.map((note,i)=>'<button data-at="'+i+'"><b>'+clock(note.t)+'</b><span style="color:'+(colors[note.side]||own)+'">'+note.msg+'</span></button>').join('')
 overlay.innerHTML='<div class="modal replay" style="--ally:'+colors[0]+';--enemy:'+colors[1]+'">'+
 '<div class="replay-left"><div class="replay-info"><div class="kicker"><i></i>作戦記録</div><b>'+title+'　/　'+rule+'</b></div>'+
 '<canvas width="816" height="816" class="history" aria-label="試合終了後の両軍の位置と直近24秒間の移動経路"></canvas>'+
 '<div class="keylines"><span>●　自分の経路</span><span>●　自軍</span><span>●　敵軍</span></div></div>'+
 '<div class="replay-right"><h2>REPLAY</h2><div class="replay-info"><strong>自軍 <b class="allyPts"></b></strong><span id="videoClock"></span><strong>敵軍 <b class="enemyPts"></b></strong></div>'+
 '<input type="range" id="seek" min="'+begin+'" max="'+duration+'" step=".01" aria-label="作戦記録の再生位置">'+
 '<div class="replay-keys"><button id="playLog" class="cta">再生</button><button id="speedLog">× 8</button></div>'+
 '<div class="log-title">主な出来事　/　選択して移動</div><div class="log-notes">'+(entries||'<p>記録された出来事はありません。</p>')+'</div>'+
 '<button class="minor" id="backLog">戦績に戻る　<kbd>ESC</kbd></button></div></div>'
 const root=overlay.querySelector('.replay')
 const seek=root.querySelector('#seek'),play=root.querySelector('#playLog'),speed=root.querySelector('#speedLog')
 const c=root.querySelector('.history').getContext('2d')
 const current=root.querySelector('#videoClock'),aPts=root.querySelector('.allyPts'),bPts=root.querySelector('.enemyPts')
 const notes=root.querySelector('.log-notes'),items=Array.from(notes.querySelectorAll('button'))
 const base=background(g),speeds=[1,4,8,16]
 let speedIdx=2,time=begin,running=false,raf=0,last=0,selected=-1
 const update=auto=>{
  const a=plot(c,base,g,log,time,colors)
  aPts.textContent=a.points[0];bPts.textContent=a.points[1]
  current.textContent=clock(time)+' / '+clock(duration)
  seek.value=time
  let index=log.notes.length-1
  while(index>=0&&log.notes[index].t>time+.00001)index--
  if(index!==selected){
   items[selected]?.classList.remove('selected')
   selected=index
   if(items[index]){
    items[index].classList.add('selected')
    if(auto)notes.scrollTop=Math.max(0,items[index].offsetTop-notes.clientHeight*.3)
   }
  }
 }
 function tick(now){
  if(!running||!root.isConnected)return
  if(last&&now-last<29){raf=requestAnimationFrame(tick);return}
  if(last)time=Math.min(duration,time+Math.min(.125,(now-last)/1000)*speeds[speedIdx])
  last=now;update(true)
  if(time>=duration)toggle(false)
  else raf=requestAnimationFrame(tick)
 }
 function toggle(active){
  cancelAnimationFrame(raf)
  running=active
  if(running){
   if(time>=duration)time=begin
   last=0;raf=requestAnimationFrame(tick)
  }
  play.textContent=running?'一時停止':time>=duration?'最初から再生':'再生'
 }
 play.onclick=()=>toggle(!running)
 speed.onclick=()=>{speedIdx=(speedIdx+1)%speeds.length;speed.textContent='× '+speeds[speedIdx]}
 seek.oninput=()=>{time=+seek.value;toggle(false);if(time>duration-.01)time=duration;update(true)}
 notes.onclick=e=>{
  const b=e.target.closest('[data-at]');if(!b)return
  time=log.notes[+b.dataset.at].t;toggle(false);update(false)
 }
 root.querySelector('#backLog').onclick=()=>{toggle(false);back()}
 update(false)
 play.focus({preventScroll:true})
}
