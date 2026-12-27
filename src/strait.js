// A highway suspended over a narrow channel. The service platforms protrude
// from the outer footpaths. The air outside the rails stops feet, never rays.
export const apron=19.5,platform=29.5
export const overWater=(x,z)=>Math.abs(x)>apron&&
 !(x*z<0&&Math.abs(x)<platform&&Math.abs(z)>11&&Math.abs(z)<35)
export function strait(){
 const objects=[],flags=[[-22,23,'西整備デッキ'],[0,0,'中央車道'],[22,-23,'東監視所']].map(([x,z,name],i)=>({x,z,name,id:'ABC'[i],progress:0,owner:-1,counts:[0,0]}))
 function add(kind,x,z,w,h,d,color,y=0,hp=Infinity){
  objects.push({kind,x,z,w,h,d,color,y,hp,id:objects.length,left:x-w/2,right:x+w/2,near:z-d/2,far:z+d/2,top:y+h})
 }
 const air=(x,z,w,d)=>add('edge',x,z,w,60,d)
 const guard=(x,z,w=4,side=false)=>add('barrier',x,z,side?.72:w,1.06,side?w:.72,0xa49e93)
 const drum=(x,z)=>add('drum',x,z,.78,1.15,.78,0xce4526,0,40)
 const crate=(x,z,big=false)=>add('case',x,z,big?2.04:1.56,big?2.15:1.22,big?2.14:1.54,0x99805e,0,big?190:95)
 const cab=(x,z,across=false)=>add('sedan',x,z,across?4.8:2,1.51,across?2:4.8,0x566170,0,230)
 const van=(x,z,across=false)=>add('van',x,z,across?5.2:2.18,2.54,across?2.18:5.2,0xaca9a3,0,320)
 for(const s of [-1,1]){
  air(-s*39,s*23,19,24)
  air(-s*34,-s*25.5,29,73)
  air(-s*34,s*48.5,29,27)
  // Towers stand on both sides of each carriageway.
  for(const t of [-1,1]){
   add('pylon',t*12.9,s*25,3.25,35,4.52,0xcc4026)
   guard(12.76*t,42*s,7.4,true)
   guard(12.76*t,12*s,6.8,true)
  }
  for(const t of [-1,1])guard(t*10.5,59*s,16)
  guard(0,59*s,4)
  // Start of the ferry access road. Keep the rear parking bay open.
  van(16.65*s,54*s)
  cab(-8*s,46*s,true)
  crate(10.14*s,48*s);crate(10.14*s,46.3*s)
  guard(-2.4*s,41*s,5.48)
  cab(9.14*s,40*s);drum(10.85*s,41.3*s)
  crate(17.98*s,42*s,true);crate(17.94*s,39.9*s)
  crate(-16.1*s,37.2*s,true);drum(-17.85*s,37.6*s)
  van(-5.9*s,32.6*s,true)
  guard(2.18*s,34.7*s,4.9,true);drum(-2*s,32.4*s)
  guard(9.5*s,30.6*s,3.28)
  guard(-14.8*s,32.5*s,4.2)
  cab(-8.4*s,23.25*s)
  crate(-5.75*s,22.8*s);drum(-5.8*s,21.1*s)
  guard(-.35*s,24.6*s,4.8)
  crate(9.6*s,20.4*s,true)
  drum(9.3*s,18.6*s)
  // Small maintenance depot on an independent cantilever.
  add('booth',-26.68*s,29.1*s,4.75,3.23,5.39,0xe0d6b8)
  guard(-20.93*s,30.4*s,4.52)
  crate(-17*s,26.32*s);crate(-17*s,24.55*s)
  guard(-26.64*s,21.7*s,5.5,true)
  drum(-25.51*s,19.7*s)
  crate(-27.96*s,16.38*s,true);crate(-26.1*s,16.38*s)
  guard(-21.7*s,15.62*s,4.55)
  add('booth',-17.14*s,14.2*s,3.61,3.1,5,0xd1cbae)
  // Alternate left and right cover on the approach to central B.
  guard(-3.32*s,14.38*s,5.1)
  van(7.3*s,10.45*s,true)
  crate(3.5*s,10.47*s)
  guard(16*s,18.7*s,3.8)
  crate(18*s,10.15*s,true);drum(16.3*s,10.7*s)
  crate(-16.55*s,3.2*s,true)
  guard(15.86*s,2.26*s,4.2,true)
  cab(-8.67*s,6.18*s,true);crate(-9*s,3.93*s)
  guard(-3.72*s,4.25*s,3.88)
  guard(1.18*s,6*s,3.8,true)
  add('bollard',6.63*s,0,1.39,1.55,3.6,0xa9aca5)
  drum(10*s,1.25*s)
  guard(12.65*s,0,6.2,true)
 }
 return {objects,flags}
}
