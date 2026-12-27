import {T,Batch,v} from './mesh.js'
import {rng,clamp} from './level.js'
import {finishMaterial} from './material.js'
import {tank} from './port.js'

const iron=0x303338,steel=0x7c7f7f,alert=0xf79226,pale=0xe1dfd4,band=0x191d22

// Use a single material and one vertex range per prop. Damaged pieces can be
// darkened and taken out of the shadow pass without a draw call per barrier.
function detailed(b,o,lite){
 const {x,y,z,w,h,d,kind,color}=o
 const turn=d>w,l=turn?d:w,f=turn?w:d
 function part(c,i,j,k,a,u,v){
  b.box(c,x+(turn?k:i),y+j,z+(turn?i:k),turn?v:a,u,turn?a:v)
 }
 if(kind==='tank'){tank(b,o,{concrete:b.mat});return}
 if(kind==='vendor'){
  const side=turn?Math.sign(-x):Math.sign(-z)
  part(color,0,h*.5,0,l,h,f)
  part(iron,0,.14,0,l+.04,.28,f+.04)
  part(0xbde7ff,0,1.5,side*f*.51,l*.88,.95,.047)
  part(0x435058,0,.5,side*f*.51,.72,.26,.074)
  for(let i=-2;i<=2;i++)for(let j=0;j<3;j++){
   part([0xd43516,0x134271,0x379c7f,0xe5c679][(j+i+4)%4],i*.195,1.22+j*.288,side*(f*.5+.05),.144,.22,.072)
  }
  return
 }
 if(kind==='counter'){
  part(0x48535c,0,h*.5,0,l,h,f)
  part(color,0,h,0,l+.16,.17,f+.15)
  part(band,.9,h+.29,0,.62,.44,.15)
  part(0x90d4e7,.9,h+.32,-.076,.49,.36,.024)
  return
 }
 if(kind==='panel'){
  part(0x353f44,0,h*.5,0,l,h,f-.15)
  for(let j=.154;j<h-.1;j+=.294){
   part(color,0,j,0,l-.07,.273,f-.04)
   part(0xb7bebe,0,j-.105,0,l-.06,.023,f)
  }
  for(let s of [-1,1]){
   part(steel,l*.475*s,h*.5,0,.16,h,f+.04)
   part(iron,l*.419*s,h*.5,0,.076,h,f+.022)
   for(let j=.15;j<h-.01;j+=.27)part(alert,l*.475*s,j,0,.165,.107,f+.069)
  }
  const segments=9
  for(let i=0;i<segments;i++){
   const q=(i-4)*.158
   part(i%2?alert:0x242219,q,h*.46+Math.abs(q)*.48,0,.159,.31,f+.026)
  }
  part(iron,0,.17,0,l,.2,f+.03)
  return
 }
 if(kind==='gabion'){
  part(0x797268,0,h*.5,0,l,h,f)
  part(0xeaf4ff,0,h,0,l+.065,.13,f+.05)
  for(let i=-.44;i<.46;i+=.15)part(iron,i*l,h*.5,0,.034,h,f+.066)
  for(let j=.13;j<1.2;j+=.2)part(steel,0,j,0,l+.04,.026,f+.049)
  return
 }
 part(color,0,h*.5,0,l,h,f*.67)
 part(0x827f74,0,.17,0,l+.02,.34,f)
 part(0x8c897c,0,.39,0,l,.12,f*.82)
 const stripe=kind==='wall'?0xdc6122:0xe7b336
 part(stripe,0,h-.16,0,l,.235,f*.684)
 for(let i=-l*.5+.22;i<l*.5;i+=.84)part(band,i,h-.16,0,.391,.24,f*.7)
 for(let s of [-1,1]){
  part(iron,l*.34*s,.12,0,.28,.23,f+.04)
  part(0xf26022,l*.38*s,h-.37,0,.34,.108,f*.73)
  if(!lite){
   part(pale,l*.38*s,h-.37,0,.123,.118,f*.75)
   part(iron,l*.36*s,h,0,.105,.066,.082)
   part(0x6d6b61,l*.482*s,h*.51,0,.024,h*.92,f*.671)
  }
 }
}

function wreckage(b,o,rand,lite){
 const {x,z,w,d,kind}=o,isTank=kind==='tank'
 if(isTank){
  b.cyl(0x352a1f,x,.025,z,4.32,.059,32)
  for(let i=0;i<27;i++){
   const a=i*6.283/27,r=3.83+rand()*.55
   b.box(i%5?0x443f39:0x461f18,x+Math.sin(a)*r,.1,z+Math.cos(a)*r,.78,.097,1.96,.19*rand(),a,(rand()-.5)*.22)
  }
 }
 for(let j=0;j<(isTank?37:lite?8:23);j++){
  const f=rand()+.12
  const k=new T.Color(o.color).multiplyScalar(.11+rand()*.5)
  b.box(k,x+(rand()-.5)*(w+.5),.019+f*.024,z+(rand()-.5)*(d+.5),f*.4,.066*f,.245*f,rand()*.2,rand()*6.28,-rand()*.21)
 }
}
export class Breaches{
 constructor(vw,g,tex,lite){
  this.groups=[];this.vw=vw
  const solid=g.objects.filter(o=>o.structural)
  if(!solid.length)return
  const b=new Batch,mat=new T.MeshLambertMaterial({vertexColors:true})
  b.mat=lite?mat:finishMaterial(mat,'structure',tex)
  const entries=[]
  let cursor=0,which=0
  function here(){
   const geos=b.groups.get(b.mat)||[]
   while(which<geos.length)cursor+=geos[which++].attributes.position.count
   return cursor
  }
  for(const o of solid){
   const start=here()
   detailed(b,o,lite)
   const stop=here()
   wreckage(b,o,rng(5664+o.id),lite)
   entries.push({id:o.id,start,stop,end:here(),visible:-1,step:-1})
   if(o.kind==='tank'){
    const r=rng(o.id*11)
    this.groups.push({id:o.id,list:Array.from({length:lite?11:26},(_,i)=>{
     const hot=i%3===0
     return {hot,phase:r(),x:o.x+r()*4-2,z:o.z+r()*4-2,m:vw.effects.acquire(hot?0xff7422:i%2?0x373432:0x231f1a,7,hot)}
    })})
   }
  }
  const mesh=b.finish(vw.scene).children[0],geometry=mesh.geometry
  mesh.name='breaches'
  geometry.computeBoundingSphere()
  const pos=geometry.attributes.position,col=geometry.attributes.color
  pos.setUsage(T.DynamicDrawUsage);col.setUsage(T.DynamicDrawUsage)
  this.grid={entries,pos,col,coords:pos.array.slice(),tints:col.array.slice()}
 }
 update(g){
  if(!this.grid)return
  const {entries,pos,col,coords,tints}=this.grid
  for(const e of entries){
   const o=g.objects[e.id],alive=o.hp>0,step=alive?Math.floor((1-o.hp/o.capacity)*5):5
   if(e.step===step)continue
   const a=e.start*3,b=e.stop*3,c=e.end*3
   if(e.visible!==alive){
    if(alive){pos.array.set(coords.subarray(a,b),a);pos.array.fill(0,b,c)}
    else{pos.array.fill(0,a,b);pos.array.set(coords.subarray(b,c),b)}
    pos.addUpdateRange(a,c-a);pos.needsUpdate=true
    this.vw.renderer.shadowMap.needsUpdate=true
    e.visible=alive
   }
   if(alive){
    for(let i=a;i<b;i++)col.array[i]=tints[i]*(1-step*.118)
    col.addUpdateRange(a,b-a);col.needsUpdate=true
   }
   e.step=step
  }
  for(const entry of this.groups){
   const o=g.objects[entry.id]
   if(o.hp>0)continue
   const age=g.time-o.brokenAt,fade=clamp((44-age)/17)
   if(fade===0)continue
   for(const {x,z,hot,phase,m} of entry.list){
    const t=(age*(hot?.67:.16)+phase)%1
    if(hot){
     const flicker=.85+.26*Math.sin(age*13+phase*20)
     m.scale.set(5,6+t*4,1)
     m.position.set(x,1.24+3.83*t*flicker,z)
     m.material.opacity=(1-t)*fade*flicker
    }else{
     const size=5+16*t
     m.position.set(x+t*t*12,2.78+28*t,z-t*1.6)
     m.material.rotation=t*2+phase*4;m.scale.setScalar(size)
     m.material.opacity=(1-t)*.94*fade
    }
    m.layer.add(m)
   }
  }
 }
}
