import {BattleLog,debrief} from './debrief.js'
import {briefing} from './briefing.js'
import {KeyEditor} from './bindings.js'
import {alternate} from './secondary.js'
import {Listening,soundtrack} from './soundtrack.js'
import {weaponSound} from './acoustics.js'
import {Arsenal,loadout} from './arsenal.js'
import {weapon,attachment,loadoutKey,readout,mods} from './attachments.js'
import {Radio} from './radio.js'
import {Controller} from './controller.js'
import {preferences,guide,options} from './options.js'
import {serviceRecord,award,records,afterAction} from './career.js'
import {rules} from './modes.js'
import {guns,rng,dist} from './level.js'
import {Battle,kits} from './sim.js'
import {View} from './render.js'
import {Hud,timeString} from './hud.js'
import {Mixer} from './audio.js'
import {Client} from './protocol.js'
import {FrameClock,step} from './performance.js'
import {Playback,testConfig,description,loading as benchLoading,results as benchResults,saveMeasurements} from './benchmark.js'
import {Input} from './input.js'
import {displayControls} from './fullscreen.js'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
let canvas=$('#world'),smooth
const menu=$('#menu'),game=$('#game'),overlay=$('#overlay')
const touch=matchMedia('(pointer:coarse)').matches
let stored={}
try{stored=JSON.parse(localStorage.breakwater||'{}')}catch{}
const cfg=preferences(touch,stored,matchMedia('(prefers-reduced-motion: reduce)').matches)
const career=serviceRecord()
const mix=new Mixer(cfg),radio=new Radio(mix),hud=new Hud($('#hud'),touch)
const listening=new Listening(mix)
let frameId=0,network=null,roomCode='',sceneLost=false
let trial
if(!window.assets&&/^https?:$/.test(location.protocol))fetch('./capabilities').then(r=>r.json()).then(v=>$('#lanLink').hidden=!v.lan).catch(()=>{})
let mode='home',view,g,historyLog,toastTimer=0
const clock=new FrameClock()
const controls=new Input(canvas,cfg,touch,()=>mode==='battle',pause,()=>g.me)
const display=displayControls({touch,mode:()=>mode,pause,resize,toast})
function save(){
 try{localStorage.breakwater=JSON.stringify(cfg)}catch{}
 $('#volume use').setAttribute('href',cfg.mute?'#mute':'#audio')
 $('#volume').title=cfg.mute?'音声をオン':'ミュート'
 mix.update()
}
save()
function toast(msg){const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,2300)}
function icon(id){return '<svg><use href="#'+id+'"/></svg>'}
function heading(eng,jp){return '<div class="kicker"><i></i>'+jp+'</div><h2>'+eng+'</h2>'}
const back='<button class="back" data-page="home">'+icon('back')+'戻る　<kbd>ESC</kbd></button>'
const levels=[['BREAKWATER','霧島港','港湾地区の3つの拠点を制圧し、敵の戦力を削れ。','31° 42′ N &nbsp; 130° 45′ E','17:40'],['WHITEOUT','白峰レーダー基地','雪に閉ざされた通信司令室と、東西の観測所を奪え。','36° 34′ N &nbsp; 137° 37′ E','08:25'],['BLACK RAIN','星川駅前','夜の高架下を突破し、駅の東西を結ぶ大通りを押さえろ。','35° 27′ N &nbsp; 139° 35′ E','22:10'],['SUNBREAK','汐見海峡','吊り橋の両側から回り込み、中央の車道を確保せよ。','33° 56′ N &nbsp; 134° 39′ E','12:18']]
function selectMap(){
 const [title,name,brief,coords,time]=levels[cfg.map]
 $('#op').textContent='0'+(cfg.map+1)
 $('#mission').textContent=title;$('#location').textContent=name;$('#brief').textContent=cfg.rule?rules[cfg.rule].brief:brief
 $('#matchName').textContent=rules[cfg.rule].name
 $('#rules').innerHTML=heading('GAME MODE','ルール選択')+rules.map((r,i)=>'<button class="choice ruleset '+(cfg.rule===i?'selected':'')+'" data-rule="'+i+'"><span><b>'+r.label+'　<small>'+r.name+'</small></b><small>'+r.detail+'</small></span><span>'+(cfg.rule===i?'選択中':'')+'</span></button>').join('')+back
 $('#coords').innerHTML=coords+' <em>//</em> <span>'+time+' JST</span>'
 menu.classList.toggle('winter',cfg.map===1);menu.classList.toggle('night',cfg.map===2);menu.classList.toggle('coast',cfg.map===3)
 $('#maps').innerHTML=heading('THEATER','戦場選択')+'<div class="maps-grid">'+levels.map(([title,name],i)=>'<button class="choice '+(cfg.map===i?'selected':'')+'" data-map="'+i+'"><span><b>0'+(i+1)+'　'+title+'</b><small>'+name+'</small></span><span>'+(cfg.map===i?'選択中':'')+'</span></button>').join('')+'</div>'+back
}
selectMap()
let preview,inspectingSidearm=false
function equipment(){
 if(!preview)preview=new Arsenal()
 loadout($('#loadout'),heading('LOADOUT','装備選択'),back,cfg,preview,inspectingSidearm)
}
let guideTab=touch?2:0,settingsTab=0
function showGuide(){
 if(mode==='guide')modal(heading('CONTROLS','操作方法')+guide(guideTab,cfg.bindings)+'<button class="minor" id="pauseBack">戻る</button>','wide')
 else $('#how').innerHTML=heading('CONTROLS','操作方法')+guide(guideTab,cfg.bindings)+back
}
showGuide()
function settings(inGame=false){
 return heading('SETTINGS','設定')+options(cfg,settingsTab,!!network,inGame&&g.range,inGame)+(settingsTab===4?soundtrack():'')+(inGame?'<button class="minor" id="pauseBack">戻る</button>':back)
}
const editor=new KeyEditor(cfg,save)
function backToMenu(){
 if(display.help.open)return display.help.close()
 if(trial)return closeTest()
 if(preview?.inspection.dialog.open)return preview.inspection.close()
 if(editor.dialog.open)return editor.back()
 if(mode==='options'||mode==='guide')paused()
 else if(mode==='pause')resume()
 else if(mode==='replay')resultsPanel()
 else if(mode==='result'||mode==='error')home()
 else if(!menu.hidden&&overlay.hidden)page('home')
}
new Controller(controls,()=>mode,backToMenu,()=>{guideTab=1;showGuide()})
function lanPage(){
 $('#lan').innerHTML=heading('LOCAL MATCH','LAN 対戦')+'<p>'+levels[cfg.map][1]+'　/　'+guns[cfg.weapon].name+' + '+guns[alternate(cfg.sidearm)].name+'　/　'+rules[cfg.rule].name+'　/　最大8人</p><p>同じサーバーと戦場を選び、同じルールと部屋番号を入力してください。最初の参加者が部屋を作り、残りの枠にはAIが入ります。</p><label class="row">部屋番号<input id="roomCode" type="text" inputmode="numeric" maxlength="4" pattern="[0-9]{4}" value="'+roomCode+'" placeholder="0000"></label><button id="join" class="cta">'+icon('go')+'<strong>作成・参加する</strong></button><p>レギュラー難易度　/　天候変化あり<br>メニューを開いても対戦は進行します。</p>'+back
 $('#roomCode').oninput=e=>{e.target.value=e.target.value.replace(/[^0-9]/g,'').slice(0,4)}
}
function join(){
 const value=$('#roomCode').value
 if(!/^\d{4}$/.test(value))return toast('4桁の部屋番号を入力してください')
 roomCode=value;deploy(value)
}
function page(id){
 listening.stop();mode=id
 $('#'+id).scrollTop=0
 if(document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
 $('#modeLabel').innerHTML=id==='lan'?'<b></b> LAN 対戦 <em>/</em> 最大8人':'<b></b> シングルプレイ <em>/</em> AI 対戦'
 for(let el of $$('.page'))el.hidden=el.id!==id
 for(let el of $$('[data-page]'))el.classList.toggle('active',el.dataset.page===id)
 menu.classList.toggle('sub',id!=='home')
 menu.classList.toggle('armory',id==='loadout')
 if(id==='records')$('#records').innerHTML=heading('SERVICE RECORD','戦績')+records(career)+back
 if(id==='loadout'){inspectingSidearm=false;equipment()}
 if(id==='lan')lanPage()
 if(id==='how')showGuide()
 if(id==='settings')$('#settings').innerHTML=settings()
}
document.addEventListener('input',e=>{
 const key=e.target.dataset.value;if(!key)return
 cfg[key]=+e.target.value
 if(e.target.nextElementSibling)e.target.nextElementSibling.textContent=cfg[key]
 if(key==='volume'){cfg.mute=false;const mute=$('[data-value=mute]');if(mute)mute.value=0}
 if(g?.range&&key==='difficulty')g.cfg.difficulty=cfg.difficulty
 if(key==='quality'&&view){view.performance.reset();view.resize()}
 save()
})
for(const event of ['pointerdown','keydown'])document.addEventListener(event,()=>mix.start(),{once:true})
document.addEventListener('click',e=>{
 const btn=e.target.closest('button')
 if(btn?.hasAttribute('data-fullscreen'))return display.toggle()
 if(!btn||mode==='battle'||mode==='loading')return
 mix.start();mix.cue('select')
 if(btn.dataset.track!=null)return listening.select(+btn.dataset.track,toast)
 if(btn.dataset.page)return page(btn.dataset.page)
 if(btn.dataset.guide!=null){guideTab=+btn.dataset.guide;showGuide();return}
 if(btn.dataset.settings!=null){
  listening.stop();settingsTab=+btn.dataset.settings
  if(mode==='options')modal(settings(true))
  else $('#settings').innerHTML=settings()
  return
 }
 if(btn.dataset.rule!=null){cfg.rule=+btn.dataset.rule;selectMap();save();page('home');return}
 if(btn.dataset.map!=null){cfg.map=+btn.dataset.map;selectMap();save();page('home');return}
 if(btn.dataset.armory!=null){
  inspectingSidearm=btn.dataset.armory==='side'
  equipment();return
 }
 if(btn.dataset.sidearm!=null){
  cfg.sidearm=+btn.dataset.sidearm
  save();equipment();return
 }
 if(btn.dataset.gun!=null||btn.dataset.mod!=null){
  if(btn.dataset.gun!=null)cfg.weapon=+btn.dataset.gun
  else cfg['mod'+cfg.weapon]=+btn.dataset.mod
  save();equipment();return
 }
 switch(btn.id){
 case 'benchStart':if(mode==='settings')runTest();break
 case 'benchSave':if(trial?.finished)saveMeasurements(trial);break
 case 'benchAgain':if(trial?.finished)runTest();break
 case 'benchCancel':case 'benchBack':closeTest();break
 case 'editKeys':editor.show();break
 case 'volume':cfg.mute=!cfg.mute;save();break
 case 'deploy':deploy();break
 case 'practice':deploy('',true);break
 case 'join':join();break
 case 'openLog':
  if(mode==='result'&&historyLog){
   mode='replay';debrief(overlay,historyLog,g,levels[cfg.map][1],rules[g.rule].name,resultsPanel)
  }
  break
 case 'again':deploy(g.lan?roomCode:'',g.range);break
 case 'exit':home();break
 case 'resume':resume();break
 case 'guide':mode='guide';showGuide();break
 case 'options':mode='options';modal(settings(true));break
 case 'pauseBack':paused();break
 }
})
window.addEventListener('keydown',e=>{
 if(e.repeat||e.defaultPrevented||mode==='loading')return
 if(e.code==='Escape')backToMenu()
 if(e.code==='Enter'&&e.target.tagName!=='BUTTON'){
  if(mode==='home')deploy()
  else if(mode==='lan')join()
  else if(mode==='pause')resume()
 }
})
function modal(html,layout=''){
 overlay.innerHTML='<div class="modal '+layout+'">'+html+'</div>';overlay.hidden=false
}
function free(){controls.reset();document.exitPointerLock?.();controls.locked=false}
// Keep the CPU simulation and all pending player choices intact while the
// browser reconstructs the WebGL context. A LAN server can still finish.
game.addEventListener('webglcontextlost',event=>{
 if(event.target!==canvas)return
 event.preventDefault()
 sceneLost=true
 if(trial)closeTest('3D描画が中断されたため、テストを終了しました')
 if(mode==='battle')pause()
 else if(mode==='pause')paused()
},true)
game.addEventListener('webglcontextrestored',event=>{
 if(event.target!==canvas)return
 // Three restores its renderer synchronously during the same event.
 requestAnimationFrame(()=>{
  if(event.target!==canvas||view?.renderer.getContext().isContextLost())return
  sceneLost=false
  if(view){
   view.renderer.shadowMap.needsUpdate=true
   view.width=0
  }
  view?.resize()
  if(mode==='pause'){
   paused();toast('3D描画が復旧しました。戦闘に戻れます')
  }
 })
},true)
// WebGL fixes antialiasing when the context is created. Reusing that
// context after switching from Lite gives different results depending on
// which setting was used first. Replace only on this particular boundary.
function selectSurface(quality){
 const next=quality!==0
 if(smooth!=null&&smooth!==next){
  const previous=canvas
  const context=previous.getContext('webgl2')
  view?.dispose();view=null
  canvas=previous.cloneNode(false)
  controls.canvas=canvas
  previous.replaceWith(canvas)
  context?.getExtension('WEBGL_lose_context')?.loseContext()
 }
 smooth=next
}
function paused(){
 listening.stop();mode='pause'
 if(sceneLost){
  modal(heading('RESTORING','3D描画を復旧中')+'<p>'+(network?'LAN対戦は進行中です。':'試合を一時停止しました。')+'描画が復旧すると、ここから戦闘に戻れます。</p><button class="minor" id="exit">戦闘を終了してメニューへ</button>')
  return
 }
 modal(heading(network?'LAN MATCH':'PAUSED',network?'対戦進行中　/　'+roomCode:'一時停止')+
  '<p>'+(g.range?'射撃訓練':levels[cfg.map][1]+'　/　'+rules[g.rule].name)+'　　　残り '+timeString(Math.ceil(g.duration-g.time))+'</p>'+
  '<button class="cta" id="resume">'+icon('go')+'<strong>戦闘に戻る</strong></button>'+
  '<div class="tools pause-tools"><button class="minor" id="options">設定</button><button class="minor" id="guide">操作方法</button>'+
  '<button class="minor" data-fullscreen>'+display.markup+'</button></div>'+
  '<button class="minor" id="exit">戦闘を終了してメニューへ</button>')
 display.sync()
}
function pause(){
 if(mode!=='battle')return
 paused();network?.send({},0,true);free();mix.update('pause')
}
function resume(){
 if(mode!=='pause'&&mode!=='loading')return
 if(sceneLost){paused();network?.send({},0,true);free();mix.update('pause');return}
 overlay.hidden=true;mode='battle';clock.reset(performance.now());controls.reset()
 document.getSelection()?.removeAllRanges()
 if(!controls.locked)controls.lock()
 mix.update('play');cancelAnimationFrame(frameId);frameId=requestAnimationFrame(frame)
}
function disconnect(){
 network?.close();network=null
}
function home(){
 if(display.help.open)display.help.close()
 historyLog=null;disconnect()
 mode='home';free();game.hidden=overlay.hidden=true;menu.hidden=false;page('home');mix.training=false;mix.update('menu')
}
function closeTest(message){
 if(!trial)return
 trial.controller.abort()
 cancelAnimationFrame(trial.frame)
 if(trial.pending){
  trial.reason=message
  trial.status.textContent='終了中'
  return
 }
 view?.dispose();view=null
 overlay.classList.remove('profiling')
 game.hidden=overlay.hidden=true
 menu.hidden=false;trial=null
 hud.reset();hud.resize()
 page('settings')
 $('#benchStart')?.focus()
 if(message)toast(message)
}
async function runTest(){
 if(sceneLost){toast('3D描画の復旧をお待ちください');return}
 const opts=testConfig(cfg)
 const ctx=trial={controller:new AbortController(),pending:true}
 const {signal}=ctx.controller
 mode='benchmark';listening.stop();free()
 menu.hidden=true;game.hidden=overlay.hidden=false
 overlay.classList.add('profiling')
 overlay.innerHTML=benchLoading()
 const status=ctx.status=overlay.querySelector('output'),progress=overlay.querySelector('progress')
 $('#benchCancel').focus()
 const fail=err=>{
  console.error(err)
  closeTest('描画テストを続けられませんでした。画質と WebGL 2 の設定をご確認ください')
 }
 try{
  const remove=()=>document.hidden&&closeTest('画面が非表示になったため計測を中止しました')
  document.addEventListener('visibilitychange',remove,{signal})
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  signal.throwIfAborted()
  selectSurface(opts.quality)
  const previous=view&&view.cfg!==cfg&&view.cfg.map===opts.map&&view.initialQuality===opts.quality
  const gameState=new Battle(opts,57)
  g=null;historyLog=null
  hud.reset();hud.resize()
  hud.radio=null;hud.dragMode=false;hud.pad=false;hud.touch=touch
  if(previous){
   view.cfg=opts
   view.reset(gameState)
  }else{
   view?.dispose();view=null
   view=new View(canvas,opts)
   await view.init(gameState,(value,stage)=>{
    if(signal.aborted)return
    progress.value=value;status.textContent=stage||'戦場を読み込み中'
   },signal)
  }
  ctx.pending=false
  signal.throwIfAborted()
  const r=view.renderer
  r.info.autoReset=false
  const gl=r.getContext()
  if(gl.isContextLost())throw Error('Context lost while preparing course')
  const label=description(opts,levels[opts.map][1],gl)
  const playback=new Playback(gameState,view,hud)
  const initial=[innerWidth,innerHeight,devicePixelRatio]
  const changed=()=>initial[0]!==innerWidth||initial[1]!==innerHeight||initial[2]!==devicePixelRatio
  const stepTest=()=>{
   if(signal.aborted)return
   if(changed())return closeTest('画面サイズが変わったため、計測を中止しました')
   try{
    const sample=playback.draw(performance.now())
    if(playback.done){
     ctx.finished=true
     Object.assign(ctx,{frames:playback.frames,label,quality:opts.quality})
     r.info.autoReset=true
     ctx.controller.abort()
     overlay.classList.remove('profiling')
     overlay.innerHTML=benchResults(playback.frames,label,opts.quality)
     $('#benchBack').focus({preventScroll:true})
     return
    }
    if(sample){
     progress.value=sample.progress
     status.textContent=sample.warm?'計測中　'+(sample.fps?sample.fps.toFixed(1)+' FPS':''): '描画を安定化中'
    }
    ctx.frame=requestAnimationFrame(stepTest)
   }catch(err){fail(err)}
  }
  ctx.frame=requestAnimationFrame(stepTest)
 }catch(err){
  ctx.pending=false
  if(signal.aborted)closeTest(ctx.reason)
  else fail(err)
 }
}
async function deploy(code='',range=false){
 if(mode==='loading')return
 if(sceneLost){toast('3D描画を復旧中です。しばらくお待ちください');return}
 listening.stop();mode='loading';mix.start();mix.cue('deploy')
 selectSurface(cfg.quality)
 game.hidden=false;controls.lock()
 const loaded=briefing(overlay,cfg,levels[cfg.map],range,code)
 loaded(.08,'出撃準備中')
 try{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  disconnect()
  loaded(.14,'戦場を読み込み中')
  mix.prepareMap(range)
  g=new Battle(range?{...cfg,range:true,weather:0}:cfg,Date.now()>>>0);hud.reset()
  if(view&&(view.range!==g.range||view.coast!==g.coast||view.rush!==g.rush||view.snow!==g.snow||view.night!==g.night||view.loadout!==loadoutKey(cfg)||view.initialQuality!==cfg.quality)){view.dispose();view=null}
  loaded(.26,'戦場を読み込み中')
  if(!view){view=new View(canvas,cfg);await view.init(g,loaded)}else view.reset(g)
  if(code){
   loaded(.94,'描画を確認中')
   await view.readyForLan()
   if(mode!=='loading')return
   if(sceneLost)throw Error('WebGL context lost during preparation')
   loaded(.96,'部屋に接続中')
   network=new Client(g,code,()=>{
    home();toast('サーバーとの接続が切れました')
   })
   await network.connect()
   view.assignTeam(g)
   loaded(.98,'チームに参加しました',+(g.me.id>=12))
   network.onend=()=>{if(mode!=='battle'&&mode!=='loading')result()}
  }
  historyLog=g.range?null:new BattleLog(g)
  loaded(1,'準備完了')
  if(mode!=='loading')return
  menu.hidden=true
  if(g.winner!==null)return result()
  network?.ready()
  mix.training=!!range;radio.start(g)
  resume()
 }catch(err){
  if(network){
   home();page('lan');toast(err.message);return
  }
  view?.dispose();view=null
  console.error(err);free();mode='error'
  modal(heading('OFFLINE','起動エラー')+'<p>3D描画を開始できませんでした。WebGL 2 とハードウェアアクセラレーションが有効か確認してください。</p><button id="exit" class="minor">戻る</button>')
 }
}
function result(){
 if(mode==='result')return
 if(display.help.open)display.help.close()
 listening.stop();mode='result';disconnect();free();mix.result(g.winner)
 historyLog?.record(g,g.events,true)
 award(career,g);resultsPanel()
}
function resultsPanel(){
 mode='result'
 const report=g.report
 const title=g.range?(g.winner===0?'QUALIFIED':'TRAINING'):['VICTORY','DEFEAT'][g.winner]||'DRAW'
 modal(heading(title,(g.range?'訓練終了':'作戦終了')+'　/　'+timeString(g.time))+afterAction(g,report)+'<button class="cta" id="again">'+icon('go')+'<strong>'+(g.range?'再挑戦する':'再戦する')+'</strong></button>'+(historyLog?'<div class="reportButtons"><button id="openLog" class="minor">'+icon('map')+' 作戦を振り返る</button><button id="exit" class="minor">メニューへ</button></div>':'<button id="exit" class="minor">メニューへ</button>'))
}
function sound(e,p){
 p=p.drone||p
 const src=e.type==='shot'?e.u:e.origin||e.point||e.o
 let pan=0,d=0
 if(src){d=dist(src,p);pan=(Math.cos(p.yaw)*(src.x-p.x)+Math.sin(p.yaw)*(src.z-p.z))/(d+.1)}
 switch(e.type){
  case 'shot':weaponSound(mix,e,g);break
  case 'aerial':mix.play('cannon',e.u===g.me?.813:.882/(1+d*.093),1.37+Math.random()*.076,pan,0,.92,d/343);break
  case 'break':if(e.o.structural)mix.play('impact',.62/(1+d*.056),.46+Math.random()*.18,pan,0,1.37)
   else if(e.o.kind==='glass')mix.play('glass',1.55/(1+d*.124),.92+Math.random()*.15,pan);break
  case 'plate':mix.play('impact',.24,1.37,pan,0,.4,d/340);break
  case 'smoke':mix.play('smoke',.79/(1+d*.078),.94+Math.random()*.14,pan);break
  case 'launch':{
   const own=e.u===g.me
   const level=own?.856:.83/(1+d*.092)
   mix.play('launch',level,.82+Math.random()*.055,pan,0,2.23,d/343)
   mix.play('flyby',level*.67,1.36,pan,.22,.83,.082+d/343)
   break
  }
  case 'splash':if(!e.minor)mix.play('surf',1.41/(1+d*.083),1.36,pan,.8,1.9);break
  case 'blast':{
   if(!mix.ctx)break
   const rel=mix.field.position(e.point,p)
   const closed=mix.field.occluded(e.point)
   const gain=(e.point.burst?.51:e.point.fuel?1.76:1.25)/(1+rel.range*.076)
   mix.play('blast',gain*(closed?.71:1),e.point.burst?1.41:e.point.fuel?.68:.85+Math.random()*.25,rel.pan,0,e.point.burst?1.02:undefined,rel.range/343,closed?mix.field.muffled:rel.range>26?mix.field.distant:mix.field.close)
   break
  }
  case 'pulse':mix.play('pulse',.78/(1+d*.077),.96+Math.random()*.08,pan);break
  case 'intercept':mix.cue('kill');break
  case 'link':mix.tone(e.active?572:1160,.19,.13,0,e.active?1160:389);break
  case 'signalHit':mix.tone(220,.085,.24,0,89);break
  case 'step':if(g.snow){mix.play('crunch',p.crouch?.22:.58,.9+Math.random()*.2,0,[.97,1.46,1.95,2.48,3.48][Math.floor(Math.random()*5)],.44);break}
   mix.play('boots',p.crouch?.38:1.14,.95+Math.random()*.18,0,[.29,.79,1.37,1.87,2.38][Math.floor(Math.random()*5)],.37);break
  case 'carry':case 'upload':mix.cue(e.u.team?'low':'capture');break
  case 'relay':case 'drop':case 'resetCore':mix.cue('select');break
  case 'flag':mix.cue(e.f.owner?'low':'capture');break
  case 'hit':mix.cue(e.dead?'kill':'hit');break
  case 'hurt':mix.tone(108,.22,.17,0,35);break
  case 'slide':mix.play(g.snow?'crunch':'boots',.45,.73,0,.38,.65);break
  case 'strikeHit':mix.play('impact',.33,.62,0,0,.35);break
  case 'reload':{
   const t=weapon(p).reload
   mix.play('reload',.41,p.gun===6?.72:.976,-.19,.72,.43,t*.141)
   mix.play('reload',.61,p.gun===6?.78:.9,.084,2.417,.838,t*.63)
   mix.play('impact',.179,.75,-.19,2.01,.18,.034)
   mix.play('impact',.154,.58,-.38,2.034,.23,t*.263)
   mix.play('impact',.262,.85,-.24,2.014,.29,t*.618)
   mix.play('impact',.237,.67,-.18,2.01,.165,t*.844);break
  }
  case 'swing':case 'vault':case 'equip':case 'throw':mix.play('impact',.17,.69,0,2.01,.16);break
  case 'rescue':if(e.u===p||e.b===p)mix.cue('capture');break
  case 'ability':case 'order':mix.cue('capture');break
  case 'strike':mix.play('whistle',.53,.86,0,0,1.8,.65);break
  case 'thunder':mix.play('thunder',.65,.92,0,0,7.9,.54);break
 }
}
function frame(now){
 if(mode!=='battle')return
 const frameTime=clock.advance(now)
 if(!frameTime){frameId=requestAnimationFrame(frame);return}
 const {elapsed,dt,ticks}=frameTime
 if(view.performance.sample(elapsed,cfg.adaptive,cfg.quality))view.resize()
 const k=controls.read(dt)
 if(network)network.send(k,dt)
 else for(let i=0;i<ticks;i++){
  g.update(step,i===0?k:{x:k.x,z:k.z,use:k.use,fire:k.fire,aim:k.aim,crouch:k.crouch,sprint:k.sprint,lift:k.lift})
 }
 historyLog?.record(g,g.events)
 if(mix.ctx)mix.field.locate(g,mix.ctx.currentTime)
 for(let e of g.events){view.effect(e,g.me);hud.event(e,g);sound(e,g.me);radio.event(e,g)}
 g.events.length=0
 radio.tick(g,dt);hud.radio=radio.current
 mix.ambience(g)
 hud.pad=!!controls.padMode;hud.touch=touch&&!hud.pad;hud.dragMode=!!controls.dragMode&&!controls.locked
 controls.mobile?.draw(g,hud)
 const state=network?network.motion.at(performance.now()):g
 view.render(state,dt,k);hud.draw(state,view,dt,k)
 if(g.winner!==null)result()
 else frameId=requestAnimationFrame(frame)
}
function resize(){
 if(!sceneLost)view?.resize()
 hud.resize()
}
window.addEventListener('resize',resize)
function atmosphere(){
 const r=rng(119),canvas=$('#sparks'),c=canvas.getContext('2d')
 const mask=document.createElement('canvas');mask.width=880;mask.height=320
 const m=mask.getContext('2d');m.fillStyle='white';m.fillRect(0,0,880,320)
 m.globalCompositeOperation='destination-out'
 for(let i=0;i<15000;i++){m.globalAlpha=r()*.66;m.fillRect(r()*880,r()*320,r()**5*5+.8,r()*2.7)}
 document.documentElement.style.setProperty('--wear','url('+mask.toDataURL()+')')
 const list=Array.from({length:58},()=>[r(),r(),r(),r()*6])
 function animate(t){
  requestAnimationFrame(animate)
  if(menu.hidden||document.hidden||mode==='loading')return
  if(canvas.width!==innerWidth||canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
  c.clearRect(0,0,canvas.width,canvas.height)
  c.strokeStyle=cfg.map?'#f2f8ff':'#ffa450';c.shadowColor=cfg.map?'#eaf5ff':'#ff5a10';c.shadowBlur=5
  for(let [x,y,s,f] of list){
   const a=((x+t*.000013*(s+1))%1)*innerWidth,b=innerHeight*(cfg.map?(y+t*.000048*(1+s))%1:1-(y+t*.000032*(1+s))%1)
   c.globalAlpha=(Math.sin(t*.0017+f)+1)*.29;c.lineWidth=.65+s
   c.beginPath();c.moveTo(a,b);c.lineTo(a+s*4,b-s*4);c.stroke()
  }
 }
 if(!matchMedia('(prefers-reduced-motion: reduce)').matches)requestAnimationFrame(animate)
}
atmosphere()
