import {AcousticField,movingSources} from './acoustics.js'
import {clamp} from './level.js'
const loops=['tread','rotor','cabin','fan','surf','channel','neon','tide','port','contact','motor','rain','wind','ridge']
const music=['channel','neon','tide','ridge','contact','victory','withdraw']
const battleSongs=['contact','ridge','neon','channel']
const voice=['hq','dispatch']
export const sounds=['tide','rifle','vx','mr','sidearm','reload','pump','launch','smoke','tread','cabin','dispatch','fan','pulse','surf','channel','hq','glass','neon','train','blast','boots','impact','port','contact','rotor','motor','flyby','shell','rain','thunder','whistle','wind','ridge','crunch','cannon','victory','withdraw']
// Equal-power overlap inside a copy of the tail. The source resumes after
// the crossfaded head, avoiding a discontinuity even when suspended.
function smoothLoop(buffer,overlap){
 const count=Math.min(Math.floor(overlap*buffer.sampleRate),Math.floor(buffer.length/4))
 for(let i=0;i<buffer.numberOfChannels;i++){
  const data=buffer.getChannelData(i)
  for(let n=0;n<count;n++){
   const x=(n+.5)*Math.PI/(count*2),k=buffer.length-count+n
   data[k]=data[k]*Math.cos(x)+data[n]*Math.sin(x)
  }
 }
 return count/buffer.sampleRate
}
export class Mixer {
 constructor(settings){
  this.cfg=settings;this.buffers={};this.loops={};this.scene='menu';this.sources={};this.positions={};this.failures=[];this.loading=new Map;this.previewId=0
 }
 async start(){
  if(this.ctx){if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});return this.prepared}
  if(!window.AudioContext)return
  let c
  this.mobile=matchMedia('(pointer:coarse)').matches||navigator.deviceMemory<=3
  try{c=this.ctx=new AudioContext(this.mobile?{latencyHint:'interactive',sampleRate:32000}:{latencyHint:'interactive'})}catch{
   try{c=this.ctx=new AudioContext()}catch{return}
  }
  const main=this.main=c.createGain(),compressor=c.createDynamicsCompressor()
  compressor.threshold.value=-13;compressor.ratio.value=5;compressor.attack.value=.003
  main.connect(compressor).connect(c.destination)
  const filter=this.filter=c.createBiquadFilter()
  this.maxFrequency=Math.min(19400,c.sampleRate*.47)
  filter.type='lowpass';filter.frequency.value=this.maxFrequency;filter.Q.value=.3;filter.connect(main)
  this.field=new AcousticField(c,filter)
  this.update()
  // Limit the number of simultaneous decoders on memory-constrained devices.
  const map=battleSongs[this.cfg.map]
  const list=sounds.filter(n=>!this.mobile||!battleSongs.includes(n)||n===map)
  const run=async()=>{while(list.length)await this.load(list.shift())}
  this.prepared=Promise.all(Array.from({length:this.mobile?3:7},run))
  return this.prepared
 }
 load(name){
  if(!this.ctx||this.buffers[name])return
  if(this.loading.has(name))return this.loading.get(name)
  const task=this.decode(name).finally(()=>this.loading.delete(name))
  this.loading.set(name,task)
  return task
 }
 async decode(name){
  const path='audio/'+name+'.mp3'
  try{
   const response=await fetch(window.assets?.[path]||path)
   if(!response.ok)throw Error('Audio file missing')
   const buffer=this.buffers[name]=await this.ctx.decodeAudioData(await response.arrayBuffer())
   if(loops.includes(name)){
    let start=smoothLoop(buffer,({tide:1.5,contact:1.15,ridge:1.52,channel:1.9,surf:2,motor:.37,tread:.43,rain:1.7,rotor:.42,cabin:.81})[name]||.86)
    let {source,gain,pos}=this.play(name,0)
    source.loop=true;source.loopStart=start
    this.positions[name]=pos;this.loops[name]=gain;this.sources[name]=source
    this.update()
   }
  }catch(err){this.failures.push(name);console.warn(name,err)}
 }
 releaseOtherTracks(current){
  if(!this.mobile)return
  for(const key of battleSongs)if(key!==current&&this.sources[key]){
   this.sources[key].stop();this.sources[key].disconnect()
   delete this.buffers[key];delete this.positions[key];delete this.loops[key];delete this.sources[key]
  }
 }
 prepareMap(range){
  const name=battleSongs[range?0:this.cfg.map]
  this.releaseOtherTracks(name)
  this.load(name)
 }
 update(scene=this.scene){
  const changed=scene!==this.scene
  this.scene=scene
  if(!this.ctx)return
  if(changed&&this.transmission){
   this.transmission.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.035)
   this.transmission.source.stop(this.ctx.currentTime+.12);this.transmission=null
  }
  if(changed&&this.train){this.train.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.054);this.train.source.stop(this.ctx.currentTime+.31);this.train=null;this.trainPass=null}
  if(changed&&this.finish){
   this.finish.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.065)
   this.finish.source.stop(this.ctx.currentTime+.36);this.finish=null
  }
  const t=this.ctx.currentTime,cfg=this.cfg
  this.field.effects.gain.setTargetAtTime((cfg.effects??100)/100,t,.025)
  if(this.preview)this.preview.gain.gain.setTargetAtTime(cfg.music/100*this.preview.volume,t,.04)
  this.main.gain.setTargetAtTime(cfg.mute?0:cfg.volume/100,t,.035)
  if(scene!=='play'){this.filter.frequency.setTargetAtTime(this.maxFrequency,t,.04);this.filter.frequency.currentTarget=this.maxFrequency}
  for(const [n,g] of Object.entries(this.loops)){
   const coast=cfg.map===3&&!this.training,winter=cfg.map===1&&!this.training,night=cfg.map===2&&!this.training
   let level=0
   if(n===(coast?'surf':winter||night?'wind':'port'))level=scene==='play'?1.15:.22
   if(n===(coast?'channel':night?'neon':winter?'ridge':'contact')&&scene==='play')level=cfg.music/100*(winter?.4:.75)
   if(n==='tide')level=cfg.music/100*(scene==='menu'?.83:scene==='result'?.72:0)
   if(this.preview)level=0
   g.gain.currentTarget=null;g.gain.cancelScheduledValues(t)
   if(scene==='result'&&n==='tide'){
    g.gain.setTargetAtTime(0,t,.08);g.gain.setTargetAtTime(level,t+7.25,1.44)
   }else g.gain.setTargetAtTime(level,t,scene==='result'?.12:.42)
  }
 }
 result(winner){
  this.update('result')
  this.finish=this.play(winner===0?'victory':'withdraw',this.cfg.music/100*.94,1,0,0,undefined,.22)
 }
 ambience(g){
  if(!this.ctx||this.scene!=='play')return
  const t=this.ctx.currentTime,p=g.me.drone||g.me
  if(g.night)this.flypast(g,t)
  const set=(a,v,fade)=>{if(a&&Math.abs((a.currentTarget??-1000)-v)>.002){a.currentTarget=v;a.setTargetAtTime(v,t,fade)}}
  const inside=g.snow&&Math.abs(p.x)<10.5&&Math.abs(p.z)<10.5
  const deaf=p.hp<=0?1200:p.heal>4.35?7700:this.maxFrequency
  set(this.filter.frequency,deaf,.082)
  set(this.loops.rain?.gain,g.snow?0:1.35*g.rain,.18)
  if(g.coast)set(this.loops.surf?.gain,.55+clamp((Math.abs(p.x)-6)/18)*1.04+g.rain*.43,.52)
  if(g.snow)set(this.loops.wind?.gain,inside?2.6:6.4+4.33*g.rain,.45)
  movingSources(this,g,set)
  const tense=g.range?!g.warmup&&g.time>78:!g.conquest?Math.max(...g.tickets)>=g.limit-(g.rush?1:20):Math.min(...g.tickets)<38
  set(this.loops[g.coast?'channel':g.night?'neon':g.snow?'ridge':'contact']?.gain,this.cfg.music/100*(g.snow||g.night?.95:g.coast?1.18:1.89)*(tense?.73:p.heal>0?.44:.24),.48)
 }
 flypast(g,t){
  const phase=g.time%36,pass=Math.floor(g.time/36)
  if(phase<14.2&&this.trainPass!==pass&&this.buffers.train){
   this.train=this.play('train',0,1,0,phase)
   this.trainPass=pass
  }
  if(!this.train||phase>14.3)return
  const p=g.me.drone||g.me,x=(phase-7.1)*24.5*(pass%2?-1:1)-p.x,z=-p.z
  const d=Math.hypot(x,z,12)
  this.train.pos.pan.setTargetAtTime((x*Math.cos(p.yaw)+z*Math.sin(p.yaw))/d,t,.09)
  this.train.gain.gain.setTargetAtTime(1.24/(1+d*.02),t,.09)
 }
 transmit(begin,len,file='hq'){
  if(!this.ctx||!this.buffers[file]||this.scene!=='play'||!this.cfg.radio)return
  const volume=this.cfg.radio/100
  if(this.transmission)this.transmission.source.stop()
  this.tone(1480,.027,.088*volume,0,1120,true)
  this.tone(1660,.05,.057*volume,.037,1660,true)
  this.transmission=this.play(file,volume*1.07,1,0,begin,len,.067)
 }
 play(name,volume=1,rate=1,pan=0,offset=0,duration,delay=0,channel=null){
  if(!this.buffers[name])return
  const c=this.ctx,source=c.createBufferSource(),gain=c.createGain(),pos=c.createStereoPanner()
  source.buffer=this.buffers[name];source.playbackRate.value=rate;pos.pan.value=clamp(pan,-1,1)
  gain.gain.value=volume
  source.connect(gain).connect(pos).connect(channel||(music.includes(name)||voice.includes(name)?this.main:this.field.effects))
  const t=c.currentTime+delay
  if(duration&&name!=='hq'&&name!=='dispatch')gain.gain.setTargetAtTime(0,t+duration/rate*.82,.012)
  source.start(t,offset,duration)
  return {source,gain,pos}
 }
 tone(freq,length,vol=.1,delay=0,end=freq,radio=false){
  if(!this.ctx)return
  const c=this.ctx,t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain()
  o.frequency.value=freq;o.frequency.exponentialRampToValueAtTime(end,t+length)
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+length)
  o.connect(g).connect(radio?this.main:this.field.effects);o.start(t);o.stop(t+length)
 }
 cue(type){
  if(type==='select'){this.tone(1100,.055,.06,0,550);this.tone(260,.08,.04)}
  if(type==='deploy'){this.tone(145,.55,.3,0,32);this.tone(1040,.2,.08,.1)}
  if(type==='hit'){this.tone(1200,.05,.055,0,620);this.play('impact',.09,1.8,0,2.04,.18)}
  if(type==='kill'){this.tone(1600,.125,.12,0,720);this.tone(375,.21,.16,0,140)}
  if(type==='capture'){this.tone(870,.16,.11);this.tone(1310,.27,.095,.11)}
  if(type==='warning'){this.tone(1250,.112,.13,0,1060);this.tone(1250,.112,.13,.145,1060)}
  if(type==='low'){this.tone(390,.095,.09,0,290)}
 }
}
