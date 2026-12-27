import {half} from './fixtures.js'
import {charcoal,iron,zinc,ivory,amber,notice,lamp,camera,cabinet,conduit,compressor,extinguisher} from './utilities.js'
const orange=0xdb522a,oxide=0x982d1e,sides=[-1,1]
function splice(b){
 b.box(oxide,0,0,.048,.788,2.245,.084)
 b.box(0xbb351e,0,0,.097,.742,2.137,.064)
 for(let i=-4;i<=4;i++)for(const s of sides){
  b.rod(0x812d20,[s*.242,.224*i,.117],[s*.242,.224*i,.148],.072,7,true)
  b.rod(orange,[s*.242,.224*i,.147],[s*.242,.224*i,.181],.056,6,true)
 }
 for(const s of sides)b.box(orange,0,1.016*s,.116,.732,.051,.066)
 b.box(0x6c271c,0,0,.135,.539,.019,.009)
}
function access(b){
 for(const s of sides){
  b.box(0x6a3125,s*.302,0,.288,.06,8.703,.075)
  for(let j=-3;j<=3;j++)b.box(0xb24822,s*.302,j*1.333,.129,.066,.076,.31)
 }
 for(let j=0;j<25;j++)b.rod(iColor(j),[-.314,j*.348-4.15,.28],[.314,j*.348-4.15,.28],.026,6)
 for(let j=0;j<6;j++)b.hoop(orange,0,-3.037+j*1.39,.591,.426,.024,12,half)
 for(let i=-1;i<=1;i++)b.rod(oxide,[i*.381,-3.058,.742+(!i?.273:0)],[i*.381,3.956,.742+(!i?.273:0)],.022,5)
}
const iColor=i=>i%5?zinc:amber
function bearing(b){
 b.box(iron,0,.206,0,3.9,.412,3.71)
 b.box(zinc,0,.413,0,4.161,.074,3.9)
 for(let i of [-1,0,1]){
  b.rod(oxide,[i*.872,.622,-1.97],[i*.872,.622,1.97],.349,13,true)
  b.rod(orange,[i*.872,.622,-1.986],[i*.872,.622,1.986],.204,13,true)
 }
 for(let i of sides){
  b.box(0xcf421a,0,.877,i*1.667,3.676,.356,.224)
  b.plate(30,0,.884,i*1.781,3.6,.302,.023,i>0?0:Math.PI)
  b.rod(0x442319,[i*1.317,1.16,-1.751],[i*1.317,1.16,1.751],.31,13,true)
 }
}
function sill(b){
 b.box(oxide,0,-.22,0,3.829,.14,1.131)
 for(let i of sides){
  b.box(0x842819,1.689*i,-.488,0,.087,1.426,.16,0,0,i*.464)
  b.rod(orange,[-1.84,.828,i*.514],[1.84,.828,i*.514],.052)
  b.rod(orange,[-1.84,.397,i*.514],[1.84,.397,i*.514],.023)
  for(let k=-2;k<=2;k++)b.box(orange,k*.892,.357,i*.514,.061,1.086,.067)
  b.box(amber,1.722*i,-.147,.57,.273,.123,.026)
  b.box(iron,i*1.753,.117,.044,.312,.409,.425,.111)
  b.box(0xffedba,i*1.753,.086,.289,.204,.305,.017,.111,0,0,1.21)
 }
}
function truss(b){
 for(let i=0;i<14;i++){
  b.box(0xbd3c1e,i*1.434-9.349,0,0,1.578,.112,.147,0,0,i%2?.493:-.493)
 }
 b.rod(iron,[-10.118,-.619,-.352],[10.118,-.619,-.352],.071,7)
 for(let j=0;j<8;j++){
  b.box(oxide,-9.79+2.787*j,-.626,-.351,.158,.279,.223)
 }
}
function curb(b){
 b.box(iron,0,.046,.041,.479,.102,.341)
 b.box(charcoal,0,.371,.041,.346,.735,.231)
 b.box(zinc,0,.695,.041,.364,.065,.246)
 b.box(0xe5eaeb,0,.448,.158,.282,.238,.029)
 b.box(0xeda02b,0,.448,.183,.137,.246,.027)
}
function blueLight(b){
 b.box(iron,0,.131,0,.89,.237,.335)
 b.box(zinc,0,.02,0,1.065,.063,.347)
 for(let i of sides){
  b.rod(iron,[.312*i,.22,0],[.312*i,.354,0],.118,12,true)
  b.rod(0x1e6391,[.312*i,.35,0],[.312*i,.503,0],.109,12,true,.071)
  b.rod(0x519db7,[.312*i,.478,0],[.312*i,.516,0],.083,9,true)
 }
 for(let k=0;k<5;k++)b.box(charcoal,0,.078+.031*k,.178,.347,.019,.034)
}
function canopy(b){
 b.box(iron,0,0,.271,1,.164,.661,.108)
 b.box(0x315960,0,-.093,.603,1,.182,.103)
 b.box(0xaab6b6,0,-.143,.657,1,.046,.073)
 for(let i of sides)b.box(zinc,i*.421,-.203,.238,.027,.083,.579,-.554)
}
function closet(b){
 b.box(iron,0,.765,.04,1.816,1.507,.159)
 b.box(0x597478,0,.741,.129,1.702,1.296,.114)
 for(let s of sides){
  b.box(charcoal,.421*s,.767,.182,.753,1.24,.027)
  b.box(0x7a908d,.421*s,.766,.203,.707,1.188,.018)
  for(let i=0;i<4;i++)b.box(iron,.409*s,1.068+i*.063,.219,.528,.029,.027)
  b.box(zinc,.176*s,.584,.228,.143,.316,.054)
  b.box(charcoal,.176*s,.584,.26,.053,.163,.027)
 }
 b.plate(28,0,1.584,.111,.961,.484)
}
function cameraArm(b){
 b.box(charcoal,0,0,.037,.51,.767,.105)
 b.rod(zinc,[0,.047,.061],[0,.087,1.287],.066,9)
 b.rod(iron,[0,-.312,.047],[0,.069,.848],.031,6)
 b.rod(iron,[0,.052,1.239],[0,-.23,1.239],.072,10)
 b.rod(ivory,[0,-.26,1.239],[0,-.151,1.239],.199,12,true)
 b.rod(0x143641,[0,-.445,1.239],[0,-.256,1.239],.043,13,true,.16)
 b.cable(charcoal,[[0,.21,.093],[.07,.336,.56],[0,.202,1.077],[0,-.012,1.235]],.015)
}
function inspection(site,o,lite){
 const {x,z,w,d,h}=o
 for(let s of sides){
  const yaw=s>0?0:Math.PI,wall=z+s*d*.5
  site.glass(x,1.892,wall+s*(d*.023+.034),yaw,1.117,.681,1.11)
  site.place('visor',canopy,x,2.807,wall,yaw,36,null,2.863,1,1)
  site.place('lamp',lamp,x,2.594,wall+.051*s,yaw,34)
  notice(site,25,x,2.178,wall+s*.103,yaw,.861,.417,.086,26)
  notice(site,22,x+.314,1.263,wall+s*.145,yaw,.572,.287,.039,22)
  site.place('pipe',conduit,x-s*(w*.5-.239),.026,wall+s*.029,yaw,22,null,.858,.765,1)
  const face=x+s*w*.5
  site.place('visor',canopy,face,2.626,z,s*half,33,null,d*.883,.871,1)
  for(let i of sides)site.glass(face+s*.095,1.93,z+d*.174*i,s*half,d*.331,.902,1.89)
  notice(site,24,face+s*.04,.884,z,s*half,1.447,.722,.044,26)
  if(!lite){
   site.place('cooler',compressor,x-s*.925,h+.558,z+.344*s,yaw,31)
   site.place('monitor',camera,face+.04*s,2.776,z+s*d*.408,s*half,24)
   site.place('fire',extinguisher,face+s*.04,.893,z-s*d*.392,s*half,18)
   site.place('supply',cabinet,face+s*.04,1.12,z+s*d*.412,s*half,20,null,.739,1,1)
  }
 }
 site.place('siren',blueLight,x+.748,h+.197,z+d*.446,0,43)
}
export function crossing(site,g,lite){
 for(const o of g.objects){
  if(o.kind==='booth')inspection(site,o,lite)
  if(o.kind!=='pylon')continue
  const {x,z}=o
  const dir=Math.sign(x)
  for(let s of sides){
   const yaw=s>0?0:Math.PI
   const f=z+s*2.327
   site.place('sill',sill,x,5.091,z+s*2.845,yaw,44)
   notice(site,27,x,2.588,f,yaw,1.78,.882,.11,56)
   site.place('control',cabinet,x+dir*1.117,1.64,f,yaw,23)
   site.place('arm',cameraArm,x-dir*.891,4.472,f,yaw,37)
   if(lite)continue
   for(let j=0;j<3;j++)site.place('splice',splice,x+.618*s,7.841+j*9.538,f,yaw,33)
   site.place('splice',splice,x+s*1.659,3.019,z-1.451*s,s*half,34)
   site.place('junction',conduit,x+s*1.66,.056,z+1.38*s,s*half,34,null,1.77,2.717,1.23)
  }
  if(!lite)for(let i=0;i<4;i++)site.place('ladder',access,x+1.672*dir,5.011+i*8.607,z,dir*half,31)
  site.place('bearing',bearing,x,34.926,z,0,90)
  site.place('locker',closet,x-1.685*dir,0,z,-dir*half,21)
 }
 for(let s of sides){
  const z=25*s
  for(let t of sides)for(let y of [12.33,22.03,32.612])site.place('truss',truss,0,y,z+t*1.236,t>0?0:Math.PI,71)
  for(let i=-12;i<=12;i++){
   const z=i*5
   if(Math.abs(z)===25)continue
   site.place('curb',curb,12.57*s,0,z,-half*s,26)
  }
 }
}
