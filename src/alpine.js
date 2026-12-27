import {T,Batch,v,label,paint,unlit,plain} from './mesh.js'
import {rng} from './level.js'
import {finishMaterial} from './material.js'
import {small,flagPosts} from './port.js'
const snow=0xe2ebee,steel=0x485363,dark=0x232e3a,trim=0xcb4f24
function array(b,x,y,z,scale,rot){
 const dish=new Batch
 dish.cyl(dark,0,-2,0,.74,4,12)
 dish.cyl(trim,0,-.5,0,1.04,.69)
 const pivot=new T.Group()
 const skin=new T.Mesh(new T.SphereGeometry(7.6,32,8,0,Math.PI*2,Math.PI-.635,.635),new T.MeshLambertMaterial({color:0xbac3cb,side:T.DoubleSide}))
 skin.position.y=7.6;skin.castShadow=true;skin.receiveShadow=true;pivot.add(skin)
 const ribs=new Batch
 for(let k=0;k<16;k++){
  const a=k*Math.PI/8
  const rim=[4.48*Math.cos(a),1.47,4.48*Math.sin(a)]
  ribs.rod(steel,[0,-.22,0],rim,.06)
  if(k%4===0)ribs.rod(dark,rim,[0,3.7,0],.05)
 }
 ribs.cyl(trim,0,3.76,0,.22,.86,8)
 ribs.cyl(dark,0,3.5,0,.28,.23,8)
 ribs.finish(pivot)
 pivot.rotation.set(.78,rot,0,'YXZ');pivot.position.set(x,y,z)
 pivot.scale.setScalar(scale);b.add(pivot)
 const base=dish.finish(b);base.position.set(x,y,z);base.scale.setScalar(scale)
}
function snowHeight(x,z){
 const d=Math.max(Math.abs(x)-52,Math.abs(z)-65)
 const w=Math.min(1,Math.max(0,(d-4)/62))
 const wave=Math.sin(x*.152+.8*Math.cos(z*.19))+Math.sin(z*.25+x*.16)*.39+Math.cos(z*.114+x*.095)
 return -.21+w*w*(3-2*w)*(6+wave*4+Math.cos(.04*x+.01*z)*4)+Math.max(0,d-56)*.091
}
function mountain(scene,tex,lite){
 // Snow ridges and the forest belt share the same height field.
 const extent=418,n=lite?74:134
 const hills=new T.PlaneGeometry(extent,extent,n,n)
 const attr=hills.attributes.position,uv=hills.attributes.uv
 for(let i=0;i<attr.count;i++){
  const x=attr.getX(i),z=-attr.getY(i)
  attr.setZ(i,snowHeight(x,z))
  uv.setXY(i,x/169,-z/172)
 }
 hills.computeVertexNormals()
 const ring=new T.Mesh(hills,new T.MeshLambertMaterial({map:tex.snow,color:0xb2c5d2}))
 ring.rotation.x=-Math.PI*.5;scene.add(ring)
 const b=new Batch,r=rng(275)
 // Bands of alpine firs with snow on the upper surfaces.
 for(let i=0;i<(lite?125:295);i++){
  let a=r()*Math.PI*2,rad=.918+r()*.574
  let x=Math.cos(a)*rad*79,z=Math.sin(a)*rad*89
  const h=3+r()*9,y=snowHeight(x,z)
  b.cyl(0x45463e,x,y+h*.32-1,z,.29,h*.88,5)
  for(let j=0;j<3;j++){
   const rr=h*(.24-.044*j),top=y+h*(.3+j*.218)
   b.cyl(0x293c3c,x,top,z,rr,h*.48,7,0,0,.02)
   b.cyl(0xc7d3d8,x,top+h*.054,z,rr*.85,h*.42,7,0,0,.02)
  }
 }
 b.finish(scene,false)
}
export function makeRidge(scene,level,tex,lite){
 const b=new Batch(),rand=rng(188)
 const ice=new T.MeshLambertMaterial({map:tex.snow,vertexColors:true})
 const stone=new T.MeshLambertMaterial({map:tex.rock,vertexColors:true})
 const siding=new T.MeshLambertMaterial({map:tex.wall,vertexColors:true,color:0xe7f2fe})
 const signs=[label('OBS   02','#fff3df','#b63d1c'),label('RELAY','#dae5ec','#1e3040'),label('S-07','#e3ebf2','#172738')]
 if(!lite)finishMaterial(plain,'hull',tex)
 mountain(scene,tex,lite)
 tex.snow.repeat.set(17,18)
 const floor=new T.Mesh(new T.PlaneGeometry(165,170),new T.MeshLambertMaterial({map:tex.snow,color:0xd6e1ea}))
 floor.material.onBeforeCompile=program=>{
  program.uniforms.tracks={value:tex.snowRoad}
  program.fragmentShader='uniform sampler2D tracks;\n'+program.fragmentShader.replace('#include <map_fragment>',`
    vec2 uv=vMapUv;
    vec2 p=(uv/vec2(17.,18.)-.5)*vec2(165.,170.);
    float wave=sin(p.y*.14)*.64+sin(p.y*.05)*.71;
    float lane=smoothstep(3.2,5.7,abs(abs(p.x+wave)-13.));
    vec3 snow=texture2D(map,uv).rgb;
    vec3 grain=texture2D(map,uv*3.1+vec2(.13,.23)).rgb;
    vec3 track=texture2D(tracks,(p+vec2(wave,0.))/9.).rgb;
    diffuseColor.rgb*=mix(snow,mix(snow,track,.64),1.-lane)*(.77+.39*grain.r);
  `)
 }
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const track=paint(2048,2048,c=>{
  c.scale(2048/102,2048/128);c.translate(51,64)
  c.fillStyle='#2030470d'
  for(const o of level.objects)if(!o.y&&!isFinite(o.hp)){
   for(let i=0;i<12;i++){
    const a=i**2*.012
    c.fillRect(o.left-a,o.near-a,o.w+2*a,o.d+2*a)
   }
  }
  for(let x of [-38,-13,13,38])for(let z=-60;z<60;z+=.24){
   const m=x+Math.sin(z*.13)*1.7
   c.fillStyle='#1f324337'
   for(let s of [-1,1])c.fillRect(m+s*1.19,z,.4,.139)
  }
  for(let f of level.flags){
   c.lineWidth=.23;c.setLineDash([.89,.67]);c.strokeStyle='#b64217a6';c.beginPath();c.arc(f.x,f.z,8,0,Math.PI*2);c.stroke()
  }
 })
 const decal=new T.Mesh(new T.PlaneGeometry(102,128),new T.MeshLambertMaterial({map:track,transparent:true,depthWrite:false}))
 decal.rotation.x=-Math.PI/2;decal.position.y=.01;decal.receiveShadow=true;scene.add(decal)
 const slab=new T.DodecahedronGeometry(.58,0)
 for(let o of level.objects){
  const {x,y,z,w,d,h,top,color}=o
  if(o.structural)continue
  switch(o.kind){
  case 'case':case 'drum':{
   const q=new Batch;small(q,o);o.mesh=q.finish(scene);o.mesh.position.set(x,y,z);break
  }
  case 'rock':{
   const tilt=rand()*.49
   b.add(slab,0x959da4,x,h*.34,z,w,1.03*h,d,.1,tilt,-.14,stone)
   b.add(slab,snow,x,h*.68,z,w*.87,h*.61,d*.87,.1,tilt,-.14,ice)
   break
  }
  case 'radar':{
   b.cyl(steel,x,3.5,z,3.25,7,14)
   b.cyl(trim,x,5.4,z,3.26,.72,14)
   b.cyl(snow,x,7.1,z,3.52,.27,14)
   for(let j=0;j<12;j++)b.cyl(dark,x+3.21*Math.cos(j*Math.PI/6),3.5,z+3.21*Math.sin(j*Math.PI/6),.082,7.1,5)
   array(scene,x,11,z,1.14,x>0?-1:2.5)
   break
  }
  case 'deck':case 'step':case 'parapet':
   b.box(color,x,y+h/2,z,w,h,d,0,0,0,siding)
   b.box(snow,x,top+.01,z,w+.026,.058,d+.026,0,0,0,ice)
   if(o.step)b.box(trim,x,top-.035,z,w,.07,d+.033)
   break
  case 'gabion':
   b.box(color,x,h/2,z,w,h,d,0,0,0,stone)
   b.box(snow,x,h,z,w+.05,.12,d+.05)
   for(let i=-.45;i<=.46;i+=.15)b.box(steel,x+(w>d?w*i:0),h/2,z+(d>w?d*i:0),w>d?.027:w+.05,h,d>w?.027:d+.05)
   for(let j=.13;j<1.2;j+=.249)b.box(steel,x,j,z,w+.04,.025,d+.04)
   break
  case 'post':
   b.box(steel,x,2.25,z,1,4.5,1);b.box(trim,x,1.51,z,1.08,.37,1.08)
   break
  case 'roof':
   b.box(dark,x,y+h/2,z,w,h,d)
   b.box(snow,x,top,z,w+.12,.17,d+.12)
   for(let j=-8;j<=8;j+=4){
    b.box(steel,j,4.39,0,.3,.23,20)
    b.box(0xe2f2fa,j,4.26,0,.21,.06,8,0,0,0,unlit)
   }
   b.cyl(steel,0,6,0,3.25,2,16);b.cyl(trim,0,6.52,0,3.32,.48,16)
   array(scene,0,12,0,1.62,.43)
   break
  case 'bunker':{
   b.box(color,x,y+h/2,z,w,h,d,0,0,0,siding)
   b.box(steel,x,y+.36,z,w+.04,.72,d+.04)
   b.box(trim,x,top-.54,z,w+.045,.28,d+.045)
   if(h>3.2){
    b.box(dark,x,top-.05,z,w+.29,.2,d+.29)
    b.box(snow,x,top+.07,z,w+.31,.118,d+.31)
    for(const s of [-1,1]){
     for(let i=-w/2+.17;i<w/2;i+=2.57)b.box(steel,x+i,y+h/2,z+s*d/2,.1,h,.12)
     if(w>=4){
      b.box(dark,x,top-1.53,z+s*(d/2+.025),w*.72,1.03,.11)
      b.box(0x425568,x,top-1.52,z+s*(d/2+.088),w*.7,.88,.032)
      for(let i=-2;i<=2;i++)b.box(steel,x+i*w*.136,top-1.5,z+s*(d/2+.11),.088,1.02,.052)
      b.box(snow,x,top-.92,z+s*(d/2+.15),w*.75,.1,.35)
      b.box(snow,x,1.28,z+s*(d/2+.076),3.12,.82,.08,0,0,0,signs[o.id%3])
     }
    }
   }
   break
  }
  }
 }
 for(let s of [-1,1]){
  for(let x of [-40,-12,37]){
   const z=s*53
   for(let dx of [-1.1,1.1]){
    b.rod(steel,[x+dx,0,z],[x,18,z],.116)
    b.rod(steel,[x,0,z+dx],[x,18,z],.116)
   }
   for(let i=0;i<11;i++)b.box(i%2?trim:snow,x,1.6*i,z,2.2-.14*i,.24,2.2-.14*i)
   b.cyl(dark,x,19,z,.088,8)
   b.box(0xff3520,x,23,z,.24,.24,.24,0,0,0,unlit)
  }
  b.box(0x546777,0,0,0,20,.014,20)
  for(let x of [-20,20])for(let i=-1;i<=1;i++){
   const z=s*(38+i*8)
   b.cyl(steel,x,3.6,z,.07,7.2,5)
   b.box(steel,x,7,z,1,.48,.61)
   b.box(0xffe8af,x,7,z,1.02,.37,.64,0,0,0,unlit)
  }
 }
 b.finish(scene);flagPosts(scene,level)
}
