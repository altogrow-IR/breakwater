import {T,unlit} from './mesh.js'
import {clamp,rng} from './level.js'

const lacquer=0x273b48,tide=0x972f1f,glass=0x1e3038,light=0xe2decb,
      trim=0x79796a,rail=0x404549,signal=0xe78232

// A continuous, irregular coast. The channel east of the wharf remains
// clear for the freighter. At altitude the far range is visible through it.
function shoreline(scene,lite){
 const size=536,n=lite?92:182
 const land=new T.PlaneGeometry(size,size,n,n)
 const colour=new Float32Array(land.attributes.position.count*3)
 const pos=land.attributes.position,c=new T.Color()
 for(let i=0;i<pos.count;i++){
  const x=pos.getX(i),z=-pos.getY(i)
  const d=Math.hypot(x,z*.96),a=Math.atan2(z,x)
  const ridge=161+16*Math.sin(a*4)+9*Math.cos(a*8)+8*Math.sin(z*.091+x*.035)
  const rise=clamp((d-ridge+28)/42)
  const f=Math.cos(.127*x+.031*z)+.52*Math.sin(.268*x-.177*z)+.21*Math.cos(.42*x+.51*z)
  const g=Math.sin(x*.063-z*.057)+.61*Math.sin(.081*z+.03*x)
  const distant=clamp((d-174)/55)
  const silhouette=22+6.5*g+3.65*f+8*Math.cos(a*9)+distant*(11+9*Math.sin(7*a+.3))
  const h=-8+rise*rise*(3-2*rise)*silhouette
  pos.setZ(i,h)
  c.set(h<1?0x867861:h>31?0x485754:0x3a5049)
  c.multiplyScalar(.95+.14*f+.11*g)
  c.toArray(colour,i*3)
 }
 land.computeVertexNormals()
 land.setAttribute('color',new T.BufferAttribute(colour,3))
 const mesh=new T.Mesh(land,new T.MeshLambertMaterial({vertexColors:true}))
 mesh.material.onBeforeCompile=program=>{
  program.vertexShader=program.vertexShader.replace('#include <fog_vertex>',`#include <fog_vertex>\n#ifdef USE_FOG\n vFogDepth *= .754;\n#endif`)
 }
 mesh.rotation.x=-Math.PI*.5
 scene.add(mesh)
}
function freighter(b,lite){
 // Sloped bow and forecastle above the red antifouling stripe.
 b.box(lacquer,86,1.8,-4,16,9,103)
 b.box(tide,86,-1,-4,16.13,3.2,103)
 for(let s of [-1,1]){
  b.box(lacquer,86+s*4,1.8,52.14,1.68,9.04,12.92,0,-s*.69)
  b.box(tide,86+s*4,-1,52.14,1.77,3.2,13,0,-s*.69)
  b.box(light,86+s*7.83,6.32,-3,.109,.16,100)
  b.box(rail,86+s*7.47,6.98,-3,.101,.064,100)
  for(let z=-52;z<46;z+=4){
   b.cyl(rail,86+s*7.47,6.57,z,.066,.88,6)
   b.box(lacquer,86+s*7.92,4.8,z,.21,.64,1.3)
  }
 }
 b.box(lacquer,86,5.92,49.4,10.4,.65,5)
 b.box(lacquer,86,5.92,53,5.3,.71,4)
 const shade=[0x9f5036,0x35535a,0x3a4854,0xdbc29b,0x9a943e,0x597866]
 const random=rng(102)
 for(let z=-30;z<=42;z+=12)for(let bay=-2;bay<=2;bay++){
  const h=2+Math.floor(random()*2.4),x=86+bay*2.7
  for(let i=0;i<h;i++){
   const y=7.59+i*2.67
   b.box(shade[Math.floor(random()*shade.length)],x,y,z,2.61,2.58,11.85)
   if(lite||Math.abs(bay)!==2)continue
   const side=x+Math.sign(bay)*1.32
   b.box(rail,side,y-1.25,z,.06,.085,11.81)
   b.box(light,side,y+.32,z-3.25,.075,.39,2.21)
   for(let s of [-1,1])b.box(trim,side,y,z+s*5.67,.062,2.49,.131)
  }
 }
 b.box(light,86,11,-43,14.4,10,11.6)
 for(let y of [9,12,15,18]){
  b.box(rail,86,y-1.21,-43,15,.26,12.1)
  if(y===18)b.box(light,86,y,-43,18.53,2.61,13.61)
  for(let s of [-1,1]){
   const dx=y===18?9.3:7.25,dz=y===18?6.85:5.9
   b.box(glass,86+dx*s,y,-43,.18,1.23,10.78)
   b.box(glass,86,y,-43+dz*s,13.61,1.23,.17)
   if(!lite)for(let z=-47;z<=-39;z+=2)b.box(light,86+(dx+.135)*s,y,z,.18,1.32,.204)
  }
 }
 b.box(tide,86,12.09,-52,4.6,12.8,3.36)
 b.box(glass,86,18.5,-52,4.74,1.81,3.5)
 b.cyl(rail,86,23.3,-42,.221,8)
 b.cyl(rail,86,11.4,49,.23,11)
 b.box(light,86,24.4,-42,5.2,.14,.28)
 b.box(signal,86,27.59,-42,.44,.64,.5,0,0,0,unlit)
}
export function shipping(scene,b,lite){
 shoreline(scene,lite)
 freighter(b,lite)
 // Pipe racks, silos and service lines across the docks.
 const r=rng(952)
 for(let side of [-1,1]){
  for(let i=0;i<7;i++){
   const x=-96+i*22,z=side*(69+4*r())
   b.box(rail,x,2.6,z,1,5.2,1)
   for(let j=0;j<3;j++)b.rod(j===1?trim:0x8f7051,[x,5,z+j*.62],[x+22,5,z+j*.62],.27)
  }
  for(let i=0;i<4;i++){
   const x=65-9*i,z=side*76
   b.cyl(0x858b83,x,4,z,3.75,8,14)
   b.cyl(light,x,8.45,z,3.8,.9,14,0,0,.18)
   b.cyl(signal,x,5.8,z,3.81,.62,14)
  }
 }
 for(let z=-72;z<=72;z+=24){
  const x=-95-10*r(),height=28+18*r()
  b.cyl(rail,x,height/2,z,2.58,height,12,0,0,.68)
  for(let i=3;i<height;i+=4)b.cyl(trim,x,i,z,3.29,.22,12)
  b.cyl(tide,x,height-.4,z,1.95,.93,12)
  b.cyl(0xf77935,x,height+.25,z,.29,.43,6,0,0,1,unlit)
 }
}
