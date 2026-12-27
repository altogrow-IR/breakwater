import test from 'node:test'
import assert from 'node:assert/strict'
import {Resolution} from '../src/performance.js'
import {preferences,guide,options} from '../src/options.js'
import {stick,samplePad} from '../src/controller.js'

test('preferences ignore invalid and unknown persisted options',()=>{
 const a=preferences(false,{weapon:9,map:500,range:true,volume:-1,shake:false,rule:null,difficulty:1.49,controller:'75',reticle:2},false)
 assert.equal(a.weapon,2)
 assert.equal(a.map,3)
 assert.equal(a.shake,0)
 assert.equal(a.volume,0)
 assert.equal(a.range,undefined)
 assert.equal(a.controller,100)
 assert.equal(a.difficulty,1)
 assert.equal(a.reticle,2)
 assert.equal(a.rule,0)
 const mobile=preferences(true,null,true)
 assert.equal(mobile.shake,0)
 assert.equal(mobile.quality,0)
 for(let i=0;i<4;i++)assert.doesNotMatch(options(a,i),/undefined|NaN/)
 for(let i=0;i<4;i++)assert.doesNotMatch(guide(i),/undefined|NaN/)
})

test('gamepad deadzone removes noise and normalizes diagonal motion',()=>{
 assert.deepEqual(stick(.06,.11),[0,0])
 assert.deepEqual(stick(0,-1),[0,-1])
 assert.ok(Math.abs(Math.hypot(...stick(1,1))-1)<1e-6)
 assert.ok(stick(.4,0,.12,1.6)[0]<stick(.4,0,.12)[0])
})
const controller=(...list)=>({axes:[.01,-.99,.32,.4],buttons:Array.from({length:16},(_,i)=>({pressed:list.includes(i)}))})
test('gamepad holds fire, does not repeat abilities, and distinguishes deploy from map order',()=>{
 const first=samplePad(controller(7,4,5,15))
 assert.equal(first.move.fire,true)
 assert.equal(first.once.pressed,true)
 assert.equal(first.once.grenade,true)
 assert.equal(first.once.ability,true)
 assert.equal(first.once.interact,true)
 assert.equal(first.move.use,true)
 const second=samplePad(controller(7,4,5,15),first.buttons)
 assert.deepEqual(second.once,{})
 assert.equal(second.move.fire,true)
 assert.equal(second.move.use,true)
 assert.ok(second.move.z>.96)
 assert.equal(second.active,true)
 const map=samplePad(controller(8,14))
 assert.equal(map.move.map,true)
 assert.equal(map.move.board,false)
 assert.equal(map.once.command,0)
 const dead=samplePad(controller(15),[],false)
 assert.deepEqual(dead.once,{deploy:2})
 assert.equal(dead.move.use,false)
})
test('adaptive rendering is stable during isolated spikes and recovers under headroom',()=>{
 const r=new Resolution()
 for(let n=0;n<240;n++)r.sample(1/60,true,1)
 r.sample(.44,true,1)
 assert.equal(r.multiplier,1)
 for(let n=0;n<540;n++)r.sample(1/23,true,1)
 assert.equal(r.multiplier,.6)
 for(let n=0;n<3000;n++)r.sample(1/62,true,1)
 assert.equal(r.multiplier,1)
 for(let n=0;n<112;n++)r.sample(1/18,true,0)
 assert.equal(r.multiplier,.87)
 assert.equal(r.sample(1/50,false,0),true)
 assert.equal(r.multiplier,1)
})

import {FrameClock,step} from '../src/performance.js'
test('input and physics keep real time at high display refresh rates',()=>{
 for(const hz of [30,45,60,75,90,120,144,165,240,360]){
  const clock=new FrameClock()
  let total=0,ticks=0
  for(let i=1;i<=hz*6;i++){
   const f=clock.advance(i*1000/hz)
   if(!f)continue
   ticks+=f.ticks;total+=f.dt
  }
  assert.ok(Math.abs(6-total)<1e-6,'elapsed seconds @ '+hz)
  assert.equal(ticks,540,'physics ticks @ '+hz)
  assert.ok(clock.remainder<step)
 }
})
test('resuming after a pause discards elapsed time, a single hitch does not drop resolution',()=>{
 const clock=new FrameClock(),res=new Resolution()
 clock.reset(2600)
 assert.equal(clock.advance(2601),undefined)
 assert.equal(clock.advance(8100).dt,.125)
 assert.equal(res.sample(2,true,1),false)
 assert.equal(res.multiplier,1)
 assert.equal(res.sample(.94,true,1),false)
 assert.equal(res.sample(.91,true,1),true)
 assert.equal(res.multiplier,.6)
})

import {bindings,setBinding,binding,keysInText,getCode} from '../src/bindings.js'
test('custom controls persist across sessions and swap occupied keys',()=>{
 const map=bindings()
 assert.ok(setBinding(map,'KeyQ','KeyE'))
 assert.equal(getCode(map,'KeyE'),'KeyQ')
 assert.equal(getCode(map,'KeyQ'),'KeyE')
 assert.ok(setBinding(map,'KeyR','KeyI'))
 assert.equal(getCode(map,'KeyI'),'KeyR')
 assert.equal(getCode(map,'KeyR'),'')
 assert.equal(keysInText(map,'[ Q ] 砲撃   E 長押し   R   リロード'),'[ E ] 砲撃   Q 長押し   I   リロード')
 assert.deepEqual(bindings(JSON.parse(JSON.stringify(map))),map)
 assert.match(guide(0,map),/リロード<kbd>I</)
 assert.equal(getCode(map,'Digit5'),'Digit5')
 assert.equal(getCode(map,'ShiftRight'),'ShiftLeft')
 assert.equal(getCode(map,'Escape'),'Escape')
})
test('navigation keys are reserved and invalid saved controls recover',()=>{
 const m=bindings({KeyR:'KeyG'})
 assert.equal(m.KeyR,'KeyR')
 for(const key of ['Digit1','Escape','Enter','Backspace','F5','ControlLeft','invalid','<script>'])assert.ok(!setBinding(m,'KeyE',key))
 assert.equal(binding(m,'KeyE'),'E')
 assert.ok(setBinding(m,'KeyW','ArrowUp'))
 assert.equal(keysInText(m,'WASD'),'↑ASD')
 assert.equal(getCode(m,'ArrowUp'),'KeyW')
 assert.equal(getCode(m,'ArrowDown'),'ArrowDown')
 assert.equal(getCode(m,'KeyW'),'')
})
