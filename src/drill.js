import {T,Batch,unlit,paint,label} from './mesh.js'
import {rng} from './level.js'
import {distanceMarks} from './practice.js'
const half=Math.PI/2,black=0x17222a,orange=0xef6029,trim=0x889194
export function makePractice(view,g,maps){
 const scene=view.scene,b=new Batch,r=rng(532)
 const siding=new T.MeshLambertMaterial({map:maps.wall,vertexColors:true})
 const ground=new T.Mesh(new T.PlaneGeometry(460,434),new T.MeshLambertMaterial({map:maps.ground,color:0xb0abaa}))
 ground.rotation.x=-half;ground.receiveShadow=true;scene.add(ground)
 maps.ground.repeat.set(51,50)
 const stripe=new T.MeshBasicMaterial({map:paint(512,48,c=>{
  c.fillStyle='#252825';c.fillRect(0,0,512,48)
  for(let i=0;i<17;i++){
   c.fillStyle='#f3a924';c.beginPath()
   c.moveTo(i*32,0);c.lineTo(i*32+15,0);c.lineTo(i*32,48);c.lineTo(i*32-15,48);c.fill()
  }
 })})
 const numbers=distanceMarks.map(n=>label(n+' M','#f4f5ef','#072333',512,176))
 const panel=label('RANGE   03','#ffac57','#1c2c35',512,128)
 for(let o of g.objects){
  b.box(0xa8aba5,o.x,o.h/2,o.z,o.w,o.h,o.d,0,0,0,siding)
  b.box(black,o.x,o.h,o.z,o.w+.09,.096,o.d+.091)
 }
 for(let i=-16;i<17;i+=4){
  b.box(trim,i,2,-32.45,.27,4,.16)
  b.box(orange,i,.012,5,.073,.022,84)
  b.box(ink(i),.93*i,1.19,54.05,.16,2.4,.08)
 }
 for(let i=0;i<distanceMarks.length;i++){
  const z=50.5-distanceMarks[i]
  b.box(0xd2d8d4,0,.018,z,32,.01,.11)
  for(let s of [-1,1]){
   b.box(trim,15*s,1.19,z,.154,2.38,.167)
   b.box(black,15*s,2.14,z,2.25,.86,.1)
   b.box(0xffffff,15*s,2.14,z+.073,2.21,.784,.024,0,0,0,numbers[i])
   b.box(orange,16.39*s,1.6,z,.11,3.2,.251)
  }
 }
 for(let s of [-1,1]){
  b.box(orange,s*16.47,2.68,7,.14,.47,87)
  b.box(black,s*9,.89,53.2,3.9,1.8,.85)
  b.box(0xffffff,s*10,2.35,54,4.1,1.81,.13,0,Math.PI,0,panel)
  b.box(0xffffff,s*9,2.99,-32.38,5,1.25,.1,0,0,0,panel)
  for(let z=-32;z<=44;z+=4){
   b.box(black,s*16.36,2.19,z,.22,4.42,.21)
   b.box(trim,s*16.36,2.92,z,.23,.134,.22)
  }
  b.box(0xffffff,s*8.19,.889,48.147,16.31,.239,.045,0,0,0,stripe)
 }
 for(let z of [-29,-9,13,35]){
  for(let x of [-15.85,15.85]){
   b.box(steel,x,3.37,z,.43,6.74,.43)
   b.rod(trim,[x,4.22,z],[x*.8,6.69,z],.105)
  }
  b.box(black,0,6.83,z,32.55,.68,.53)
  b.box(orange,0,6.7,z+.27,32.54,.15,.05)
  for(let x of [-10,-4,4,10])b.box(0xecf8ff,x,6.43,z,3.46,.096,.253,0,0,0,unlit)
 }
 for(let j=0;j<29;j++){
  const x=(r()-.5)*210,z=-51-r()*71,h=r()*19+6
  b.box([0x66747c,0x9a9993,0x5f6368][j%3],x,h*.5,z,7+r()*11,h,8+r()*12)
  b.box(black,x,h+.52,z,5,1.2,6)
  if(j%5===0){
   b.cyl(trim,x,h+7,z,.125,14,6)
   b.box(0xff5e3b,x,h+14,z,.44,.56,.44,0,0,0,unlit)
  }
 }
 const targetMat=new T.MeshBasicMaterial({map:paint(256,320,(c,w,h)=>{
  c.fillStyle='#273441';c.fillRect(0,0,w,h)
  c.fillStyle='#eb6432';c.fillRect(8,8,240,304)
  for(const [radius,color] of [[94,'#fffbe8'],[87,'#f05c28'],[61,'#fffbe8'],[55,'#d74c1c'],[30,'#ffefd9'],[20,'#222227']]){
   c.fillStyle=color;c.beginPath();c.arc(128,146,radius,0,Math.PI*2);c.fill()
  }
  c.fillStyle='#293240';c.fillRect(52,268,152,13)
 })})
 const plate=new Batch
 plate.box(trim,0,.34,0,.109,.68,.073)
 plate.box(ink(1),0,1.03,-.028,.81,1.072,.072)
 plate.box(0xffffff,0,1.03,.032,.78,1.04,.05,0,0,0,targetMat)
 plate.round(black,0,1.735,0,.365,.388,.124,.044)
 plate.box(orange,0,1.735,.069,.31,.344,.028,0,0,0,unlit)
 plate.box(0xfffede,0,1.735,.093,.192,.194,.021,0,0,0,unlit)
 for(let s of [-1,1])plate.box(0xd1e5e8,s*.331,.46,0,.105,.113,.1)
 let sample=plate.finish(null,false)
 const targets=g.targets.map(t=>{
  const mesh=sample.clone()
  scene.add(mesh)
  b.box(trim,t.x,.048,t.z,1.34+2*t.range,.093,.5)
  b.box(black,t.x,.112,t.z,1.01+2*t.range,.064,.29)
  b.box(orange,t.x,.089,t.z+.277,1.21+2*t.range,.072,.065)
  return mesh
 })
 b.finish(scene)
 view.rangeTick=level=>{for(let t of level.targets){
  const mesh=targets[t.id]
  mesh.visible=t.show>.01
  mesh.position.set(t.x,t.y,t.z)
 }}
}
const steel=0x5f6365
function ink(i){return i%2?0x374049:0x43494f}
