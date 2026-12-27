import {Inspection} from './inspection.js'
import {alternate,descriptions,sidearms} from './secondary.js'
import {T} from './mesh.js'
import {viewgun} from './models.js'
import {attachment,mods,readout,spec} from './attachments.js'
import {clamp,guns} from './level.js'
import {finishMaterial} from './material.js'
import {kits} from './sim.js'

function light(col,power,x,y,z){
 const o=new T.DirectionalLight(col,power)
 o.position.set(x,y,z)
 return o
}
function disposeModel(model){
 const set=new Set()
 model.traverse(o=>{
  if(o.geometry)set.add(o.geometry)
  if(o.material){set.add(o.material);if(o.material.map)set.add(o.material.map)}
 })
 for(let o of set)o.dispose()
}
export class Arsenal{
 constructor(){
  this.inspection=new Inspection(this)
  this.canvas=document.createElement('canvas')
  this.canvas.id='inspect';this.canvas.setAttribute('aria-label','ドラッグで武器を回転。ダブルクリックでリセット')
  this.rotY=1.24;this.rotX=.113
  this.canvas.onpointerdown=e=>{
   this.start={x:e.clientX,y:e.clientY,a:this.rotY,b:this.rotX}
   this.canvas.setPointerCapture(e.pointerId)
  }
  this.canvas.onpointermove=e=>{
   if(this.start){
    this.rotY=this.start.a+(e.clientX-this.start.x)*.016
    this.rotX=clamp(this.start.b+(e.clientY-this.start.y)*.011,-1.5,1.5)
    this.schedule()
   }
  }
  this.canvas.onpointerup=this.canvas.onpointercancel=this.canvas.onlostpointercapture=()=>{this.start=null}
  this.canvas.ondblclick=()=>this.reset()
  this.canvas.addEventListener('webglcontextrestored',()=>this.schedule())
  if(window.ResizeObserver){
   this.observer=new ResizeObserver(()=>this.schedule())
   this.observer.observe(this.canvas)
  }else window.addEventListener('resize',()=>this.schedule())
 }
 reset(){this.rotY=this.inspection.dialog.open?2.54:1.24;this.rotX=this.inspection.dialog.open?.061:.113;this.schedule()}
 init(){
  this.renderer=new T.WebGLRenderer({canvas:this.canvas,antialias:true,alpha:true,powerPreference:'high-performance'})
  this.renderer.setPixelRatio(Math.min(1.65,devicePixelRatio))
  this.scene=new T.Scene
  this.camera=new T.OrthographicCamera(-1,1,.5,-.5,.1,14)
  this.camera.position.set(0,0,3)
  this.root=new T.Group
  this.scene.add(this.root)
  this.scene.add(new T.HemisphereLight(0xe5f6ff,0xd1b398,1.36),
   light(0xf5e5ce,3.68,2,5,2.6),light(0xa3e2ff,4.3,-4,1.2,-2),light(0xff8d3c,4.1,3,2,-3),light(0xa7b4c6,1.66,-2,-.8,1))
  this.maps={}
  for(let [k,n] of [['steel','green_metal_rust.jpg'],['rough','rough_concrete.jpg']]){
   const m=this.maps[k]=new T.TextureLoader().load(window.assets?.[n]||n,()=>this.schedule())
   m.colorSpace=T.SRGBColorSpace;m.wrapS=m.wrapT=T.RepeatWrapping
  }
 }
 schedule(){
  if(this.job)return
  this.job=requestAnimationFrame(()=>{
   this.job=null
   const w=this.canvas.clientWidth,h=this.canvas.clientHeight
   if(!this.model||!w||!h)return
   const span=Math.max(this.model.center>.2?.82:this.model.muzzle>-.55?.51:.66,this.length*h/w)
   if(w!==this.width||h!==this.height){
    this.renderer.setSize(w,h,false);this.width=w;this.height=h
   }
   clearTimeout(this.inspection.timer)
   if(this.inspection.dialog.open)return this.inspection.draw(w,h)
   Object.assign(this.camera,{left:-span*w/h*.5,right:span*w/h*.5,top:span*.5,bottom:-span*.5})
   this.camera.updateProjectionMatrix()
   this.root.rotation.set(this.rotX,this.rotY,-.052,'XYZ')
   this.renderer.render(this.scene,this.camera)
  })
 }
 set(gun,mod){
  if(!this.renderer)this.init()
  const key=gun*4+mod
  if(this.key===key){this.schedule();return}
  this.key=key
  if(this.model){this.root.remove(this.model);disposeModel(this.model)}
  this.model=viewgun(gun,mod,true)
  this.model.traverse(o=>{if(o.material?.isMeshPhongMaterial)finishMaterial(o.material,'gun',this.maps)})
  this.model.position.z=gun===3?.321:-(this.model.muzzle+.042)*.5
  this.model.position.y=gun===6?-.049:gun===3?.031:0
  this.length=Math.max(1.14,(-this.model.muzzle+.042)*1.16)
  this.root.add(this.model)
  this.schedule()
 }
}
const shapes=['M1 14H7V10H43V6H57L60 10H92V13H110V12H116V17H90V19H67L69 31H59L55 20H45L42 30H34L37 19H24L10 26H1Z','M3 12H36V9H48V5H57V9H83V12H96V18H69V20H56L53 33H46V20H39L30 29H23L26 19H6V24H3Z','M0 12H38V9H45V7H35V3H62V7H56V10H82V12H104V10H119V16H104V15H82V18H65V28H55L54 18H41L36 28H28L30 19H17L3 25H0Z']
shapes[3]='M26 8H37V5H43V8H90V4H94V8H102V18H69L63 24H54L53 21H48L44 34H29L35 18H26Z'
shapes[5]='M1 15H24L34 11H42V7H49V11H107V8H109V12H118V15H101V19H90V23H65V19H49L45 30H35L38 20H23L3 27H1Z'
shapes[6]='M3 8H31V6H38V3H62V8H106V6H117V23H106V21H80L78 30H72L71 21H49V25H44L43 32H33L35 22H3Z'
export function loadout(root,heading,back,cfg,preview,side=false){
 const mod=side?0:attachment(cfg),kit=kits[cfg.weapon],id=side?alternate(cfg.sidearm):cfg.weapon
 const gun=spec(id,mod)
 const offset=root.scrollTop
 const bar='<div class="tabs choose-arm"><button data-armory="main" aria-pressed="'+!side+'">主武器 ・ 兵科</button><button data-armory="side" aria-pressed="'+side+'">副武器</button></div>'
 const selection=(side?sidearms:[0,1,2]).map((n,i)=>{
  const a=spec(n,side?0:attachment(cfg,i)),selected=n===id
  const attribute=side?'data-sidearm':'data-gun'
  return '<button class="choice '+(selected?'selected':'')+'" '+attribute+'="'+i+'"><svg viewBox="0 0 120 36"><path d="'+shapes[n]+'"/></svg><span><b>'+a.name+(side?'':'　<small>'+kits[i].name+'</small>')+'</b><small>'+a.jp+'　/　'+a.mag+' 発　'+a.zoom+'×</small></span><span>'+(selected?'装備中':'')+'</span></button>'
 }).join('')
 const mount=side?'<div class="side-notes"><p>'+descriptions[cfg.sidearm]+'</p><small>射撃訓練　/　'+(id===3?'4':id)+'</small></div>':
 '<div class="tabs mounts">'+mods.map((m,i)=>'<button data-mod="'+i+'" aria-pressed="'+(mod===i)+'">'+m.name+'</button>').join('')+'</div><p class="effect">'+mods[mod].desc+'</p>'
 root.innerHTML='<div class="arsenal-select">'+heading+bar+selection+
 '<p class="skill">'+kit.ability+'　/　'+kit.detail+'</p><p>'+guns[cfg.weapon].name+'　+　'+guns[alternate(cfg.sidearm)].name+'　/　手榴弾 × 2　/　煙幕 × 1</p>'+back+'</div>'+
 '<div class="arsenal-detail"><div class="display"><div class="gunmark"><b>'+gun.name+'</b><small>'+gun.jp+'</small></div><span class="drag">↔　ドラッグで回転</span><small class="code">0'+(side?cfg.sidearm+4:cfg.weapon+1)+'　/　'+(side?'SECONDARY':mods[mod].code)+'</small></div>'+
 readout(cfg,id)+mount+'</div>'
 root.scrollTop=offset
 const display=root.querySelector('.display')
 try{
  display.prepend(preview.canvas)
  preview.set(id,mod)
  const inspect=document.createElement('button')
  inspect.className='inspect-actor';inspect.textContent='兵士を表示　↗'
  inspect.onclick=()=>preview.inspection.show(cfg,id,kit.name)
  display.append(inspect)
 }catch{
  display.classList.add('fallback')
  display.querySelector('.drag').remove()
  display.innerHTML+='<svg viewBox="0 0 120 36"><path d="'+shapes[id]+'"/></svg>'
 }
}
