import {clamp} from './level.js'

export const step=1/90

// A fast display can deliver two callbacks between simulation ticks.
// Retain elapsed time until the frame is actually drawn. Input, camera
// damping, HUD timers and the sound mix all consume the same interval.
export class FrameClock{
 constructor(){this.reset(0)}
 reset(now){this.last=now;this.remainder=0}
 advance(now){
  const elapsed=(now-this.last)/1000
  if(!(elapsed>0))return
  const dt=Math.min(elapsed,.125)
  const ticks=Math.floor((dt+this.remainder+1e-10)/step)
  if(!ticks)return
  this.last=now
  this.remainder=Math.max(0,this.remainder+dt-ticks*step)
  return {elapsed,dt,ticks}
 }
}

// Rendering is allowed to change size independently of the simulation and HUD.
// Hysteresis keeps the resolution steady through single-frame shader compiles.
export class Resolution{
 constructor(){this.reset()}
 reset(){this.seconds=0;this.frames=0;this.fps=0;this.multiplier=1;this.slow=0;this.fast=0;this.stalls=0;this.cooldown=1.6}
 sample(dt,adaptive,quality){
  let dirty=false
  if(!adaptive&&this.multiplier!==1){this.multiplier=1;dirty=true}
  if(!Number.isFinite(dt)||dt<.001)return dirty
  // A shader compilation should not change resolution. Sustained frames
  // above 700 ms, however, indicate a device in need of the lowest scale.
  this.stalls=dt>.7?this.stalls+1:0
  if(this.stalls){
   if(adaptive&&this.stalls===3){
    const floor=[.87,.6,.61,.58][quality]
    dirty=this.multiplier!==floor
    this.multiplier=floor;this.fps=Math.round(1/dt)
   }
   return dirty
  }
  this.frames++;this.seconds+=dt;this.cooldown-=dt
  if(this.seconds<.68||this.frames<4)return dirty
  const fps=Math.round(this.frames/this.seconds)
  this.seconds=0;this.frames=0
  this.fps=fps
  if(!adaptive||this.cooldown>0)return dirty
  const target=quality>=2?42:48
  this.slow=fps<target?this.slow+1:0
  this.fast=fps>=57?this.fast+1:0
  const floor=[.87,.6,.61,.58][quality]
  const ratio=clamp(this.multiplier+(this.fast>=5?.07:this.slow>=2?fps<22?-.18:-.09:0),floor,1)
  if(this.multiplier!==ratio){
   this.slow=this.fast=0;this.cooldown=1.5;this.multiplier=ratio;dirty=true
  }
  return dirty
 }
}
