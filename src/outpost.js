import {half} from './fixtures.js'
import {rng} from './level.js'
import {charcoal,rubber,iron,zinc,ivory,amber,notice,lamp,camera,cabinet,conduit,relay,ventDoor,bundle,compressor,extinguisher} from './utilities.js'
const snow=0xe3edf1,signal=0xa3eeff,sides=[-1,1]
const red=0xbd4c28
function overhead(b){
 for(let i of [-1,0,1]){
  const y=i===-1?.12:0
  b.rod(i?i===1?red:iron:zinc,[-9.6,y,i*.263],[9.6,y,i*.263],.106,10)
  for(let j=0;j<6;j++){
   const x=j*3.6-9
   b.rod(i?ivory:iron,[x-.084,y,i*.263],[x+.084,y,i*.263],.128,10,true)
  }
 }
 for(let j=-4;j<=4;j++){
  b.box(charcoal,j*2.27,-.176,0,.132,.12,1.12)
  for(let i of sides)b.box(iron,j*2.27,.174,i*.469,.076,.718,.079)
 }
}
function servers(b){
 b.box(rubber,0,1.094,.044,.744,2.19,.099)
 for(const s of sides){
  b.box(zinc,.367*s,1.093,.081,.052,2.212,.104)
  for(let i=0;i<14;i++)b.box(rubber,.369*s,.297+i*.131,.14,.023,.023,.013)
 }
 for(let j=0;j<11;j++){
  b.box(iron,0,.157+j*.167,.099,.678,.152,.069)
  b.box(charcoal,-.083,.157+j*.167,.132,.435,.096,.012)
  for(let i=0;i<4;i++)b.box(i===j%5?amber:0x64977d,.182+.033*i,.16+j*.167,.14,.019,.021,.014,0,0,0,i===j%5?.83:.21)
  b.box(zinc,-.135,.15+j*.167,.146,.094,.019,.017)
 }
 b.plate(11,0,1.981,.137,.596,.312,1.31)
 b.cable(charcoal,[[.23,2.17,0],[.19,2.33,.096],[-.12,2.47,.11],[-.131,3.834,.103]],.044,6)
 b.cable(red,[[.165,2.17,0],[.131,2.33,.052],[-.198,2.47,.076],[-.199,3.834,.072]],.022,5)
}
function operation(b){
 b.box(charcoal,0,1.695,.058,3.17,1.882,.151)
 b.box(zinc,0,1.695,.127,3.077,1.814,.055)
 b.box(rubber,0,1.69,.166,2.996,1.73,.028)
 b.plate(10,-.514,1.778,.187,1.898,1.227,1.36)
 b.plate(11,.962,2.009,.189,.979,.752,1.23)
 b.plate(16,.962,1.382,.189,.979,.469,.52)
 for(let i=0;i<5;i++)b.box(i===3?0xff7721:signal,-1.319+.496*i,.951,.188,.403,.041,.024,0,0,0,1.14)
 b.box(iron,0,.768,.112,3.39,.194,.266)
 b.box(zinc,0,.745,.226,3.42,.123,.151)
 for(let s of sides){
  b.box(charcoal,s*1.228,.357,.08,.138,.768,.151)
  b.cable(rubber,[[s*.92,.704,.171],[s*1.012,.487,.082],[s*1.271,.133,.144],[s*1.71,.083,.156]],.022)
 }
}
function eaves(b){
 b.box(iron,0,.023,.054,4,.227,.176)
 b.box(zinc,0,-.084,.152,4,.054,.067)
 b.box(snow,0,.171,.044,4.002,.12,.29)
 const r=rng(7733)
 for(let i=0;i<14;i++){
  const x=r()*3.898-1.949
  b.rod(0xb7cddd,[x,-.067,.133],[x+.007,-.134-r()**2*.463,.165],.024+.015*r(),5,false,.003)
 }
}
function vent(b){
 b.box(iron,0,0,.018,2.253,1.311,.091)
 b.box(charcoal,0,-.018,.066,2.127,1.197,.077)
 for(let i=-4;i<=4;i++)b.box(0x788388,0,i*.12,.108,2.066,.068,.092,.361)
 for(let s of sides)b.box(iron,.474*s,0,.151,.033,1.179,.044)
 b.box(snow,.024,.704,.076,2.301,.132,.34)
}
function roofPlant(b){
 relay(b)
 b.box(snow,0,1.126,0,1.74,.109,1.442)
 b.rod(zinc,[-.499,1.091,.144],[-.499,3.481,.144],.084,9)
 b.rod(0xee6b22,[-.499,3.268,.144],[-.499,3.571,.144],.103,9,true)
 b.rod(0xff3e1a,[-.499,3.568,.144],[-.499,3.726,.144],.075,8,true,.059)
 b.box(snow,-.49,3.65,.144,.32,.076,.29)
 for(let y of [1.53,2.224,2.687])b.box(iron,-.512,y,.144,1.227,.039,.06)
 for(let s of sides){
  b.rod(charcoal,[-.494,3.15,.144],[1.264*s,.031,.55*s],.012,5)
  b.box(0xe6d9b8,-.56+s*.64,2.638,.144,.105,1.336,.11)
  b.rod(red,[-.63,2+s*.254,.16],[-.65+s*.414,2.548,.17],.027,6)
 }
}
function railing(b){
 b.rod(red,[-1.665,1,0],[1.665,1,0],.051,8)
 b.rod(iron,[-1.665,.45,0],[1.665,.45,0],.04,8)
 for(let i of [-1,0,1]){
  b.rod(iron,[i*1.618,0,0],[i*1.618,1.05,0],.038,7,true)
  b.box(zinc,i*1.618,.094,0,.141,.187,.15)
 }
}
function feed(b){
 b.hoop(zinc,0,0,0,3.316,.084,28,half)
 b.hoop(red,0,.765,0,3.316,.063,28,half)
 for(let i=0;i<24;i++){
  const a=i*Math.PI/12
  b.rod(iron,[3.31*Math.cos(a),0,3.31*Math.sin(a)],[3.31*Math.cos(a),.77,3.31*Math.sin(a)],.042,6)
 }
}
function guard(b){
 b.box(iron,0,.375,0,.392,.819,.151)
 b.plate(30,0,.38,.078,.66,.316,0,0,0,half)
 for(let y of [0,1])b.box(zinc,0,y*.789,.013,.436,.072,.164)
}
function relayStation(site,lite){
 for(let s of sides){
  site.place('pipe',overhead,0,3.941,s*6.685,0,51)
  site.place('screens',operation,s*9.489,0,s*5.855,-half*s,39)
  for(let k of sides){
   site.place('server',servers,s*4,.006,k*4-.506*k,k>0?Math.PI:0,31)
   site.place('post',guard,s*4,.235,k*4+.473*k,k>0?0:Math.PI,21)
   site.place('monitor',camera,s*4,3.312,k*4+.507*k,k>0?0:Math.PI,19)
   site.place('light',lamp,6.385*k,3.323,s*10.54,s>0?0:Math.PI,41)
   for(let j=0;j<2;j++)site.place('server',servers,9.478*s,.018,k*(3.048+j*.78),-half*s,28)
   if(!lite){
    site.place('fire',extinguisher,s*9.483,1.141,k*8.502,-half*s,19)
    site.place('eaves',eaves,s*5.21,4.855,k*10.736,k>0?0:Math.PI,37,null,2.698,1,1)
    site.place('eaves',eaves,s*10.763,4.855,k*5.21,s*half,37,null,2.698,1,1)
   }
   site.place('rackvent',vent,10.505*s,2.489,k*5.91,s*half,42)
   site.place('cooler',compressor,s*10.547,3.47,k*3.42,s*half,22)
   site.place('rail',railing,s*7.298,5.159,k*9.873,0,52,null,1.8,1,1)
   site.place('relay',roofPlant,s*7.379,5.16,k*5.06,half,49)
   site.place('drain',conduit,s*10.52,.01,k*8.917,s*half,28,null,1,1.115,1)
  }
  site.place('loom',bundle,7.27*s,4.183,0,half,33,null,1.935,1,1)
  notice(site,8,0,4.754,10.923*s,s>0?0:Math.PI,3.393,1.077,.31,69)
  notice(site,8,s*10.917,4.653,0,s*half,3.31,1.006,.32,62)
  notice(site,12,0,3.627,s*6.533,s>0?Math.PI:0,2.11,.572,.91,22)
  site.place('dish-guard',feed,28*s,7.254,26*s,0,73)
  site.place('radio-door',ventDoor,28*s,.012,26*s-3.241*s,s>0?Math.PI:0,38)
  site.place('light',lamp,28*s,2.493,26*s-3.27*s,s>0?Math.PI:0,32)
  notice(site,14,28*s,4.026,26*s-3.29*s,s>0?Math.PI:0,1.882,.926,.04)
 }
 site.place('dish-guard',feed,0,7.028,0,0,61)
}
export function outpost(site,g,lite){
 relayStation(site,lite)
 for(const {kind,x,y,z,w,h,d,top,id} of g.objects){
  if(kind==='deck'){
   for(const s of sides){
    site.place('rackvent',vent,x+4.13*s,2.356,z+Math.sign(z)*(d/2+.024),z>0?0:Math.PI,34)
    site.place('rackvent',vent,x+s*(w/2+.014),2.09,z,half*s,31,null,1.4,1,1)
   }
   continue
  }
  if(kind!=='bunker'||w<3.8||d<2.46)continue
  for(let s of sides){
   const yaw=s>0?0:Math.PI
   if(w>=4)for(let i=-3;i<=2;i++)site.glass(x+w*.136*(i+.5),top-1.53,z+s*(d*.5+.114),yaw,i===-3||i===2?w*.078:w*.136-.084,.866,1.31)
   site.place('eaves',eaves,x,top-.033,z+s*(d*.5+.15),yaw,46,null,w/4,1,1)
   site.place('eaves',eaves,x+s*(w*.5+.15),top-.033,z,s*half,43,null,d/4,1,1)
   site.place('drain',conduit,x+s*(w*.5-.224),y,z+s*(d*.5+.043),yaw,25,null,1,h/4.12,1)
   const a=x+(w*.5+.031)*s
   site.place('service',ventDoor,a,y,z+s*d*.147,half*s,41)
   site.place('light',lamp,a,y+2.49,z+s*d*.147,s*half,31)
   if(!lite&&d>4){
    site.place('supply',cabinet,a,y+1.535,z-s*1.066,s*half,23)
    site.place('cooler',compressor,a,top-.871,z-d*.279*s,s*half,36)
    notice(site,13,a+s*.04,y+1.628,z-s*1.926,half*s,.951,.478,.1,31)
   }
   if(d>=7.2)site.place('rackvent',vent,a,y+1.248,z+s*d*.392,s*half,35,null,.736,1,1)
  }
  site.place('relay',roofPlant,x-w*.127,top+.118,z+(id%2?-.136:.136)*d,half,61)
  if(!lite&&d>=7.2)site.place('relay',roofPlant,x+w*.21,top+.118,z-.166*d,0,41)
 }
}
