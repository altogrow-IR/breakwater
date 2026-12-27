import {alternate} from './secondary.js'
import {guns,port} from './level.js'
import {ridge} from './ridge.js'
import {city} from './city.js'
import {strait} from './strait.js'
import {rules} from './modes.js'
import {kits} from './sim.js'
import {attachment,mods} from './attachments.js'
import {distanceMarks,positions} from './practice.js'

const maps=[port,ridge,city,strait]
const symbol=name=>'<svg><use href="#'+name+'"/></svg>'
const clock=s=>Math.floor(s/60)+':'+String(s%60).padStart(2,'0')
const labels=['霧島港','白峰レーダー基地','星川駅前','汐見海峡']
function blueprint(cfg,range,side){
 const canvas=document.querySelector('#chart')
 if(!canvas)return
 const ctx=canvas.getContext('2d')
 const s=6,offset=408
 const fill=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
 const line=(x,y,w,h,col,width=1)=>{
  ctx.lineWidth=width;ctx.strokeStyle=col;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(w,h);ctx.stroke()
 }
 function text(str,x,y,size,col,font='Raj'){
  ctx.font=size+'px '+font+',sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=col;ctx.fillText(str,x,y)
 }
 const orange='#ff843d',blue='#8ae8ff',white='#e0f4fb',gold='#f7c172'
 ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.translate(offset,offset)
 if(!range){
  fill(-48*s,-62*s,96*s,124*s,'#88bad919')
  const {objects,flags}=maps[cfg.map]()
  for(const o of objects){
   if(o.kind==='roof'||o.y>2)continue
   const x=o.left*s,z=o.near*s,a=o.w*s,d=o.d*s
   if(o.kind==='tank'||o.kind==='drum'){
    ctx.fillStyle='#c7e7e683';ctx.beginPath();ctx.arc(o.x*s,o.z*s,a*.5,0,Math.PI*2);ctx.fill()
   }else{
    const edge=o.kind==='edge'
    fill(x,z,a,d,edge?'#1454759a':o.h>2?'#c2d6e867':'#8faaba57')
    if(!edge)fill(x,z,a,1.5,'#e1ecf143')
   }
  }
  for(let i=-60;i<=60;i+=10){
   line(i*s,-408,i*s,408,'#daeeff23');line(-408,i*s,408,i*s,'#daeeff23')
  }
  for(let i=-60;i<=60;i+=10)for(let j=-60;j<=60;j+=10){
   fill(i*s-3,j*s,7,1,'#daeeff50');fill(i*s,j*s-3,1,7,'#daeeff50')
  }
  for(const f of flags){
   const x=f.x*s,y=f.z*s
   const focus=f.id==='B'&&cfg.rule>0
   const tone=focus?orange:white
   ctx.save();ctx.translate(x,y);ctx.rotate(.7854)
   ctx.strokeStyle=tone;ctx.lineWidth=3
   fill(-25,-25,50,50,focus?'#e95b1c':'#081a25')
   ctx.strokeRect(-25,-25,50,50)
   ctx.restore()
   text(f.id,x,y+3,38,'white')
   ctx.globalAlpha=.48
   ctx.beginPath();ctx.arc(x,y,8*s,0,Math.PI*2);ctx.strokeStyle=tone;ctx.lineWidth=2;ctx.stroke()
   ctx.globalAlpha=1
  }
  for(const dir of [-1,1]){
   const y=dir*54*s
   const col=side==null?white:(dir<0)===!!side?blue:gold
   fill(-42,y-12,84,24,'#0b2230')
   for(let i=-1;i<=1;i++){
    let x=i*26
    line(x-8,y+5*dir,x,y-6*dir,col,5);line(x,y-6*dir,x+8,y+5*dir,col,5)
   }
  }
  text('N',376,-369,32,white)
  fill(-377,372,120,3,white);text('20 m',-316,352,22,white)
 }else{
  ctx.translate(0,-268)
  for(let [i,d] of distanceMarks.entries()){
   const z=590-d*8
   line(-242,z,242,z,'#c2e8f15e',2)
   text(d+' m',-297,z,28,white)
   text('0'+(i+1),291,z,24,'#adbec6')
  }
  line(-242,590,242,590,orange,5)
  for(let [x,z,r] of positions){
   let xx=x*15,yy=590-(50-z)*8
   for(const [radius,color] of [[19,'#d5f1ec'],[15,'#1f3545'],[9,r?gold:orange],[5,'#0e2532']]){
    ctx.fillStyle=color;ctx.beginPath();ctx.arc(xx,yy,radius,0,Math.PI*2);ctx.fill()
   }
  }
  text('FIRING LINE',0,628,28,orange)
 }
}
export function briefing(overlay,cfg,level,range,code){
 const map=range?0:cfg.map
 const [title,place,,coords,start]=level
 const kit=kits[cfg.weapon],rule=rules[cfg.rule]
 const {flags}=maps[map]()
 const content=range?'最初の一発で計測開始。90秒以内に30枚の標的を撃ち抜け。':rule.brief
 const detail=range?'頭部に命中するとボーナス。近距離から遠距離まで、6種類の武器を自由に切り替えられます。':rule.detail
 const banner=range?'SHOOTING RANGE':title
 const header=range?'射撃訓練':place
 overlay.innerHTML='<section id="briefing" class="theater-'+map+'" aria-label="出撃準備">'+
 '<div class="briefing-head"><svg class="brand" viewBox="0 0 62 44"><use href="#logo"/></svg>'+
 '<b>'+(range?'TRAINING':code?'LAN　 /　'+code:'OPERATION　 /　0'+(map+1))+'</b><span>'+(range?'SOLO':coords+'　 /　'+start+' JST')+'</span></div>'+
 '<div class="briefing-body"><div class="briefing-copy"><div class="kicker"><i></i>'+header+'</div><h2>'+banner+'</h2>'+
 '<div class="briefing-meta">'+symbol('flag')+'<b>'+(range?'スコアアタック':rule.name)+'</b><em>/</em><b>'+(range?'01:30':clock(60*rule.minutes))+'</b>'+
 (range?'':'<em>/</em>'+symbol('people')+'12 VS 12')+'</div>'+
 '<h3>'+content+'</h3><p>'+detail+'</p>'+
 '<div class="briefing-kit">'+symbol('aim')+'<b>'+guns[cfg.weapon].name+'</b><span>'+mods[attachment(cfg)].name+'</span><b class="brief-side">+ '+guns[alternate(cfg.sidearm)].name+'</b>'+
 (range?'':'<em>/</em>'+kit.name+'　'+kit.ability)+'</div></div>'+
 '<div class="briefing-chart"><canvas id="chart" width="816" height="816" aria-label="'+(range?'射程と標的の配置':labels[map]+'の拠点')+'"></canvas>'+
 '<div class="briefing-legend">'+(range?'<i>10 – 75 m</i><span>射撃距離</span>':flags.map(f=>'<i>'+f.id+'</i><span>'+f.name+'</span>').join(''))+'</div></div></div>'+
 '<div class="briefing-load"><span id="stage" aria-live="polite">出撃準備中</span><span id="briefMode">'+(range?'LIVE FIRE':rule.label)+'</span><div><i id="loadingFill"></i></div></div></section>'
 overlay.hidden=false
 blueprint(cfg,range,code?null:0)
 const bar=overlay.querySelector('#loadingFill'),stage=overlay.querySelector('#stage')
 let progress=0
 return (ratio,message,side)=>{
  if(side!=null)blueprint(cfg,range,side)
  if(ratio<progress)return
  progress=ratio;bar.style.transform='scaleX('+progress+')'
  if(message)stage.textContent=message
 }
}
