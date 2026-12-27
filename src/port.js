import {shipping} from './harbor.js'
import {T,Batch,plain,paint,label,unlit,v} from './mesh.js'
import {rng} from './level.js'
import {water} from './weather.js'
import {finishMaterial} from './material.js'
const iron=0x283135,muted=0x5a615e,light=0xb4b4a4,white=0xece3cb,orange=0xd66424,black=0x151b1d,red=0xaf3926
const rand=rng(1147),half=Math.PI/2
function cargo(b,o,l){
 const {x,z,w,h,d,color:c,y}=o,turned=d>w
 function part(col,i,j,k,a,m,n,mat,rot=0){
  b.box(col,x+(turned?k:i),y+j,z+(turned?-i:k),a,m,n,0,turned?half+rot:rot,0,mat)
 }
 const shade=new T.Color(c).multiplyScalar(.66)
 part(c,0,1.4,0,11.7,2.68,2.755,l.metal)
 for(const s of [-1,1]){
  if(!l.lite)for(let j of [.26,2.54])for(let i of [-5.22,5.22])part(0xdfae31,i,j,s*1.395,.6,.12,.04)
  for(let j of [.09,2.71]){
   part(shade,0,j,s*1.36,11.75,.18,.125)
   part(shade,5.86*s,j,0,.105,.18,2.8)
  }
  for(let i of [-5.8,5.8]){
   part(shade,i,1.4,s*1.34,.16,2.8,.15)
   for(let j of [.11,2.69])part(iron,i,j,s*1.36,.2,.18,.16)
  }
  part(0xffffff,-s*2.8,1.67,s*1.404,4.15,.86,.012,l.brand[o.id%3],s===1?0:Math.PI)
  part(white,s*4.73,2.24,s*1.4,1.38,.35,.024,l.serial)
  part(0xf5b12d,s*5.3,1.77,s*1.4,.32,.32,.02)
  if(!l.lite)for(let i of [-1.21,-.65,0,.65,1.21]){
   part(i===0?iron:light,s*5.89,1.4,i,.07,2.42,.048)
   if(i!==0)for(let j of [.38,1.12,2.4])part(iron,s*5.92,j,i,.07,.09,.13)
  }
  part(white,s*5.94,1.03,0,.04,.086,1.9)
  part(0xe9b528,s*5.96,1.88,.91,.02,.34,.31)
 }
}
export function tank(b,{x,y,z,w,h},l){
 b.cyl(light,x,h/2,z,w/2,h,32,0,0,1,l.concrete)
 b.cyl(light,x,h+.32,z,4.05,.66,32,0,0,.28)
 b.cyl(iron,x,h+.8,z,.5,.35)
 for(const i of [.22,2.6,5.4,8.8,9.9])b.cyl(i===5.4?red:muted,x,i,z,4.045,i===5.4?.86:.08,32)
 for(let i=0;i<24;i++){
  const a=Math.PI*i/12
  b.cyl(muted,x+Math.cos(a)*4,9.42,z+Math.sin(a)*4,.047,1.03,6)
 }
 for(let i of [-1,1])b.cyl(orange,x+4.1,5,z+i*.38,.055,10)
 for(let i=0;i<29;i++)b.box(muted,x+4.1,.2+i*.34,z,.1,.06,.82)
}
function crane(b,z,l){
 const c=0xc65524
 for(const x of [33,44]){
  for(const dz of [-.85,.85])b.box(c,x,8,z+dz,1.72,16,.23)
  b.box(muted,x,.78,z,2.1,1.56,2.14)
  b.rod(c,[x,11,z],[38,16,z],.4)
  for(let j=0;j<5;j++)b.box(white,x,1.9+j*.44,z+.93,1.64,.23,.1)
 }
 for(let s of [-1,1]){
  b.box(c,43,16,z+s*1.28,46,1.26,.66)
  b.box(muted,43,16.72,z+s*1.28,46,.16,.95)
  for(let i=21;i<66;i+=2)b.cyl(orange,i,17.3,z+s*1.55,.042,1.2,5)
  b.rod(orange,[21,17.86,z+s*1.55],[66,17.86,z+s*1.55],.05)
  b.rod(c,[33,16,z+s],[43,29,z+s],.44)
  b.rod(c,[44,16,z+s],[43,29,z+s],.48)
  for(let i of [21,54,65])b.rod(iron,[i,16.6,z+s],[43,29,z+s],.086)
  b.box(white,30,16,z+s*1.64,5.5,1.1,.05,0,0,0,l.crane)
 }
 b.box(c,43,29,z,1.62,1.5,4)
 b.box(0xff2309,43,30,z,.46,.5,.46,0,0,0,unlit)
 b.box(white,23,18.2,z,5,2.8,4)
 b.box(iron,23,18.5,z,5.04,1.3,4.05)
 b.box(iron,42,15,z,4,1.5,3.6)
 for(let x of [40.6,43.4])for(let s of [-1,1])b.rod(iron,[x,15,z+s],[x,7,z+s],.045)
 b.box(orange,42,7,z,5,.64,2.65)
}
function horizon(b){
 // The concrete docks continue underneath the non-playable industrial district.
 b.box(0x686764,0,-2.21,0,97.94,4.4,126)
 b.box(0x565959,-87,-2.34,0,76,4.58,228)
 for(const s of [-1,1]){
  b.box(0x6c7070,0,-2.27,s*105,188,4.34,78)
  b.box(0x25282c,48.84,-1.77,s*31,1.21,1.85,62)
  b.box(0x8b8981,48.98,-.28,s*31,.45,.5,62)
  for(let i=0;i<61;i+=5){
   b.box(0x282d32,49.26,-.92,i*s,.94,2.35,.76)
   b.box(0xb68846,49.27,-.19,i*s,.97,.26,.8)
  }
 }
 for(let z=-105;z<=105;z+=18){
  let x=-64-rand()*12,h=8+rand()*9
  b.box(0x6e7471,x,h/2,z,21,h,17.96)
  b.box(iron,x,h,z,22,.55,18)
  for(let j=0;j<5;j++)b.box(0x222e38,x+10.55,h-2,z+j*3-6,.1,2.3,2.68)
  if(rand()>.44){
   let t=h+18+rand()*12
   b.cyl(0x857e73,x,t/2,z,2,t,16,0,0,.58)
   for(let j=0;j<3;j++)b.cyl(red,x,t-1-j*3,z,1.42,1.54)
  }
 }
 for(let s of [-1,1]){
  for(let j=0;j<32;j++){
   let x=rand()*168-85,z=(82+rand()*41)*s,h=4+rand()**2*36
   b.box(0x6a7377,x,h/2,z,8+rand()*6,h,12)
   b.box(0x464f52,x,h+.7,z,6,1.4,5)
   for(let y=3;y<h;y+=3)b.box(iron,x,y,z-s*6.05,7,1,.15)
  }
 }
}
function ground(scene,tex,level,lite){
 const floor=new T.Mesh(new T.PlaneGeometry(98,126),new T.MeshLambertMaterial({map:tex.ground,color:0xcac7c4}))
 if(!lite)finishMaterial(floor.material,'road',tex)
 floor.rotation.x=-half;floor.receiveShadow=true;scene.add(floor)
 const decals=paint(2048,2048,(g)=>{
  g.scale(2048/98,2048/126);g.translate(49,63)
  for(let x of [-43,-31,-10,10,31,43]){
   g.fillStyle='#f7bc49af';g.fillRect(x,-63,.13,126)
   for(let i=-60;i<61;i+=5)g.fillRect(x,i,Math.sign(x)*2.8,.1)
  }
  for(let z=-61;z<61;z+=6){g.fillStyle='#f4ecce99';g.fillRect(-.1,z,.2,2.8)}
  for(let o of level.objects)if(!o.y&&!isFinite(o.hp)){
   for(let i=0;i<12;i++){
    let t=i*i*.009
    g.fillStyle='#10162015'
    g.fillRect(o.left-t,o.near-t,o.w+t*2,o.d+t*2)
   }
  }
  for(let f of level.flags){
   g.beginPath();g.strokeStyle='#f2d587ae';g.setLineDash([1.6,.23]);g.lineWidth=.22;g.arc(f.x,f.z,8,0,Math.PI*2);g.stroke()
   g.font='bold 5px sans-serif';g.fillStyle='#f1d59d86';g.fillText(f.id,f.x-1.7,f.z+1.5)
  }
  for(let i=0;i<20000;i++){
   g.fillStyle=rand()>.5?'#1a1d2133':'#cdba9628'
   g.fillRect(rand()*98-49,rand()*126-63,.02+rand()*.14,.025+rand()*.13)
  }
 })
 const overlay=new T.Mesh(floor.geometry,new T.MeshLambertMaterial({map:decals,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 overlay.receiveShadow=true;overlay.rotation.x=-half;overlay.position.y=.009;scene.add(overlay)
 scene.add(water())
}
export function small(b,o){
 let {w,h,d,color:c}=o
 if(o.kind==='case'){
  b.box(c,0,h*.5,0,w-.04,h-.14,d-.04)
  for(let j of [.1,h-.1])b.box(0x695e44,0,j,0,w,.2,d)
  for(let i of [-1,1]){
   b.box(iron,i*w*.32,h*.5,0,.076,h+.01,d+.01)
   b.box(0xc5b999,0,h*.56,i*d*.5,.44,.19,.032)
   b.box(0x675941,i*w*.47,h*.5,0,.13,h,d+.028)
  }
 }else{
  b.cyl(c,0,.57,0,.39,1.14,16)
  for(let y of [.04,.36,.8,1.13])b.cyl(iron,0,y,0,.405,.05,16)
  b.cyl(white,0,.58,0,.393,.24,16)
  b.cyl(black,.2,1.15,0,.04,.05)
 }
}
export function makePort(scene,level,tex,lite){
 const l={lite,concrete:new T.MeshLambertMaterial({map:tex.wall,vertexColors:true}),metal:new T.MeshLambertMaterial({map:tex.wall,vertexColors:true,color:0xe8ecf2}),
 brand:['KAIYO','NORD / 7','PACIFIC'].map(t=>label(t,'#e1dfcf')),serial:label('BX  021768','#222822','#cfcfc2'),crane:label('KIRISHIMA  03','#ede7da','#a23f1a')}
 l.metal=finishMaterial(new T.MeshLambertMaterial({map:tex.ribs,vertexColors:true}),'cargo',tex)
 if(!lite)finishMaterial(plain,'hull',tex)
 ground(scene,tex,level,lite)
 const parts=new Map(),b=new Batch(),far=new Batch()
 horizon(far);shipping(scene,far,lite);far.finish(scene,false)
 for(const o of level.objects){
  const {x,z,w,h,d,color:c}=o
  if(o.structural)continue
  switch(o.kind){
   case 'cargo':cargo(b,o,l);break
   case 'tank':tank(b,o,l);break
   case 'wall':{
    const turned=d>w
    b.box(0xa9a9a2,x,.55,z,w,.99,d,0,0,0,l.concrete)
    b.box(0x87847a,x,.17,z,w+.13,.34,d+.13)
    for(let s of [-1,1])b.box(orange,x+(turned?0:s*w*.39),.91,z+(turned?s*d*.39:0),turned?w+.02:.42,.3,turned?.42:d+.02)
    break
   }
   case 'column':b.box(c,x,h/2,z,w,h,d);b.box(iron,x,.58,z,w+.15,1.16,d+.15);break
   case 'shed':
    b.box(c,x,3.5,z,w,7,d,0,0,0,l.concrete)
    b.box(iron,x,7,z,w+1,.48,d+.5)
    b.box(0x2d3941,x+2,5.3,z,.11,1.7,18)
    for(let i=-8;i<=8;i+=2)b.box(light,x+2.13,5.3,z+i,.14,1.9,.13)
    break
   default:{
    let mesh=parts.get(o.kind+w)
    if(!mesh){const batch=new Batch;small(batch,o);mesh=batch.finish();parts.set(o.kind+w,mesh)}
    o.mesh=mesh.clone();o.mesh.position.set(x,0,z);scene.add(o.mesh)
   }
  }
 }
 for(let z of [-40,-15,17,41])crane(b,z,l)
 // Open truss transfer station with skylights
 for(let z of [-7,7]){
  b.box(orange,0,7,z,19.2,.7,1.12)
  b.box(iron,0,9,z,19.2,.36,.66)
  b.box(white,0,7.75,z,6.5,1.55,1.24,0,0,0,label('YARD   B','#111a22','#edad42'))
  for(let x=-9;x<9;x+=2.25)b.rod(orange,[x,7,z],[x+2.25,9,z],.16)
  for(let s of [-1,1])b.rod(iron,[9*s,4,z],[6*s,7,z],.25)
 }
 for(let x of [-9,-5,5,9])b.box(iron,x,8.8,0,.4,.55,14)
 for(let x of [-7,7])b.box(muted,x,9.3,0,5,.21,14.6)
 for(let x of [-32,32])for(let z of [-56,-4,56]){
  b.cyl(iron,x,8,z,.135,16)
  b.box(black,x,16,z,4,1.6,.4)
  for(let i=-1;i<=1;i++)b.box(0xffebc6,x+1.28*i,16,z,1.05,1.2,.55,0,0,0,unlit)
 }
 for(let i=0;i<(lite?80:950);i++){
  let x=rand()*96-48,z=rand()*124-62,r=.02+rand()**3*.18
  b.box(rand()<.4?0x353637:0x807562,x,.012,z,r,r*.54,r*.81,rand(),rand()*4,rand())
 }
 b.finish(scene);flagPosts(scene,level)
}
export function flagPosts(scene,level){
 const b=new Batch()
 for(let f of level.flags){
  let height=(level.snow&&f.id==='B'||level.night&&f.id!=='B')?3.95:6
  if(level.rush&&f.id==='B')continue
  b.cyl(iron,f.x,height/2,f.z,.072,height)
  b.cyl(iron,f.x,.12,f.z,.51,.24)
  b.cyl(white,f.x,height,f.z,.13,.16)
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide})
  f.cloth=new T.Mesh(new T.PlaneGeometry(2.4,1.42,12,4),mat)
  f.cloth.position.set(f.x+1.2,height-.82,f.z);scene.add(f.cloth)
 }
 b.finish(scene)
}
