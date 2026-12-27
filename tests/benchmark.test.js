import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Playback,course,description,measurements,results,sampleStep,summarize,testConfig,testLength} from '../src/benchmark.js'
import {step} from '../src/performance.js'
import {preferences,options} from '../src/options.js'
import {walkable} from '../src/level.js'
import {Battle} from '../src/sim.js'

test('offline spreadsheet export retains all intervals, metadata and draw counts',()=>{
 const input=[{ms:15.25,calls:96,triangles:310780},{ms:20.75,calls:89,triangles:197332}]
 const label=description({quality:2,weather:2,map:1},'白峰',{drawingBufferWidth:960,drawingBufferHeight:540})
 const csv=measurements(input,label,2)
 const [header,a,b,blank]=csv.split('\r\n')
 assert.ok(header.startsWith('\uFEFF戦場,画質,天候'))
 assert.equal(header.split(',').length,12)
 assert.deepEqual(a.split(','),['白峰','高画質','吹雪','960 × 540','55.556','','20.750','1','15.250','15.250','96','310780'])
 assert.equal(b,'白峰,高画質,吹雪,960 × 540,55.556,,20.750,2,36.000,20.750,89,197332')
 assert.equal(blank,'')
 assert.match(measurements(Array(50).fill(input).flat(),label,2),/55.556,48.193,20.750/)
})

test('display test keeps player settings separate and cannot start in an active match',()=>{
 const cfg=preferences(false,{adaptive:1,weapon:2,sidearm:2,mod0:2,rule:2,quality:3,map:1,weather:2})
 const before=structuredClone(cfg)
 const opts=testConfig(cfg)
 assert.deepEqual(cfg,before)
 assert.equal(opts.adaptive,0);assert.equal(opts.weapon,0)
 assert.equal(opts.quality,3);assert.equal(opts.rule,0)
 assert.equal(opts.map,1)
 assert.match(options(cfg,1),/benchStart/)
 assert.doesNotMatch(options(cfg,1,true,false,true),/benchStart/)
 const label=description(opts,'雪山',{drawingBufferWidth:1920,drawingBufferHeight:1080})
 assert.match(label,/雪山.*最高画質.*吹雪.*1920 × 1080/)
})
test('test course clears the complete static collision grid on each map',()=>{
 for(let i=0;i<4;i++){
  const g=new Battle({map:i})
  let prev=course(i,-1)
  for(let j=0;j<=testLength/step;j++){
   const rail=course(i,j*step)
   assert.ok(walkable(g.objects,rail.x,rail.z,.29,0))
   assert.ok(Math.hypot(prev.x-rail.x,prev.z-rail.z)<.05)
   assert.ok(Math.abs(prev.yaw-rail.yaw)<.02)
   prev=rail
  }
 }
})
test('scripted match produces live movement, shot and blast events without ending the mission',()=>{
 const cfg=testConfig(preferences(false,{weather:2,map:3}))
 const g=new Battle(cfg,57)
 const events=new Set()
 for(let tick=1;tick<=(testLength+2)/step;tick++){
  sampleStep(g,tick)
  for(let e of g.events)events.add(e.type)
  g.events.length=0
  assert.equal(g.winner,null)
  assert.ok(g.me.hp>0)
  assert.ok(Number.isFinite(g.me.yaw+g.me.z))
 }
 for(let key of ['shot','reload','blast','step'])assert.ok(events.has(key),key)
 assert.equal(g.units.length,24)
})
test('time-weighted FPS, nearest rank p95 and average of slowest 1% account for slow frames',()=>{
 const f=Array.from({length:200},(_,i)=>({ms:i===198?80:i===199?120:i<10?32:16,calls:i%2?140:120,triangles:48000}))
 const s=summarize(f)
 assert.equal(s.p50,16)
 assert.equal(s.p95,32)
 assert.equal(s.low,10)
 assert.equal(s.calls,130)
 assert.equal(s.triangles,48000)
 assert.equal(s.seconds,(188*16+10*32+200)/1000)
 assert.ok(Math.abs(s.fps-200/s.seconds)<1e-6)
 assert.equal(summarize(f.slice(0,91)).low,null)
 assert.match(results(f,'港湾',1),/10.0.*FPS/)
 assert.match(results(f.slice(0,15),'港湾',1),/100フレーム未満/)
})
test('playback ignores warmup, waits for a full last interval and measures every pass exactly once',()=>{
 const info={render:{},reset(){this.render.calls=0;this.render.triangles=0}}
 const view={renderer:{info},render(){info.render.calls+=87;info.render.triangles+=3529}}
 const game={cfg:{map:0},me:{},events:[],update(){}}
 const hud={draw(){}}
 const run=new Playback(game,view,hud)
 for(let i=0;i<100;i++)run.draw(50+i*20)
 assert.equal(run.warm,false)
 run.draw(2050);run.draw(2050);run.draw(2030)
 assert.ok(run.warm)
 assert.equal(run.frames.length,0)
 for(let i=1;i<=1000;i++)run.draw(2050+20*i)
 assert.ok(run.done)
 assert.equal(run.frames.length,1000)
 assert.equal(run.ticks,Math.round(22/step)-2)
 const summary=summarize(run.frames)
 assert.equal(summary.calls,87)
 assert.equal(summary.fps,50)
 assert.equal(summary.p95,20)
 assert.equal(summary.seconds,20)
})
