import {T,Batch,label,unlit} from './mesh.js'
import {lens} from './fieldkit.js'
const iron=0x42494b,dark=0x15191d,gray=0x35383b,bright=0x8a918f,green=0x555c40,orange=0xda5925
const half=Math.PI*.5
const ring=(b,col,z,radius,depth,y=0)=>b.cyl(col,0,y,z,radius,depth,28,half)
const bore=(b,z,size,y=0)=>ring(b,0x070808,z,size,.004,y)
function plate(b,s,text,bg,x,y,z,w,h){
 const mat=label(text,'#e5e5d2',bg,512,92)
 b.box(0xffffff,x*s,y,z,w,h,.001,0,s*half,0,mat)
}
function stock(b){
 b.round(gray,0,.002,-.199,.09,.082,.266,.013)
 b.round(dark,0,-.015,-.098,.098,.126,.184,.015,-.046)
 b.round(iron,0,.034,-.119,.104,.045,.21,.015)
 b.round(dark,0,-.034,-.017,.11,.185,.043,.013)
 for(let i=0;i<9;i++)b.box(gray,0,-.096+.016*i,.005,.09,.008,.007)
}
function scatter(b,body,kit,display){
 stock(b)
 b.round(iron,0,0,-.358,.102,.113,.314,.021)
 b.round(gray,0,-.047,-.372,.106,.044,.246,.009)
 for(let i=-1;i<=1;i+=2){
  b.round(dark,i*.051,.011,-.36,.007,.041,.126,.003)
  b.round(bright,i*.055,.011,-.36,.007,.019,.111,.003)
  b.cyl(dark,i*.054,-.023,-.267,.009,.012,14,0,half)
  b.cyl(dark,i*.054,-.029,-.429,.009,.012,14,0,half)
  plate(b,i,'S   G   /   8','#2c3232',.052,.012,-.466,.069,.021)
 }
 const pump=new Batch
 pump.mat=b.mat
 ring(b,gray,-.741,.032,.558,.014)
 ring(b,dark,-.729,.028,.517,-.064)
 ring(b,iron,-.982,.03,.029,-.064)
 ring(b,dark,-.934,.041,.022,.014)
 b.round(iron,0,-.017,-.937,.087,.137,.027,.008)
 for(let i=0;i<4;i++)ring(b,iron,-.991-i*.011,.033,.005,.014)
 bore(b,-1.032,.027,.014)
 ring(b,gray,-1.025,.032,.014,.014)
 b.box(dark,0,.065,-.93,.028,.065,.042)
 b.box(0xee621a,0,.101,-.919,.015,.019,.021,0,0,0,unlit)
 // Machined rib, bead and rear aperture.
 b.box(iron,0,.063,-.589,.045,.009,.695)
 for(let i=0;i<15;i++)b.box(dark,0,.057,-.494-.029*i,.036,.022,.011)
 b.round(dark,0,.076,-.323,.086,.023,.122,.006)
 for(let i=0;i<8;i++)b.box(iron,0,.092,-.282-.012*i,.067,.008,.006)
 for(let s of [-1,1]){
  b.round(dark,.033*s,.106,-.297,.025,.041,.036,.006)
  b.box(0xf8efc2,.031*s,.112,-.277,.007,.007,.004,0,0,0,unlit)
 }
 for(let i=0;i<4;i++){
  const z=-.231-i*.044
  b.cyl(0x88392a,-.065,-.012,z,.017,.093,14)
  b.cyl(0xbc8845,-.065,.032,z,.018,.026,14)
  b.cyl(0x504537,-.065,.046,z,.008,.003,10)
  b.cyl(dark,-.065,-.007,z,.023,.029,14)
 }
 pump.round(0x554837,0,-.062,-.716,.112,.117,.223,.026)
 for(let i=0;i<12;i++)pump.round(i%3?dark:gray,0,-.063,-.64-.014*i,.117,.12,.008,.003)
 pump.round(iron,0,-.018,-.717,.085,.04,.238,.007)
 if(!display)kit(pump,-.687,-.118)
 body.pump=pump.finish(body,false)
 body.center=.108;body.muzzle=-1.035
}
function launcher(b,body,kit,display){
 // Alternating olive composite, steel straps and black heat shield.
 ring(b,green,-.462,.111,1.046)
 ring(b,gray,-.056,.117,.221)
 ring(b,dark,-.281,.116,.29)
 for(let i=0;i<15;i++)ring(b,i%2?gray:0x24282a,-.166-i*.017,.12,.006)
 for(const z of [-.98,-.89,-.785,-.49,-.43,-.14,-.09,-.02,.04]){
  ring(b,dark,z,.122,.028)
  ring(b,iron,z,.124,.013)
 }
 for(const z of [-.934,-.861,-.834])ring(b,0xd09835,z,.115,.016)
 ring(b,0x272c29,-1.024,.135,.07)
 bore(b,-1.061,.117)
 b.round(green,0,-.103,-.331,.125,.111,.209,.018)
 b.round(dark,0,-.173,-.34,.08,.084,.132,.008)
 b.round(dark,0,-.119,-.692,.09,.172,.084,.009,-.16)
 for(let i=0;i<6;i++)b.round(gray,0,-.131-i*.013,-.69+.002*i,.098,.006,.093,.002,-.16)
 for(let s of [-1,1]){
  b.round(gray,s*.114,0,-.635,.013,.071,.256,.004)
  plate(b,s,'L-40    //    HE','#282d29',.123,.012,-.63,.205,.036)
  for(let i=0;i<4;i++)b.box(i===0?orange:bright,s*.122,-.021,-.706+.024*i,.003,.008,.019)
  for(let z of [-.911,-.777,-.448,-.254]){
   b.round(iron,s*.11,.022,z,.041,.074,.065,.009)
   b.cyl(dark,s*.137,.023,z,.017,.02,8,0,half)
  }
 }
 b.round(iron,0,.11,-.441,.118,.067,.245,.012)
 b.round(dark,0,.142,-.418,.141,.041,.187,.008)
 for(const z of [-.51,-.418,-.361]){
  b.add(new T.TorusGeometry(.088,.014,9,34),z===-.418?green:dark,0,.232,z,1,1,1)
 }
 b.add(new T.CylinderGeometry(.086,.09,.148,32,1,true),green,0,.232,-.435,1,1,1,half)
 b.cyl(dark,.115,.231,-.451,.038,.073,20,0,half)
 b.cyl(iron,-.107,.227,-.413,.034,.068,20,0,half)
 b.cyl(dark,0,.325,-.452,.027,.039,12)
 body.pane=lens(true);body.pane.position.set(0,.232,-.369);body.pane.scale.setScalar(1.18);body.add(body.pane)
 b.box(0xf7ce89,.102,.147,-.384,.018,.062,.038,0,0,0,unlit)
 b.box(0x101717,0,.135,-.98,.039,.065,.046)
 if(!display){
  const hold=new Batch;hold.mat=b.mat
  kit(hold,-.691,-.15)
  body.grasp=hold.finish(body,false)
 }
 body.center=.232;body.muzzle=-1.058
}
export function special(b,body,id,display,sleeve,glove){
 const kit=(batch,z,y)=>{
  sleeve(batch,[-.33,-.367,-.12],[-.071,y-.04,z+.036])
  glove(batch,-.026,y,z)
 }
 if(id===5)scatter(b,body,kit,display)
 else launcher(b,body,kit,display)
 b.finish(body,false)
 return body
}
