import {Batch,label} from './mesh.js'
import {clamp} from './level.js'
const rubber=0x131b1c,body=0x515948,graphite=0x242c2e,olive=0x3b453b,steel=0x485354
const edge=0x9ca39a,bronze=0xab7944,warning=0xe1aa46
const half=Math.PI/2
function tube(b,c,x,y,z,r,h,n=16){b.cyl(c,x,y,z,r,h,n,half)}
// This gun station is centred on its sight. Each sliding assembly lives
// in a separate group, with a fixed armoured recoil housing behind it.
export function station(frame,b){
 const marking=label('CAUTION    /    RECOIL','#252822','#deb556',512,70)
 frame.breeches=[]
 for(const s of [-1,1]){
  const x=s*.457,t=new Batch()
  t.mat=b.mat
  tube(t,graphite,x,0,-1.27,.086,1.61,24)
  tube(t,steel,x,0,-1.53,.094,.56,24)
  tube(t,rubber,x,0,-1.951,.103,.31,20)
  tube(t,steel,x,0,-1.992,.116,.154,20)
  for(let i=0;i<3;i++)tube(t,i===1?edge:graphite,x,0,-2.08-i*.014,.119,.011,20)
  for(let j=-3;j<=3;j++){
   let a=j*Math.PI/8
   for(let i=0;i<3;i++)t.box(rubber,x+.116*Math.sin(a),.116*Math.cos(a),-1.951-i*.042,.026,.004,.022,0,0,-a)
  }
  for(let j=0;j<10;j++)tube(t,j===1?bronze:graphite,x,0,-1.58+j*.04,.106,.026,20)
  tube(t,0x717b7b,x,0,-1.023,.1,.44,24)
  frame.breeches.push(t.finish(frame,false))
  tube(b,rubber,x,0,-1.083,.111,.105,24)
  tube(b,steel,x,0,-1.033,.134,.1,20)
  for(let i=0;i<5;i++)tube(b,i===1?0xbb8342:graphite,x,0,-.984+i*.034,.143,.022,20)
  b.round(body,x,-.063,-.539,.386,.427,.755,.037)
  b.round(olive,x,-.051,-.865,.39,.394,.081,.03)
  b.round(graphite,x,.133,-.535,.345,.048,.56,.012)
  b.round(body,x,.153,-.532,.32,.038,.538,.009)
  for(let j=0;j<6;j++)b.round(rubber,x,.175,-.745+j*.035,.185,.01,.019,.004)
  b.box(0xffffff,x,.176,-.434,.218,.005,.032,0,0,0,marking)
  for(let side of [-1,1]){
   b.round(0x303a32,x+side*.151,.177,-.519,.014,.014,.469,.005)
   for(let z of [-.781,-.532,-.307]){
    b.cyl(graphite,x+.124*side,.174,z,.015,.006,12)
    b.cyl(edge,x+.124*side,.181,z,.009,.009,6)
   }
  }
  // Hydraulic line and keeper brackets on the inside face.
  tube(b,steel,x-s*.21,-.01,-.699,.032,.57,10)
  tube(b,graphite,x-s*.21,-.01,-.578,.039,.32,12)
  for(let z of [-.53,-.641,-.69]){
   tube(b,bronze,x-s*.21,-.01,z,.043,.018,10)
   b.box(olive,x-s*.2,-.038,z,.085,.089,.029)
  }
  b.round(olive,x,-.215,-.627,.47,.106,1.06,.031)
  b.box(warning,x-s*.188,.065,-.566,.024,.044,.126)
  for(let j=0;j<3;j++)b.box(graphite,x-s*.201,.065,-.608+j*.039,.003,.057,.018,.45)
 }
 b.round(olive,0,-.288,-.663,1.47,.224,.73,.055)
 b.round(graphite,0,-.165,-.705,.544,.074,.497,.019)
 b.round(body,0,-.132,-.725,.518,.044,.411,.018)
 for(let i=-3;i<=3;i++)b.box(rubber,0,-.107,-.711+i*.039,.298,.01,.022)
 for(let s of [-1,1]){
  for(let z of [-.86,-.59]){
   b.cyl(graphite,.204*s,-.104,z,.022,.012,10)
   b.cyl(edge,.204*s,-.095,z,.013,.013,6)
  }
 }
}
export function recoilStation(m,p,track,cfg){
 const travel=track.travel||0
 const power=cfg.shake?Math.min(Math.abs(track.speed)/8,1):0
 const e=clamp(p.aim),bounce=Math.sin(travel*2.77)
 const reload=p.reload?Math.sin(Math.PI*p.reload/3.1):0
 m.side=p.mag%2?1:-1
 const recoil=clamp(p.recoil)**1.78
 m.position.set(0,-.434-e*.27-.043*reload+power*.004*bounce,-.144+e*.069)
 m.rotation.set(.004+recoil*.008+power*.002*Math.sin(travel*2),0,power*.004*bounce)
 for(let i=0;i<2;i++)m.breeches[i].position.z=(i===(m.side>0?1:0)?.157*recoil:0)+.073*reload
 m.muzzle=-2.11+.157*recoil
}
