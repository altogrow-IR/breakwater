import {T,Batch,unlit} from './mesh.js'
import {terminal,deliveryRadius,shieldPower} from './core.js'
import {dist,clamp} from './level.js'
const amber=0xfcb440,ink=0x152123,steel=0x4e686f,rim=0xffd893
const gold='#ffc161',base='#081721dd',white='#f1f7f4'
export class Uplink{
 constructor(view,g){
  const b=new Batch,scene=view.scene
  this.terminals=[]
  for(let i of [0,2]){
   const {x,z}=g.flags[i]
   const lamp=new T.MeshBasicMaterial({vertexColors:true})
   const disk=new T.Mesh(new T.RingGeometry(deliveryRadius-.15,deliveryRadius,68),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,opacity:.85,depthWrite:false}))
   this.terminals.push({i,lamp,disk})
   disk.rotation.x=-Math.PI/2
   disk.position.set(x,.06,z);scene.add(disk)
   b.cyl(ink,x,.41,z,.47,.79,10)
   b.cyl(0xffffff,x,.78,z,.491,.115,10,0,0,1,lamp)
   b.cyl(steel,x,.89,z,.47,.058,10)
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5
    b.box(0xffffff,x+Math.sin(a)*.455,.48,z+Math.cos(a)*.455,.064,.33,.04,0,a,0,lamp)
    b.box(0xffffff,x+Math.sin(a)*4.97,.052,z+Math.cos(a)*4.97,.22,.027,.5,0,a,0,lamp)
   }
  }
  b.finish(scene,false)
  this.assign(g)
  const d=new Batch
  d.round(ink,0,0,0,.62,.34,.66,.054)
  for(let i of [-1,1]){
   d.box(steel,.24*i,0,0,.071,.37,.68)
   d.box(amber,0,.154,0,.64,.044,.65,0,0,0,unlit)
   d.box(amber,0,0,i*.338,.37,.13,.026,0,0,0,unlit)
   d.box(steel,0,-.04,i*.359,.15,.11,.053)
   d.box(amber,i*.303,-.032,0,.034,.14,.44,0,0,0,unlit)
  }
  d.cyl(rim,0,.207,0,.171,.042,6,0,0,1,unlit)
  d.cyl(ink,0,.231,0,.093,.032,6)
  this.device=d.finish(scene,false)
  this.spot=view.sprite(scene,amber,.96,true)
  this.spot.material.opacity=.4
  this.field=new T.Mesh(new T.RingGeometry(.86,.902,38),new T.MeshBasicMaterial({color:amber,side:T.DoubleSide,transparent:true,opacity:.74,depthWrite:false}))
  this.field.rotation.x=-Math.PI/2;scene.add(this.field)
 }
 assign(g){
  for(const {i,lamp,disk} of this.terminals){
   lamp.color.set(g.flags[i].owner?0xee5c36:0x56ccef)
   disk.material.color.copy(lamp.color)
  }
 }
 draw(g){
  const c=g.core,t=g.time,p=g.units[c.player]
  this.field.visible=!p;this.field.position.set(c.x,.071,c.z)
  this.field.scale.setScalar(1+Math.sin(t*3.28)*.12)
  this.device.visible=this.spot.visible=t>=c.ready&&g.me!==p
  if(!this.device.visible)return
  const m=this.device
  if(p){
   m.scale.setScalar(.68);m.rotation.set(-.16,-p.yaw,0,'YXZ')
   m.position.set(p.x-Math.sin(p.yaw)*.34,p.y+p.eye*.77,p.z+Math.cos(p.yaw)*.34)
  }else{
   m.scale.setScalar(1);m.rotation.set(0,t*.84,0)
   m.position.set(c.x,.53+Math.sin(t*3.3)*.061,c.z)
  }
  this.spot.position.copy(m.position)
 }
}
export function chip(h,x,y,scale=1,color=gold){
 const c=h.c
 c.save();c.translate(x,y);c.scale(scale,scale)
 c.beginPath()
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3
  c.lineTo(Math.sin(a)*18,Math.cos(a)*18)
 }
 c.closePath();c.fillStyle=base;c.fill();c.strokeStyle=color;c.lineWidth=2;c.stroke()
 h.rect(-5,-6,10,12,color)
 h.rect(-2.9,-4.1,5.8,8.2,base)
 for(let j=-1;j<=1;j++)h.rect(-7.6,j*4-.78,15.2,1.56,color)
 c.restore()
}
function guide(h,g,view,target,height,label,color,core){
 const p=g.me,w=h.w,H=h.h
 const v=view.project(target,height)
 const rawX=v.x/h.scale,rawY=v.y/h.scale
 let x=clamp(rawX,33,w-33),y=clamp(rawY,175,H-160)
 const side=!v.front||rawX<w*.035||rawX>w*.965
 if(!v.front){
  const left=(target.x-p.x)*Math.cos(p.yaw)+(target.z-p.z)*Math.sin(p.yaw)<0
  x=left?33:w-33;y=H*.47
 }
 const close=Math.abs(x-w*.5)<86&&Math.abs(y-H*.5)<75
 if(close)y=H/2-89
 const size=side?.81:1
 h.c.globalAlpha=p.aim>.56?.48:.97
 if(core)chip(h,x,y,size,color)
 else h.flag(target,x,y,16*size)
 if(side)h.text(x<w/2?'‹':'›',x+(x<w/2?-24:24),y,22,color)
 const lx=clamp(x,64,w-64)
 h.text(label+'  '+Math.round(dist(target,p))+'m',lx,y+29,13,color)
 h.c.globalAlpha=1
}
export function coreFocus(h,g,view,blue,red){
 const p=g.me,c=g.core,owner=g.units[c.player],end=terminal(g,p),y=h.h/2,m=h.w/2
 if(owner!==p){
  const active=g.time>=c.ready
  const label=!owner?active?'コア':'再配置':owner.team?'迎撃':'護衛'
  const color=!owner?gold:owner.team?red:blue
  guide(h,g,view,c,owner?2.74:1.5,label,color,true)
 }
 if(!owner||owner.team===0)guide(h,g,view,end,4.6,'送信先',red,false)
 if(owner?.team===1)guide(h,g,view,terminal(g,owner),4.6,'防衛',blue,false)
 if(owner===p){
  h.rect(m-120,y+88,240,34,base)
  h.text(c.upload>0?'送信中   '+Math.ceil(c.upload*100)+' %':'コア運搬中   /   '+end.id+' へ移動',m,y+105,16,gold)
  if(c.upload>0)h.rect(m-120,y+120,c.upload*240,4,gold)
  else{
   h.rect(m-120,y+120,240,4,base)
   h.rect(m-120,y+120,c.shield/shieldPower*240,4,blue)
   h.text('シールド  '+Math.ceil(c.shield),m,y+137,13,blue)
  }
 }
}
export function coreStrip(h,g,blue,red){
 const c=g.core,p=g.me,end=terminal(g,p),owner=g.units[c.player],wait=c.ready-g.time
 const x=h.w/2+(h.touch&&h.w<700?30:0),y=79
 const col=!owner?gold:owner.team?red:blue
 let state=wait>0?'開始まで '+Math.ceil(wait)+' 秒':c.reset>0?'回収  '+Math.max(0,Math.ceil(c.reset-g.time))+' 秒':'コアを奪取'
 if(owner)state=owner===p?'敵陣へ運べ':owner.team?'敵を迎撃':'味方を護衛'
 h.rect(x-133,y-20,266,43,base)
 chip(h,x-109,y,.77,col)
 h.text(state,x-43,y,15,col)
 h.text('送信先',x+30,y,13)
 h.flag(end,x+67,y,14)
 h.text(g.limit+'点先取',x+105,y,12,white)
 if(c.upload>0)h.rect(x-133,y+21,266*c.upload,3,col)
}
