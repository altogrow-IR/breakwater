import {T,Batch,plain,unlit,paint,label,v} from './mesh.js'
import {rng} from './level.js'
import {wear} from './pavement.js'
import {apron,platform} from './strait.js'
import {small,flagPosts} from './port.js'
import {traffic} from './district.js'
import {finishMaterial} from './material.js'
import {headlands,channel} from './islands.js'
const black=0x1d2529,beam=0xd43f26,dark=0x952819,lip=0xf05b38,
 gray=0x697478,pale=0xadb6b8,white=0xeadebc,amber=0xeba836,half=Math.PI*.5

function road(scene,maps,lite,r){
 const geo=new T.PlaneGeometry(24.5,163)
 maps.ground.repeat.set(4.3,28)
 const mat=new T.MeshPhongMaterial({map:maps.ground,color:0xaaa9a5,shininess:8,specular:0x181b1f})
 const highway=new T.Mesh(geo,mat)
 highway.rotation.x=-half;highway.receiveShadow=true;scene.add(highway)
 const asphalt=paint(lite?512:1024,lite?2048:4096,(c,w,h)=>{
  c.scale(w/24.5,h/163);c.translate(12.25,81.5)
  function line(x,z,a,d,col='#fff7d8d9'){c.fillStyle=col;c.fillRect(x-a/2,z,a,d)}
  for(let s of [-1,1]){
   line(s*.18,-82,.16,164,'#f5ad37')
   line(s*10.75,-82,.18,164)
   for(const x of [3.8,7.45])for(let i=-82;i<=82;i+=6)line(s*x,i,.15,3)
   for(const x of [2,5.5,9.2]){
    for(let z of [-50,-18,15,48]){
     c.save()
     c.translate(s*x,z);if(s<0)c.rotate(Math.PI)
     line(0,-.8,.29,2.5,'#fffcdfae')
     c.beginPath();c.moveTo(-.72,-.5);c.lineTo(.72,-.5);c.lineTo(0,-2.1);c.closePath();c.fill()
     c.restore()
    }
    for(let j=0;j<12;j++){
     let z=r()*155-83
     c.save();c.translate(s*x+(r()>.5?.78:-.78),z);c.rotate((r()-.5)*.14)
     line(0,0,.16+r()*.17,3+r()*13,'#070d1732');c.restore()
    }
   }
   for(let z=-81;z<81;z+=3){
    c.save();c.translate(11.7*s,z);c.rotate(.54*s)
    line(0,-.68,.18,1.59,'#f5e3b8a9');c.restore()
   }
  }
  // Footprints, oil, aggregate and painted lines worn away in patches.
  for(let n=0;n<55;n++){
   let x=r()*24-12,z=r()*130-65,rad=.2+r()*2.75
   let gradient=c.createRadialGradient(x,z,0,x,z,rad)
   gradient.addColorStop(0,'#0c142654');gradient.addColorStop(1,'#10101700')
   line(x,z-rad,rad*2,rad*2,gradient)
  }
  if(!lite)wear(c,24.5,158,94134)
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<18500;i++)line(r()*24-12,r()*146-73,.028+r()*.21,.02+r()*.19,'#0000009a')
 })
 const marks=new T.Mesh(geo,new T.MeshLambertMaterial({map:asphalt,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3}))
 marks.rotation.x=-half;marks.position.y=.007;marks.receiveShadow=true;scene.add(marks)
 const concrete=new T.MeshLambertMaterial({map:maps.rough,color:0xccd0ca})
 function sidewalk(x,z,w,d){
  const g=new T.PlaneGeometry(w,d)
  const uv=g.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,w*uv.getX(i)/5.3,d*uv.getY(i)/5.3)
  const slab=new T.Mesh(g,concrete);slab.rotation.x=-half;slab.receiveShadow=true;slab.position.set(x,.008,z);scene.add(slab)
 }
 const b=new Batch()
 b.box(gray,0,-.65,0,39,1.28,163)
 for(let s of [-1,1]){
  sidewalk(15.875*s,0,7.25,163)
  sidewalk((apron+5)*s,-23*s,10,24)
  b.box(gray,(apron+5)*s,-.53,-23*s,10,1.04,24)
  b.box(amber,12.41*s,.011,0,.14,.015,163)
  b.box(black,13.49*s,.012,0,.24,.016,163)
  for(let z=-58;z<=60;z+=4){
   b.box(0x42484c,15.93*s,.017,z,7.12,.017,.045)
   if(!lite)for(let j=0;j<8;j++)b.box(0x909697,13.49*s,.023,z+j*.47,.25,.018,.055)
  }
  for(let z of [-53,-18,18,53]){
   b.box(black,6.01*s,.016,z,12.03,.025,.32)
   b.box(gray,6.01*s,.032,z,12.03,.016,.115)
  }
  b.box(dark,19.5*s,-1.3,0,.4,.6,163)
  for(let z=-80;z<80;z+=4)b.rod(dark,[s*19.45,-1,z],[s*19.45,-3,z+3.99],.15)
  b.box(beam,19.5*s,-3,0,.35,.39,163)
  // Guard rail, with an opening where it meets the maintenance platform.
  function rail(x,z,d,along=true){
   const material=0xa3ada9
   for(let [y,h,w,col] of [[.13,.26,.3,gray],[.54,.107,.1,material],[1.07,.126,.135,amber]]){
    b.box(col,x,y,z,along?w:d,h,along?d:w)
   }
   for(let i=-d/2;i<=d/2;i+=2.4)b.box(gray,x+(along?0:i),.61,z+(along?i:0),.092,1.1,.106)
  }
  rail(-19.36*s,-35.5*s,93)
  rail(-19.36*s,58.2*s,46.4)
  rail(-29.35*s,23*s,24)
  rail(-24.35*s,34.87*s,10,false)
  rail(-24.35*s,11.14*s,10,false)
 }
 b.finish(scene)
}
function pylon(b,o,lite){
 const {x,z}=o
 // Four built-up box sections, riveted splice plates and horizontal sills.
 b.box(0x87837a,x,-7.56,z,5.21,18.2,6.55)
 b.box(beam,x,17.62,z,3.13,34.8,4.21)
 b.box(dark,x,.74,z,3.28,1.5,4.54)
 for(const s of [-1,1]){
  b.box(lip,x+1.55*s,17.6,z,.16,34.4,4.49)
  b.box(dark,x,17.9,z+2.16*s,2.9,32.1,.10)
  for(const i of [-.95,0,.95])b.box(beam,x+i,17.8,z+2.22*s,.17,33.8,.17)
 }
 for(let y of [1.29,4.5,10,15,20,25.5,31,34.52]){
  b.box(beam,x,y,z,3.45,.69,4.66)
  b.box(dark,x,y-.33,z,3.5,.076,4.7)
  b.box(lip,x,y+.34,z,3.5,.081,4.7)
  if(!lite&&y<17)for(let s of [-1,1])for(let i=-3;i<=3;i++)b.box(dark,x+i*.44,y,z+2.346*s,.114,.114,.078)
 }
 b.box(black,x,35.03,z,2.25,.56,3.1)
 b.cyl(white,x,35.69,z,.116,1.24)
 b.cyl(0xff5924,x,36.41,z,.17,.39,8,0,0,1,unlit)
}
function cables(b,lite){
 const signs=[label('汐見大橋   /   SHIOMI','#f5f3e2','#1d614e',768,128),label('高さ制限   4.5 m','#151a20','#ead55b',512,128)]
 for(const s of [-1,1]){
  const z=25*s
  for(const y of [12.3,22,32.6]){
   b.box(beam,0,y,z,25.7,.79,2.4)
   for(let i of [-1,1]){
    b.box(dark,0,y-i*.46,z,25.7,.212,2.63)
    for(let k=-10;k<=10;k+=1.45)b.box(lip,k,y,z+1.22*i,.135,.91,.16)
    b.rod(beam,[11.93*i,y+(y>29?-3.1:3.1),z],[8.24*i,y,z],.5,4)
   }
  }
  for(let i of [-1,1]){
   b.rod(beam,[11.33*i,7.9,z],[7.6*i,12.2,z],.72,4)
   b.rod(dark,[11.33*i,7.5,z],[7.6*i,11.8,z],.32,4)
   b.rod(beam,[10.2*i,22,z],[-10.2*i,32.6,z],.47,4)
  }
  // The name of the bridge can be read from either approach.
  b.box(white,0,11.14,z+s*1.44,11.3,1.99,.22,0,s>0?0:Math.PI,0,signs[0])
  b.box(black,0,11.14,z+s*1.31,11.52,2.17,.15)
  b.box(amber,0,9.39,z+s*1.4,5.05,1.19,.17,0,s>0?0:Math.PI,0,signs[1])
  for(let i of [-1,1])b.box(black,i*2.05,10.01,z+s*1.31,.13,3.01,.16)
  const arc=z=>Math.abs(z)<25?12.3+22.8*(z/25)**2:4.8+30.3*((Math.abs(z)-88)/63)**2
  for(let z=-80;z<=80;z+=2.5){
   const x=12.9*s,y=arc(z)
   b.rod(beam,[x,y,z],[x,arc(z+2.5),z+2.5],.3,8)
   if(Math.abs(z)%5||Math.abs(z)===25)continue
   b.cyl(dark,x,y,z,.43,.46,8,half)
   b.cyl(0x823a29,x,y*.5,z,.087,y,6)
   if(!lite)b.cyl(0xb64c33,x+.27*s,y*.5,z,.05,y,5)
   b.cyl(beam,x,.69,z,.21,1.38,8)
  }
  for(let z=-60;z<=60;z+=20){
   b.cyl(gray,12.6*s,4.43,z,.092,8.86,7)
   b.rod(pale,[12.6*s,8.86,z],[10*s,9.5,z],.082)
   b.box(black,9.73*s,9.5,z,1.3,.28,.52)
   b.box(white,9.73*s,9.36,z,1.15,.046,.43,0,0,0,unlit)
  }
 }
}
function shed(b,o,lite){
 const {x,z,w,d,h,color}=o
 b.box(color,x,h*.5,z,w,h,d)
 b.box(black,x,h,z,w+.36,.22,d+.36)
 b.box(gray,x,h+.13,z,w+.44,.08,d+.5)
 b.box(0x31565c,x,.37,z,w+.03,.72,d+.03)
 for(const s of [-1,1]){
  b.box(black,x+w*.5*s,1.94,z,.092,1.12,d*.72)
  b.box(0x374c56,x+(w*.5+.038)*s,1.93,z,.099,.92,d*.69)
  b.box(gray,x+(w*.5+.092)*s,1.93,z,.04,1,d*.023)
  b.box(black,x,1.23,z+d*.51*s,1.52,2.54,.083)
  b.box(0x536665,x,1.235,z+d*.516*s,1.4,2.48,.066)
  b.box(0x203b46,x,1.89,z+d*.523*s,1.14,.71,.062)
  b.box(white,x+.55,1.15,z+d*.53*s,.21,.058,.074)
  for(const t of [-1,1])b.box(gray,x+(w-.14)*t*.5,h*.5,z+s*(d*.5-.06),.22,h,.22)
  if(!lite){
   b.box(amber,x-1.16,.92,z+(d*.5+.032)*s,.47,.46,.04)
   b.box(black,x-1.16,.94,z+(d*.5+.059)*s,.076,.21,.02)
   b.box(pale,x+1.34,1.38,z+(d*.5+.09)*s,.55,.84,.31)
   for(let j=0;j<5;j++)b.box(black,x+1.34,1.18+j*.105,z+(d*.5+.25)*s,.41,.047,.035)
  }
 }
 b.box(gray,x-.6,h+.26,z,1.24,.61,1.28)
 b.cyl(black,x-.7,h+.36,z,.48,.66)
 b.cyl(pale,x+1,h+1.53,z-1,.046,3.14)
}
function restrict(b,{x,z,w,d,h},lite){
 const side=d>w,l=side?d:w
 function part(c,a,y,f,len,height,depth){
  b.box(c,x+(side?f:a),y,z+(side?a:f),side?depth:len,height,side?len:depth)
 }
 const thick=Math.min(w,d)
 part(0x908f83,0,h*.5,0,l,h,thick*.64)
 part(0x726f65,0,.22,0,l,.44,thick)
 part(amber,0,h-.16,0,l,.22,thick*.68)
 for(let i=-l/2+.21;i<l/2;i+=.81)part(black,i,h-.16,0,.39,.23,thick*.72)
 if(!lite)for(let i of [-1,1]){
  part(black,l*.34*i,.119,0,.25,.24,thick+.03)
  part(0xee5623,l*.38*i,h-.34,0,.34,.12,thick*.7)
 }
}
export function makeBridge(view,g,maps,lite){
 const scene=view.scene,random=rng(2885),b=new Batch
 road(scene,maps,lite,random)
 const mat=new T.MeshPhongMaterial({vertexColors:true,specular:0x251812,shininess:19})
 if(!lite)finishMaterial(mat,'structure',maps)
 b.mat=mat
 const cache=new Map()
 for(const o of g.objects){
  const {x,z,kind}=o
  if(o.structural)continue
  switch(kind){
   case 'edge':break
   case 'pylon':pylon(b,o,lite);break
   case 'booth':shed(b,o,lite);break
   case 'barrier':case 'bollard':restrict(b,o,lite);break
   default:{
    const key=kind+o.w+(kind==='sedan'?o.id%4:0)
    if(!cache.has(key)){
     if(kind==='sedan'||kind==='van')cache.set(key,traffic(o,lite))
     else{const bb=new Batch;small(bb,o);cache.set(key,bb.finish())}
    }
    o.mesh=cache.get(key).clone()
    if(z<0)o.mesh.rotation.y+=Math.PI
    o.mesh.position.set(x,0,z);scene.add(o.mesh)
   }
  }
 }
 cables(b,lite)
 for(const s of [-1,1]){
  for(let j=0;j<4;j++)b.box(j%2===0?0xbd4a2a:0x354c56,(j*8-11)*s,1.56,68*s,7.8,3,3.7)
  for(let i=0;i<3;i++){
   b.cyl(black,-1.8*s,1.42,(60+i*.42)*s,.084,2.84,6)
   b.rod(black,[-1.8*s,2.8,(60+i*.42)*s],[-3*s,3,(60+i*.42)*s],.065)
  }
  b.cyl(gray,s*23,3.6,-32.3*s,.105,7.2)
  b.box(gray,s*23,7.1,-32.3*s,2.8,.69,.34)
  for(let i=-2;i<=2;i++)b.box(0xf1edd4,23*s+i*.56,7.1,-32.3*s,.48,.6,.37)
 }
 if(!lite)for(let i=0;i<480;i++){
  const x=(random()-.5)*38,z=(random()-.5)*123,r=random()**2*.135+.032
  b.box(random()>.42?0x3a3f3e:0x827968,x,.032,z,r,r*.64,r*1.4,random(),random()*4,random())
 }
 b.finish(scene)
 flagPosts(scene,g)
 const sea=channel(maps,lite)
 scene.add(sea)
 view.channel=headlands(scene,lite,maps,view.coastalTrees=[])
}
