import {getCode} from './bindings.js'
import {attachment} from './attachments.js'
import {Touch} from './touch.js'
import {guardCombat} from './combatguard.js'
import {guns,clamp} from './level.js'
export class Input{
 constructor(canvas,cfg,touch,playing,pause,unit){
  this.canvas=canvas;this.cfg=cfg;this.touch=touch
  this.reset();this.unit=unit
  const stop=this.stop=()=>{if(playing())pause()}
  window.addEventListener('blur',stop)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
  document.addEventListener('pointerlockchange',()=>{
   if(document.pointerLockElement===this.canvas){this.locked=true;this.dragMode=false}
   else if(this.locked){this.locked=false;stop()}
  })
  document.addEventListener('pointerlockerror',()=>{if(!this.locked)this.dragMode=true})
  window.addEventListener('keydown',e=>{
   if(!playing()||e.code==='F11')return
   e.preventDefault()
   const code=getCode(this.cfg.bindings,e.code)
   this.keys[code]=true
   if(e.repeat)return
   const action={KeyX:'smoke',KeyT:'drone',KeyH:'heli',KeyV:'melee',KeyF:'ability',KeyR:'reload',KeyG:'grenade',KeyQ:'support',KeyE:'interact',Space:'jump'}[code]
   if(action)this.once[action]=true
   if(code==='KeyZ')this.once.command=-1
   if(!unit().hp&&/^Digit[456]$/.test(code))this.once.kit=+code.at(-1)-4
   if(/^Digit[123456]$/.test(code))this.once.slot=+code.at(-1)-1
   if(/^Digit[123]$/.test(code)){
    const flag=+code.at(-1)-1
    if(!unit().hp)this.once.deploy=flag
    else if(this.keys.KeyM)this.once.command=flag
    else if(flag<2)this.once.swap=flag+1
   }
   if(code==='Escape'||code==='KeyP')stop()
  })
  window.addEventListener('keyup',e=>{this.keys[getCode(this.cfg.bindings,e.code)]=false})
  guardCombat(canvas.parentElement,playing)
  // Delegate pointer events to the persistent surface parent. The
  // WebGL canvas itself can change between missions when toggling MSAA.
  canvas.parentElement.addEventListener('mousedown',e=>{
   if(e.target!==this.canvas||!playing()||this.touch)return
   if(!this.locked&&!this.dragMode)this.lock()
   if(e.button===1)e.preventDefault()
   if(e.button===0)this.once.pressed=this.fire=true
   if(e.button===2)this.aim=true
  })
  window.addEventListener('mouseup',e=>{if(!this.touch){if(e.button===0)this.fire=false;if(e.button===2)this.aim=false}})
  window.addEventListener('mousemove',e=>{
   if(!playing()||this.touch)return
   if(!this.locked&&!e.buttons)return
   this.dx+=e.movementX;this.dy+=e.movementY
  })
  canvas.parentElement.addEventListener('wheel',e=>{if(e.target===this.canvas&&playing()&&!this.wheel){this.once.swap=3;this.wheel=true;setTimeout(()=>this.wheel=false,200)}})
  if(touch)this.mobile=new Touch(this,playing,pause)
 }
 reset(){this.dx=this.dy=this.mx=this.mz=0;this.aim=this.use=this.fire=false;this.keys={};this.once={};this.pointers={};this.pad=null;this.padRun=this.board=this.map=this.center=this.lift=this.duck=false;this.mobile?.neutral()}
 lock(){
  if(!this.touch&&!this.padMode&&document.pointerLockElement!==this.canvas){
   this.dragMode=false
   const failed=()=>{if(!this.locked)this.dragMode=true}
   if(!this.canvas.requestPointerLock)return failed()
   try{this.canvas.requestPointerLock()?.catch(failed)}catch{failed()}
  }
 }
 read(dt=1/60){
  let a=this.keys,pad=this.pad||{},p=this.unit(),zoom=p.drone?p.drone.aim*(p.drone.heavy?1.61:1.14):p.aim*(guns[p.gun].zoom-1),speed=.0021*this.cfg.mouse/100/(1+zoom*.83)
  const rate=dt*3.28*(this.cfg.controller??100)/100/(1+zoom*.91)
  const state={x:this.mx+(pad.x||0)+(a.KeyD?1:0)-(a.KeyA?1:0),z:this.mz+(pad.z||0)+(a.KeyW?1:0)-(a.KeyS?1:0),
   lookX:this.dx*speed+rate*((pad.rx||0)+(a.ArrowRight?.66:0)-(a.ArrowLeft?.66:0)),lookY:(this.dy*speed+rate*.78*((pad.ry||0)+(a.ArrowDown?.66:0)-(a.ArrowUp?.66:0)))*(this.cfg.invert?-1:1),
   fire:this.fire||!!pad.fire,lift:!!a.Space||!!this.lift||!!pad.lift,use:!!a.KeyE||!!this.use||!!pad.use,aim:this.aim||!!pad.aim,
   sprint:a.ShiftLeft||a.ShiftRight||(p.car?this.center||!!pad.run:this.padRun||this.mz>.88),
   crouch:a.ControlLeft||a.KeyC||this.duck||!!pad.crouch,map:a.KeyM||this.map||!!pad.map,board:a.Tab||this.board||!!pad.board,...this.once}
  if(state.kit!=null)state.mod=attachment(this.cfg,state.kit)
  this.dx=this.dy=0;this.once={}
  return state
 }
}
