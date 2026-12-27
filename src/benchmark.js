import {clamp} from './level.js'
import {step} from './performance.js'

export const testLength=20
const warmup=2
const courses=[
 [[1,52],[1.47,44],[-1.49,36],[-1.72,31],[.48,23],[.24,15],[-.61,7]],
 [[1,52],[.54,43],[-.51,34],[.74,26],[.21,18],[.21,11],[.59,4]],
 [[1,52],[.84,43],[-.37,33],[.57,25],[-1.27,17],[-1.49,13],[.4,6]],
 [[1,52],[1.22,42],[.42,35],[3.61,26],[2.63,19],[.58,12],[-1.92,6]]
]
// Scripted camera rail in metres. Keep the same course and the same
// simulation seed across quality levels and refresh rates.
export function course(map,elapsed){
 const t=clamp(elapsed/testLength)
 const route=courses[map]
 const k=t*(route.length-1)
 const i=Math.min(Math.floor(k),route.length-2)
 const a=route[i],b=route[i+1],f=k-i
 const eased=f*f*(3-2*f)
 const x=a[0]+(b[0]-a[0])*eased
 const z=a[1]+(b[1]-a[1])*f
 const yaw=Math.sin(t*13.5)*.239+Math.sin(t*6.28)*.215
 const pitch=.078*Math.sin(t*19.38)-.031
 return {x,z,yaw,pitch,y:0,vy:0,speed:t>0&&t<1?2.58:0,inv:99}
}
export function testConfig(cfg){
 return {...cfg,range:false,adaptive:0,weapon:0,sidearm:0,mod0:0,rule:0,difficulty:1,stats:0,tips:0,shake:0}
}
export function sampleStep(g,n){
 const t=n*step-warmup
 g.me.inv=99
 const scene=course(g.cfg.map,t)
 const fire=t>4.01&&t<4.67||t>15.3&&t<16
 const aim=t>3.36&&t<5.25||t>14.8&&t<16.6
 const action={fire,aim,reload:n===740,grenade:n===997,z:t>0?.49:0}
 Object.assign(g.me,scene)
 g.update(step,action)
 Object.assign(g.me,scene)
 return action
}
export function summarize(frames){
 if(!frames.length)throw Error('No frames to measure')
 const times=frames.map(f=>f.ms).sort((a,b)=>a-b)
 const n=times.length
 const sum=times.reduce((s,t)=>s+t,0)
 const slow=Math.ceil(n*.01)
 const average=key=>Math.round(frames.reduce((s,f)=>s+f[key],0)/n)
 return {count:n,seconds:sum/1000,fps:1000*n/sum,
  p95:times[Math.ceil(n*.95)-1],p50:times[Math.ceil(n*.5)-1],
  low:n>=100?1000*slow/times.slice(-slow).reduce((s,t)=>s+t,0):null,
  calls:average('calls'),triangles:average('triangles')}
}

// Measure the interval between presented animation callbacks, including
// the previous render and the main-thread simulation. Never replace real
// times with the capped dt used by the simulation or WebGL query timings.
export class Playback{
 constructor(game,view,hud){
  this.game=game;this.view=view;this.hud=hud
  this.frames=[]
  this.ticks=0
  this.warm=false
  this.lastTime=null
  this.start=null
  this.lastDraw=null
  this.cold=0
  this.done=false
 }
 draw(now){
  const {game:g,view,hud}=this
  if(this.done)return
  if(this.lastTime!==null&&now<=this.lastTime)return
  const elapsed=this.lastTime===null?0:now-this.lastTime
  this.lastTime=now
  this.start??=now
  let run=(now-this.start)*.001
  const r=view.renderer
  if(this.warm){
   this.frames.push({ms:elapsed,...this.lastDraw})
   if(run>=testLength){
    this.done=true
    return
   }
  }else if(++this.cold>=3&&run>=warmup){
   this.warm=true
   this.start=now
   run=0
  }
  const target=Math.round((this.warm?run+warmup:Math.min(warmup,run))/step)
  let k={}
  while(this.ticks<target){
   k=sampleStep(g,++this.ticks)
   // A slow software renderer can take multiple seconds between frames.
   // Don't stack expired sparks and trails into one huge burst.
   if(this.ticks<target-11&&g.events.length){
    for(const e of g.events)if(e.type==='break')view.effect(e,g.me)
    g.events.length=0
   }
  }
  for(const e of g.events){view.effect(e,g.me);hud.event(e,g)}
  g.events.length=0
  const dt=Math.min(.125,elapsed/1000)
  r.info.reset()
  view.render(g,dt,k)
  hud.draw(g,view,dt,k)
  const {calls,triangles}=r.info.render
  this.lastDraw={calls,triangles}
  const n=this.frames.length
  return {warm:this.warm,progress:clamp(run/(this.warm?testLength:warmup)),fps:n?n/run:0}
 }
}

const presets=['軽量','標準','高画質','最高画質']
export function description(cfg,name,gl){
 const weather=cfg.weather===2?(cfg.map===1?'吹雪':'雷雨'):cfg.weather===1?'変化あり':'晴れ'
 return [name,presets[cfg.quality],weather,gl.drawingBufferWidth+' × '+gl.drawingBufferHeight].join('　/　')
}

// Save raw presentation intervals and all draw passes to a local file.
// No hardware IDs, player identifiers, LAN room numbers or browser
// fingerprints. Labels are constants from the game plus integer sizes.
export function measurements(frames,label,quality){
 const {fps,low,p95}=summarize(frames)
 const header=['戦場','画質','天候','内部解像度','平均FPS','1% Low (FPS)','95%点 (ms)',
  'フレーム','経過 (ms)','フレーム時間 (ms)','描画回数','三角形数']
 const [map,,weather,size]=label.split('　/　')
 const common=[map,presets[quality],weather,size,fps.toFixed(3),low?.toFixed(3)??'',p95.toFixed(3)]
 let elapsed=0
 const rows=frames.map(({ms,calls,triangles},i)=>{
  elapsed+=ms
  return [...common,i+1,elapsed.toFixed(3),ms.toFixed(3),calls,triangles].join(',')
 })
 return '\uFEFF'+[header.join(','),...rows,''].join('\r\n')
}
export function saveMeasurements(trial){
 const {frames,label,quality}=trial
 const csv=measurements(frames,label,quality)
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
 const a=document.createElement('a')
 a.href=url
 a.download='BREAKWATER-'+label.split('　/　')[0]+'-'+presets[quality]+'-'+new Date().toISOString().slice(0,19).replaceAll(':','-')+'.csv'
 document.body.appendChild(a)
 a.click()
 a.remove()
 setTimeout(()=>URL.revokeObjectURL(url),30000)
}

export function loading(){
 return '<div class="bench-status" aria-live="polite"><div><b>描画テスト</b><output>準備中</output></div><progress value="0" max="1"></progress><button id="benchCancel">中止　<kbd>ESC</kbd></button></div>'
}
function chart(samples){
 const length=Math.min(112,samples.length)
 const cap=Math.max(50,Math.ceil(samples.reduce((p,v)=>Math.max(p,v.ms),0)/20)*20)
 let bars=''
 for(let i=0;i<length;i++){
  const start=Math.floor(i*samples.length/length),end=Math.floor((i+1)*samples.length/length)
  const values=samples.slice(start,end)
  const ms=values.reduce((s,o)=>s+o.ms,0)/values.length
  const h=clamp(ms/cap)*56
  bars+='<rect fill="'+(ms>33.34?'#ff8956':'#75d9f2')+'" x="'+i*3+'" width="2.24" y="'+(56-h).toFixed(2)+'" height="'+h.toFixed(2)+'"/>'
 }
 const mark=56*(1-16.667/cap)
 return '<div class="bench-plot"><div><span>フレーム時間</span><span>破線は 60 FPS 相当</span></div>'+
  '<svg viewBox="0 0 '+(length*3)+' 56" preserveAspectRatio="none" aria-label="フレーム時間の推移">'+bars+
  '<path d="M0 '+mark+'H'+(length*3)+'" stroke="#fffd" vector-effect="non-scaling-stroke" stroke-dasharray="4,3" stroke-width="1" fill="none"/></svg></div>'
}
export function results(frames,label,quality){
 const summary=summarize(frames)
 const {fps,low,p95,count,seconds,calls,triangles}=summary
 const short=count<100
 const note=short?'記録が100フレーム未満のため参考値です。':fps<45||p95>33.4?
  (quality?'画質を一段下げて、同じ場面での結果を比較できます。':'解像度の自動調整をオンにするか、ウィンドウを小さくしてお試しください。'):
  '数値はこのコースでの測定結果です。戦況によって実際の負荷は変化します。'
 const line=(value,unit,title)=>'<div><b>'+value+'</b><small>'+unit+'</small><span>'+title+'</span></div>'
 return '<div class="modal bench-result"><div class="kicker"><i></i>描画テスト結果</div>'+
  '<h2>PERFORMANCE</h2><p>'+label+'</p><div class="bench-grid">'+
  line(fps.toFixed(1),'FPS','平均')+line(low==null?'—':low.toFixed(1),'FPS','1% Low')+line(p95.toFixed(1),'ms','95%点')+'</div>'+
  chart(frames)+'<div class="bench-data">'+seconds.toFixed(1)+' 秒　/　'+count.toLocaleString('ja-JP')+' フレーム　/　自動調整オフ<br>1フレーム平均　描画 '+calls+' 回　/　三角形 '+triangles.toLocaleString('ja-JP')+' 枚</div>'+
  '<p>'+note+'</p><div class="tools"><button class="minor" id="benchAgain">再計測</button><button class="minor" id="benchSave" aria-label="描画テストの結果をCSVで保存">CSV保存</button><button class="minor" id="benchBack">映像設定に戻る</button></div></div>'
}
