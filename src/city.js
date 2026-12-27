// A fictional Japanese station district. The two main shops have open
// doorways facing the avenue, destructible frontage and a service exit.
export function city(){
 const objects=[],flags=[[-23,18,'西口商店街'],[0,0,'高架下交差点'],[23,-18,'東口広場']].map(([x,z,name],i)=>({x,z,name,id:'ABC'[i],progress:0,owner:-1,counts:[0,0]}))
 function add(kind,x,z,w,h,d,color,y=0,hp=Infinity){
  const obj={kind,x,z,w,h,d,color,y,hp,id:objects.length,left:x-w/2,right:x+w/2,near:z-d/2,far:z+d/2,top:y+h}
  objects.push(obj)
  return obj
 }
 const block=(x,z,w,d,h=24)=>add('tower',x,z,w,h,d,0x485058)
 const rail=(x,z,len=4,turn=false)=>add('divider',x,z,turn?.72:len,1.03,turn?len:.72,0x656767)
 const cab=(x,z,across=false)=>add('sedan',x,z,across?4.8:2,1.5,across?2:4.8,0x657984,0,215)
 const van=(x,z,across=false)=>add('van',x,z,across?5.2:2.18,2.54,across?2.18:5.2,0x989ca3,0,305)
 const vendor=(x,z,across=false)=>add('vendor',x,z,across?1.28:.92,2.15,across?.92:1.28,0xc14d32)
 const crate=(x,z)=>add('case',x,z,1.54,1.22,1.5,0x977154,0,95)
 const drum=(x,z)=>add('drum',x,z,.78,1.15,.78,0xdc4b24,0,38)
 for(const s of [-1,1]){
  // Rear alleys, towers and an open central road for the APC.
  block(-23*s,41*s,18,18,32)
  block(23*s,42*s,18,16,21)
  block(-42*s,41*s,9,27,26)
  block(42*s,39*s,9,30,19)
  block(42*s,14*s,9,14,33)
  block(-42*s,16*s,9,16,24)
  block(-19*s,60*s,28,4,12)
  block(22*s,60*s,31,4,18)
  rail(1*s,58*s,9)
  cab(-6*s,46*s,true);van(10.8*s,45*s)
  cab(3.8*s,32.5*s);cab(-9*s,33*s,true);drum(-12.5*s,32*s)
  rail(9*s,30*s,4.7);rail(-9*s,40*s,3.2,true)
  crate(-12*s,42*s);crate(11.8*s,39*s)
  vendor(-17*s,31.1*s,true);vendor(16*s,33.22*s,true)
  rail(34.7*s,32*s,2.9);cab(-35*s,26.8*s)
  // Pharmacy / ticket hall. North and south exits remain open even before
  // breaking the tall display panes.
  const sx=-23*s,sz=18*s
  for(const t of [-1,1]){
   add('shop',sx+t*5.9,sz-9*s,7.2,4.8,.8,0xa3a295)
   add('shop',sx+t*5.9,sz+9*s,7.2,4.8,.8,0xa3a295)
   const x=sx-9.1*s,z=sz+t*5.5
   add('shop',x,z+t*1.5,.8,4.8,3.2,0x888780)
   add('lintel',x,z-1.6*t,.8,1.7,3,0x888780,3.1)
   add('panel',x,z-1.6*t,.8,3.1,3,0x828580)
   add('shop',sx+9.1*s,sz+t*8.06,.8,4.8,.97,0x787a81)
   add('glass',sx+9.1*s,sz+t*4.87,.16,3.65,5.36,0x95e6f4,0,38)
   add('lintel',sx+9.1*s,sz+t*4.87,.84,1.15,5.36,0x62717d,3.65)
  }
  add('upper',sx,sz,19,19.5,18.8,0x58606a,4.8)
  add('counter',sx+4.3*s,sz+2*s,1.24,1.14,4.94,0x8a826d)
  add('counter',sx-4.3*s,sz-2*s,1.24,1.14,4.94,0x8a826d)
  crate(sx-5*s,sz+6*s);vendor(sx-7.8*s,sz-6*s)
  block(23.5*s,18*s,17,18,28)
  cab(23*s,30*s,true);rail(12.2*s,19*s,5,true)
  van(8.6*s,12*s);rail(3*s,16*s,4.4)
  cab(-8*s,23.8*s);rail(-9*s,11*s,3.8)
  crate(-5.75*s,10*s);crate(-4*s,10*s)
  drum(11*s,10*s);vendor(14.36*s,14*s)
  // Raised commuter railway with exposed four-way crossing underneath.
  add('pier',9.65*s,0,2.35,8.2,4.4,0x7d8791)
  add('pier',31*s,0,2.35,8.2,4.4,0x7d8791)
  van(21*s,3.7*s,true);cab(15*s,-4*s,true)
  rail(21*s,-4*s,4.6);crate(27*s,-2*s);drum(28.4*s,-2*s)
  cab(-3.3*s,4.8*s,true);rail(3.8*s,3.9*s,4)
  rail(-7.9*s,1.5*s,2,true)
  rail(45*s,1*s,8,true);cab(36*s,-1*s)
 }
 add('viaduct',0,0,116,1.2,7.5,0x646873,8.2)
 return {objects,flags}
}
export const inShop=p=>Math.abs(p.x)<32.5&&Math.abs(p.x)>13.5&&Math.abs(p.z)>8.6&&Math.abs(p.z)<27.4&&p.x*p.z<0
export const underRoof=p=>inShop(p)||Math.abs(p.z)<3.75
