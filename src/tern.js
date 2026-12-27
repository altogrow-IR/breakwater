import {T,Batch,unlit,v,paint} from './mesh.js'
import {patrol} from './airlift.js'
import {clamp,rng} from './level.js'

const body=0x434c42,fair=0x606758,iron=0x222a2e,glass=0x203138,trim=0x879393,wire=0x343932
const pi=Math.PI,h=pi*.5
const axis=(b,c,z,r,d,y=0,x=0,n=12)=>b.cyl(c,x,y,z,r,d,n,h)
const hot=0xffbc5f
export function helicopter(view,side=-1){
 const b=new Batch(),g=new T.Group()
 b.mat=new T.MeshPhongMaterial({vertexColors:true,shininess:21,specular:0x252e32})
 const paint=side===1?0x655c48:side===0?0x3c494a:body
 const stripe=side===1?0xf05425:side===0?0x4ed3e5:0xb3b09b
 // Tapered monocoque, reinforced belly, windscreen and thermal sensor.
 b.ball(paint,0,-.27,-.43,3.21,2.89,7.99)
 b.ball(paint,0,.04,.7,3.36,3.42,6.83)
 b.round(paint,0,-.34,.21,3.24,2.48,4.46,.57)
 b.ball(glass,0,.17,-2.48,3.07,2.39,3.74)
 b.ball(paint,0,-.53,-3.39,2.71,1.11,2.62)
 b.box(iron,0,-1.39,-.19,1.84,.62,4.96,.029)
 b.ball(iron,0,-1.061,-3.91,.74,.68,.83)
 axis(b,0x334d59,-4.247,.222,.236,-1.052)
 axis(b,0x71bacf,-4.367,.113,.026,-1.047)
 b.rod(fair,[0,1.285,-2.717],[0,-.24,-4.475],.086)
 b.rod(fair,[0,1.285,-2.14],[0,1.331,-2.78],.086)
 b.rod(iron,[0,.97,-2.25],[0,1.82,-.6],.16)
 b.cyl(paint,0,1.12,6.173,.851,7.9,10,1.409,0,.291)
 b.box(paint,0,2.956,9.81,.304,3.64,1.33,.255)
 b.box(stripe,0,4.49,10.22,.326,.239,1.37,.255)
 b.box(iron,0,4.69,10.276,.34,.14,1.336,.255)
 b.box(paint,0,1.69,8.37,4.56,.18,1.21,.016)
 b.cyl(iron,0,2.26,.16,.298,1.55)
 b.cyl(trim,0,2.61,.16,.34,.138)
 b.cyl(fair,0,2.97,.16,.613,.155)
 b.cyl(iron,0,3.091,.16,.376,.243)
 b.box(fair,0,.44,5.61,.34,1.11,.37,-.53)
 b.rod(iron,[0,.18,4.36],[0,-1.992,6.48],.091)
 b.rod(iron,[0,.78,6.44],[0,-1.992,6.48],.081)
 b.cyl(iron,0,-2.03,6.48,.33,.33,10,0,h)
 for(const s of [-1,1]){
  b.rod(fair,[s*.15,1.393,-2.48],[s*1.078,1.052,-3.242],.071)
  b.rod(fair,[s*1.102,1.12,-3.28],[s*1.312,-.31,-3.623],.097)
  b.rod(iron,[s*.19,-.14,-4.389],[s*1.32,-.29,-3.665],.071)
  b.rod(trim,[s*.46,-.23,-4.281],[s*.785,.57,-3.982],.037)
  b.box(paint,s*1.61,-.1,-.09,.133,2.31,3.69)
  b.box(fair,s*1.687,1.06,.264,.113,.154,3.78)
  b.box(iron,s*1.699,-1.266,.22,.12,.174,3.263)
  for(let j=0;j<3;j++){
   b.box(iron,s*1.678,.318,-1.294+j*1.191,.059,1.079,1.12)
   b.box(glass,s*1.711,.318,-1.294+j*1.191,.039,.894,.94)
   b.box(0x466474,s*1.74,.661,-1.294+j*1.191,.035,.11,.93)
   b.box(trim,s*1.74,-.381,-1.632+j*1.191,.053,.06,.31)
  }
  b.box(stripe,s*1.691,-.58,.121,.039,.311,.157,.27)
  b.box(stripe,s*1.691,-.58,.456,.039,.311,.157,.27)
  b.rod(iron,[s*1.06,-.469,-1.485],[s*1.943,-2.168,-1.32],.108)
  b.rod(trim,[s*1.3,-1.14,-.497],[s*1.914,-2.135,-1.32],.084)
  b.rod(iron,[s*1.275,-1.126,-2.335],[s*1.943,-2.168,-1.329],.091)
  b.cyl(0x14181b,s*1.95,-2.164,-1.334,.45,.357,14,0,h)
  b.cyl(fair,s*2.134,-2.164,-1.334,.216,.064,10,0,h)
  b.cyl(iron,s*2.191,-2.164,-1.334,.116,.127,10,0,h)
  axis(b,paint,.67,.635,4.82,1.261,s*.973)
  axis(b,iron,2.96,.558,.591,1.261,s*.973)
  axis(b,0x111418,3.294,.439,.153,1.261,s*.973)
  axis(b,trim,-1.789,.551,.225,1.261,s*.973)
  axis(b,iron,-1.906,.438,.107,1.261,s*.973)
  for(let j=0;j<5;j++)b.box(iron,s*1.607,1.308,-1.387+.209*j,.071,.449,.107,.183)
  b.box(paint,2.18*s,-.57,.923,2.28,.182,1.45,0,.163*s,.092*s)
  b.box(iron,3.25*s,-.45,1.13,.13,.281,1.397,0,.11*s)
  b.box(stripe,2.751*s,-.415,1.43,.502,.017,.322,0,.11*s,.083*s)
  axis(b,iron,.61,.385,2.66,-.87,2.683*s)
  axis(b,fair,-.713,.395,.164,-.87,2.683*s)
  for(let j=-1;j<2;j++)axis(b,iron,-.881,.093,.19,-.84,2.683*s+.195*j,8)
  b.box(iron,2.162*s,1.69,8.368,.117,.29,1.19)
  b.rod(iron,[s*.89,-.75,1.79],[s*1.72,-1.81,2.911],.042)
  b.rod(iron,[s*.87,-.667,-3.29],[s*1.38,-1.04,-5.561],.033)
  b.ball(s>0?0x62ff9f:0xff482e,s*3.312,-.429,.647,.213,.188,.188,0,0,0,unlit)
 }
 b.finish(g,false)
 // The swept ends are built in the same rotating frame as the rotor hub.
 const disk=new T.Group()
 for(let k=0;k<5;k++){
  const a=k*pi*.4,s=Math.sin(a),c=Math.cos(a)
  b.rod(iron,[0,.013,0],[1.561*s,.064,1.561*c],.133)
  b.box(iron,4.934*s,.117,4.934*c,.38,.054,7.41,-.007,a)
  b.box(trim,7.67*s,.141,7.67*c,.394,.067,.16,-.007,a)
  b.box(hot,8.52*s,.141,8.52*c,.396,.062,.21,-.007,a)
 }
 b.finish(disk,false)
 const fan=new T.Mesh(new T.RingGeometry(.597,8.71,56),new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,opacity:.126,color:0x87959c}))
 fan.rotation.x=-h;disk.add(fan)
 g.add(disk);disk.position.set(0,3.04,.16)
 b.box(iron,0,0,0,.085,.185,3.329);b.box(iron,0,0,0,.083,3.329,.185)
 b.box(fair,0,0,0,.34,.413,.41)
 const tail=b.finish(g,false)
 tail.position.set(.332,3.31,9.984)
 const light=view.sprite(g,0xff2814,2.1,true)
 light.position.set(0,4.93,10.27)
 const lamp=view.sprite(g,0xcff3ff,2.5,true)
 lamp.position.set(.34,-.896,-4.519)
 // Store references without circular userData so the templates are clonable.
 g.userData.parts=[g.children.indexOf(disk),g.children.indexOf(tail),g.children.indexOf(light),g.children.indexOf(lamp)]
 return g
}
export function animateRotor(g,t,night){
 const parts=g.userData.parts
 g.children[parts[0]].rotation.y=t*18.74
 g.children[parts[1]].rotation.x=t*31.83
 g.children[parts[2]].visible=t%1.31<.086
 g.children[parts[3]].visible=!!night
}
export function patrolFlight(view,g){
 const q=patrol(g)
 const m=view.heli
 m.visible=!g.range
 m.position.set(q.x,q.y,q.z)
 m.rotation.set(-.096,q.yaw,-.175,'YXZ')
 animateRotor(m,g.time,g.night)
}


// Chin-mounted optical turret. The three-dimensional frame sits in its
// own camera so the scenery never clips through the instrumentation.
export class TurretCam{
 constructor(view){
  const b=new Batch(),trim=0x3f464a
  b.mat=new T.MeshPhongMaterial({vertexColors:true,shininess:14,specular:0x3c4549})
  const cab=new T.Group
  const panel=0x1a2226
  b.round(0x232a2e,0,-.439,-.669,1.67,.248,.513,.044,-.12)
  b.box(panel,0,-.347,-.6,1.59,.144,.355)
  b.box(trim,0,-.278,-.641,1.54,.012,.4)
  b.box(0x0f1517,0,-.271,-.614,1.28,.025,.113)
  b.box(0x101315,0,.422,-.665,1.69,.16,.34)
  for(let i=-10;i<=10;i++)b.box(0x080e10,i*.046,-.267,-.655,.025,.013,.018)
  for(const s of [-1,1]){
   b.rod(panel,[s*.274,-.348,-.562],[s*.714,.581,-.673],.053,12)
   b.rod(0x586769,[s*.245,-.379,-.56],[s*.659,.598,-.68],.014)
   b.rod(0x10161a,[s*.324,-.26,-.469],[s*.849,.461,-.573],.034,10)
   b.rod(0x555e5c,[s*.303,-.34,-.439],[s*.81,.44,-.616],.011)
   b.box(trim,s*.512,.333,-.665,.286,.082,.136,.31,s*.19)
   for(let j=0;j<7;j++){
    const f=j/7
    axis(b,0x96a5a1,-.527-f*.126,.011,.021,-.213+.677*f,s*(.329+.321*f),6)
    axis(b,panel,-.514-f*.126,.005,.01,-.213+.677*f,s*(.329+.321*f),6)
   }
   b.round(0x20292e,.248*s,-.306,-.552,.213,.211,.132,.014)
   b.box(0x0c1419,.248*s,-.293,-.466,.183,.167,.071)
   b.box(0x324b52,.246*s,-.281,-.431,.158,.127,.01)
   for(let i=0;i<5;i++)b.box(i>2?0x6eeacf:0xfdb544,.246*s-.057+i*.028,-.244,-.421,.016,.005,.004,0,0,0,unlit)
   for(let j=0;j<10;j++)b.box(trim,(.159+.024*j)*s,-.207,-.555,.017,.029,.079)
   b.box(0x1c2223,.434*s,-.306,-.54,.155,.284,.165,.124,-s*.33)
   b.box(0xa4a795,.44*s,-.191,-.477,.079,.016,.022,-.1,-s*.33)
  }
  b.finish(cab,false)
  const rand=rng(421)
  const panes=paint(768,384,(c,w,h)=>{
   const ramp=c.createRadialGradient(w*.54,h*.42,73,w*.49,h*.44,390)
   ramp.addColorStop(0,'#72d5f400');ramp.addColorStop(.66,'#8ecbff08');ramp.addColorStop(1,'#6aa9b06b')
   c.fillStyle=ramp;c.fillRect(0,0,w,h)
   for(let i=0;i<520;i++){
    const x=rand()*w,y=rand()*h
    c.fillStyle=rand()>.3?'#d7eedf29':'#1108191c'
    c.fillRect(x,y,rand()*2,.9+rand()*1.4)
   }
   c.strokeStyle='#dbe4c526';c.lineWidth=1.1
   for(let i=0;i<16;i++){
    const a=rand()*2.2+.13
    c.beginPath();c.arc(w*.5,-24,174+rand()*215,a,a+.04+rand()*.204);c.stroke()
   }
  })
  const glass=new T.Mesh(new T.PlaneGeometry(1.66,.886),new T.MeshBasicMaterial({depthWrite:false,transparent:true,map:panes,opacity:.77}))
  glass.position.set(0,0,-.731)
  cab.add(glass)
  const flash=new T.PointLight(0xff9e39,0,1.6)
  flash.position.set(.245,-.04,-.361);cab.add(flash)
  view.hands.add(cab)
  this.flash=flash;this.cab=cab
  cab.visible=false
 }
 update(view,a,t){
  const cab=this.cab
  cab.visible=!!a?.heavy
  if(!cab.visible)return
  const j=view.cfg.shake
  const side=a.vx*Math.cos(a.yaw)+a.vz*Math.sin(a.yaw)
  const f=clamp(a.aim)
  cab.rotation.set(j*(a.vy*.0029+.002*Math.sin(t*18)),j*side*.002,j*(-.0071*side+Math.sin(t*28)*.0026),'YXZ')
  cab.scale.x=clamp(view.lens.aspect/1.725,.6,1.75)
  cab.position.set(0,-.025-.075*f,j*Math.sin(t*38)*.002+f*.28)
  this.flash.intensity=j&&a.fire>.124?.42:0
 }
}

