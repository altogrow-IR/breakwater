import {helicopter,animateRotor} from './tern.js'
import {chip} from './objective.js'
import {T,Batch,unlit} from './mesh.js'
import {airVisible,flightTime,maxAirHP,maxPulse} from './drone.js'
import {dist,clamp} from './level.js'
const dark=0x192326,titanium=0x687678,shell=0x363f42
function aircraft(side){
 const b=new Batch,body=new T.Group,light=side?0xff5623:0x16dfff
 b.mat=new T.MeshPhongMaterial({vertexColors:true,shininess:35,specular:0x55757e})
 b.round(shell,0,0,0,.49,.25,.91,.065)
 b.round(titanium,0,.126,.045,.32,.126,.62,.049)
 b.box(dark,0,.193,.06,.26,.016,.47)
 for(let i=0;i<7;i++)b.box(titanium,0,.207,-.13+.06*i,.24,.018,.019)
 for(let i of [-1,1]){
  b.rod(dark,[i*.15,.03,.27],[i*.21,.36,.48],.022)
  b.box(light,i*.246,.045,.04,.019,.068,.39,0,0,0,unlit)
  b.rod(dark,[i*.133,-.04,0],[i*.264,-.241,0],.043)
  b.cyl(dark,i*.261,-.24,0,.029,.442,8,Math.PI/2)
  for(let j of [-1,1]){
   b.rod(shell,[0,-.03,j*.126],[i*.487,.05,j*.456],.055)
   b.cyl(titanium,i*.482,.053,j*.454,.092,.17)
   b.cyl(dark,i*.482,.134,j*.454,.086,.13)
   b.cyl(light,i*.482,.009,j*.454,.096,.038,8,0,0,1,unlit)
  }
 }
 b.ball(dark,0,-.13,-.318,.356,.35,.31)
 b.cyl(titanium,0,-.161,-.448,.092,.08,12,Math.PI/2)
 b.cyl(light,0,-.161,-.489,.067,.072,10,Math.PI/2,0,1,unlit)
 b.finish(body,false)
 b.box(dark,0,0,0,.8,.019,.059)
 b.box(dark,0,0,0,.059,.019,.8)
 b.cyl(titanium,0,0,0,.039,.076)
 const blades=b.finish(null,false)
 const disk=new T.Mesh(new T.CircleGeometry(.395,24),new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,opacity:.16,color:0x839895}))
 disk.rotation.x=-Math.PI/2;blades.add(disk)
 for(let i of [-1,1])for(let j of [-1,1]){
  const rotor=blades.clone()
  rotor.position.set(.482*i,.211,.454*j);body.add(rotor)
 }
 return body
}
export class FlightDeck{
 constructor(view){
  this.view=view
  this.templates=[aircraft(0),aircraft(1)]
  this.heavy=[helicopter(view,0),helicopter(view,1)]
  this.models=new Map
  for(const m of [...this.templates,...this.heavy]){m.visible=false;view.scene.add(m)}
 }
 clear(){
  for(const m of this.models.values())m.removeFromParent()
  this.models.clear()
 }
 draw(g){
  for(let u of g.units){
   const a=u.drone
   let m=this.models.get(u.id)
   if(!a||u===g.me){
    if(m)m.visible=false
    continue
   }
   if(m&&(!!m.userData.parts!==!!a.heavy)){m.removeFromParent();this.models.delete(u.id);m=null}
   if(!m){
    m=(a.heavy?this.heavy:this.templates)[u.team].clone()
    this.view.scene.add(m);this.models.set(u.id,m)
   }
   m.visible=true
   m.position.set(a.x,a.y+.04*Math.sin(g.time*9.3+u.id),a.z)
   const s=Math.sin(a.yaw),c=Math.cos(a.yaw)
   m.rotation.set((a.vz*c-a.vx*s)*.016,-a.yaw,-(a.vx*c+a.vz*s)*.019,'YXZ')
   if(a.heavy)animateRotor(m,g.time,g.night)
   else for(let i=1;i<=4;i++)m.children[i].rotation.y=g.time*(i%2?64:-64)
  }
 }
}
export function sensor(view,a,t,j){
 const cam=view.camera
 cam.position.set(a.x,a.y,a.z)
 const lean=(a.vx*Math.cos(a.yaw)+a.vz*Math.sin(a.yaw))*.003
 cam.rotation.set(a.pitch+Math.sin(54*t)*j,-a.yaw,view.cfg.shake?-lean:0,'YXZ')
 cam.fov=(view.cfg.fov+(a.heavy?12:4))/(1+a.aim*(a.heavy?1.61:1.16))
}
const text='#d5fff5',base='#03191ed6',caution='#ffb64f'
function brackets(h,x,y,w,r,color,thick=2){
 for(const sx of [-1,1])for(const sy of [-1,1]){
  const xx=x+w*sx,yy=y+w*sy
  h.line(xx-r*sx,yy,xx,yy,color,thick)
  h.line(xx,yy,xx,yy-sy*r,color,thick)
 }
}
function heading(h,a,x,y){
 const yaw=(a.yaw*180/Math.PI%360+360)%360
 const base=Math.floor(yaw/5)*5
 for(let j=-5;j<=5;j++){
  const hd=(base+j*5+360)%360
  const dx=x+(base+j*5-yaw)*4.56
  h.line(dx,y+1,dx,y+(hd%15?5:11),text,1.3)
  if(hd%15===0)h.text(['N','E','S','W'][hd/90]||String(hd).padStart(3,'0'),dx,y+21,12,text)
 }
 h.rect(x-1,y-7,2,18,caution)
}
export function spotAircraft(h,g,view,blue,red){
 const p=g.me
 for(const u of g.units){
  const a=u.drone
  if(!a||p===u||dist(a,p)>(a.heavy?80:58)||u.team&&(!airVisible(g,a,p)||dist(a,p)>(a.heavy?70:38)))continue
  const pos=view.project(a)
  if(!pos.front)continue
  const x=pos.x/h.scale,y=pos.y/h.scale,d=Math.hypot(a.x-p.x,a.y-p.y,a.z-p.z),col=u.team?red:blue
  const sz=clamp((a.heavy?1730:420)/d,9,a.heavy?85:49)
  brackets(h,x,y,sz,6,col)
  h.text(a.heavy?'TERN-8':'KITE-4',x,y-sz-9,12,col)
  if(a.heavy){h.rect(x-28,y+sz+6,56,3,base);h.rect(x-28,y+sz+6,56*a.hp/360,3,col)}
 }
}
export function optics(h,g,view,blue,red,dt){
 const p=g.me,a=p.drone,c=h.c,w=h.w,H=h.h,m=w*.5,y=H*.5
 const compact=h.touch||w<790
 if(a.heavy)return gunshipHud(h,g,view,blue,red,compact,dt)
 const screen=Math.min(m-34,H*.485)
 const hudY=clamp(y*.44,122,149)
 const box=Math.min(screen*.74,278)
 h.rect(0,0,w,H,'#0fa6950e')
 c.save()
 for(let j=0;j<H;j+=4)h.rect(0,j,w,.75,'#021c241a')
 for(let u of g.units){
  if(!u.hp||dist(a,u)>58||!airVisible(g,a,u))continue
  if(u.team&&u.taggedUntil<g.time)continue
  let v=view.project(u,u.car?1.45:1)
  if(!v.front)continue
  const x=v.x/h.scale,ty=v.y/h.scale,r=clamp(290*(1+a.aim)/Math.max(6,Math.hypot(a.y-u.y,dist(a,u))),6,36)
  const tone=u.team?red:u===p?caution:blue
  brackets(h,x,ty,r,r*.48,tone,1.5)
  if(u===p)h.text('操縦者',x,ty-r-12,13,caution)
  else if(u.car)h.text('APC',x,ty-r-10,13,tone)
 }
 if(g.core){
  const co=view.project(g.core,1.62)
  if(co.front)chip(h,co.x/h.scale,co.y/h.scale,.9,g.core.side<0?caution:g.core.side?red:blue)
 }
 for(let f of g.flags){
  if(g.rush&&f===g.flags[1])continue
  if(g.relay&&f!==g.flags[g.live])continue
  const coord=view.project(f,1)
  if(coord.front&&coord.y/h.scale>112)h.flag(f,coord.x/h.scale,coord.y/h.scale-12,12)
 }
 const dx=Math.min(w*.282,353)
 if(!compact){
  if(!h.notice||h.notice.end<=g.time){
  h.rect(m-142,hudY-16,284,44,base)
  heading(h,a,m,hudY-3)
  }
  brackets(h,m,y,box,31,'#ccffe774',1.6)
  h.rect(m-dx-55,y-48,98,99,base)
  h.text('ALT   /   高度',m-dx-6,y-29,13,text)
  h.text(a.y.toFixed(1)+' M',m-dx-6,y-1,23,text)
  h.text((a.speed*3.6).toFixed(0)+' KM/H',m-dx-6,y+28,16,text)
  h.rect(m+dx-43,y-48,98,99,base)
  h.text('LINK   /   通信',m+dx+6,y-29,13,text)
  h.text((a.time).toFixed(1)+' S',m+dx+6,y-1,23,a.time<5?caution:text)
  h.rect(m+dx-27,y+21,66,6,'#fff3');h.rect(m+dx-27,y+21,66*a.time/flightTime,6,text)
 }
 h.circle(m,y,29,'#05262796',3)
 h.circle(m,y,29,text,1.15)
 for(let i=0;i<4;i++){
  const s=i%2?1:-1,l=i<2?1:0
  h.line(m+s*21*l,y+s*21*(1-l),m+s*48*l,y+s*48*(1-l),text,1.4)
 }
 h.circle(m,y,2.1,h.dot||caution)
 if(a.fire)h.circle(m,y,19,caution,2.8,-1.57,-1.57+6.28*(1-a.fire/1.28))
 if(h.mark>0){brackets(h,m,y,11,5,h.markColor);h.mark-=dt}
 if(h.jam>0){
  h.jam-=dt
  c.globalAlpha=clamp(h.jam*3)
  for(let i=0;i<25;i++)h.rect(0,(i*13.51+g.time*360)%H,w,1+i%4,'#e9cba740')
  h.circle(m,y,88,red,6,-2.46,-.74)
  c.globalAlpha=1
 }
 const t=compact?y+82:H-138
 h.rect(m-147,t-19,294,38,base)
 h.text('KITE-4',m-109,t,17,text)
 h.text('HP '+Math.round(a.hp),m-44,t,15,a.hp<maxAirHP*.5?caution:text)
 h.text('パルス',m+32,t,14,text)
 for(let i=0;i<maxPulse;i++)h.rect(m+68+i*23,t-6,19,12,i<a.ammo?caution:'#fff4')
 if(compact){
  h.rect(m-106,t+19,212,26,base)
  h.text('高度 '+Math.round(a.y)+'m    残り '+Math.ceil(a.time)+'秒',m,t+31,15,a.time<5?caution:text)
 }else{
  h.text(h.pad?'L   移動    A / B   上昇・下降    RT  パルス    VIEW + Y   帰還':'WASD   移動      SPACE / C   上昇・下降      左クリック   パルス      T   帰還',m,H-39,15,text)
 }
 c.restore()
}

function gunshipHud(h,g,view,blue,red,compact,dt){
 const a=g.me.drone,w=h.w,H=h.h,x=w*.5,y=H*.5
 const col='#b4ffe0',shade='#07191ede'
 for(const u of g.units){
  if(!u.hp||dist(a,u)>65||!airVisible(g,a,u))continue
  if(u.team&&u.taggedUntil<g.time)continue
  const pos=view.project(u,u.car?1.42:1.13)
  if(!pos.front)continue
  const xx=pos.x/h.scale,yy=pos.y/h.scale
  const size=clamp((u.car?563:267)*(1+a.aim*1.49)/Math.max(10,Math.hypot(a.y-u.y,dist(a,u))),7,46)
  const tone=u===g.me?caution:u.team?red:blue
  if(!u.team&&!u.car)h.circle(xx,yy-size,3.8,tone)
  else brackets(h,xx,yy,size,size*.53,tone,1.61)
  if(u===g.me||u.car)h.text(u.car?'APC':'操縦者',xx,yy-size-13,13,tone)
 }
 for(const f of g.flags){
  if(g.relay&&f!==g.flags[g.live]||g.rush&&f===g.flags[1])continue
  const pos=view.project(f,2)
  if(pos.front&&pos.y/h.scale>109&&pos.y/h.scale<H*.73)h.flag(f,pos.x/h.scale,pos.y/h.scale-13,12)
 }
 if(g.core){
  const pos=view.project(g.core,1.56)
  if(pos.front)chip(h,pos.x/h.scale,pos.y/h.scale,.94,g.core.side<0?caution:g.core.side?red:blue)
 }
 if(!compact&&(!h.notice||h.notice.end<=g.time))heading(h,a,x,123)
 const span=Math.min(w*.225,304)
 if(!compact){
  for(const s of [-1,1]){
   const p=x+s*span
   const val=s<0?a.speed*3.6:a.y
   for(let i=-10;i<=10;i++){
    const n=Math.floor(val)+i
    if(n<0)continue
    const ty=y+(val-n)*10
    const big=n%5===0
    h.line(p,ty,p+(big?17:7)*s,ty,col,1.3)
    if(big)h.text(n,p+33*s,ty,13,col)
   }
   h.rect(p-41,y-19,82,37,shade);h.text(val.toFixed(1),p,y,22,col)
   h.text(s<0?'KM/H':'ALT   M',p,y-126,14,col)
   h.line(p-54*s,y-4,p-45*s,y,col,1.48);h.line(p-54*s,y+4,p-45*s,y,col,1.48)
  }
  for(const i of [-2,-1,0,1,2]){
   const v=Math.floor(-a.pitch*18/Math.PI)+i
   const py=y+(v+a.pitch*18/Math.PI)*56
   h.text(v*10+'°',x-131,py,11,'#cdfee4cf')
   for(const s of [-1,1])h.line(x+61*s,py,x+111*s,py,'#a5eac980',1.2)
  }
 }
 const focus=compact?28:37
 h.circle(x,y,focus,'#07161976',3)
 h.circle(x,y,focus,col,1.2)
 h.circle(x,y,focus-6,a.jam?red:caution,3,-1.57,-1.57+6.283*a.heat)
 for(const s of [-1,1]){
  h.line(x+s*14,y,x+s*(focus+12),y,col,1.52)
  h.line(x,y+s*14,x,y+s*(focus+12),col,1.52)
 }
 h.circle(x,y,2.6,h.dot||caution)
 if(h.mark>0){brackets(h,x,y,11,6,h.markColor);h.mark-=dt}
 if(h.jam>0){h.circle(x,y,focus+17,red,4,-2.48,-.69);h.jam=Math.max(0,h.jam-dt)}
 if(!a.ammo||a.jam||a.blocked){
  const m=!a.ammo?'残弾なし':a.jam?'冷却中    '+a.jam.toFixed(1)+' s':'飛行限界'
  h.rect(x-72,y+48,144,26,shade);h.text(m,x,y+62,15,caution)
 }
 const b=compact?y+102:H-149
 h.rect(x-185,b-22,370,49,shade)
 h.rect(x-185,b-22,3,49,col)
 h.text('TERN-8',x-167,b-5,22,col,'left','Barlow')
 h.text('HP  '+Math.ceil(a.hp),x-167,b+13,14,a.hp<105?red:col,'left')
 h.text('機関砲',x-50,b-3,14,col)
 h.text(a.ammo,x+2,b-5,27,a.ammo<9?caution:col,'center','Barlow')
 for(let i=0;i<12;i++)h.rect(x-81+i*8.9,b+9,7,5,i*3<a.ammo?col:'#cedacf4a')
 h.text('燃料  '+a.time.toFixed(1)+' s',x+112,b-5,17,a.time<5?caution:col)
 h.rect(x+64,b+9,96,4,'#ffffff38');h.rect(x+64,b+9,96*a.time/26,4,a.time<5?caution:col)
 if(compact){
  h.rect(x-85,b+27,170,24,shade);h.text(a.y.toFixed(1)+' m    '+(a.speed*3.6).toFixed(0)+' km/h',x,b+39,14,col)
 }else h.text(h.pad?'L   飛行    A / B   上昇・下降    RT  機関砲    VIEW + Y   帰還':'WASD   飛行     SPACE / C   上昇・下降     左クリック   機関砲     H   帰還',x,H-42,15,col)
}
