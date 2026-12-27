import {station} from './weaponStation.js'
import {special} from './special.js'
import {runningGear} from './runninggear.js'
import {lens} from './fieldkit.js'
import {Batch,T,unlit,label} from './mesh.js'
const graphite=0x23282b,steel=0x42494b,edge=0x707879,rubber=0x111519,sand=0x786a51,olive=0x4c5141,brass=0xcd974d
const half=Math.PI/2
const axis=(b,c,z,r,h,y=0,x=0,n=16)=>b.cyl(c,x,y,z,r,h,n,half)
function sleeve(b,from,to){
 const part=t=>from.map((x,i)=>x+(to[i]-x)*t)
 b.rod(olive,from,to,.061,12)
 for(let i=0;i<8;i++)b.rod(i%2===0?0x4a4e3f:0x5b5948,part(.09*i),part(.09*i+.09),.066+Math.sin(i*5)*.004,10)
 b.rod(graphite,part(.75),part(.96),.063,12)
 b.rod(rubber,part(.8),part(.86),.066,12)
}
function glove(b,x,y,z){
 b.ball(graphite,x-.024,y-.03,z,.1,.11,.145)
 for(let i=0;i<4;i++){
  let a=z-.043+i*.028
  b.round(rubber,x+.027,y-.025,a,.043,.069,.027,.012,0,0,-.32)
  b.round(steel,x+.036,y-.011,a,.026,.035,.023,.007,0,0,-.2)
  b.round(graphite,x+.018,y+.008,a,.049,.023,.026,.009,0,0,.35)
 }
 b.ball(0x373b38,x-.043,y+.025,z+.026,.046,.056,.14,.35)
 b.round(rubber,x-.058,y-.014,z,.023,.071,.103,.011)
}
export function viewgun(id,mod=0,display=false){
 const gunmetal=new T.MeshPhongMaterial({vertexColors:true,shininess:19,specular:0x252727})
 const b=new Batch,body=new T.Group
 b.mat=gunmetal
 const car=id===4,pistol=id===3,mr=id===2,smg=id===1
 const finish=mr?0x676651:smg?0x353f44:0x3c4244
 let muzzle=car?-1.95:pistol?-.5:mr?-1.13:smg?-.76:-.94
 if(car){
  station(body,b)
 }else{
  b.round(rubber,0,-.094,-.265,.069,.19,.078,.012,-.24)
  b.round(graphite,0,-.047,-.325,.032,.022,.13,.006)
  b.round(steel,0,-.023,-.38,.028,.076,.019,.005,.23)
  if(!display){
   sleeve(b,[.22,-.35,.13],[.04,-.132,-.19])
   b.ball(graphite,.026,-.1,-.225,.115,.132,.154,.14)
  }
  for(let n=0;n<6;n++)b.box(0x393e3c,0,-.075-.016*n,-.26+.0039*n,.072,.006,.073,-.24)
  b.round(steel,0,-.03,-.287,.016,.066,.019,.006,-.35)
  if(id===5||id===6)return special(b,body,id,display,sleeve,glove)
  if(pistol){
   b.round(steel,0,.01,-.36,.069,.085,.267,.009)
   b.round(graphite,0,-.025,-.364,.065,.05,.24,.008)
   axis(b,rubber,-.489,.021,.033,.018)
   for(let i=0;i<7;i++)b.box(graphite,0,.02,-.255-i*.007,.071,.051,.003,.15)
   b.round(rubber,0,.052,-.245,.075,.026,.027,.006)
   for(let s of [-1,1])b.box(0xffeec4,.024*s,.058,-.23,.007,.007,.003,0,0,0,unlit)
   b.box(rubber,0,.07,-.47,.012,.038,.012)
   b.box(0xff6622,0,.078,-.462,.007,.009,.002,0,0,0,unlit)
   if(!display){sleeve(b,[-.23,-.36,.09],[-.055,-.137,-.24]);glove(b,-.023,-.087,-.29)}
  }else{
   b.round(graphite,0,0,-.322,.102,.112,.33,.018)
   b.round(finish,0,.014,-.313,.108,.084,.35,.013)
   b.round(steel,0,-.04,-.407,.102,.089,.14,.012)
   b.round(rubber,0,.013,-.165,.125,.047,.065,.009)
   b.round(steel,0,.033,-.171,.142,.026,.04,.007)
   axis(b,rubber,-.09,.043,.19)
   b.round(graphite,0,-.047,-.049,.105,.18,.161,.023)
   b.round(rubber,0,.018,-.048,.113,.064,.162,.022)
   b.round(0x161919,0,-.042,.029,.112,.177,.024,.009)
   for(let i=0;i<7;i++)b.box(graphite,0,-.11+i*.019,.041,.102,.009,.009)
   for(let z of [-.106,-.078,-.05])b.round(rubber,0,-.071,z,.107,.044,.018,.006,-.18)
   b.round(steel,0,-.013,-.138,.103,.079,.043,.008)
   const mag=new Batch;mag.mat=gunmetal
   mag.round(smg?rubber:graphite,0,-.133,0,.076,.23,smg?.065:.115,.01,.13)
   for(let i=-1;i<=1;i++)mag.round(steel,0,-.143,i*.025,.078,.162,.008,.003,.13)
   mag.round(rubber,0,-.242,-.016,.083,.04,smg?.07:.12,.008,.13)
   if(mod===2){
    mag.round(0x393f40,0,-.267,-.026,.083,.107,smg?.073:.124,.012,.22)
    mag.round(rubber,0,-.318,-.037,.089,.035,smg?.084:.13,.007,.21)
    mag.box(0xd3833d,0,-.289,-.03,.088,.013,smg?.078:.126,.21)
   }
   body.mag=mag.finish(body,false);body.mag.position.z=-.41
   const end=smg?-.635:mr?-.83:-.74,len=-end-.48,center=end+len/2
   axis(b,steel,(end+muzzle)*.5,.022,end-muzzle)
   axis(b,rubber,muzzle+.059,mr?.044:.028,.125)
   for(let i=0;i<5;i++)axis(b,steel,muzzle+.026*i,.03,.009)
   if(mod===3){
    const start=muzzle+.05
    muzzle-=.17
    axis(b,graphite,(muzzle+start)/2,.044,start-muzzle)
    axis(b,rubber,muzzle,.032,.012)
    axis(b,0x000000,muzzle-.008,.016,.005)
    for(let i=0;i<8;i++)axis(b,i===1?0xbe7942:steel,start-.012-i*.026,.045,.006)
   }else{
    axis(b,0x090a09,muzzle-.007,.019,.007)
    for(let s of [-1,1])for(let i=0;i<3;i++)b.box(0x0a1012,.026*s,0,muzzle+.015+i*.025,.008,.016,.014)
   }
   if(mod===1){
    const z=smg?-.545:-.583
    b.round(steel,0,-.055,z,.08,.039,.1,.009)
    b.round(graphite,0,-.123,z+.01,.064,.145,.071,.011,-.15)
    for(let i=0;i<6;i++)b.round(0x151717,0,-.085-i*.018,z+.004+i*.0028,.071,.01,.077,.003,-.15)
    b.round(rubber,0,-.198,z+.02,.076,.024,.085,.005,-.15)
   }
   b.round(finish,0,.004,center,.098,.098,len,.013)
   for(let s of [-1,1]){
    b.round(graphite,s*.05,.005,center,.014,.066,len-.01,.005)
    for(let z=end+.026;z<-.48;z+=.027)b.round(rubber,s*.057,.01,z,.012,.023,.019,.005)
    for(let [z,y] of [[-.21,-.015],[-.316,-.029],[-.47,.023],[-.45,-.047],[-.27,.024]]){
     b.cyl(rubber,s*.055,y,z,.01,.012,12,0,half)
     b.cyl(edge,s*.062,y,z,.004,.005,6,0,half)
    }
    b.round(rubber,.055*s,.021,-.385,.008,.044,.115,.004)
    b.round(steel,.06*s,.022,-.368,.006,.023,.076,.002)
    b.box(0xffffff,s*.055,-.012,-.283,.067,.015,.001,0,s*half,0,label(mr?'MR // 72':smg?'VX // 09':'AR // 36','#e7e2d8','#33383a'))
   }
   b.round(rubber,0,.057,(end-.18)/2,.065,.015,-end-.18,.005)
   for(let z=end+.013;z<-.18;z+=.018)b.box(steel,0,.068,z,.078,.009,.012)
   b.round(rubber,0,.082,-.338,.115,.035,.14,.009)
   b.round(graphite,0,.101,-.338,.12,.032,.128,.009)
   if(mr){
    for(let z of [-.265,-.44]){
     b.round(graphite,0,.127,z,.096,.08,.046,.009)
     const ring=new T.TorusGeometry(.076,.012,10,36)
     b.add(ring,rubber,0,.172,z,1,1,1)
    }
    const tube=new T.CylinderGeometry(.068,.071,.185,32,1,true)
    b.add(tube,graphite,0,.172,-.351,1,1,1,half)
    for(let i of [-.46,-.41,-.39,-.331,-.309,-.254]){
     const ring=new T.TorusGeometry(.071,.006,6,28)
     b.add(ring,i===-.41?0xab7744:steel,0,.172,i,1,1,1)
    }
    axis(b,0x24303c,-.449,.067,.008,.172)
    b.cyl(steel,0,.255,-.29,.033,.046)
    b.cyl(rubber,0,.277,-.29,.036,.014)
    b.cyl(graphite,.084,.172,-.295,.028,.033,16,0,half)
   }else{
    for(let s of [-1,1]){
     b.round(rubber,.062*s,.16,-.327,.019,.116,.089,.007)
     b.round(steel,.064*s,.16,-.318,.019,.116,.075,.006)
     b.round(graphite,.061*s,.217,-.322,.021,.041,.083,.006,0,0,s*.38)
     b.cyl(rubber,.08*s,.122,-.32,.022,.028,18,0,half)
     b.cyl(edge,.096*s,.122,-.32,.014,.005,12,0,half)
     b.box(edge,.062*s,.156,-.277,.005,.082,.003)
    }
    b.round(steel,0,.232,-.322,.117,.017,.087,.007)
    b.round(graphite,0,.222,-.322,.102,.006,.081,.002)
    b.round(rubber,0,.112,-.274,.105,.033,.026,.006)
    for(let i=-1;i<=1;i++)b.round(steel,.031*i,.111,-.258,.024,.019,.008,.003)
    b.box(0xff5522,-.031,.111,-.253,.006,.006,.002,0,0,0,unlit)
    for(const s of [-1,1]){
     b.cyl(rubber,s*.057,.153,-.274,.006,.007,10,half)
     b.cyl(steel,s*.057,.153,-.27,.0035,.003,6,half)
     for(let i=0;i<6;i++)b.box(0x51534b,.064*s,.19+i*.004,-.272,.009,.0015,.0015)
    }
    b.box(0x9f9f91,0,.111,-.253,.009,.002,.001)
    b.box(0xbdb9af,.031,.111,-.253,.009,.002,.001)
    b.box(0xbdb9af,.031,.111,-.253,.002,.009,.001)
    const no=label('X R   3 1 4   /   R E F L E X','#dcd5c6','#242926',512,52)
    b.box(0xffffff,0,.084,-.266,.082,.009,.001,0,0,0,no)
    for(let i=0;i<5;i++)b.box(0x454a49,0,.232,-.301-.0135*i,.092,.0174,.004)
   }
   if(!display){
   const palm=smg?-.555:-.608
   const support=new Batch;support.mat=gunmetal
   sleeve(support,[-.34,-.349,-.04],[-.077,-.079,palm+.038])
   glove(support,-.014,-.058,palm)
   body.support=support.finish(body,false)
   }
   body.pane=lens(mr);body.add(body.pane)
  }
 }
 b.finish(body,false);body.muzzle=muzzle;body.center=pistol?.08:car?.24:.172
 return body
}
export function soldier(team){
 const root=new T.Group,b=new Batch,cloth=team?0x645142:0x47584f,vest=team?0x433e36:0x343e3b,trim=team?0xec5425:0x2ca9d4
 b.box(cloth,0,1.21,0,.47,.56,.31)
 b.box(vest,0,1.22,0,.51,.42,.39)
 b.box(graphite,0,.96,0,.52,.114,.37)
 b.box(vest,0,1.24,.23,.42,.46,.19)
 for(let s of [-1,1]){
  b.box(cloth,s*.16,1.4,0,.093,.18,.42)
  b.box(rubber,s*.21,1.01,.14,.16,.17,.19)
  b.rod(cloth,[s*.253,1.4,0],[s*.31,1.18,-.18],.105)
  b.box(trim,s*.29,1.307,-.08,.186,.075,.204)
  b.rod(vest,[s*.31,1.18,-.18],[.1,1.4,s>0?-.33:-.61],.076)
  b.ball(rubber,.1,1.4,s>0?-.33:-.61,.135,.15,.17)
 }
 for(let i=-1;i<2;i++)b.box(cloth,i*.138,1.17,-.204,.116,.175,.13)
 b.cyl(graphite,0,1.55,0,.119,.25,8)
 b.ball(0x94694d,0,1.644,-.047,.302,.362,.314)
 b.box(graphite,0,1.58,-.14,.23,.14,.16)
 b.ball(cloth,0,1.74,-.019,.377,.265,.406)
 b.box(vest,0,1.726,-.156,.356,.083,.198)
 b.box(blackGlass,0,1.671,-.184,.294,.087,.115)
 b.box(0x88634b,0,1.675,-.244,.232,.046,.008)
 b.box(graphite,0,1.756,-.26,.087,.087,.05)
 for(let i of [-1,1])b.box(graphite,.163*i,1.65,0,.074,.157,.132)
 b.box(graphite,.119,1.44,-.363,.11,.124,.666)
 b.box(rubber,.119,1.357,-.422,.071,.212,.1,.14)
 b.box(steel,.119,1.53,-.334,.085,.1,.14)
 axis(b,graphite,-.756,.033,.278,1.445,.119,8)
 b.finish(root,false)
 root.legs=[]
 for(let s of [-1,1]){
  b.box(cloth,0,-.225,0,.205,.48,.236)
  b.box(vest,s*.077,-.212,.037,.138,.22,.21)
  b.box(graphite,0,-.43,-.078,.18,.173,.136)
  let thigh=b.finish(root,false);thigh.position.set(s*.135,.922,0)
  b.box(cloth,0,-.217,.012,.174,.447,.192)
  const shin=b.finish(thigh,false);shin.position.y=-.45
  b.box(rubber,0,-.046,-.034,.195,.152,.31)
  const boot=b.finish(shin,false);boot.name='boot';boot.position.y=-.348
  root.legs.push({thigh,shin,s})
 }
 return root
}
const blackGlass=0x162129
export function vehicle(team,lite){
 const b=new Batch,car=new T.Group,turret=new T.Group
 const paint=team?0x635747:0x4c584e,mark=team?0xdd532d:0x66c6dd
 const panel=team?0x73634e:0x566354
 const hull=new T.MeshPhongMaterial({vertexColors:true,shininess:11,specular:0x151718})
 b.mat=hull
 runningGear(car,panel,hull,lite)
 b.round(paint,0,1,0,2.8,1.32,4.6,.32)
 b.box(graphite,0,.72,0,2.94,.43,4.56)
 b.box(panel,0,1.57,-1.3,2.52,.21,1.33,.12)
 b.box(panel,0,1.42,-2.17,2.57,.25,.47,.43)
 b.box(steel,0,.78,-2.32,2.49,.137,.15)
 for(let i=-4;i<=4;i++)b.box(graphite,0,1.28+i*.04,2.295,1.25,.021,.045)
 for(let s of [-1,1]){
  for(let z of [-1.55,-.49,.56,1.57]){
   b.box(paint,s*1.442,1.294,z,.19,.38,1.024)
   b.box(panel,s*1.547,1.324,z,.038,.286,.92,0,0,.04*s)
   if(!lite){
    for(let j of [-.4,.4]){
     b.box(steel,s*1.57,1.4,z+j,.022,.045,.04)
     b.box(steel,s*1.57,1.25,z+j,.022,.045,.04)
    }
   }
  }
  b.box(0xfff4de,s*1.02,1.15,-2.31,.35,.15,.06,0,0,0,unlit)
  b.box(0x211d18,s*.96,1.235,-2.32,.53,.035,.1)
  b.box(0x851f14,s*1.03,1.24,2.25,.35,.18,.085)
  b.box(blackGlass,s*.61,1.67,-1.55,.81,.19,.54)
  b.cyl(ironColor,s*1.11,2.24,1.78,.016,2.4)
  for(let j=0;j<4;j++)b.box(graphite,s*1.09,1.73,-.97+j*.17,.21,.13,.132)
  b.box(mark,s*1.575,1.32,.63,.018,.264,.21)
  if(!lite){
   b.box(steel,s*1.466,1.113,0,.27,.072,4.13)
   for(let k=0;k<2;k++){
    b.box(0xd3cbb6,s*1.58,1.324,-1.59+k*.153,.028,.154,.048,.35)
    b.box(0xd3cbb6,s*1.58,1.29,1.37+k*.088,.032,.032,.057)
   }
   b.box(0xc08c3e,s*1.58,1.325,1.859,.031,.055,.12)
   b.box(steel,s*1.31,1.48,-1.08,.133,.07,2.35)
   for(let j=0;j<4;j++)b.box(graphite,s*1.342,1.539,.367+j*.45,.11,.055,.3)
   b.box(steel,s*1.218,1.45,2.086,.224,.16,.28)
   b.rod(steel,[s*.73,.9,-2.26],[s*1.11,.81,-2.49],.062)
   b.cyl(rubber,s*.88,1.053,-2.373,.09,.09,10,half)
   b.cyl(0xe3dcac,s*.88,1.053,-2.422,.065,.023,10,half,0,1,unlit)
  }
  b.box(steel,s*1.4,1.25,-2,.21,.24,.33)
  b.box(paint,s*.79,1.74,1.59,.69,.25,.91)
  for(let j=-2;j<=2;j++)b.box(graphite,s*.78,1.876,1.59+.14*j,.57,.032,.081)
 }
 b.finish(car,false)
 b.cyl(graphite,0,1.66,0,1,.23,12)
 b.cyl(paint,0,1.919,0,1.13,.59,8,0,0,.83)
 b.cyl(panel,0,2.22,0,.91,.04,8)
 b.cyl(steel,-.45,2.28,.29,.38,.11,10)
 for(let s of [-1,1]){
  b.box(panel,s*.967,1.96,0,.22,.42,.78,0,0,s*.25)
  b.box(mark,s*1.088,1.961,0,.018,.16,.31,0,0,s*.25)
  for(let j=-1;j<2;j++)b.cyl(graphite,s*.97,2.12,-.58+j*.13,.063,.36,7,-.64,s*.74)
  b.box(graphite,s*.74,2.28,-.15,.23,.168,.31)
  b.box(0x457a8a,s*.74,2.28,-.312,.18,.11,.025)
 }
 b.box(paint,0,2.035,-.93,.69,.42,.39)
 b.box(steel,0,1.965,.996,1.4,.23,.21)
 b.finish(turret,false)
 car.turret=turret;car.add(turret)
 const cradle=new T.Group()
 for(let s of [-1,1]){
  axis(b,steel,-1.33,.086,2.77,0,s*.182)
  axis(b,rubber,-2.61,.116,.46,0,s*.182)
  for(let j=0;j<4;j++)axis(b,panel,-.53-j*.12,.122,.059,0,s*.182,10)
 }
 b.finish(cradle,false)
 cradle.position.set(0,2,-.82);car.cradle=cradle
 turret.add(cradle)
 return car
}
const ironColor=0x282d30
