import {rng} from './level.js'
import {chip} from './fracture.js'
import {charcoal,zinc,iron} from './utilities.js'
import {half} from './fixtures.js'

const tar=0x262829,pitch=0x101419
function drain(b){
 b.box(tar,0,.007,0,.54,.015,1.08)
 b.box(pitch,0,.016,0,.494,.007,1.02)
 for(const side of [-1,1]){
  b.box(iron,side*.267,.018,0,.041,.027,1.095)
  b.box(iron,0,.018,side*.531,.508,.027,.041)
  for(let j=-1;j<=1;j++)b.rod(zinc,[side*.266,.032,j*.468],[side*.266,.036,j*.468],.014,6,true)
 }
 b.box(iron,0,.022,0,.031,.032,1.051)
 for(let j=-7;j<=7;j++)b.box(0x575a56,0,.023,j*.066,.504,.026,.031)
}
function cover(b){
 b.rod(pitch,[0,.002,0],[0,.014,0],.425,24,true)
 b.rod(0x4b4b44,[0,.014,0],[0,.024,0],.393,24,true)
 b.hoop(charcoal,0,.025,0,.371,.017,24,half)
 b.hoop(iron,0,.025,0,.11,.013,18,half)
 for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
  const x=i*.061,z=(j+(i%2)*.5)*.061
  const r=x*x+z*z
  if(r<.016||r>.107)continue
  b.box(0x66675e,x,.028,z,.053,.009,.012,0,j%2?.695:-.695)
 }
 for(let i of [-1,1])b.box(pitch,i*.173,.031,0,.075,.012,.042)
}
function minerals(b,seed,street){
 const rand=rng(35712+seed*1325+(street?864:1)),shape=[chip(rand,4),chip(rand,5),chip(rand,6)]
 const colors=[0x6c6454,0x7f7d72,0x363738,0x514942,0x938467,0x767570]
 for(let j=0;j<17;j++){
  const x=(rand()-.5)*2.8,z=(rand()-.54)*.57*(.35+rand())
  const width=.032+rand()**2*.147
  b.add(shape[j%3],colors[Math.floor(rand()*6)],x,.009,z,width,width*(.26+rand()*.48),width*(.61+rand()*.61),.25*rand(),rand()*6,.1)
 }
 if(street){
  for(let j=0;j<3;j++){
   const x=(rand()-.5)*1.84,z=(rand()-.5)*.33
   b.box(0xb8ad90,x,.019,z,.158,.009,.236,0,x*.56)
   b.box(0x6e7879,x,.024,z,.123,.004,.032,0,x*.56)
  }
 }else{
  for(let i=0;i<3;i++){
   const x=(rand()-.5)*2.41,z=(rand()-.5)*.66
   b.box(i===0?0x69452e:0x946947,x,.029,z,.21+rand()*.678,.042,.038+rand()*.07,.09,(rand()-.5)*1.51,(rand()-.5)*.173)
  }
 }
}

// Mix localized piles into the bases of fixed structures. Shared draw
// templates keep their geometry independent of the number of repetitions.
export function pavement(site,level,lite){
 if(level.snow||lite)return
 const rand=rng(4561)
 for(let o of level.objects){
  if(o.y||!['cargo','tank','wall','tower','pier','barrier','column','shed'].includes(o.kind))continue
  const alongX=o.w>=o.d
  for(let side of [-1,1]){
   if(rand()<.24)continue
   const offset=(rand()-.5)*Math.max(0,Math.max(o.w,o.d)-1.8)
   const x=o.x+(alongX?offset:side*(o.w/2+.291))
   const z=o.z+(!alongX?offset:side*(o.d/2+.291))
   const spin=(alongX?0:half)+(side>0?Math.PI:0)
   const pattern=Math.floor(rand()*4)
   const scale=.62+rand()*.719
   site.place('aggregate'+pattern,b=>minerals(b,pattern,level.night),x,.002,z,spin,15,null,scale,scale,scale)
  }
 }
 for(const s of [-1,1]){
  if(level.coast){
   for(let z=-63;z<=63;z+=10)site.place('gutter',drain,s*11.178,0,z,0,24)
   for(const z of [-35,8,42])site.place('inspection',cover,s*16.1,0,z*s,.13*z,19)
  }else{
   const edge=level.night?10.138:9.485
   for(let z=-55;z<=59;z+=13)site.place('gutter',drain,s*edge,0,z*s,0,25)
   for(const z of [-49,-29,6,28,43])site.place('inspection',cover,s*(level.night?4.7:1.42),0,z*s,.11*z,22)
  }
 }
}

export function wear(ctx,width,length,seed){
 const r=rng(seed)
 const extent=width*length
 ctx.save()
 ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([])
 for(let n=0;n<extent*.0076;n++){
  const x0=(r()-.5)*width,z0=(r()-.5)*length
  let x=x0,z=z0,a=r()*6.28
  let m=4+Math.floor(r()*17)
  ctx.beginPath();ctx.moveTo(x,z)
  for(let j=0;j<m;j++){
   a+=(r()-.5)*1.29
   x+=Math.cos(a)*(.21+.44*r());z+=Math.sin(a)*(.17+.49*r())
   ctx.lineTo(x,z)
   if(r()<.28){
    const angle=a+(r()>.5?.92:-.92)
    ctx.lineTo(x+.37*Math.cos(angle),z+.36*Math.sin(angle))
    ctx.lineTo(x+.59*Math.cos(angle+.31),z+.62*Math.sin(angle+.31));ctx.moveTo(x,z)
   }
  }
  ctx.lineWidth=.132;ctx.strokeStyle='#17181020';ctx.stroke()
  ctx.lineWidth=.041+r()*.018;ctx.strokeStyle='#060c1273';ctx.stroke()
 }
 for(let n=0;n<extent*.0039;n++){
  let x=(r()-.5)*width,z=(r()-.5)*length
  ctx.save();ctx.translate(x,z);ctx.rotate((r()-.5)*.18)
  for(let t=0;t<2;t++){
   const circle=ctx.createRadialGradient(0,0,0,0,0,2.36)
   circle.addColorStop(0,'#1415217a');circle.addColorStop(.53,'#090f132c');circle.addColorStop(1,'#100b0300')
   ctx.fillStyle=circle;ctx.fillRect(-2.4,-2.4,4.8,4.8)
   ctx.scale(.74,1.6);ctx.translate(r()-.5,r()-.5)
  }
  ctx.restore()
 }
 ctx.restore()
}

export function handling(c){
 const r=rng(5037)
 c.save()
 c.setLineDash([])
 for(let route of [-43,-29,-8,5,28,40]){
  for(let i=0;i<5;i++){
   const base=route+r()*3-1.5,z=r()*122-66,d=r()*25+5
   const bend=r()*8-4
   for(const s of [-1,1])for(let line=0;line<3;line++){
    const x=base+s*1.112+.073*line
    c.beginPath();c.moveTo(x,z)
    c.bezierCurveTo(x+.22,z+.38*d,x-bend*.35,z+.54*d,x+bend,z+d)
    c.strokeStyle=['#0c131643','#1018262b','#17111442'][line];c.lineWidth=.063;c.stroke()
   }
  }
 }
 c.restore()
}
