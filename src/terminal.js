import {T} from './mesh.js'
import {half} from './fixtures.js'
import {charcoal,iron,zinc,ivory,amber,vermillion,roller,notice,lamp,camera,cabinet,conduit,relay,ventDoor,bundle,compressor,extinguisher} from './utilities.js'

const sides=[-1,1]
function lockset(b){
 b.box(charcoal,0,1.4,.004,.084,2.46,.054)
 for(let i of sides){
  const x=i*.649
  b.box(iron,x,1.416,.011,1.194,2.386,.027)
  for(let y of [.5,1.09,1.69,2.284]){
   b.box(0x4d5356,x,y,.024,1.082,.486,.033)
   b.box(zinc,x,y+.23,.053,1.012,.034,.032,.35)
   b.box(charcoal,x,y-.209,.049,1.0,.035,.035,-.11)
   for(const t of sides)b.box(iron,x+t*.526,y,.039,.042,.461,.029)
  }
  for(const j of [-1,1]){
   const l=x+j*.358
   b.rod(zinc,[l,.146,.109],[l,2.682,.109],.03,8,true)
   for(const y of [.202,.77,2.017,2.593]){
    b.box(charcoal,l,y,.083,.133,.096,.112)
    b.rod(ivory,[l,y-.028,.109],[l,y+.028,.109],.044,7,true)
   }
   b.box(zinc,l,1.146,.152,.117,.138,.079)
   b.box(iron,l-j*.121,1.147,.185,.269,.049,.034,0,0,-j*.131)
   b.box(ivory,l-j*.236,1.162,.196,.113,.06,.043)
  }
  for(const y of [.31,1.33,2.42]){
   b.box(zinc,i*1.189,y,.087,.238,.106,.056)
   b.rod(iron,[i*1.276,y-.121,.085],[i*1.276,y+.121,.085],.044,7,true)
  }
 }
 b.plate(7,.629,2.26,.076,.613,.316)
 b.plate(2,-.672,.528,.076,.577,.282)
 b.plate(0,.643,1.665,.077,.411,.201)
 b.plate(30,-.644,2.31,.078,.58,.132)
}
// A cargo side has trapezoidal pressed channels. One continuous strip gives
// a true silhouette in raking light with just two vertices per edge.
function fluting(){
 const pos=[],uv=[],idx=[]
 const step=11.39/32
 for(let i=0;i<32;i++){
  const base=-5.695+i*step
  for(const [a,z] of [[.09,.009],[.24,.051],[.47,.051],[.59,.009]]){
   const x=base+a*step,at=pos.length/3
   pos.push(x,.181,z,x,2.613,z)
   uv.push(i/32,0,i/32,1)
   if(at>0)idx.push(at-2,at,at-1,at,at+1,at-1)
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals()
 return g
}
const skin=fluting()
function lugs(c){
 return b=>{
  b.add(skin,c,0,0,0)
  for(let i of sides){
   b.box(iron,5.8*i,1.4,.065,.101,2.534,.048)
   for(let j of [.114,2.671]){
    b.box(0x595449,5.756*i,j,.057,.219,.168,.058)
    b.box(0x151b1d,5.756*i,j,.091,.131,.068,.021)
   }
   b.plate(30,5.256*i,.311,.062,.687,.124)
   b.plate(30,5.256*i,2.475,.062,.687,.124)
  }
  b.plate(7,4.691,2.13,.059,1.35,.492)
  b.plate(0,5.021,1.653,.059,.61,.313)
 }
}
function rig(b){
 for(let i of sides){
  b.box(0x473c2d,.612*i,.791,.086,.142,1.677,.197)
  b.cable(i>0?vermillion:zinc,[[.734*i,2.93,-.26],[.734*i,2.91,.126],[.734*i,2.79,.207],[.734*i,.574,.207],[.711*i,.367,.29],[.651*i,.209,.385],[.364*i,.193,.418],[.28*i,.213,.418]],.091,10,13)
  for(const y of [.539,1.289,2.082,2.72]){
   b.rod(charcoal,[.734*i,y-.049,.207],[.734*i,y+.049,.207],.133,10,true)
   if(y>1&&y<2)b.rod(amber,[.734*i,y-.062,.207],[.734*i,y-.046,.207],.14,10,true)
  }
  b.rod(zinc,[.27*i,.196,.418],[.55*i,.196,.418],.124,12,true)
  b.rod(zinc,[.432*i,.21,.422],[.432*i,.684,.422],.036,7,true)
  b.hoop(vermillion,i*.436,.64,.422,.17,.021,12,half)
  for(let j=0;j<3;j++)b.box(vermillion,.436*i,.64,.422,.357,.026,.018,0,Math.PI/3*j)
 }
 b.box(charcoal,0,1.363,.049,1.037,.665,.125)
 b.plate(2,0,1.362,.115,.98,.514,.1)
 b.box(zinc,0,2.258,.043,1.119,.584,.098)
 b.plate(23,0,2.255,.098,1.086,.552)
}
function tankTop(b){
 for(let y of [9.302,9.887]){
  b.hoop(iron,0,y,0,4.044,.042,36,half)
 }
 b.hoop(zinc,0,9.075,0,4.092,.107,36,half)
 for(let j=0;j<7;j++){
  b.hoop(zinc,4.089,2.867+j*1.128,0,.491,.024,13,half)
 }
 for(let j=-1;j<=1;j++)b.rod(zinc,[4.094+.495*Math.cos(j),2.894,.492*Math.sin(j)],[4.094+.495*Math.cos(j),9.741,.492*Math.sin(j)],.026,5)
 b.cable(zinc,[[.31,9.89,0],[.51,10.715,0],[.76,10.82,0],[.899,10.76,0],[1.088,10.321,0]],.135,9)
 b.rod(0x282620,[0,.09,4.094],[0,8.98,4.094],.114,10)
 b.rod(0x802b22,[0,1.309,4.11],[0,2.74,4.11],.135,10)
 b.plate(2,0,5.414,4.076,1.722,.856)
 b.plate(2,0,5.414,-4.076,1.722,.856,0,Math.PI)
}
function craneGear(b){
 for(const s of sides){
  b.box(iron,0,0,1.09*s,2.12,.263,.225)
  for(let i of sides){
   b.rod(iron,[i*.707,-.772,s*.879],[i*.707,-.772,s*1.214],.331,12,true)
   b.rod(zinc,[i*.707,-.772,s*1.206],[i*.707,-.772,s*1.248],.146,10,true)
  }
  b.plate(30,0,.32,1.082*s,2.04,.312,0,s>0?0:Math.PI)
  for(let j=0;j<9;j++){
   b.box(0x983819,-.043,1.52+j*1.51,s*.901,1.79,.161,.069)
   b.box(0xe77335,-.801,1.523+j*1.51,s*.95,.098,.178,.052)
   b.box(0xe77335,.798,1.523+j*1.51,s*.95,.098,.178,.052)
  }
 }
}
function roofTruss(b){
 for(const s of sides){
  b.box(iron,0,.0,s*.248,17.8,.19,.141)
  b.box(zinc,0,1.07,s*.248,17.8,.161,.141)
  for(let i=0;i<14;i++){
   b.box(iron,-8.195+i*1.261,.54,s*.248,1.588,.11,.091,0,0,i%2?.66:-.66)
  }
 }
 b.box(0x222d32,0,-.156,0,11.4,.187,.566)
 for(let i=0;i<7;i++)b.box(0xffe7ae,(i-3)*1.58,-.259,0,1.38,.06,.38,0,0,0,.921)
 b.cable(charcoal,[[-8.91,0,.204],[-6,-.71,.177],[-4,-.497,.185],[-3.243,.13,.191]],.034)
}
export function terminal(site,g,lite){
 const flank=half
 for(const o of g.objects){
  const {x,y,z,d,w,color}=o
  if(o.kind==='cargo'){
   if(lite)continue
   const turned=d>w
   for(const s of sides){
    const face=(turned?half:0)+(s===1?0:Math.PI)
    site.place('lockset',lockset,x+(turned?0:s*5.907),y,z+(turned?-s*5.907:0),face+half,18)
    site.place('rib'+color,lugs(color),x+(turned?s*1.374:0),y,z+(turned?0:s*1.374),face,26)
   }
  }else if(o.kind==='tank'){
   site.place('crown',tankTop,x,0,z,0,55,o)
   for(const k of [0,Math.PI,half+.717]){
    site.place('fuel',rig,x+Math.sin(k)*4.027,0,z+Math.cos(k)*4.027,k,35,o)
   }
  }else if(o.kind==='column'&&o.h>10){
   site.place('rails',craneGear,x,.987,z,0,49)
   site.place('crane-panel',cabinet,x-.879,1.424,z,-half,22)
  }else if(o.kind==='shed'){
   const wall=x+w/2
   for(const s of sides){
    site.place('roller',roller,wall,0,z+4.25*s,flank,55)
    site.place('light',lamp,wall,4.054,z+4.25*s,flank,42)
    site.place('drain',conduit,wall,0,z+9.66*s,flank,25,null,1,1.65,1)
    if(!lite)site.place('cooler',compressor,wall,2.666,z+7.831*s,flank,31)
   }
   for(let i=-4;i<=4;i++)site.glass(wall+.101,5.296,z+i*2,flank,1.869,1.614,2.4)
   site.place('service',ventDoor,wall,0,z+.01,flank,41)
   site.place('supply',cabinet,wall,1.49,z-1.226,flank,24)
   site.place('roof',relay,x,7.25,z+4,0,68)
   site.place('monitor',camera,wall,4.14,z-8.371,flank,34)
   notice(site,1,wall+.049,3.327,z,flank,2.413,1.198,.19,50)
   notice(site,9,wall+.218,1.794,z+.368,flank,.452,.24,0,11)
  }
 }
 for(const s of sides){
  site.place('crossmember',roofTruss,0,7.827,s*3.285,0,70)
  for(let x of [-9,9]){
   site.place('fire',extinguisher,x+.45,1.229,s*7,half,23)
   notice(site,0,x,2.197,s*7+.46,0,.745,.39)
   site.place('cctv',camera,x,4.605,s*7+.458,0,24)
  }
  site.place('loom',bundle,0,7.609,s*7.557,0,47,null,1.69,1,1)
  site.place('loom',bundle,9*s,7,.03,half,42,null,1.399,1,1)
 }
}
