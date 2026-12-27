import {T} from './mesh.js'
import {half} from './fixtures.js'
import {rng} from './level.js'
import {iron,zinc,charcoal} from './utilities.js'

const circle=Math.PI*2
// Nonuniform prisms with a chipped shoulder. Face normals are intentionally
// split here so the exposed aggregate catches light as the camera moves.
export function chip(random,n=6){
 const rings=[],mesh=[]
 for(let i=0;i<n;i++){
  const angle=(i+random()*.32)*circle/n,r=.39+random()*.18
  const x=r*Math.cos(angle),z=r*Math.sin(angle),h=.58+random()*.42
  const inset=.61+random()*.31
  rings.push([[x*.81,-.12,z*.84],[x,h*.59,z],[x*inset,h,z*inset]])
 }
 const face=(a,b,c)=>mesh.push(...a,...b,...c)
 for(let i=0;i<n;i++){
  const l=rings[i],r=rings[(i+1)%n]
  face([0,-.12,0],l[0],r[0]);face([0,1.04,0],r[2],l[2])
  for(let k=0;k<2;k++){
   face(l[k],l[k+1],r[k]);face(r[k],l[k+1],r[k+1])
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(mesh,3));g.computeVertexNormals()
 return g
}

function collapse(b,type,lite){
 const random=rng(87459+type.charCodeAt(1)),metal=type==='metal',box=type==='timber',stone=type==='stone'
 const forms=Array.from({length:5},(_,i)=>chip(random,i+4))
 const ramp=metal?[zinc,0x35404a,0x5b554a,0x793621,iron]:
  box?[0x735639,0x543c29,0x92734c,0x987d5c,charcoal]:
  stone?[0x807869,0x685b4b,0x514c43,0x8d8475,0x645e55]:
  [0x9a9489,0x534d44,0x85837b,0xb3ad9f,0x716d68]
 const total=lite?12:36
 for(let j=0;j<total;j++){
  const big=j<5
  const x=big?-1.72+j*.82+random()*.26:(random()-.5)*4.75
  const z=(random()-.5)*(big?.51:1.98)
  let w=big?.62+random()*.25:.08+random()**2*.38
  const height=(big?.178:.096)*(.27+random()*.73)
  const tilt=random()*Math.PI
  const color=ramp[j%ramp.length]
  if(metal||box){
   b.box(color,x,height*.42,z,w,metal?.038:.067,w*(metal?.48:.22),.11,tilt,.24*(random()-.5))
  }else b.add(forms[j%5],color,x,.008,z,w,height,w*(random()*.56+.4),.036,tilt,.091*(random()-.5))
  if(!lite&&big&&!box&&!metal){
   b.add(forms[(j+1)%5],0x5b5954,x+.09,.01,z+.078,w*.68,height*.68,.425,.062,-tilt,.07)
  }
 }
 if(box){
  b.box(0x62533f,-.51,.047,.086,.06,.035,1.04,.051,.46)
  b.box(0x9d804d,.36,.097,.024,1.75,.046,.189,.03,.19,-.041)
  b.box(iron,.14,.036,-.24,1.22,.046,.045,.03,-.79)
  b.plate(4,.425,.14,.007,.35,.166,0,-.13,-half)
 }else{
  for(const s of [-1,1]){
   if(!lite)b.cable(metal?0x313134:0x693b26,[[-1.68,.036,s*.18],[-1.53,.145,s*.14],[-.599,.129,s*.19],[-.32,.079,s*.052],[.12,.032,s*.063]],.018,5,7)
   if(!box&&!stone)b.box(s>0?0x442821:0x9f4d27,s*.78,.123,s*.28,.496,.053,.133,.12,s*.71,.091)
   if(metal){
    b.box(iron,s*.913,.103,-.12,.19,.098,1.41,.11,-s*.84)
    for(let j=0;j<3;j++)b.box(j?zinc:charcoal,-s*1.122,.071+j*.043,.069,.832,.026,.27,-.065,.5+s*j*.217,.11)
   }
   if(stone&&!lite)for(let j=0;j<3;j++)b.rod(iron,[.116,.145,s*.082*j],[1.547,.153,s*.131*j],.013,4)
  }
 }
}
function wreck(b){
 const random=rng(84472)
 b.rod(0x2c251d,[0,-.05,0],[0,.032,0],4.15,39,true)
 for(let j=0;j<29;j++){
  const a=j*circle/29,r=3.68+random()*.43
  const dx=Math.sin(a),dz=Math.cos(a)
  const tilt=.085+random()*.22
  b.box(j%4?0x3c3b38:0x793524,r*dx,.11+random()*.08,r*dz,.81,.084,1.6,tilt,a,.151*(random()-.5))
  if(j%4===1)b.box(zinc,r*dx,.173,r*dz,.064,.053,1.933,-tilt,a)
  if(j%2===0)b.box(0x2a2727,r*dx,.123,r*dz,.93,.283,.038,.31,a,.21)
 }
 for(let i=0;i<34;i++){
  const a=random()*circle,r=random()*4.79
  b.box(i%4?0x53504a:charcoal,r*Math.sin(a),.056,r*Math.cos(a),.49,.053,.29,.145,random()*6,.035)
 }
 for(const s of [-1,1])b.cable(iron,[[s*2.7,.032,-2],[s*3.434,.191,-.61],[s*4.246,.127,.872],[s*3.5,.349,1.43]],.073)
}
function glass(b,standing){
 const random=rng(307)
 const pos=[],back=[]
 for(let i=0;i<(standing?43:163);i++){
  const x=(random()-.5)*5.27
  const size=.037+.36*random()**1.75
  let z=(random()-.5)*(1+random()*1.63)
  let y=.019+random()*.038
  if(standing){y=i%2?3.613:0;z=0}
  const a=[x-size*.5,y,z],d=[x+size*.5,y,z]
  const tip=[x+(random()-.5)*size,y+(standing?(i%2?-1:1)*size:.026),z+(standing?.029:(i%2?-1:1)*size)]
  const dst=i%4===0?back:pos
  dst.push(...a,...d,...tip,...tip,...d,...a)
 }
 for(const [j,array] of [pos,back].entries()){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(array,3));g.computeVertexNormals()
  b.add(g,j?0x80afbd:0x3b6270,0,0,0,1,1,1,0,0,0,j?.64:.29)
 }
}
function cracks(b){
 const r=rng(775)
 for(let i=0;i<6;i++){
  const path=[[0,0,0]]
  const a=i*circle/6
  for(let j=1;j<5;j++){
   const x=Math.cos(a+r()*.43)*j*.118,y=Math.sin(a+r()*.54)*j*.09
   b.rod(0x282424,path[j-1],[x,y,0],.017-.0027*j,4)
   path.push([x,y,0])
   if(j===2)b.rod(0x352f2c,[x,y,0],[x*.57+.17,y+.157,0],.008,4)
  }
 }
}
export function debris(site,g,lite){
 for(const o of g.objects){
  if(!Number.isFinite(o.hp))continue
  const {kind,id,x,z,w,d,h}=o,owner={id,broken:true}
  if(kind==='tank'){
   site.place('wreck',wreck,x,0,z,0,110,owner)
   continue
  }
  if(kind==='glass'){
   site.place('shards',b=>glass(b,false),x,0,z,half,35,owner)
   if(!lite)site.place('teeth',b=>glass(b,true),x,0,z,half,34,owner)
   continue
  }
  const wood=kind==='case',fence=kind==='gabion',wall=['wall','barrier','divider','bollard'].includes(kind)
  const profile=wood?'timber':fence?'stone':wall?'aggregate':'metal'
  const angle=d>w?half:0,length=Math.max(w,d),width=Math.min(w,d)
  const shrink=kind==='drum'?.42:wood?.77:1
  site.place(profile,b=>collapse(b,profile,lite),x,.003,z,angle+(id%2)*Math.PI,66,owner,
    Math.max(.284,length/4),shrink,Math.min(1.43,.64*width+.53)*shrink)
  if(wall&&!lite){
   for(const s of [-1,1])site.place('cracks',cracks,x+(d>w?s*width*.341:0),h*.509,z+(d>w?0:s*width*.341),angle,22,{id,damage:true},1,.76,1)
  }
 }
}
