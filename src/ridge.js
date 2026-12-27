export function ridge(){
 const objects=[],flags=[[20,22,'東観測所'],[0,0,'通信司令室'],[-20,-22,'西観測所']].map(([x,z,name],i)=>({x,z,name,id:'ABC'[i],progress:0,owner:-1,counts:[0,0]}))
 function add(kind,x,z,w,h,d,color,y=0,hp=Infinity){
  const o={kind,x,z,w,h,d,color,y,hp,id:objects.length,left:x-w/2,right:x+w/2,near:z-d/2,far:z+d/2,top:y+h}
  objects.push(o)
  return o
 }
 const barrel=(x,z)=>add('drum',x,z,.78,1.15,.78,0xe06428,0,36)
 const caseAt=(x,z,big=false)=>add('case',x,z,big?2.4:1.4,big?2.2:1.3,big?2:1.45,0x738078,0,big?200:80)
 const rock=(x,z,w,d,h)=>add('rock',x,z,w,h,d,0x747879)
 const fence=(x,z,length=4,turn=false)=>add('gabion',x,z,turn?1:length,1.23,turn?length:1,0x756e61)
 const room=(x,z,w,d,h=4.5)=>add('bunker',x,z,w,h,d,0x8a969a)
 // Four entrances and a hollow core under a raised radar array.
 for(let s of [-1,1]){
  for(let t of [-1,1]){
   // The orange-striped centre can be breached. The frame carries the roof.
   const x=s*6.4,z=t*10
   for(const dir of [-1,1])room(x+dir*3.075,z,2.05,1)
   add('bunker',x,z,4.1,1.45,1,0x8793a1,3.05)
   add('panel',x,z,4.1,3.05,1,0xa89984)
   room(s*10,t*5.8,1,7.4)
   add('post',s*4,t*4,1,4.5,1,0x616d75)
  }
  add('panel',5*s,s,4,2.4,.74,0x817665)
  caseAt(-2*s,6.4*s)
  caseAt(7*s,-6*s,true)
  // Two long staircases lead to the flanking observation terraces.
  const deck=add('deck',-26*s,15*s,12,3.6,10,0x626c73)
  for(let i=0;i<15;i++){
   const t=add('step',-26*s,(27.25-i*.5)*s,3.4,(i+1)*.24,.5,0x727d7c)
   t.step=true
  }
  add('parapet',-31.7*s,15*s,.6,1.06,10,0xabbabc,3.6)
  add('parapet',-26*s,10.33*s,10.8,1.06,.66,0xa0a7a5,3.6)
  add('parapet',-20.4*s,13.4*s,.8,1.06,5.4,0xb1b3ab,3.6)
  add('bunker',-29.25*s,18*s,3.95,3.8,3,0x869098,3.6)
  caseAt(-17*s,15*s);barrel(-15*s,14*s)
  // Approach through maintenance buildings
  room(-17*s,36*s,9,12,5.2);room(16*s,44*s,9,7,4.2)
  room(6*s,22*s,5.8,9,3.7);fence(5*s,34*s,6)
  fence(-5*s,44*s,6);caseAt(-9*s,50*s,true)
  fence(-5*s,26*s,6,true);caseAt(-10*s,22*s);caseAt(-10*s,20*s)
  fence(-14*s,5*s,6,true)
  caseAt(11*s,29*s,true);barrel(9*s,28*s)
  fence(18*s,28*s,6);fence(16*s,18*s,5,true)
  caseAt(24*s,19*s,true);caseAt(22*s,19*s)
  add('radar',28*s,26*s,6.5,7,6.5,0x8e9ba3)
  room(29*s,7*s,9,5,4.9)
  fence(21*s,3*s,4.5);caseAt(17*s,-2*s,true)
  barrel(20*s,1.7*s)
  rock(36*s,15*s,6,5,3.4);rock(-36*s,30*s,6,10,4.7)
  rock(26*s,44*s,8,8,3.8);rock(-32*s,46*s,9,6,3.7)
  rock(33*s,-3*s,8,7,2.7);rock(-8*s,34*s,5,5,2.8)
  room(-4*s,59*s,17,4,4.3)
  for(let x of [-37,-20,19,37])rock(s*x,59*s,12,5,4)
  for(let i=0;i<5;i++)rock(46*s,s*(i*22-43),4,12,i%2?4:6)
  fence(38*s,35*s,5,true);fence(36*s,4*s,4)
 }
 add('roof',0,0,21.4,.55,21.4,0x6b7379,4.5)
 return {objects,flags}
}
