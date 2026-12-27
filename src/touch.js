import {clamp} from './level.js'
import {casualty} from './rescue.js'

const keys=[
 ['再出撃・突撃兵','assault','突撃兵'],['再出撃・衛生兵','medic','衛生兵'],['再出撃・偵察兵','scout','偵察兵'],
 ['一時停止','pause','Ⅱ'],['戦績','board','戦績'],['分隊指示','command','指示'],['戦術マップ','map',''],
 ['射撃','fire','射撃'],['照準','aim','照準'],['装填','reload','装填'],['武器変更','swap','切替'],
 ['跳躍','jump','跳躍'],['しゃがむ','duck','屈む'],['近接攻撃','melee','近接'],
 ['煙幕','smoke','煙幕'],['手榴弾','grenade','投擲'],['乗降・長押しで蘇生','interact','乗降'],['支援砲撃','support','砲撃'],['兵科特技','ability','特技'],
 ['ヘリ支援','heli','ヘリ'],['ドローン発進 / 帰還','drone','飛行'],['砲塔を正面に戻す','center','正面'],['拠点 A','a','A'],['拠点 B','b','B'],['拠点 C','c','C']
]
const held=['fire','interact','center','jump','duck']
export class Touch{
 constructor(input,playing,pause){
  this.input=input;this.div=document.getElementById('touch')
  this.btn={}
  for(const [title,action,label] of keys){
   const el=this.btn[action]=document.createElement('button')
   el.textContent=label;el.dataset.key=action;el.setAttribute('aria-label',title)
   this.div.append(el)
   el.onpointerdown=e=>{
    if(!playing())return
    e.preventDefault();el.setPointerCapture(e.pointerId)
    const a=input
    if(action==='pause')return pause()
    if(action==='map'||action==='board'){
     a[action]=!a[action];a[action==='map'?'board':'map']=false
    }else if(action==='interact'){a.use=true;a.once.interact=true}
    else if(action==='center')a.center=true
    else if(action==='aim')a.aim=!a.aim
    else if(action==='duck')a.duck=a.unit().drone?true:!a.duck
    else if(action==='jump'&&a.unit().drone)a.lift=true
    else if(action==='fire'){
     a.fire=a.once.pressed=true
     a.pointers[e.pointerId]={x:e.clientX,y:e.clientY}
    }else if(['assault','medic','scout'].includes(action)){
     a.once.kit=['assault','medic','scout'].indexOf(action)
    }else if(action.length===1){
     a.once[a.unit().hp?'command':'deploy']='abc'.indexOf(action)
     a.map=false
    }else{
     if(action==='jump')a.duck=false
     a.once[action]=action==='swap'?3:action==='command'?-1:true
    }
   }
   if(held.includes(action)){
    el.onpointerup=el.onpointercancel=el.onlostpointercapture=()=>{
     if(action==='jump')input.lift=false
     else if(action==='duck'){if(input.unit().drone)input.duck=false}
     else input[action==='interact'?'use':action]=false
    }
   }
  }
  const stick=this.stick=document.createElement('div')
  stick.id='stick';stick.innerHTML='<span></span>';this.div.append(stick)
  input.canvas.parentElement.addEventListener('pointerdown',e=>{
   if(e.target!==input.canvas||!playing())return
   const walk=e.clientX<innerWidth*.4&&this.walk==null
   input.pointers[e.pointerId]={x:e.clientX,y:e.clientY,walk}
   if(walk){
    this.walk=e.pointerId
    stick.style.left=e.clientX+'px';stick.style.top=e.clientY+'px'
    stick.classList.add('pushed')
   }
   input.canvas.setPointerCapture(e.pointerId)
  })
  window.addEventListener('pointermove',e=>{
   let p=input.pointers[e.pointerId];if(!p)return
   let dx=e.clientX-p.x,dy=e.clientY-p.y
   if(p.walk){
    const r=clamp(innerHeight*.093,30,55)
    input.mx=clamp(dx/r,-1,1);input.mz=clamp(-dy/r,-1,1)
    const s=r*.78/Math.max(1,Math.hypot(input.mx,input.mz))
    stick.firstChild.style.transform='translate('+input.mx*s+'px,'+(-input.mz)*s+'px)'
   }else{
    const k=clamp(1850/Math.max(innerWidth,innerHeight),1.7,2.84)
    input.dx+=dx*k;input.dy+=dy*k;p.x=e.clientX;p.y=e.clientY
   }
  })
  const up=e=>{
   if(input.pointers[e.pointerId]?.walk){input.mx=input.mz=0;this.neutral()}
   delete input.pointers[e.pointerId]
  }
  window.addEventListener('pointerup',up);window.addEventListener('pointercancel',up)
 }
 neutral(){
  this.walk=null
  this.stick.removeAttribute('style');this.stick.classList.remove('pushed')
  this.stick.firstChild.style.transform='none'
 }
 draw(g,hud){
  const b=this.btn,a=this.input,p=g.me,dead=!p.hp
  const state=g.range?'training':dead?'down':p.drone?'flying':p.car?'driving':'fighting'
  if(state!==this.div.dataset.state){
   a.aim=a.duck=a.fire=a.use=a.lift=a.center=false
   this.div.dataset.state=state
  }
  if(dead){a.map=false}
  const aid=!dead&&!g.range&&!!casualty(g,p)
  const toggle=(key,value)=>{if(b[key].classList.contains('on')!==value)b[key].classList.toggle('on',value)}
  const setText=(key,txt)=>{if(b[key].textContent!==txt)b[key].textContent=txt}
  toggle('aim',!!a.aim);toggle('duck',!!a.duck);toggle('command',g.order>=0)
  toggle('board',!!a.board);toggle('map',!!a.map);toggle('support',g.support===100)
  b.map.style.cssText='left:'+hud.mapLeft*hud.scale+'px;top:'+hud.mapTop*hud.scale+'px;width:'+116*hud.scale+'px;height:'+116*hud.scale+'px'
  b.interact.hidden=!(aid||p.car||g.canEnter())
  setText('interact',aid?'蘇生':p.car?'降車':'乗車')
  setText('ability',g.abilityTime?Math.ceil(g.abilityTime)+'s':['装甲','治療','索敵'][p.primary])
  b.heli.hidden=dead||g.range||g.support<100||!!p.car||!!p.drone||g.core?.player===p.id
  b.drone.hidden=g.core?.player===p.id
  setText('drone',p.drone?'帰還':p.nextDrone>g.time?Math.ceil(p.nextDrone-g.time)+'s':'飛行')
  toggle('drone',!!p.drone)
  setText('fire',p.drone?.heavy?'機関砲':p.drone?'パルス':'射撃')
  setText('jump',p.drone?'上昇':'跳躍')
  setText('duck',p.drone?'下降':'屈む')
  setText('grenade','投擲 '+p.frags);setText('smoke','煙幕 '+p.smokes)
  b.smoke.disabled=!p.smokes
  setText('support',g.support===100?'砲撃':g.support+'%')
  for(let i=0;i<3;i++){
   const role=['assault','medic','scout'][i]
   b[role].hidden=!dead||!!a.board
   toggle(role,p.loadout===i)
   let f=g.flags[i],key='abc'[i]
   b[key].hidden=!f||(!a.map&&!dead)||dead&&!g.conquest||!!a.board
   b[key].disabled=!!(dead&&(!f||f.owner!==0||f.counts[1]))
   toggle(key,dead?g.deployAt===i:g.order===i)
  }
  this.div.classList.toggle('show-map',!!a.map)
  this.div.classList.toggle('show-board',!!a.board)
 }
}
