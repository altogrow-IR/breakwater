import {T,Batch,paint,plain,unlit} from './mesh.js'
import {small,flagPosts} from './port.js'
import {wetStreet} from './reflection.js'
import {rng} from './level.js'
import {finishMaterial} from './material.js'
const ink=0x11171d,steel=0x41484e,blue=0x89ecff,light=0xc7d7d7,orange=0xff7b50
const half=Math.PI/2
function officeColor(rand,i){
 return [0x243842,0x293945,0x4c5a60,0x36464e,0x27373e][(i+Math.floor(rand()*2))%5]
}
// Procedural window walls. Coherent floor-by-floor room lighting keeps
// distant towers legible without creating one draw call per pane.
function windows(rand,index){
 const map=paint(512,1024,c=>{
  c.fillStyle=['#0b1621','#1c2c38','#1a2931','#161d26'][index]
  c.fillRect(0,0,512,1024)
  const cols=7+index
  for(let j=0;j<16;j++){
   let y=j*64,density=rand()*.32
   if(rand()<.06)density=.97
   for(let i=0;i<cols;i++){
    const w=512/cols,x=i*w
    const lit=rand()<density,bright=rand()<.07
    c.fillStyle=lit?rand()>.8?'#c09970':bright?'#dbfcff':['#63787a','#698c96','#9fa89a','#526269'][Math.floor(rand()*4)]:rand()>.56?'#122331':'#101b24'
    c.fillRect(x+3,y+5,w-6,41)
    if(lit){
     c.fillStyle='#f0fdff42';c.fillRect(x+5,y+6,w-10,5)
     c.fillStyle='#0a121688'
     for(let k=0;k<4;k++){
      const h=rand()*18
      c.fillRect(x+5+rand()*(w-20),y+46-h,rand()*10+2,h)
     }
     if(rand()<.5){c.fillStyle='#22323a4e';c.fillRect(x,y,w,rand()*30)}
    }
    c.fillStyle='#07131b98';c.fillRect(x+6,y+23,w-10,1.5)
    c.fillStyle='#00071183';c.fillRect(x-1,y,3,64)
   }
   c.fillStyle='#00040c83';c.fillRect(0,y+49,512,8)
  }
 })
 return new T.MeshBasicMaterial({map})
}
function billboards(){
 const faces=[
  ['星川駅','HOSHIKAWA STATION','#0c617c','#f0feff'],['24','NIGHT STORE','#d44a26','#ffffec'],['東亜銀行','TOA BANK','#103858','#91e6ff'],
  ['キネマ','CITY CINEMA','#bc4849','#fff4cf'],['急行','EXPRESS','#cac9c1','#183348'],['西口','WEST EXIT','#166760','#dcfff3'],
  ['ネオン','N E O N','#591532','#ffa7d6'],['東口','EAST EXIT','#175a76','#e5faff'],['中央通り','CHUO AVENUE','#113c67','#e0e8ee'],
  ['ラーメン','OPEN LATE','#892d28','#ffe1c6'],['ひかり','ELECTRIC','#20373b','#81f3ff'],['駐車場','PARKING','#1b445e','#ebefd3']
 ]
 const map=paint(2048,1024,c=>{
  for(let i=0;i<faces.length;i++){
   const [text,sub,bg,fg]=faces[i],x=i%3*682,y=Math.floor(i/3)*256
   c.fillStyle=bg;c.fillRect(x,y,682,256)
   c.strokeStyle=fg;c.lineWidth=3;c.strokeRect(x+10,y+10,662,236)
   c.textAlign='center';c.textBaseline='middle'
   c.fillStyle=fg;c.shadowColor=fg;c.shadowBlur=9
   c.font='bold 125px "Noto Sans CJK JP", sans-serif';c.fillText(text,x+341,y+90,634)
   c.shadowBlur=0;c.font='bold 43px "Raj", sans-serif';c.fillText(sub,x+341,y+195,620)
   c.fillStyle='#00000025'
   for(let j=0;j<255;j+=5)c.fillRect(x,y+j,682,1)
  }
 })
 const material=new T.MeshBasicMaterial({map,side:T.DoubleSide})
 return (b,i,x,y,z,w,h,ry=0)=>{
  const q=b.add(new T.PlaneGeometry(),0xffffff,x,y,z,w,h,1,0,ry,0,material)
  const u=q.attributes.uv
  for(let k=0;k<u.count;k++)u.setXY(k,(i%3+.006+u.getX(k)*.988)/3,1-(Math.floor(i/3)+.01+(1-u.getY(k))*.98)/4)
 }
}
function skyline(b,rand,facade,sign,lite){
 for(let i=0;i<(lite?48:83);i++){
  const a=i*2.405,r=92+rand()*88,x=Math.round(Math.cos(a)*r),z=Math.round(Math.sin(a)*r)
  const w=10+rand()*25,h=25+rand()**1.7*105,d=11+rand()*16
  if(Math.abs(z)<15)continue
  b.box(0x3b4c57,x,h/2,z,w,h,d,0,0,0,facade[i%4])
  b.box(ink,x,h+.6,z,w+.7,1.6,d+.7)
  b.box(steel,x,h+1.5,z,w*.58,3,d*.62)
  if(i%3===0){
   b.cyl(steel,x,h+7,z,.21,12,5);b.box(0xfe4132,x,h+13,z,.58,.68,.58,0,0,0,unlit)
   for(let s of [-1,1])b.box(i%2?0xec4041:0x7abfea,x+s*w*.48,h*.81,z+Math.sign(-z)*(d*.5+.1),.21,h*.39,.22,0,0,0,unlit)
  }
 }
 for(let s of [-1,1]){
  for(let i=-2;i<=2;i++){
   const x=i*29,z=s*72,h=28+rand()*43
   b.box(0xffffff,x,h/2,z,27,h,11,0,0,0,facade[(i+2)%4])
   if(i!==0)sign(b,6+i,x,11,z-5.55*s,15,5,s>0?Math.PI:0)
  }
 }
}
export function traffic(o,lite){
 const b=new Batch,van=o.kind==='van',w=van?2.1:1.97,d=van?5.16:4.76
 const c=van?0x939ba5:[0x495764,0x565759,0x465965,0xaf6624][o.id%4]
 b.mat=new T.MeshPhongMaterial({vertexColors:true,shininess:38,specular:0x455b65})
 b.round(c,0,.673,0,w,.764,d,.127)
 b.box(ink,0,.36,0,w+.016,.105,d+.045)
 if(van){
  b.round(c,0,1.59,.54,w,1.86,3.99,.16)
  b.round(0x20333e,0,1.48,-1.56,w*.942,1.17,1.68,.09)
  b.box(c,0,2.12,-1.43,w,.16,1.62)
  b.box(c,0,1.11,-2.31,w*.97,.31,.51)
 }else{
  b.round(0x20333e,0,1.17,.113,w*.87,.61,d*.54,.12)
  b.round(c,0,1.49,.16,w*.85,.083,d*.49,.045)
  b.box(0x263b45,0,1.206,-1.16,w*.854,.08,.83,.68)
  b.box(0x263b45,0,1.206,1.37,w*.854,.08,.81,-.68)
 }
 for(let s of [-1,1]){
  b.box(ink,s*w*.413,1.17,.16,.12,.61,.096)
  b.box(0x0e1f28,s*w*.51,1.049,-1.05,.21,.124,.17)
  b.box(o.id%3?0xfff5cf:0x766f5b,s*.67,.77,-d/2,.46,.168,.047,0,0,0,unlit)
  b.box(0xdf3921,s*.74,.81,d/2,.39,.219,.045,0,0,0,unlit)
  b.box(steel,0,.51,d*s/2,.44,.15,.07)
  if(van){
   b.box(0x1f414e,s*w*.5,1.48,.81,.04,.16,3.21)
   b.box(0x327587,s*w*.5,1.74,.81,.036,.28,3.21)
  }
  for(let j of [-1,1]){
   b.cyl(ink,s*w*.468,.357,d*.312*j,.378,.237,lite?8:12,0,half)
   b.cyl(steel,s*w*.526,.357,d*.312*j,.247,.04,9,0,half)
   b.cyl(ink,s*w*.542,.357,d*.312*j,.131,.02,8,0,half)
   b.box(steel,s*w*.5,.894,j*.68,.061,.044,.22)
  }
 }
 if(!lite)for(let s of [-1,1]){
  for(let j of [-1,1]){
   b.box(0x1c2830,s*w*.501,.704,j*1.148,.018,.542,.028)
   const center=s*w*.54
   for(let n=0;n<6;n++){
    const phi=n*Math.PI/3
    b.box(0x7f8a91,center,.359+.175*Math.cos(phi),j*d*.312+.175*Math.sin(phi),.02,.095,.032,phi)
   }
  }
  b.box(0xbfc2bc,s*w*.499,.437,0,.056,.042,d-.46)
  b.box(ink,0,.36,s*d*.5,1.86,.09,.08)
  if(van){
   b.box(ink,0,1.47,s*d*.495,.023,1.93,.084)
   b.box(steel,s*.43,1.32,d*.5,.22,.044,.058)
  }
 }
 b.box(ink,0,.662,-d*.5,.91,.23,.047)
 for(let j=0;j<4;j++)b.box(steel,0,.566+j*.056,-d*.5-.033,.86,.024,.024)
 let car=b.finish()
 if(o.w>o.d)car.rotation.y=half
 return car
}
function station(b,sign,lite){
 b.box(steel,0,8.8,0,205,1.2,7.55)
 b.box(0x70808a,0,9.37,0,205,.54,8.25)
 for(let s of [-1,1]){
  b.box(ink,0,9.77,s*3.91,205,.61,.18)
  b.box(0x4a848d,0,9.255,s*4.13,205,.15,.068)
  b.box(0x75add0,0,8.26,s*3.71,205,.09,.19,0,0,0,unlit)
  b.box(ink,0,8.04,s*1.45,205,.36,.37)
  sign(b,0,0,9.02,s*4.23,7.78,1.85,s<0?Math.PI:0)
  for(let x of [-22,22])sign(b,s>0?7:5,x,8.96,s*4.23,5.4,1.65,s<0?Math.PI:0)
  for(let x=-78;x<=78;x+=6){
   b.box(steel,x,10.17,s*3.89,.12,1.15,.12)
   b.box(0x9fe2ff,x,8.006,s*1.48,2,.065,.21,0,0,0,unlit)
  }
  b.box(steel,0,10.67,s*3.9,205,.083,.083)
  for(let z of [-.75,.75])b.box(ink,0,9.67,1.74*s+z,205,.1,.1)
  for(let x=-75;x<76;x+=15){
   b.box(steel,x,12.67,s*3.72,.145,6.52,.146)
   b.box(steel,x,15.79,s*1.86,.145,.16,3.82)
   b.rod(steel,[x,14.19,s*3.75],[x,15.82,s*2.1],.055)
  }
  b.box(ink,0,15.28,s*1.74,205,.031,.031)
 }
 for(let x of [-52,-28,-7,7,28,52])b.box(ink,x,8.045,0,.43,.43,7.88)
}
function express(lite){
 const b=new Batch
 for(let j=-2;j<=2;j++){
  const x=j*14.64
  b.box(0x6a7884,x,11.59,0,14.34,3.16,2.83)
  b.box(0x37424a,x,13.24,0,14.5,.24,2.71)
  for(let s of [-1,1]){
   b.box(0x3094ae,x,11.12,s*1.429,14.37,.31,.07,0,0,0,unlit)
   for(let i=-4;i<=4;i++){
    b.box(0x183039,x+1.47*i,12,s*1.43,1.27,1.2,.05)
    b.box(i%3===0?0x97ced7:0xd4e8de,x+1.47*i,12,s*1.48,1.15,1.044,.04,0,0,0,unlit)
    if(!lite)b.box(0x3d4a56,x+1.47*i,12,s*1.51,.06,1.044,.04)
   }
   b.box(ink,x+s*5,9.89,0,2.63,.51,2.54)
   b.box(ink,x+s*7.17,11.55,0,.075,2.69,2.13)
   if(j===2){
    b.box(0xd9faff,x+7.233,11.02,s*1.02,.22,.33,.36,0,0,0,unlit)
    b.box(0x30404d,x+7.22,12,0,.14,1.45,2.72)
   }
  }
 }
 return b.finish(null,false)
}

export function makeCity(view,g,maps,lite){
 const scene=view.scene,rand=rng(275),b=new Batch,sign=billboards()
 const facade=Array.from({length:4},(_,i)=>windows(rand,i))
 const wall=new T.MeshLambertMaterial({map:maps.wall,vertexColors:true})
 const pane=new T.MeshPhongMaterial({color:0x83d4e5,opacity:.32,transparent:true,depthWrite:false,shininess:59,specular:0x72c3d2})
 function lightAt(x,y,z,color,r,intensity){
  view.effects.lamp(x,y,z,color,r,intensity)
 }
 if(!lite)finishMaterial(plain,'hull',maps)
 skyline(b,rand,facade,sign,lite);station(b,sign,lite)
 for(const o of g.objects){
  const {x,y,z,w,h,d,top,color}=o
  if(o.structural)continue
  switch(o.kind){
   case 'tower':case 'upper':{
    const upper=o.kind==='upper',story=upper?0:4.2,base=y+story
    if(!upper){
     b.box(officeColor(rand,o.id),x,2.1,z,w,4.2,d,0,0,0,wall)
     for(let a of [-1,1]){
      b.box(ink,x,1.9,z+a*(d*.5+.04),w-.6,3.45,.14)
      b.box(0x254458,x,1.87,z+a*(d*.5+.118),w-.81,2.96,.046)
      b.box(ink,x+a*(w*.5+.04),1.85,z,.14,3.4,d-.42)
      b.box(0x1e3642,x+a*(w*.5+.116),1.84,z,.048,2.94,d-.69)
      if(!lite){
       for(let i=.5;i<w;i+=2.38)b.box(steel,x-w*.5+i,1.96,z+a*(d*.5+.138),.13,3.32,.09)
       for(let i=.5;i<d;i+=2.38)b.box(steel,x+a*(w*.5+.138),1.96,z-d*.5+i,.09,3.32,.13)
      }
     }
    }
    b.box(0xffffff,x,base+(h-story)*.5,z,w,h-story,d,0,0,0,facade[o.id%4])
    b.box(steel,x,top,z,w+.5,.47,d+.5)
    b.box(ink,x,base+.04,z,w+.75,.72,d+.75)
    b.box(officeColor(rand,o.id),x,top+.58,z,w*.57,1.4,d*.5)
    for(let a of [-1,1]){
     b.box(o.id%2?0x75cff5:0xe58257,x,base-.24,z+a*(d*.5+.44),w+.72,.13,.09,0,0,0,unlit)
     b.box(o.id%2?0x5fc1e8:0xef8152,x+a*(w*.5+.44),base-.24,z,.09,.13,d+.72,0,0,0,unlit)
     for(let j of [-1,1])b.box(steel,x+a*w*.499,y+h*.5,z+j*d*.5,.245,h,.245)
     const subject=upper?(x<0?5:7):[9,1,11,6,10,2,3][(o.id+(a<0?3:0))%7]
     sign(b,subject,x+a*(w*.5+.495),base+1.1,z,Math.min(8.17,d-.78),2.38,a*half)
     if(w>8)sign(b,[1,2,4,9,10,11][(subject+4)%6],x,base+1,z+a*(d*.5+.49),Math.min(w-.65,9.32),2.23,a===1?0:Math.PI)
    }
    const edge=x-Math.sign(x)*(w*.5+.6)
    if(d>8){
     for(let i=0;i<3;i++){
      const hz=z-Math.sign(z)*(d*.5-1.64)
      b.box(ink,edge,9.7+i*2.24,hz,3.86,2.18,.38)
      const n=upper?(x<0?[1,9,4][i]:[3,6,10][i]):[6,9,2,10,3][(o.id+i)%5]
      sign(b,n,edge,9.7+i*2.24,hz+Math.sign(z)*.212,3.74,2.01,z>0?0:Math.PI)
      sign(b,n,edge,9.7+i*2.24,hz-Math.sign(z)*.212,3.74,2.01,z>0?Math.PI:0)
      if(!i&&!lite)lightAt(edge,9.86,hz+Math.sign(z)*.36,n===2||n===10?blue:0xff604e,5.3,.29)
     }
    }
    if(upper){
     for(let j=-2;j<=2;j++){
      b.box(ink,x+j*3.34,4.63,z,.35,.34,18.7)
      for(let dz of [-4.5,4.5])b.box(0xc0f1fb,x+j*3.34,4.423,z+dz,.26,.058,6,0,0,0,unlit)
     }
     for(let t of [-1,1])sign(b,x<0?5:7,x,3.69,z+t*8.95,4.8,1.11,t>0?Math.PI:0)
     if(!lite){
      lightAt(x,3.94,z,blue,12.9,.19)
      for(let s of [-1,1]){
       // Platform guideboards and terminal screens.
       const side=x<0?-1:1
       const px=x+side*s*5.51,sz=z+s*8.465
       b.box(ink,px,2.17,sz,4.49,2.44,.18)
       b.box(steel,px,2.18,sz,4.26,2.22,.26)
       for(let n=0;n<7;n++){
        b.box(n%3?0x6b9dad:0xe2ac63,px-.88,1.47+n*.19,sz-s*.142,2.12,.038,.024,0,0,0,unlit)
        for(let l=0;l<3;l++)b.box(n%3?0x6b9dad:0xe2ac63,px+.59+l*.54,1.47+n*.19,sz-s*.14,.3,.045,.027,0,0,0,unlit)
       }
       b.box(0x8ebfc8,px,3.06,sz-s*.146,3.96,.15,.04,0,0,0,unlit)
       for(let j=-1;j<2;j++){
        let cx=x+side*s*4.3,cz=z-side*s*2+j*1.38
        b.box(ink,cx,.8,cz,1.282,.44,.7)
        b.box(0x57cbdf,cx,1.08,cz,1.29,.08,.19,0,0,0,unlit)
       }
       for(let k=0;k<15;k++)b.box(0xb5b8b5,x+rand()*12-6,.035,z+rand()*12-6,.23,.008,.35,0,rand()*6)
      }
     }
    }
    break
   }
   case 'shop':case 'lintel':{
    b.box(color,x,y+h*.5,z,w,h,d,0,0,0,wall)
    b.box(orange,x,y+h*.74,z,w+.042,.18,d+.043,0,0,0,unlit)
    b.box(steel,x,y+.27,z,w+.036,.53,d+.036)
    break
   }
   case 'counter':
    b.round(0x48535c,x,h*.5,z,w,h,d,.074)
    b.box(color,x,h,z,w+.15,.17,d+.16)
    b.box(ink,x,h+.29,z+.9,.15,.44,.62)
    b.box(0x90d4e7,x-.076,h+.32,z+.9,.025,.36,.49,0,0,0,unlit)
    break
   case 'divider':{
    b.box(0xa9a9a5,x,h/2,z,w,h,d,0,0,0,wall)
    b.box(0xafa540,x,h*.7,z,w+.056,.27,d+.056)
    for(let j of [-.37,-.125,.125,.37])b.box(ink,x+j*(w>d?w:0),h*.7,z+j*(d>w?d:0),w>d?w*.114:w+.08,.28,d>w?d*.114:d+.08)
    break
   }
   case 'glass':{
    for(let t of [-1,1])b.box(steel,x,h*.5,z+t*d*.5,.25,h,.136)
    b.box(steel,x,h,z,.24,.26,d+.1)
    const sheet=new T.Mesh(new T.BoxGeometry(w,h,d),pane);sheet.position.set(x,h*.5,z);scene.add(sheet)
    const edge=new Batch;edge.box(0x74adbf,0,.01,0,w+.03,.063,d,0,0,0,unlit)
    edge.box(steel,0,0,0,w+.019,h,.042);edge.finish(sheet)
    o.mesh=sheet;break
   }
   case 'vendor':{
    b.box(color,x,h/2,z,w,h,d)
    const a=d>w?Math.sign(-x):Math.sign(-z)
    b.box(0xbde7ff,x+(d>w?.47*a:0),1.5,z+(d>w?0:.47*a),d>w?.052:1.16,.95,d>w?1.16:.052,0,0,0,unlit)
    for(let i=-2;i<3;i++)for(let j=0;j<3;j++)b.box([orange,ink,steel,0xe5c679][(j+i+4)%4],x+(d>w?.511*a:i*.195),1.22+j*.288,z+(d>w?i*.195:.511*a),d>w?.054:.144,.22,d>w?.144:.054)
    break
   }
   case 'pier':
    b.box(0x9fa8ae,x,4.1,z,w,h,d,0,0,0,wall)
    b.box(steel,x,7.65,z,w+2.2,1.1,d+2)
    b.box(ink,x,.46,z,w+.2,.92,d+.22)
    b.box(0x2391be,x,2.3,z,w+.068,.52,d+.066)
    for(let t of [-1,1])b.box(0x71bbc6,x,3.15,z+t*2.244,.15,4.21,.042,0,0,0,unlit)
    break
   case 'case':case 'drum':{
    let batch=new Batch;small(batch,o);o.mesh=batch.finish(scene);o.mesh.position.set(x,0,z);break
   }
   case 'sedan':case 'van':
    o.mesh=traffic(o,lite);o.mesh.position.set(x,0,z);scene.add(o.mesh);break
  }
 }
 // Decorative street lighting and signal arms.
 for(let s of [-1,1]){
  for(let z of [-55,-35.6,-7.7,7.7,35.6,55]){
   const x=s*11.55
   b.cyl(steel,x,3.72,z,.082,7.43,7)
   b.cyl(ink,x,.49,z,.155,.97,8)
   b.rod(steel,[x,7.35,z],[x-s*2.9,7.82,z],.072)
   b.box(ink,x-s*3.52,7.89,z,1.6,.22,.63)
   b.box(blue,x-s*3.57,7.749,z,1.23,.081,.55,0,0,0,unlit)
   lightAt(x-s*3.56,7.71,z,blue,lite?3.1:6.4,lite?.35:.59)
  }
  const x=10.9*s,z=12.6*s
  b.cyl(steel,x,3.24,z,.132,6.58,9)
  b.box(steel,x-s*3.41,6.37,z,6.89,.19,.18)
  b.round(ink,x-s*6.69,6.31,z,2.6,1.01,.48,.141)
  for(let i=0;i<3;i++){
   const col=i===2?0xff321a:0x2f3637
   b.cyl(col,x-s*(5.91+i*.78),6.31,z+s*.266,.31,.068,12,half,0,1,unlit)
  }
  lightAt(x-s*7.49,6.31,z+s*.395,0xff3a1f,3.45,.89)
  if(!lite)sign(b,8,x-s*3.22,5.86,z+s*.118,3.43,1.19,s<0?Math.PI:0)
  for(let x of [-10,10])for(let j of [-1,1]){
   b.rod(ink,[x,7.3,7.7*j],[x,6.5,20*j],.019)
   b.rod(ink,[x,6.5,20*j],[x,7.3,35.6*j],.019)
  }
 }
 b.finish(scene,false)
 flagPosts(scene,g)
 const train=express(lite)
 scene.add(train)
 const wet=wetStreet(view,g,maps,lite)
 view.district={train,wet,update(level){
  const leg=Math.floor(level.time/36),dir=leg%2?-1:1,t=level.time%36
  train.visible=t<15
  train.position.set(dir*(t-7.1)*24.5,0,-dir*1.74)
  train.rotation.y=dir===1?0:Math.PI
  wet.update(level)
 }}
}
