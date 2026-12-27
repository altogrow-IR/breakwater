import {half} from './fixtures.js'
import {rng} from './level.js'
import {charcoal,rubber,iron,zinc,ivory,amber,notice,lamp,camera,cabinet,conduit,relay,bundle,compressor,extinguisher} from './utilities.js'

const mint=0x8bf9d1,navy=0x172c38,exit=0x235449,blue=0x61ccdb,sides=[-1,1]
function timetable(b){
 b.box(rubber,0,.011,0,3.696,1.254,.237)
 for(const s of sides){
  b.box(zinc,0,.562,s*.109,3.69,.067,.067)
  b.box(exit,-1.379*s,-.015,.111*s,.837,1.03,.049)
  b.plate(16,.43*s,-.012,.131*s,2.667,1.039,1.53,s<0?Math.PI:0)
  b.plate(12,-1.364*s,.245,.145*s,.82,.398,1.37,s<0?Math.PI:0)
  b.plate(18,-1.364*s,-.266,.145*s,.82,.398,1.39,s<0?Math.PI:0)
  b.box(iron,s*1.478,.97,0,.062,.784,.082)
 }
}
function ceiling(b){
 b.box(iron,0,0,0,5.198,.186,1.214)
 b.box(rubber,0,-.106,0,5.069,.049,1.142)
 for(let i=0;i<12;i++)b.box(zinc,0,-.166,-.485+i*.088,4.93,.036,.045,.21)
 for(let s of sides){
  b.box(zinc,s*1.466,.216,0,.058,.612,1.212)
  b.box(0xc1e4e8,0,-.074,s*.708,5.18,.066,.074,0,0,0,1.16)
 }
}
function ticket(b){
 b.box(0x1d3640,0,1.103,.042,1.327,2.212,.151)
 b.box(0x465357,0,1.087,.112,1.22,2.135,.191)
 b.plate(18,0,1.857,.211,1.146,.453,1.21)
 b.box(0xb8c6c1,0,1.292,.171,1.18,.658,.128)
 b.box(rubber,-.102,1.268,.226,.877,.608,.045)
 b.plate(19,-.106,1.292,.255,.806,.516,1.51)
 b.box(iron,0,.824,.161,1.243,.19,.218)
 b.box(zinc,0,.875,.224,1.21,.112,.194,-.277)
 b.box(rubber,-.044,.452,.193,.61,.235,.12)
 b.box(mint,0,.495,.26,.485,.037,.023,0,0,0,.721)
 b.box(0xd8d3ad,0,.424,.247,.184,.032,.133,.447)
 for(let i=-1;i<2;i++){
  b.box(navy,.43,1.257+i*.161,.264,.217,.121,.049)
  b.box(i===0?amber:blue,.43,1.266+i*.161,.299,.101,.014,.022,0,0,0,.65)
 }
 b.box(zinc,0,.158,.184,1.17,.273,.16)
 for(let i=0;i<5;i++)b.box(charcoal,0,.076+i*.037,.271,.91,.014,.014)
}
function tokens(b){
 b.box(iron,0,0,.026,1.228,.785,.062)
 b.box(charcoal,0,-.102,.048,1.19,.496,.036)
 b.box(0x2d7785,0,.22,.048,1.186,.274,.044)
 b.plate(18,0,.198,.074,.87,.265,.86)
 for(let i=-3;i<=3;i++){
  b.box(zinc,i*.145,-.036,.072,.093,.16,.031)
  b.box(amber,i*.145,-.166,.081,.107,.047,.043,0,0,0,1.174)
 }
}
function gate(b){
 b.box(0x32444c,0,.77,0,.427,.56,1.345)
 b.box(zinc,0,1.044,.012,.386,.073,1.36)
 b.box(rubber,0,1.073,0,.33,.086,1.3)
 b.box(blue,0,1.125,-.354,.176,.018,.194,0,0,0,1.72)
 for(let s of sides){
  b.box(zinc,0,.895,s*.68,.419,.321,.071)
  b.box(navy,0,.921,s*.726,.316,.202,.034)
  b.box(mint,0,.921,s*.747,.166,.043,.018,0,0,0,1.28)
  b.box(0x365160,s*.215,.862,.038,.024,.288,1.047)
 }
}
function counterDisplay(b){
 b.box(0x174a53,0,.576,.019,4.862,.789,.067)
 b.box(0x49767b,0,.771,.051,4.841,.18,.019)
 b.box(mint,0,1.046,.033,4.837,.054,.078,0,0,0,.653)
 b.box(iron,0,.136,.016,4.887,.194,.069)
 for(let i=-2;i<=2;i++)b.box(navy,i*.965,.568,.061,.047,.798,.044)
 b.plate(18,0,.571,.066,.856,.429,.74)
 for(let s of sides)b.plate(22,s*1.431,.476,.073,.549,.27,.4)
}
function pedestrian(b){
 b.box(rubber,0,0,.021,3.043,1.568,.094)
 b.box(zinc,0,0,.078,2.965,1.478,.065)
 b.plate(17,0,0,.116,2.912,1.424,.862)
 b.box(0xd5eff2,0,.792,.136,2.996,.057,.128,0,0,0,1.11)
}
function slats(b){
 b.box(iron,0,0,0,1.02,3.25,.162)
 b.box(navy,0,0,.035,.945,2.911,.123)
 for(let i=0;i<18;i++){
  b.box(0x45545b,0,1.37-i*.163,.102,.936,.126,.033,.054)
  b.box(0x69787b,0,1.308-i*.163,.119,.936,.016,.012)
 }
 b.box(0x3b4749,0,.02,.122,.925,.236,.021)
 b.plate(0,0,.024,.136,.159,.201,.24)
}
function vertical(b){
 b.box(iron,0,0,.013,.241,17.43,.198)
 b.box(0x253846,0,0,.119,.186,17.2,.027)
 b.box(0x89b0c6,0,.014,.139,.027,17.156,.036,0,0,0,.076)
 for(let i=-2;i<=2;i++)b.box(zinc,0,i*3.284,.1,.304,.056,.217)
}
function ledge(b){
 b.box(0x374653,0,0,.075,1,.165,.269)
 b.box(0x1c2a36,0,.116,.032,1,.092,.118)
 b.box(0x60717b,0,.057,.195,1,.035,.033)
}
function drain(b){
 b.box(iron,0,.016,0,1.13,.025,.481)
 b.box(0x141e24,0,.031,0,1.076,.013,.447)
 for(let i=0;i<17;i++)b.box(0x4b5656,-.494+i*.061,.046,0,.028,.026,.454)
 b.box(zinc,0,.05,0,1.104,.019,.021)
}
function notices(b){
 const r=rng(58)
 for(let i=0;i<6;i++){
  const a=(r()-.5)*4.72
  b.plate(i%3===0?20:21,a,.025+i*.002,(r()-.5)*3,.298,.189,.12,r()*6,-half)
 }
}
function board(b){
 b.box(iron,0,0,0,4.41,2.26,.103)
 b.plate(16,0,0,.059,4.262,2.131,1.39)
}
function hall(site,o,lite){
 const {x,z}=o
 const dir=-Math.sign(x)
 site.place('direction',timetable,x,3.313,z+4.821*dir,half,43)
 site.place('direction',timetable,x,3.408,z-4.921*dir,half,46,null,.8,.819,1)
 for(let s of sides){
  const yaw=s>0?Math.PI:0
  // Wall-mounted geometry projects a maximum of 32 cm into a room.
  // Rows sit against the solid masonry on either side of the exits.
  const wall=z+8.59*s
  const offset=x+dir*s*5.51
  site.place('board',board,offset,2.151,z+s*8.525,yaw,41)
  const dx=x-dir*s*5.49
  for(let i=-1;i<=1;i++){
   site.place('machine',ticket,dx+i*1.36,0,wall,yaw,29)
   if(!lite)site.place('ticket-head',tokens,dx+i*1.36,2.76,wall,yaw,23)
  }
  site.place('cctv',camera,x+dir*s*3.222,3.37,wall,yaw,24)
  site.place('fire',extinguisher,x-dir*s*2.744,1.096,wall,yaw,24)
  site.place('roommap',pedestrian,x+dir*s*5.33,1.812,z+s*9.435,s<0?Math.PI:0,37)
  for(let i of sides){
   site.place('ventilation',ceiling,x+i*4.624,4.262,z+s*2.826,0,37)
   if(!lite)site.place('flyers',notices,x+i*4.122,0,z+s*3.821,half*s,15)
  }
  const k=s<0?20:21
  notice(site,k,x-dir*s*5.34,1.842,z+s*9.445,s<0?Math.PI:0,3.887,1.944,.873,34)
  notice(site,k,x+8.682*dir,2.016,z+s*8.065,-dir*half,.822,.52,.641,20)
  const y=dir>0?half:-half
  site.place('map',pedestrian,x-dir*8.694,1.625,z+s*7.001,y,32,null,.729,.774,.8)
  site.place('light',lamp,x+9.59*dir,3.93,z+s*4.856,y,30)
 }
}
function tower(site,o,lite){
 const {x,z,w,d,y,h,id}=o,base=o.kind==='upper'?4.8:4.2
 const face=(yaw,n,length)=>{
  const a=Math.sin(yaw),c=Math.cos(yaw)
  const X=x+a*n,Z=z+c*n
  const count=Math.floor((length-.92)/2.38)
  if(!y){
   for(let i=0;i<=count;i++){
    const edge=-length/2+.5+2.38*i
    const size=Math.min(length/2-.37-edge,2.38)-.085
    if(size<.12)continue
    if(i===Math.floor(count*.47)&&id%4===2&&size>1.9)site.place('closed',slats,X+c*(edge+size/2)+a*.194,1.966,Z-a*(edge+size/2)+c*.194,yaw,36,null,size,1,1)
    else site.glass(X+c*(edge+size/2)+a*.155,1.86,Z-a*(edge+size/2)+c*.155,yaw,size,2.914,2.7)
   }
   for(let i of sides){
    const off=i*(length/2-.33)
    site.place('drainpipe',conduit,X+c*off+a*.135,0,Z-a*off+c*.135,yaw,19)
   }
   if(id%3===2&&length>9)site.place('cctv',camera,X+c*2+a*.147,3.216,Z-a*2+c*.147,yaw,24)
  }
  if(!lite){
   for(let i=-length*.5+1.4;i<length*.5;i+=3.91){
    site.place('mullion',vertical,X+c*i+a*.083,base+(h+y-base)/2,Z-a*i+c*.083,yaw,42,null,1,(h+y-base)/17.43,1)
   }
   for(let j=1;j<8;j++)site.place('ledge',ledge,X,base+(h+y-base)*j/8,Z,yaw,53,null,length,1,1)
   for(const i of sides)site.place('cooler',compressor,X+c*length*.347*i,7.29,Z-a*length*.347*i,yaw,29,null,1.22,1.17,1)
  }
 }
 const sx=-Math.sign(x),sz=-Math.sign(z)
 face(half*sx,w*.5,d)
 face(sz>0?0:Math.PI,d*.5,w)
 if(Math.abs(x)<32)face(-half*sx,w*.5,d)
 if(Math.abs(z)<47)face(sz>0?Math.PI:0,d*.5,w)
 if(!lite){
  for(let i of sides)site.place('roof',relay,x+i*w*.366,h+y+.283,z,0,66,null,1.81,1.82,1.67)
 }
}
function pier(b){
 for(let i of sides){
  b.rod(iron,[.804*i,.18,.164],[.804*i,7.53,.164],.081,7)
  for(let y of [.64,2.16,4.237,6.262])b.rod(zinc,[.804*i,y-.051,.164],[.804*i,y+.051,.164],.094,8,true)
 }
 b.box(charcoal,0,1.876,.087,1.368,1.983,.106)
 b.plate(21,0,2.343,.149,1.295,.815,.76)
 b.plate(20,0,1.423,.149,1.295,.815,.67)
 b.box(0xafe4f7,0,2.91,.136,1.442,.066,.166,0,0,0,1.211)
 b.plate(30,0,.614,.13,2.22,.369,.06)
}
function machine(b){
 b.plate(0,.42,.787,.057,.222,.135)
 b.box(0x64ccdb,-.036,2.031,.041,1.11,.078,.083,0,0,0,1.51)
 b.box(0x73afbd,0,1.484,.016,1.128,.965,.016,0,0,0,.18)
 b.box(charcoal,.421,.904,.032,.177,.359,.082)
 b.box(mint,.416,1.031,.083,.132,.048,.021,0,0,0,.967)
 for(let i=0;i<5;i++)for(let j=0;j<3;j++){
  const color=[0xad422d,0x438c96,0xb7cab3,0xe8c06b][(i+j)%4]
  const x=(i-2)*.195,y=1.127+j*.29
  b.rod(color,[x,y,.101],[x,y+.165,.101],.06,8,true)
  b.rod(ivory,[x,y+.165,.101],[x,y+.189,.101],.053,6,true,.031)
  b.rod(ivory,[x,y+.063,.101],[x,y+.115,.101],.061,8)
  b.box(blue,x,y-.036,.081,.11,.015,.044,0,0,0,.674)
 }
}
export function arcade(site,g,lite){
 for(const o of g.objects){
  const {x,z,kind,d,w}=o
  if(kind==='tower'||kind==='upper'){
   tower(site,o,lite)
   if(kind==='upper')hall(site,o,lite)
  }
  if(kind==='pier'){
   for(let s of sides){
    site.place('concrete',pier,x,0,z+s*2.263,s>0?0:Math.PI,38)
    site.place('switch',cabinet,x+1.241*s,1.53,z-1.59,s*half,24)
   }
  }
  if(kind==='vendor'){
   const rot=d>w?-half*Math.sign(x):z<0?0:Math.PI
   site.place('vend',machine,x+Math.sin(rot)*.518,0,z+Math.cos(rot)*.518,rot,19,o)
  }
  if(kind==='counter')for(let s of sides){
   site.place('faces',counterDisplay,x+s*(w*.5+.016),0,z,s*half,26,o)
   if(!lite)site.place('gate',gate,x,.18,z+1.121*s,0,19,o)
  }
 }
 for(let s of sides){
  for(let i=-2;i<=2;i++){
   const x=10.781*s
   site.place('drains',drain,x,0,11.485*i+(i>=0?16.39:-13.29),half,26)
  }
  for(let x=-31;x<27;x+=10)site.place('overhead',bundle,x,7.884,3.676*s,0,48,null,1,.48,1)
 }
}
