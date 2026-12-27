import {gunner} from './gunner.js'
import {keysInText} from './bindings.js'
import {density,danger,smokeRadius} from './ordnance.js'
import {coreFocus,coreStrip,chip} from './objective.js'
import {optics,spotAircraft} from './airview.js'
import {weapon} from './attachments.js'
import {guns,clamp,dist,angle,wallHit} from './level.js'
import {casualty} from './rescue.js'
import {kits} from './sim.js'
const white='#f3f6f4',gold='#ffb248',dark='#07121cc9'
let blue='#64dafa',red='#ff6443'
const colors=['','#79ff86','#ffe458','#ff81ff']
const tone=i=>i===0?blue:i===1?red:white
export const timeString=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
export class Hud{
 constructor(canvas,touch){
  this.canvas=canvas;this.c=canvas.getContext('2d');this.touch=touch
  this.resize();this.reset()
 }
 reset(){this.feed=[];this.mark=0;this.blood=0;this.notice=null;this.reward=null;this.dir=0;this.jam=0;this.killer='';this.target=null}
 resize(){
  const d=Math.min(2,devicePixelRatio),w=innerWidth,h=innerHeight
  this.canvas.width=w*d;this.canvas.height=h*d
  this.scale=clamp(Math.min(w/1200,h/720),.7,2)
  this.w=w/this.scale;this.h=h/this.scale
  // Measure only on resize. Shift the edge readouts away from the notch
  // and home indicator, leaving the sight aligned with the 3D camera.
  const style=getComputedStyle(document.documentElement)
  const inset=side=>(parseFloat(style.getPropertyValue('--cut-'+side))||0)/this.scale
  this.top=inset('top')
  this.bottom=inset('bottom')
  this.mapLeft=Math.max(31,inset('left')+5)
  this.mapTop=15+this.top
  this.c.setTransform(d*this.scale,0,0,d*this.scale,0,0)
 }
 text(s,x,y,size=16,col=white,align='center',font='Raj'){
  const c=this.c
  c.font=size+'px '+font+', "Noto Sans CJK JP",sans-serif';c.textAlign=align;c.textBaseline='middle'
  if(!this.pad&&!this.touch&&this.customKeys&&typeof s==='string'&&/\[ [A-Z] \]|\[[XG]\]|WASD|右クリック|長押し   味方|主武器へ|砲塔正面|武器切替|戦術マップ$|ヘリを要請/.test(s)){
   s=keysInText(this.customKeys,s)
  }
  c.fillStyle=col;c.shadowBlur=4;c.shadowColor='#020609';c.shadowOffsetY=1
  c.fillText(s,x,y);c.shadowBlur=c.shadowOffsetY=0;c.shadowColor='transparent'
 }
 rect(x,y,w,h,col){const c=this.c;c.fillStyle=col;c.fillRect(x,y,w,h)}
 line(x,y,a,b,col,w=1){const c=this.c;c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.stroke()}
 circle(x,y,r,col,w=0,start=0,end=Math.PI*2){
  const c=this.c;c.beginPath();c.arc(x,y,r,start,end)
  if(w){c.strokeStyle=col;c.lineWidth=w;c.stroke()}else{c.fillStyle=col;c.fill()}
 }
 flag(f,x,y,r=15){
  const c=this.c,k=tone(f.owner)
  c.save();c.translate(x,y);c.rotate(Math.PI/4)
  this.rect(-r*.707,-r*.707,r*1.414,r*1.414,dark)
  c.strokeStyle=k;c.lineWidth=1.8;c.strokeRect(-r*.707,-r*.707,r*1.414,r*1.414);c.restore()
  this.text(f.id,x,y+1,r*1.12,k,'center','Barlow')
 }
 event(e,g){
  const p=g.me
  if(e.type==='carry')this.notice={msg:(p===e.u?'あなた':e.u.name)+' がコアを取得',end:g.time+1.76,col:e.u.team?red:blue}
  if(e.type==='drop')this.notice={msg:'コアが落下。回収せよ',end:g.time+1.31,col:gold}
  if(e.type==='upload'){
   this.notice={msg:(e.u.team?'敵軍':'自軍')+'の送信完了   +1',col:e.u.team?red:blue,end:g.time+2.9}
   if(!e.u.team&&dist(p,e.u)<11&&p.hp>0)this.reward={msg:p===e.u?'コア送信   +450':'護衛成功   +120',end:g.time+2.65}
  }
  if(e.type==='tag')this.reward={msg:'敵をマーク   '+e.b.name+'   +12',end:g.time+1.08}
  if(e.type==='link'){this.notice={msg:e.msg,end:g.time+1.63,col:gold};this.mark=0;this.jam=0;this.blood=0}
  if(e.type==='signalHit')this.jam=.42
  if(e.type==='intercept')this.reward={msg:(e.heavy?'ヘリ':'ドローン')+'を撃墜    +'+(e.points||85),end:g.time+2.1}
  if(e.type==='hit'){this.mark=.21;this.markColor=e.dead?red:e.head?gold:white}
  if(e.type==='plate')this.reward={msg:(e.head?'頭部命中':'命中')+'    '+e.range+' m     +'+e.points,end:g.time+.93}
  if(e.type==='hurt'){this.blood=.68;this.dir=Math.atan2(e.source.x-p.x,p.z-e.source.z)}
  if(e.type==='kill'){
   this.feed.unshift({a:e.u.name,b:e.b.name,t:e.u.team,other:e.b.team,head:e.head,cause:e.cause,end:g.time+4})
   this.feed.length=Math.min(this.feed.length,4)
   if(e.b===p){
    const attacker=e.u===p?'自爆':'撃破者   '+e.u.name
    this.killer=[attacker,e.cause,e.meters!=null?e.meters+' m':'',e.head?'頭部命中':''].filter(Boolean).join('    /    ')
   }
   if(e.u===p&&e.b!==p)this.reward={msg:(e.head?'ヘッドショット':'敵を撃破')+'   '+e.b.name+'    +'+(e.head?125:100),end:g.time+1.75}
  }
  if(e.type==='assist')this.reward={msg:'撃破アシスト   '+e.b.name+'   +50',end:g.time+1.74}
  if(e.type==='rescue'){
   if(e.u===p)this.reward={msg:'蘇生   '+e.b.name+'   +100',end:g.time+1.9}
   if(e.b===p){this.blood=0;this.killer='';this.notice={msg:e.u.name+' が蘇生しました',end:g.time+2.2,col:blue}}
  }
  if(e.type==='relay'){this.notice={msg:'目標変更   /   '+e.f.id+'  '+e.f.name,end:g.time+2.3,col:gold}}
  if(e.type==='flag'){
   this.notice={msg:e.f.id+'   '+e.f.name+(e.f.owner===0?' を確保':' を喪失'),end:g.time+2.3,col:tone(e.f.owner)}
   if(!e.f.owner&&dist(p,e.f)<8&&p.hp>0)this.reward={msg:'拠点を制圧    +'+(g.relay?125:250),end:g.time+2.4}
  }
  if(e.type==='strike'){this.notice={msg:'支援砲撃を要請',end:g.time+1.7,col:gold};this.target={x:e.x,z:e.z,end:g.time+3.6}}
  if(e.type==='order')this.notice={msg:e.f?'分隊指示   /   '+e.f.id+'  '+e.f.name:'分隊指示を解除',col:gold,end:g.time+2}
  if(e.type==='status')this.notice={msg:e.msg,col:blue,end:g.time+2}
  if(e.type==='ability'&&g.me.primary!==1)this.notice={msg:e.kit.ability+'  作動',col:blue,end:g.time+2}
  if(e.type==='spawn'){this.blood=0;this.killer=''}
 }
 radar(g,full){
  const c=this.c,p=g.me.drone||g.me,r=full?Math.min(this.h*.4,this.w*.4):this.touch?58:86
  const x=full?this.w/2:r+this.mapLeft,y=full?this.h/2:this.touch?r+this.mapTop:this.h-r-31-this.bottom
  c.save();c.translate(x,y)
  if(full)this.rect(-this.w/2,-this.h/2,this.w,this.h,'#081018b3')
  this.rect(-r,-r,2*r,2*r,'#071722ce')
  c.strokeStyle='#adc8dc83';c.lineWidth=1;c.strokeRect(-r,-r,2*r,2*r)
  c.beginPath();c.rect(-r,-r,2*r,2*r);c.clip()
  const s=r/(full?68:37),xx=a=>(a-(full?0:p.x))*s,zz=a=>(a-(full?0:p.z))*s
  for(let i=-100;i<=100;i+=10){
   this.line(xx(i),-r,xx(i),r,'#c4ddef1c');this.line(-r,zz(i),r,zz(i),'#c4ddef1c')
  }
  for(const fog of g.smokes)this.circle(xx(fog.x),zz(fog.z),smokeRadius*density(g,fog)*s,'#dae9f495')
  for(const o of g.objects)if(o.hp>0&&o.kind!=='roof')this.rect(xx(o.left),zz(o.near),o.w*s,o.d*s,o.kind==='edge'?'#1a566981':o.h>2?'#9dabae77':'#829aac59')
  c.save();c.translate(xx(p.x),zz(p.z));c.rotate(p.yaw)
  c.beginPath();c.moveTo(0,0);c.arc(0,0,r*.78,-2.22,-.92);c.closePath();c.fillStyle='#ffffff19';c.fill();c.restore()
  for(const f of g.flags){
   let x=xx(f.x),y=zz(f.z)
   if(g.rush&&f===g.flags[1])continue
   if(g.flags[g.order]===f)this.circle(x,y,8*s,gold,2)
   if(g.relay){
    if(f===g.flags[g.live])this.circle(x,y,8*s,gold,1.8)
    else if(f!==g.flags[g.next])continue
    else if(full)this.text('NEXT',x,y-26,14,gold)
   }
   this.circle(x,y,8*s,tone(f.owner)+'23');this.flag(f,x,y,full?17:10)
   if(full)this.text((this.touch?'':'['+(this.pad?'←↑→'[g.flags.indexOf(f)]:g.flags.indexOf(f)+1)+'] ')+f.name,x,y+32,14)
  }
  if(g.rush){
   const k=g.core
   chip(this,xx(k.x),zz(k.z),full?.91:.66,k.side<0?gold:tone(k.side))
   if(full)this.text('B   /   コア',xx(k.x),zz(k.z)+28,14,gold)
  }
  for(const a of g.cars)if(a.hp>0&&a.driver!==p.id&&(!a.team||a.occupied&&(dist(a,p)<30||g.scan>0))){
   c.save();c.translate(xx(a.x),zz(a.z));c.rotate(a.yaw)
   const col=a.team?red:a.occupied?blue:gold
   this.rect(-4,-5,8,10,col);this.rect(-1,-8,2,5,col);c.restore()
  }
  for(const u of g.units)if(u!==p&&u.hp>0&&(!u.team||u.taggedUntil>g.time||g.scan>0&&dist(p,u)<55||u.cool>0&&!weapon(u).quiet&&dist(p,u)<32||u.team&&dist(p,u)<10)){
   this.circle(xx(u.x),zz(u.z),full?4:2.8,!u.team&&u.id%12>0&&u.id%12<4?gold:tone(u.team))
  }
  for(const u of g.units)if(u.drone&&u.drone!==p&&(!u.team||dist(p,u.drone)<27)){
   const a=u.drone
   this.circle(xx(a.x),zz(a.z),5,tone(u.team),1.7)
   this.circle(xx(a.x),zz(a.z),1.74,tone(u.team))
  }
  c.translate(xx(p.x),zz(p.z));c.rotate(p.yaw)
  c.beginPath();c.moveTo(0,-8);c.lineTo(6,6);c.lineTo(0,3);c.lineTo(-6,6);c.closePath();c.fillStyle=white;c.fill()
  c.restore()
  this.text('N',x,y-r+10,13) 
  if(full)this.text(this.touch?'戦術マップ   /   A ・ B ・ C で分隊に指示':this.pad?'戦術マップ    /    ← ・ ↑ ・ → で分隊に指示':'戦術マップ    /    1 ・ 2 ・ 3 で分隊に指示',x,y-r-20,17)
  else if(!this.touch)this.text(this.pad?'VIEW   戦術マップ':'M    戦術マップ',x,y+r+14,12)
 }
 reticle(g,dt){
  const p=g.me,c=this.c,a=p.aim>.78
  c.save();c.translate(this.w/2,this.h/2)
  if(a&&p.gun===2){
   const r=Math.min(.445*this.h,.46*this.w)
   c.fillStyle='#010307f9';c.beginPath();c.rect(-this.w/2,-this.h/2,this.w,this.h);c.arc(0,0,r,0,Math.PI*2,true);c.fill('evenodd')
   this.circle(0,0,r-3,'#11181ad9',6)
   for(let i=0;i<4;i++){
    c.rotate(Math.PI/2);this.line(7,0,r,0,'#14191a',1.45);this.line(.45*r,0,r,0,'#101314',5)
    for(let n=1;n<=6;n++)this.line(n*r*.061,-(n%2?3:6),n*r*.061,n%2?3:6,'#080c11',2)
   }
  }
  if(p.car)gunner(this,g)
  else if(!p.sprint&&!p.vault&&!p.melee&&!p.reload&&!p.aid){
   if(!a){
    const spread=(p.gun===5?21:7)+p.bloom*9+p.speed*1.14
    for(let i=0;i<4;i++){
     c.rotate(Math.PI/2);this.line(spread,0,spread+9,0,'#080b0faa',3);this.line(spread,0,spread+9,0,this.dot||white,1.6)
    }
   }
   if(a){c.shadowColor=this.dot||'#ff290e';c.shadowBlur=7}
   this.circle(0,0,a?2.45:1.55,this.dot||(a?'#ff3216':white))
   if(p.gun===5)this.circle(0,0,(1-p.aim)*9+20,this.dot||'#f4edddc5',1.6)
   if(p.gun===6&&a){
    for(let i=1;i<=3;i++){
     const d=i*9,h=this.h*.5/Math.tan(g.cfg.fov/(2*weapon(p).zoom)*Math.PI/180)
     const offset=h*1.06*d/(49*49)
     this.line(-5-i,offset,5+i,offset,this.dot||'#fbad4fcd',1.36)
    }
   }
   if(a&&p.gun<2)this.circle(0,0,12,this.dot||'#ff3b1acf',1.3)
  }
  if(this.mark>0){
   c.shadowBlur=0
   for(let i=0;i<4;i++){c.rotate(Math.PI/2);this.line(6,6,14,14,this.markColor,2.6)}
   this.mark-=dt
  }
  if(p.reload)this.circle(0,0,19,white,2,-Math.PI/2,(1-p.reload/weapon(p).reload)*Math.PI*2-Math.PI/2)
  if(this.blood>0){
   c.rotate(this.dir-p.yaw);this.circle(0,0,96,'rgba(255,55,20,'+clamp(this.blood*2)+')',5,-1.97,-1.17)
  }
  c.restore()
 }
 practice(g,view,dt){
  const p=g.me,w=this.w,h=this.h,m=w/2,cy=h/2
  const accuracy=p.shots?Math.round(100*p.hits/p.shots):0
  this.reticle(g,dt)
  this.c.save();this.c.translate(0,this.top)
  this.rect(m-194,19,388,54,'#07131bbc')
  this.text('命中 '+p.kills+' / '+g.limit,m-126,46,18,blue)
  this.text(timeString(Math.ceil(g.duration-g.time)),m,45,29,white,'center','Barlow')
  this.text('命中率 '+accuracy+'%',m+119,46,18,white)
  this.rect(m-194,72,388*clamp(p.kills/g.limit),3,blue)
  if(!this.touch)this.text('TRAINING   /   03',32,39,18,gold,'left')
  this.c.restore()
  if(g.warmup){
   this.rect(m-159,cy-115,318,74,'#09152186')
   this.text('最初の射撃で計測開始',m,cy-92,21,white)
   this.text('90秒以内に30枚の標的を撃ち抜け',m,cy-61,15,blue)
  }else{
   this.text('SCORE    '+p.score,m,102,19,white)
   if(g.streak>=2)this.text(g.streak+' 連続命中',m,cy-71,17,gold)
  }
  if(this.reward?.end>g.time)this.text(this.reward.msg,m,cy+89,18,white)
  if(!this.touch){
   this.rect(w-233,h-109,202,79,'#09121cd6')
   this.text(guns[p.gun].name,w-213,h-81,19,white,'left')
   this.text(p.reload?'装填中':guns[p.gun].auto?'AUTO':'SEMI',w-213,h-55,15,p.reload?gold:white,'left')
   this.text(p.mag,w-61,h-70,49,p.mag<5?gold:white,'right','Barlow')
   if(view.cfg.tips)this.text(this.dragMode&&!this.pad?'視点　右・中ドラッグ / 矢印キー　　 1〜6　武器切替':this.pad?'Y   武器切替       X   リロード       MENU   メニュー':'1 〜 6   武器切替       R   リロード       ESC   メニュー',m,h-40,15)
  }else this.text(guns[p.gun].name+'    '+p.mag+' / '+weapon(p).mag,m,h-24-this.bottom,17)
 }
 draw(g,view,dt,k){
  const c=this.c,p=g.me,w=this.w,h=this.h,m=w/2,cy=h/2,alive=p.hp>0,t=g.time
  const cfg=view.cfg
  blue=cfg.contrast?'#55beff':'#64dafa';red=cfg.contrast?'#ffe644':'#ff6443'
  this.customKeys=cfg.bindings
  this.dot=colors[cfg.reticle]||''
  c.clearRect(0,0,w,h)
  const shade=c.createRadialGradient(m,cy,h*.31,m,cy,Math.hypot(m,cy))
  shade.addColorStop(0,'#00000000');shade.addColorStop(1,'rgba(3,12,20,.55)')
  this.rect(0,0,w,h,shade)
  if(cfg.stats){
   const fps=view.performance.fps
   this.rect(10,this.touch?151:8,83,24,'#02080bad')
   this.text((fps||'–')+' FPS',51,this.touch?163:20,16,white)
  }
  if(g.range){this.practice(g,view,dt);return}
  const eye=p.drone||p
  if(view.mist.amount)this.rect(0,0,w,h,'rgba(136,148,157,'+view.mist.amount*(g.night?.18:.28)+')')
  if(this.blood>0||p.hp<45){
   const grad=c.createRadialGradient(m,cy,h*.28,m,cy,h*.75)
   grad.addColorStop(0,'#64000000');grad.addColorStop(1,'rgba(176,12,0,'+Math.max(this.blood,(45-p.hp)/75)+')')
   this.rect(0,0,w,h,grad);this.blood=Math.max(0,this.blood-dt*.82)
  }
  if(p.drone)optics(this,g,view,blue,red,dt)
  else if(alive){
   spotAircraft(this,g,view,blue,red)
   for(const u of g.units){
    if(u===p)continue
    if(!u.hp){
     if(!u.team&&u.rescuable&&dist(u,p)<15){
      const v=view.project(u,.88)
      if(v.front){
       let x=v.x/this.scale,y=v.y/this.scale
       this.circle(x,y,10,dark);this.line(x-5,y,x+5,y,blue,3);this.line(x,y-5,x,y+5,blue,3)
       this.circle(x,y,11,blue,2,-Math.PI/2,-Math.PI/2+clamp(u.respawn/6)*Math.PI*2)
      }
     }
     continue
    }
    let d=dist(u,p),v=view.project(u,2.15)
    if(!v.front||d>60)continue
    let x=v.x/this.scale,y=v.y/this.scale
    if(u.team&&(d>35||Math.abs(x-m)>160||!g.visible(p,u)))continue
    if(!u.team&&d<16&&p.aim<.3)this.text(u.name,x,y-13,12,u.id%12>0&&u.id%12<4?gold:blue)
    this.circle(x,y,4.5,'#101920ae');this.circle(x,y,3.05,!u.team&&u.id%12>0&&u.id%12<4?gold:tone(u.team))
    if(u.car&&u.team){this.rect(x-21,y-9,42,3,dark);this.rect(x-21,y-9,42*g.cars[1].hp/380,3,red)}
    else if(u.team&&u.hp<100)this.rect(x-12,y-9,u.hp*.24,2,red)
   }
   if(g.rush)coreFocus(this,g,view,blue,red)
   else for(const f of g.flags){
    if(g.relay&&g.flags[g.live]!==f)continue
    let d=dist(p,f),v=view.project(f,4.7)
    if(v.front&&d>8){
     let x=v.x/this.scale,y=Math.max(114,Math.min(v.y/this.scale-15,cy-70))
     c.globalAlpha=p.aim>.5?.38:.94
     this.flag(f,x,y,15);this.text(Math.round(d)+' m',x,y+28,14)
     c.globalAlpha=1
    }else if(d<=8){
     const a=f.counts
     const label=g.relay?(a[0]&&a[1]?'争奪中':f.progress===1?'得点中   +12 / 秒':'接続中'):(a[0]===a[1]?'争奪中':a[1]>a[0]?'敵が優勢':f.progress===1?'確保済み':'制圧中')
     this.text(f.id+'   '+f.name+'  /  '+label,m,cy+104,15)
     this.rect(m-79,cy+120,158,5,dark);this.rect(m-79,cy+120,158*Math.abs(f.progress),5,f.progress>0?blue:red)
    }
   }
   if(this.target?.end>t){
    let v=view.project(this.target,2)
    if(v.front)this.text('▼  砲撃範囲',v.x/this.scale,v.y/this.scale,16,gold)
   }
   const ally=casualty(g,p)
   if(ally){
    this.text((this.touch?'蘇生を長押し':this.pad?'[ → ] 長押し':'[ E ] 長押し')+'   '+ally.name+' を蘇生',m,cy+64,15,blue)
    if(p.aid>0){this.rect(m-69,cy+80,138,4,dark);this.rect(m-69,cy+80,138*p.aid,4,blue)}
   }else if(g.car.hp>0&&!p.car){
    let v=view.project(g.car,3.35)
    if(g.canEnter())this.text((this.touch?'乗車':this.pad?'[ → ]':'[ E ]')+(g.car.occupied?'   AIと運転交代':'   装甲車に搭乗'),m,cy+66,17,gold)
    else if(v.front&&dist(p,g.car)<32)this.text('▰   装甲車  '+Math.round(dist(g.car,p))+' m',v.x/this.scale,v.y/this.scale,14,gold)
   }
   this.reticle(g,dt)
   const a=danger(g)
   if(a){
    const dir=Math.atan2(a.x-p.x,p.z-a.z)-p.yaw,blink=.5+.5*Math.cos(a.t*16)
    const x=m+Math.sin(dir)*98,y=cy-75*Math.cos(dir)
    c.save();c.translate(x,y);c.rotate(dir)
    this.circle(0,0,19+2*blink,'#120908ec')
    this.circle(0,0,17,red,2.7,-Math.PI*.5,-Math.PI*.5+6.283*clamp(a.t/1.53))
    c.beginPath();c.moveTo(-7,-21);c.lineTo(7,-21);c.lineTo(0,-30);c.closePath();c.fillStyle=red;c.fill()
    c.restore()
    this.text('!',x,y,23,white,'center','Barlow')
    this.rect(x-26,y+21,52,18,'#261008c7')
    this.text(Math.ceil(a.t*10)/10+' s',x,y+30,14,red)
   }
  }
  c.save();c.translate(0,this.top)
  if(this.touch&&w<700){
   const cx=m+26
   this.rect(cx-96,16,192,43,'#091722d9')
   this.text(timeString(Math.ceil(g.duration-t)),cx,37,19)
   for(const i of [0,1]){
    const side=i?1:-1
    this.text(g.tickets[i],cx+side*65,37,24,tone(i),'center','Barlow')
    this.rect(cx+side*32,55,side*64*g.tickets[i]/g.limit,4,tone(i))
   }
  }else{
  this.rect(m-185,17,370,42,'#091722b0')
  this.text(timeString(Math.ceil(g.duration-t)),m,38,20)
  for(let i of [0,1]){
   const side=i?1:-1,col=tone(i)
   this.text(g.tickets[i],m+side*154,38,27,col,'center','Barlow')
   this.rect(m+side*40,35,side*85,6,'#ffffff36')
   this.rect(m+side*40,35,side*85*g.tickets[i]/g.limit,6,col)
  }
  }
  if(g.rush)coreStrip(this,g,blue,red)
  else if(g.relay){
   const compact=this.touch&&w<700
   c.save()
   if(compact)c.translate(30,0)
   this.rect(m-132,59,264,42,'#07101dbf')
   this.flag(g.flags[g.live],m-103,79,15)
   this.text('残り '+Math.ceil(g.countdown)+' 秒',m-50,79,14)
   this.text(g.next<0?'FINAL':'NEXT   '+g.flags[g.next].id,m+27,79,15,gold)
   this.text('目標 '+g.limit,m+93,79,13)
   this.rect(m-132,100,264*g.countdown/45,2,gold)
   c.restore()
  }else for(let i=0;i<3;i++)this.flag(g.flags[i],m+(i-1)*41,82)
  if(this.notice?.end>t){
   this.c.font='18px Raj,"Noto Sans CJK JP",sans-serif'
   const span=Math.min(w-40,this.c.measureText(this.notice.msg).width+28)
   this.rect(m-span/2,108,span,32,'#071623cf')
   this.text(this.notice.msg,m,124,18,this.notice.col)
  }
  c.restore()
  if(this.reward?.end>t)this.text(this.reward.msg,m,p.drone?cy-79:cy+156,18,white)
  if(!this.touch&&w>810){
   for(const [i,e] of this.feed.filter(e=>e.end>t).entries()){
    const y=32+i*23
    this.text(e.a,w-151,y,15,tone(e.t),'right')
    this.rect(w-143,y-9,64,18,'#09121bb5')
    this.text((e.head?'◎  ':'')+(e.cause||'╳'),w-111,y,13,e.head?gold:'#e2ebed')
    this.text(e.b,w-71,y,15,tone(e.other),'left')
   }
  }
  const x=w-32,y=h-35
  if(alive&&!this.touch&&!p.drone){
   this.rect(x-204,y-105,205,114,'#06121ba3')
   this.text(guns[p.gun].name,x-187,y-79,20,white,'left')
   this.text(p.reload?'装填中':guns[p.gun].auto?'AUTO':'SEMI',x-187,y-55,14,p.reload?gold:white,'left')
   this.text(p.mag,x-55,y-67,48,p.mag<=5?gold:white,'right','Barlow')
   this.text(p.gun===6?'予備 '+p.reserve:'/ '+weapon(p).mag,x-12,y-59,p.gun===6?14:20,white,'right')
   let hp=p.car?g.car.hp:p.hp,col=hp<35?red:blue
   this.text('+ '+Math.ceil(hp),x-187,y-17,20,col,'left')
   this.rect(x-125,y-21,108,6,'#ffffff42');this.rect(x-125,y-21,108*hp/(p.car?380:100),6,col)
   this.text(p.car?(this.pad?'[ → ]  降車':'[ E ]  降車'):(this.pad?'[VIEW+RB]':'[X]')+' 煙幕 '+p.smokes+'    '+(this.pad?'[RB]':'[G]')+' 手榴弾 '+p.frags,x-4,y-125,14,white,'right')
   if(!p.car)this.text((this.pad?'[ LB ]   ':'[ F ]   ')+kits[p.primary].ability+'  '+(g.abilityTime?Math.ceil(g.abilityTime)+' s':'準備完了'),x-4,y-173,14,g.abilityTime?'#d1d2d3':blue,'right')
   if(!p.car&&g.core?.player!==p.id)this.text((this.pad?'[ VIEW + Y ] ':'[ T ] ')+'ドローン  '+(t>=p.nextDrone?'準備完了':Math.ceil(p.nextDrone-t)+' s'),x-4,y-197,14,t>=p.nextDrone?blue:'#d1d2d3','right')
   if(p.armor&&!p.car)this.rect(x-125,y-29,p.armor*2.16,4,white)
   if(g.scan>0)this.text('SCAN   '+Math.ceil(g.scan)+' s',118,h-224,15,gold)
   this.text(g.order<0?(this.pad?'[ ↑ ]   分隊に指示':'[ Z ]   分隊に指示'):'分隊   /   '+g.flags[g.order].id+'    '+Math.ceil(g.orderTime)+' s',118,h-246,15,gold)
   const support=g.support===100&&!p.car&&g.core?.player!==p.id?(this.pad?'[ ↓ ] 砲撃   [ VIEW + ↓ ] ヘリ':'[ Q ] 砲撃   [ H ] ヘリ'):(this.pad?'[ ↓ ]   支援砲撃   ':'[ Q ]   支援砲撃   ')+(g.support===100?'要請可能':g.support+'%')
   this.text(support,x-4,y-149,14,g.support===100?gold:white,'right')
   if(p.car)this.text((this.pad?'L  走行・旋回    LS  砲塔正面    ':'W S  前進・後退   A D  旋回   SHIFT  砲塔正面    ')+(h<550?Math.round(g.car.speed*3.6)+' km/h':''),m,h-42,16)
   else if(t<19&&cfg.tips&&w>815&&!k.map&&!k.board&&p.aim<.4){
    const tip=this.dragMode&&!this.pad&&t<7?'視点　右・中ドラッグ / 矢印キー　　 左クリック　射撃':t<6?(this.pad?'L  移動      LS  ダッシュ      LT  照準      MENU  メニュー':'WASD   移動      SHIFT   ダッシュ      右クリック   照準      ESC   メニュー')
      :t<12?(g.rush?'中央のコアを回収し、敵の端末まで運べ':g.relay?'指定拠点を確保。敵が入ると得点が止まる':'拠点から 8 m 以内で人数が勝ると占領が進む')
      :g.support===100?(this.pad?'↓  砲撃     VIEW + ↓  ヘリを要請':'Q   砲撃      H   ヘリを要請')
      :(this.pad?'↑  分隊に指示     → 長押し  味方を蘇生':'Z   分隊に指示      E 長押し   味方を蘇生')
    this.text(tip,m,h-34,14)
   }
   if(p.gun===6&&!p.mag&&!p.reserve)this.text(this.pad?'弾切れ   /   Y で切替':'弾切れ   /   1 で主武器へ',m,cy+41,14,gold)
   else if(p.mag<=Math.min(5,Math.floor(weapon(p).mag*.33))&&!p.reload)this.text(this.pad?'[ X ]  リロード':'[ R ]  リロード',m,cy+41,14,gold)
  }else if(alive&&!p.drone)this.text('HP '+Math.ceil(p.car?g.car.hp:p.hp)+'     '+guns[p.gun].name+'   '+p.mag+' / '+weapon(p).mag+'    支援 '+g.support+'%',m,h-24-this.bottom,17)
  if(g.lan)this.text('LAN  /  '+g.code+'   '+g.units.filter(u=>u.human).length+'P'+(g.ping!=null&&cfg.stats?'   '+Math.round(g.ping)+' ms':''),25,this.touch?137:cfg.stats?54:29,15,white,'left')
  if(this.radio&&cfg.subtitles&&alive&&!k.map&&!k.board){
   const y=this.touch?h-54-this.bottom:h-81
   c.font='16px Raj,"Noto Sans CJK JP",sans-serif'
   const ww=c.measureText(this.radio.caption).width+85
   this.rect(m-ww/2,y-16,ww,33,'#061624bd')
   this.rect(m-ww/2,y-16,3,33,blue)
   this.text('HQ',m-ww/2+29,y,17,blue)
   this.text(this.radio.caption,m-ww/2+54,y,16,white,'left')
  }
  this.radar(g,k.map&&alive)
  if(!alive){
   this.rect(0,0,w,h,'#0b111b88')
   const center=this.touch?Math.min(cy,h*.438):cy-21,small=this.touch&&h<620
   const shade=c.createLinearGradient(m-300,0,m+300,0)
   shade.addColorStop(0,'#06111900');shade.addColorStop(.27,'#061119c2');shade.addColorStop(.73,'#061119c2');shade.addColorStop(1,'#06111900')
   this.rect(m-300,center-102,600,149,shade)
   this.text(p.reviver>=0?'蘇生中   /   '+g.units[p.reviver].name:p.rescuable?'戦闘不能   /   救助待ち':'戦闘不能',m,center-70,26,p.reviver>=0?blue:white)
   if(p.reviver>=0)this.rect(m-90,center-8,g.units[p.reviver].aid*180,4,blue)
   if(this.killer)this.text(this.killer,m,center-32,18,red)
   const remain=clamp(p.respawn/4.6)
   this.rect(m-90,center+34,180,2,'#ffffff2a')
   this.rect(m-90,center+34,180*(1-remain),2,gold)
   this.text('再出撃まで  '+Math.max(0,p.respawn).toFixed(1)+' 秒',m,center+13,17)
   if(!this.touch&&g.conquest)for(let [i,f] of g.flags.entries()){
    const safe=f.owner===0&&!f.counts[1]
    this.text('['+(this.pad?'←↑→'[i]:i+1)+'] '+f.id+'  '+(safe?g.deployAt===i?'選択中':'出撃可':'不可'),m+(i-1)*149,center+68,15,safe?g.deployAt===i?gold:blue:'#a0a7ae')
   }
   if(!this.touch){
    const yy=center+(g.conquest?124:93)
    for(let i=0;i<3;i++){
     const width=Math.min(143,w*.265),x=m+(i-1)*(width+6)
     const chosen=(p.loadout??p.primary)===i
     this.rect(x-width/2,yy-25,width,56,chosen?'#563421e5':'#071521ec')
     this.rect(x-width/2,yy-26,width,2,chosen?gold:'#93acbc6e')
     this.text('['+(this.pad?'XYB'[i]:4+i)+']  '+kits[i].name,x,yy-7,15,chosen?gold:white)
     this.text(guns[i].name,x,yy+14,15,'#c4d0d6')
    }
   }else if(!small)this.text(g.conquest?'次の兵科と出撃拠点を選択':'次の兵科を選択',m,center+87,17,gold)
  }
  if(k.board){
   this.rect(0,0,w,h,'#07121cf2')
   const wide=Math.min(415,w*.43)
   for(let team of [0,1]){
    const mid=m+(team?1:-1)*(wide/2+12)
    this.text((team?'敵軍':'自軍')+'    '+g.tickets[team],mid,h*.14,26,tone(team))
    this.text(g.rush?'K      D      送信     SCORE':'K      D      制圧     SCORE',mid+wide*.21,h*.21,15)
    for(let [i,u] of g.units.filter(u=>u.team===team).sort((a,b)=>b.score-a.score).entries()){
     const y=h*(.27+i*.052)
     if(u===p)this.rect(mid-wide/2,y-12,wide,24,'#498cae59')
     this.text(u.name,mid-wide*.46,y,17,tone(team),'left')
     ;[u.kills,u.deaths,u.captures,u.score].forEach((a,j)=>this.text(a,mid+wide*(-.025+j*.15),y,16))
    }
   }
  }
 }
}
