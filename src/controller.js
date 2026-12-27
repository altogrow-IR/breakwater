import {clamp} from './level.js'

// Standard Gamepad API layout. Analog sticks are filtered as two vectors,
// preserving diagonal speed and small changes when lining up a shot.
export function stick(x=0,y=0,dead=.16,power=1){
 const size=Math.hypot(x,y)
 if(!Number.isFinite(size)||size<=dead)return [0,0]
 const scale=clamp((size-dead)/(1-dead))**power/size
 return [x*scale,y*scale]
}
const labels=['A','B','X','Y','LB','RB','LT','RT','VIEW','MENU','LS','RS','↑','↓','←','→']
export const padGuide=[
 ['移動 / 視点','L / R'],['ダッシュ / 砲塔正面','LS'],['射撃','RT'],['照準','LT'],
 ['跳躍 / 乗り越え','A'],['しゃがむ / 滑走','B'],['近接攻撃','RS'],['リロード','X'],
 ['武器切替','Y'],['装甲車乗降 / 蘇生','→ 長押し'],['手榴弾 / 煙幕','RB / VIEW + RB'],['兵科特技','LB'],
 ['支援砲撃 / ヘリ','↓ / VIEW + ↓'],['分隊指示','↑'],['戦術マップ','VIEW'],['戦績','←'],
 ['ドローン発進 / 帰還','VIEW + Y'],['上昇 / 下降','A / B'],['拠点指定','VIEW + ← ↑ →'],['再出撃の兵科','X / Y / B'],['一時停止','MENU']
]
export const padName={KeyQ:'↓',KeyE:'→',KeyG:'RB',KeyZ:'↑',KeyF:'LB',KeyR:'X',KeyM:'VIEW'}
const down=b=>!!(b&&(b.pressed||b.value>.38))
export function samplePad(pad,old=[],alive=true){
 const buttons=labels.map((_,i)=>down(pad.buttons?.[i]))
 const pressed=buttons.map((b,i)=>b&&!old[i])
 const [x,y]=stick(pad.axes?.[0],pad.axes?.[1])
 const [rx,ry]=stick(pad.axes?.[2],pad.axes?.[3],.125,1.65)
 const move={x,z:-y,rx,ry,aim:buttons[6],fire:buttons[7],crouch:buttons[1],run:buttons[10],
  lift:buttons[0],map:buttons[8],use:buttons[15]&&alive&&!buttons[8],board:buttons[14]&&alive&&!buttons[8]}
 const once={}
 if(pressed[7])once.pressed=true
 if(pressed[0])once.jump=true
 if(pressed[2])once.reload=true
 if(pressed[3]){if(buttons[8])once.drone=true;else once.swap=3}
 if(pressed[4])once.ability=true
 if(pressed[5])once[buttons[8]?'smoke':'grenade']=true
 if(pressed[11])once.melee=true
 if(pressed[13])once[buttons[8]?'heli':'support']=true
 if(!alive){
  for(const [i,key] of [2,3,1].entries())if(pressed[key])once.kit=i
 }
 if(!alive||move.map){
  for(let [i,k] of [14,12,15].entries())if(pressed[k])once[alive?'command':'deploy']=i
 }else{
  if(pressed[12])once.command=-1
  if(pressed[15])once.interact=true
 }
 const active=Math.hypot(x,y,rx,ry)>.04||buttons.some(Boolean)
 return {buttons,pressed,move,once,active}
}
function menuItems(){
 const root=document.querySelector('dialog[open]')||(document.getElementById('overlay').hidden?document.getElementById('menu'):document.getElementById('overlay'))
 return [...root.querySelectorAll('button,select,input')].filter(el=>el.clientWidth&&!el.disabled)
}
function focus(el){
 if(!el)return
 el.focus({preventScroll:true})
 el.scrollIntoView({block:'nearest',inline:'nearest'})
}
function go(dir){
 const list=menuItems(),el=document.activeElement
 const n=list.indexOf(el)
 if(!list.length)return
 if((dir===14||dir===15)&&n>=0){
  const step=dir===14?-1:1
  if(el.tagName==='SELECT'||el.type==='range'){
   if(el.tagName==='SELECT')el.selectedIndex=clamp(el.selectedIndex+step,0,el.options.length-1)
   else el.value=+el.value+step*(+el.max>100?5:1)
   el.dispatchEvent(new Event('input',{bubbles:true}))
   return
  }
 }
 const choice=n<0?list.find(b=>b.matches('.cta,.selected'))||list[0]:list[(n+(dir===12||dir===14?-1:1)+list.length)%list.length]
 focus(choice)
}
// Only poll after a gamepad is exposed by the browser. A disconnected
// controller must release fire and movement immediately.
export class Controller{
 constructor(input,state,back,change){
  this.input=input;this.state=state;this.back=back;this.change=change
  this.index=-1;this.old=[];this.axis=0;this.timer=0
  window.addEventListener('gamepadconnected',e=>this.connect(e.gamepad))
  window.addEventListener('gamepaddisconnected',e=>{
   if(e.gamepad.index!==this.index)return
   this.index=-1;this.old=[];this.input.pad=null;this.input.padMode=false
   document.documentElement.classList.remove('gamepad')
   if(this.state()==='battle')this.input.stop()
  })
  const pointer=()=>{
   this.input.padMode=false
   document.documentElement.classList.remove('gamepad')
  }
  window.addEventListener('pointerdown',pointer)
  window.addEventListener('keydown',pointer)
  try{for(let pad of navigator.getGamepads?.()||[])if(pad)this.connect(pad)}catch{}
 }
 connect(pad){
  if(pad.mapping!=='standard'||this.index>=0)return
  this.index=pad.index;this.old=labels.map((_,i)=>down(pad.buttons[i]))
  this.poll()
 }
 poll(){
  if(this.index<0)return
  requestAnimationFrame(()=>this.poll())
  let d
  try{d=navigator.getGamepads()[this.index]}catch{}
  if(!d){this.input.pad=null;return}
  const mode=this.state(),inGame=mode==='battle'
  const {pressed,buttons,once,move,active}=samplePad(d,this.old,!inGame||!!this.input.unit().hp)
  this.old=buttons
  if(!document.hasFocus()||mode==='loading'){this.input.pad=null;return}
  if(active&&!this.input.padMode){
   this.input.padMode=true
   document.documentElement.classList.add('gamepad')
   this.change?.()
  }
  if(inGame){
   if(pressed[9])return this.input.stop()
   Object.assign(this.input.once,once)
   if(pressed[10])this.input.padRun=true
   if(move.z<.32||move.crouch)this.input.padRun=false
   this.input.pad=move
   return
  }
  if(!this.input.padMode)return
  if(pressed[1]||pressed[9]&&mode==='pause'){this.back();return}
  if(pressed[0]||pressed[9]&&mode==='home'){
   const list=menuItems()
   const current=list.includes(document.activeElement)?document.activeElement:list.find(b=>b.matches('.cta,.selected'))||list[0]
   if(current){
    current.click()
    if(!document.activeElement.matches('button,select,input')){
     const next=menuItems()
     const pick=next.find(b=>b.matches('.selected,.cta'))||next.find(b=>b.closest('.panel,.modal'))||next[0]
     if(pick)focus(pick)
    }
   }
   return
  }
  if((pressed[4]||pressed[5])&&!document.getElementById('menu').hidden){
   const nav=menuItems().filter(el=>el.dataset.page&&el.closest('header'))
   const i=nav.findIndex(el=>el.classList.contains('active'))
   const candidate=nav[(i+(pressed[5]?1:-1)+nav.length)%nav.length]
   candidate?.click()
   const items=menuItems()
   focus(items.find(b=>b.matches('.selected,.cta'))||items.find(b=>b.closest('.panel'))||candidate)
   return
  }
  const dir=buttons[12]||move.z>.64?12:buttons[13]||move.z<-.64?13:buttons[14]||move.x<-.64?14:buttons[15]||move.x>.64?15:0
  const now=performance.now()
  if(dir&&(this.axis!==dir||this.timer<now)){
   go(dir);this.timer=now+(this.axis!==dir?376:123)
  }
  this.axis=dir
  if(Math.abs(move.ry)>.1){
   const panel=document.querySelector('.modal:not([hidden])')?.closest('#overlay:not([hidden])')?.querySelector('.modal')||document.querySelector('.panel:not([hidden])')
   panel?.scrollBy(0,move.ry*10)
  }
 }
}
