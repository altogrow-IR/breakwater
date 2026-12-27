// The game keeps its own loops going silently during a listening session.
// A separate source starts at the beginning of each chosen track.
const tracks=[
 ['tide','TIDE LINE','メインテーマ','1:04',1.02],
 ['contact','FIRST CONTACT','霧島港','0:48',1.4],
 ['ridge','ABOVE THE RIDGE','白峰レーダー基地','1:04',.77],
 ['neon','LAST TRAIN','星川駅前','1:04',.68],
 ['channel','OPEN CHANNEL','汐見海峡','1:06',.9],
 ['victory','SAFE HARBOR','勝利','0:09',.77],
 ['withdraw','LOW WATER','撤退','0:09',.74]
]
const format=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
export const soundtrack=()=>'<div class="playlist">'+tracks.map(([,name,scene,length],i)=>
 '<button data-track="'+i+'" class="song" aria-pressed="false"><span>0'+(i+1)+'</span><b>'+name+'</b><small>'+scene+'</small><span class="clock">'+length+'</span><i></i></button>'
).join('')+'</div><div class="monitor"><span id="cueInfo">曲を選ぶと試聴できます</span><span>07 TRACKS</span></div>'
export class Listening{
 constructor(mix){this.mix=mix;this.playing=-1;this.nonce=0}
 stop(){
  const mix=this.mix
  this.nonce++
  cancelAnimationFrame(this.frame)
  const song=document.querySelector('.song[aria-pressed=true]')
  if(song){
   song.setAttribute('aria-pressed','false')
   song.style.setProperty('--elapsed','0%')
   song.querySelector('.clock').textContent=tracks[this.playing][3]
  }
  const el=document.getElementById('cueInfo')
  if(el)el.textContent='曲を選ぶと試聴できます'
  this.playing=-1
  if(!mix.preview)return
  const prev=mix.preview,t=mix.ctx.currentTime
  prev.source.onended=null
  prev.gain.gain.setTargetAtTime(0,t,.04)
  prev.source.stop(t+.23)
  mix.preview=null
  mix.update()
 }
 async select(i,toast){
  const was=this.playing===i
  this.stop()
  if(was)return
  const mix=this.mix
  if(!mix.ctx||!tracks[i]){toast('オーディオ出力を利用できません');return}
  const [file,label,,,volume]=tracks[i]
  const ticket=this.nonce
  this.playing=i
  const song=document.querySelector('[data-track="'+i+'"]'),cue=document.getElementById('cueInfo')
  const clock=song.querySelector('.clock')
  cue.textContent='読み込み中'
  song.setAttribute('aria-pressed','true')
  if(mix.mobile)mix.releaseOtherTracks(file)
  await mix.load(file)
  if(ticket!==this.nonce)return
  const player=mix.play(file,0)
  if(!player){this.stop();toast('この曲を読み込めませんでした');return}
  player.volume=volume
  mix.preview=player
  mix.update()
  const t=mix.ctx.currentTime,len=player.source.buffer.duration
  player.source.onended=()=>{if(ticket===this.nonce)this.stop()}
  const tick=()=>{
   if(ticket!==this.nonce)return
   const elapsed=Math.max(0,mix.ctx.currentTime-t)
   song.style.setProperty('--elapsed',Math.min(100,elapsed/len*100).toFixed(2)+'%')
   clock.textContent=format(elapsed)
   cue.textContent=mix.cfg.mute?'ミュート中':!mix.cfg.volume||!mix.cfg.music?'音量が 0 です':'再生中　/　'+label
   this.frame=requestAnimationFrame(tick)
  }
  tick()
 }
}
