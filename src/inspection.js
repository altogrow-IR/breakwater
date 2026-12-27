import {T,paint} from './mesh.js'
import {irradiance} from './illumination.js'
import {Platoon,patrolAssets} from './platoon.js'
import {animateRig,resetStride} from './stride.js'
import {attachment,spec,weapon} from './attachments.js'
import {clamp} from './level.js'
import {reviveDuration} from './rescue.js'

const actions=['待機','走行','しゃがみ','照準','リロード','滑走','蘇生']
const outline=(time,start,end)=>T.MathUtils.smoothstep(time,start,end)
export function sequence(u,action){
 return [Math.PI*2/2.82,1.79/4.43,2.5,2.2,weapon(u).reload+.63,1.52,reviveDuration/(u.primary===1?1.45:1)+.84][action]
}
// Preview time must be reversible. Derive the action directly so that
// seeking, dragging the model or switching teams leaves the same pose.
export function actionAt(u,action,time){
 const t=time%sequence(u,action)
 const slide=action===5&&t>=.36?Math.max(0,.68-(t-.36)):0
 const aid=action===6?clamp((t-.28)/(sequence(u,6)-.84)):0
 const duck=action===2?1:action===5?outline(t,.25,.48)*(1-outline(t,1.01,1.42)):
  action===6?outline(t,0,.27)*(1-outline(t,sequence(u,6)-.41,sequence(u,6)-.08)):0
 u.aim=+(action===3)
 u.speed=action===1?4.43:slide?3.05+6.4*slide/.68:0
 u.eye=1.62-.6*duck-.23*clamp(slide*8)*duck
 u.slide=slide;u.aid=aid
 u.reviving=aid>0&&aid<1?0:-1
 u.reload=action===4?Math.max(0,weapon(u).reload-t):0
 return t
}

// Keep the studio and the optional GLB animation export on the very same
// procedural pose, including the planted foot and the sliding magazine.
export function inspectPose(rig,u,action,clock){
 const time=actionAt(u,action,clock),length=sequence(u,action)
 if(action===1){
  rig.time=clock;rig.phase=time/length;rig.amount=1;rig.duck=0;rig.lastX=rig.lastZ=0
 }else if(action>=5)rig.time=-1
 animateRig(rig,u,clock,true)
 return {time,length}
}
const conditions=[
 ['霧島港',0xffd5a1,0x9cdaff,0xff793d,0xe1efff,0x9b8b76,.64],
 ['白峰',0xf7fafb,0xa6d2ff,0xccebff,0xd7edff,0xc0cada,.44],
 ['星川',0x8acaeb,0xf48b51,0x4baafd,0x94c5ec,0x707585,1.96],
 ['汐見',0xffedc9,0x8bcbed,0x66e1ff,0xe1faff,0xafbcc2,.48]
]
function light(c,p,x,y,z){
 const l=new T.DirectionalLight(c,p)
 l.position.set(x,y,z)
 return l
}
function buttons(key,items){
 return items.map((label,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(i===0)+'">'+label+'</button>').join('')
}

// Reuse the arsenal's context. The inspection camera lives outside the match
// and feeds the same bones, uniforms, mesh bank and pose function as combat.
export class Inspection{
 constructor(arsenal){
  this.a=arsenal
  this.dialog=document.createElement('dialog')
  this.dialog.id='actors'
  this.dialog.setAttribute('aria-labelledby','actorName')
  document.body.append(this.dialog)
  this.dialog.addEventListener('cancel',e=>{e.preventDefault();this.close()})
  this.dialog.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b)return
   if(b.hasAttribute('data-close'))return this.close()
   if(b.hasAttribute('data-play')){
    this.paused=!this.paused
    b.textContent=this.paused?'再生':'停止';this.last=0
   }else{
    for(let key of ['side','zoom','action','theater']){
     if(!b.hasAttribute('data-'+key))continue
     this[key]=+b.dataset[key]
     for(let item of this.dialog.querySelectorAll('[data-'+key+']'))item.setAttribute('aria-pressed',String(b===item))
     if(key==='theater'){
      this.map=this.theater
      if(this.rigs)this.lighting()
     }
     if(key==='action'){
      this.clock=[.2,.182,.2,.12,.47*weapon(this.unit).reload,.623,sequence(this.unit,6)*.45][this.action]
      this.last=0
      for(const rig of this.rigs||[])resetStride(rig)
     }
    }
   }
   this.a.schedule()
  })
  this.dialog.addEventListener('input',e=>{
   if(e.target!==this.seek)return
   this.paused=true
   this.clock=+this.seek.value/1000*sequence(this.unit,this.action)
   this.dialog.querySelector('[data-play]').textContent='再生'
   this.last=0
   this.a.schedule()
  })
  this.dialog.addEventListener('keydown',e=>{
   if(e.key==='Escape'){e.preventDefault();this.close();return}
   if(e.target===this.seek)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
    this.a.rotY+=e.key==='ArrowLeft'?.28:-.28;this.a.schedule();e.preventDefault()
   }
  })
 }
 async show(cfg,gun,roleName){
  const a=this.a,d=this.dialog
  if(d.open)return
  this.paused=matchMedia('(prefers-reduced-motion: reduce)').matches
  this.unit={id:1,hp:100,yaw:0,pitch:0,y:0,x:0,z:0,gun,mod:gun<3?attachment(cfg):0,primary:cfg.weapon,
   eye:1.62,aim:0,reload:0,reviving:-1,vy:0,speed:0,recoil:0}
  this.clock=.2;this.last=0;this.side=0;this.action=0;this.zoom=0
  this.slot=a.canvas.parentElement
  this.saved=[a.rotX,a.rotY]
  this.cfg=cfg;this.map=cfg.map
  d.innerHTML='<div class="inspect-top"><div><span>OPERATOR　 /　0'+(cfg.weapon+1)+'</span><h3 id="actorName">'+roleName+'　·　'+spec(gun).name+'</h3></div><button data-close aria-label="閉じる">閉じる　×</button></div>'+
   '<div class="inspect-stage"><p role="status">装備を読み込み中</p><div class="inspect-keys">'+buttons('side',['味方','敵'])+'</div>'+
   '<div class="inspect-keys zoom">'+buttons('zoom',['全身','上半身','顔'])+'</div>'+
   '<div class="inspect-keys environment" role="group" aria-label="戦場の照明と迷彩"><span>照明・迷彩</span>'+buttons('theater',conditions.map(c=>c[0]))+'</div></div>'+
   '<div class="inspect-actions">'+buttons('action',actions)+'<button data-play>'+(this.paused?'再生':'停止')+'</button></div>'+
   '<div class="inspect-scrub"><input type="range" aria-label="動作の再生位置" min="0" max="999" value="0" data-seek><output></output></div>'+
   '<div class="inspect-tip">ドラッグ・左右キーで回転　/　ダブルクリックで向きをリセット</div>'
  this.seek=d.querySelector('[data-seek]')
  this.counter=d.querySelector('output')
  for(const item of d.querySelectorAll('[data-theater]'))item.setAttribute('aria-pressed',String(+item.dataset.theater===this.map))
  d.showModal()
  d.querySelector('.inspect-stage').prepend(a.canvas)
  a.canvas.setAttribute('aria-label','兵士の3Dモデル。ドラッグで回転')
  a.reset()
  if(!this.rigs){
   this.loading??=patrolAssets(2)
   const bank=await this.loading
   if(!d.open||this.rigs)return
   if(!bank){
    this.loading=null
    d.querySelector('p').textContent='兵士のモデルを読み込めませんでした'
    return
   }
   this.init(bank)
  }
  this.lighting()
  d.querySelector('p').hidden=true
  a.schedule()
 }
 lighting(){
  const map=this.map,night=map===2
  const [,key,rim,fill,sky,floor,intensity]=conditions[map]
  const [hemi,main,edge,soft]=this.lights
  hemi.color.set(sky);hemi.groundColor.set(floor)
  hemi.intensity=night?1.43:1.67
  main.color.set(key);edge.color.set(rim);soft.color.set(fill)
  main.intensity=night?2.15:map===1?2.36:2.87
  edge.intensity=night?4.94:3.61;soft.intensity=night?3.44:2.35
  for(const material of this.bank.materials)material.uniformFor(map===1)
  const scene=this.scene
  this.dialog.dataset.light=map
  scene.environmentIntensity=intensity
  scene.environment=null
  this.probes??=[]
  const profile={snow:map===1,night,coast:map===3}
  this.probes[map]??=irradiance(profile)
  this.probes[map].then(texture=>{
   if(map!==this.map||!this.dialog.open)return
   scene.environment=texture
   this.a.schedule()
  })
 }
 init(bank){
  const scene=this.scene=new T.Scene()
  const camera=this.camera=new T.OrthographicCamera(-1,1,1,-1,.1,12)
  camera.position.set(0,0,4)
  this.lights=[new T.HemisphereLight(0xddefff,0xac9287,1.8),
    light(0xffe3c7,2.7,-2,3,3),light(0x9cdaff,3.8,2,1,-2),light(0xff9842,2.85,-3,2,-3)]
  scene.add(...this.lights)
  this.turn=new T.Group()
  this.origin=new T.Group()
  this.turn.add(this.origin)
  scene.add(this.turn)
  this.bank=new Platoon(bank,{initialQuality:2,maps:this.a.maps})
  this.rigs=[0,1].map(team=>{
   const m=new T.Group(),shadow=new T.Group()
   const map=paint(128,128,c=>{
    const g=c.createRadialGradient(64,64,1,64,64,64)
    g.addColorStop(0,'#030809ba');g.addColorStop(1,'#03080900')
    c.fillStyle=g;c.fillRect(0,0,128,128)
   })
   const pad=new T.Mesh(new T.PlaneGeometry(1.26,1.02),new T.MeshBasicMaterial({transparent:true,map,depthWrite:false}))
   pad.rotation.x=-Math.PI/2
   shadow.add(pad);this.origin.add(m,shadow)
   const rig={m,shadow,skin:this.bank.create(team,m)}
   resetStride(rig)
   return rig
  })
 }
 draw(width,height){
  if(!this.rigs){this.a.renderer.clear();return}
  const a=this.a,t=performance.now()
  if(!this.paused&&this.last)this.clock+=Math.min(.12,(t-this.last)/1000)
  this.last=t
  const u=this.unit,rig=this.rigs[this.side],action=this.action
  u.z=0
  this.bank.refresh(this.cfg.contrast,this.map===2?.91:0)
  for(const r of this.rigs)r.m.visible=r.shadow.visible=r===rig
  this.bank.equip(rig.skin,u,2)
  const {time,length}=inspectPose(rig,u,action,this.clock)
  this.seek.value=Math.min(999,Math.round(time*1000/length))
  const value=time.toFixed(2)+' / '+length.toFixed(2)+' s'
  this.counter.textContent=value
  this.seek.setAttribute('aria-valuetext',value)
  const h=[2.1,1.07,.554][this.zoom],aspect=width/height,span=Math.max(h,[1.6,1.28,.68][this.zoom]/aspect)
  Object.assign(this.camera,{left:-span*aspect/2,right:span*aspect/2,top:span/2,bottom:-span/2})
  this.camera.updateProjectionMatrix()
  this.turn.rotation.set(clamp(a.rotX,-.48,.48),a.rotY,0,'XYZ')
  this.origin.position.set(0,-[.907,1.34,1.597][this.zoom]+rig.duck*(this.zoom?.531:.251),this.zoom?.128:0)
  if(this.zoom===2){
   // Follow the eyes through the lean and shoulder bob, including while
   // paused, so looking around the helmet never rotates it out of frame.
   const head=rig.skin.joints.Head
   head.updateWorldMatrix(true,false)
   this.origin.worldToLocal(head.getWorldPosition(this.focus??=new T.Vector3()))
   this.origin.position.copy(this.focus).negate().y-=.078
  }
  a.renderer.render(this.scene,this.camera)
  if(!this.paused)this.timer=setTimeout(()=>a.schedule(),20)
 }
 close(){
  if(!this.dialog.open)return
  clearTimeout(this.timer)
  this.dialog.close()
  const a=this.a
  this.slot.prepend(a.canvas)
  a.canvas.setAttribute('aria-label','ドラッグで武器を回転。ダブルクリックでリセット')
  a.rotX=this.saved[0];a.rotY=this.saved[1]
  this.dialog.replaceChildren()
  this.seek=this.counter=null
  a.schedule()
 }
}
