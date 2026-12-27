import {T,Batch,paint} from './mesh.js'
import {rng} from './level.js'

// The field flag is visible from either approach. One atlas holds a band
// per objective. A column with two, three or four chevrons remains distinct
// even when the cloth is seen from behind or color vision is limited.
function markings(lite){
 const random=rng(461)
 const scale=lite?.5:1
 const map=paint(768*scale,3*448*scale,c=>{
  c.scale(scale,scale)
  c.fillStyle='#c8c8c8';c.fillRect(0,0,768,3*448)
  for(let i=0;i<3;i++){
   c.save();c.translate(0,i*448)
   c.fillStyle='#323232'
   c.beginPath()
   c.moveTo(0,0);c.lineTo(202,0);c.lineTo(138,448);c.lineTo(0,448);c.fill()
   c.fillStyle='#f2f2f2'
   c.fillRect(4,0,22,448)
   c.fillStyle='#686868';c.fillRect(29,0,6,448)
   c.fillStyle='#f9f9f9'
   for(let n=0;n<i+2;n++){
    const y=309-n*49
    c.beginPath()
    c.moveTo(54,y);c.lineTo(100,y-22);c.lineTo(142,y)
    c.lineTo(142,y+29);c.lineTo(100,y+8);c.lineTo(54,y+29);c.fill()
   }
   c.fillStyle='#272727';c.fillRect(218,47,409,7)
   c.fillRect(218,385,409,12)
   c.fillStyle='#424242'
   for(let n=0;n<4;n++){
    c.beginPath()
    const x=650+n*23
    c.moveTo(x,0);c.lineTo(x+10,0);c.lineTo(x-64,448);c.lineTo(x-74,448);c.fill()
   }
   c.font='900 365px "DejaVu Sans",sans-serif'
   c.textAlign='center';c.fillStyle='#232323';c.fillText('ABC'[i],414,356)
   c.setLineDash([6,3])
   c.strokeStyle='#757575';c.lineWidth=3
   for(const inset of [12,19])c.strokeRect(inset,inset,768-2*inset,448-2*inset)
   c.restore()
  }
  for(let p=1;p<1344;p+=3){c.fillStyle='#2828281a';c.fillRect(0,p,768,1)}
  for(let i=0;i<25000;i++){
   c.fillStyle=i%2?'#d0d0d025':'#00000013'
   c.fillRect(random()*768,random()*1344,random()*9+1,1)
  }
 })
 map.anisotropy=4
 return map
}

// Parameterize waves by distance along each thread. Integrate the
// tangent instead of offsetting a flat rectangle in Z, which otherwise
// stretches the markings whenever a gust passes over the free edge.
const width=2.4,height=1.42
export function weave(i,lite){
 const cols=lite?12:26,rows=lite?4:8
 const geo=new T.PlaneGeometry(width,height,cols,rows)
 const uv=geo.attributes.uv
 for(let n=0;n<uv.count;n++)uv.setY(n,(2-i+.033+uv.getY(n)*.934)/3)
 geo.boundingSphere=new T.Sphere(new T.Vector3(-.04,-.11,0),1.76)
 geo.attributes.position.setUsage(T.DynamicDrawUsage)
 geo.attributes.normal.setUsage(T.DynamicDrawUsage)
 geo.userData={cols,rows,i}
 return geo
}
export function billow(geo,t,rain){
 const {cols,rows,i}=geo.userData
 const size=width/cols,pos=geo.attributes.position
 const gust=.54+.3*Math.sin(t*1.42+i*3.7)+.23*rain
 const speed=4.63*t+Math.sin(t*1.42)*1.12+i*9.31
 const flutter=Math.sin(12.61*t+2.9*i)
 const sag=.13-.099*gust
 for(let y=0,n=0;y<=rows;y++){
  const v=y/rows
  let x=-width*.5,z=0,h=height*(.5-v)
  pos.setXYZ(n++,x,h,z)
  for(let j=1;j<=cols;j++){
   const f=(j-.5)/cols,k=12.47*f-speed+.65*v
   const a=.284*Math.sin(k*.5+.91)*f+(.196+.228*gust)*Math.cos(k)*(.36+.84*f)
   const b=.11*Math.sin(2.26*k+v*1.64)*f+.07*f*f*flutter
   const down=sag*(.36+f)+.061*Math.cos(k+.82)*f+.037*Math.sin(2*k+v)*f
   const tangent=a+b
   const step=size/Math.sqrt(1+down*down+tangent*tangent)
   x+=step;h-=down*step;z+=tangent*step
   pos.setXYZ(n++,x,h,z)
  }
 }
 pos.needsUpdate=true
 geo.computeVertexNormals()
}

const teamColor=[0x57c5ff,0xff6334],accessible=[0x3283ff,0xffce26]
export function updateStandard(m,f,t,rain,contrast){
 const color=contrast?accessible:teamColor
 m.material.color.set(color[f.owner]||0xecebe1)
 billow(m.geometry,t,rain)
}

export function flagPosts(scene,level){
 const lite=level.cfg?.quality===0
 const b=new Batch(),art=markings(lite)
 const iron=0x303a42,edge=0x9fa3a0,rubber=0x191f22,brass=0xc2a56b
 for(let [i,f] of level.flags.entries()){
  const h=(level.snow&&f.id==='B'||level.night&&f.id!=='B')?3.95:6
  if(level.rush&&f.id==='B')continue
  const {x,z}=f
  b.cyl(iron,x,h/2,z,.072,h)
  b.cyl(rubber,x,.065,z,.49,.13,8)
  b.cyl(iron,x,.184,z,.427,.157,8,0,0,.56)
  b.cyl(edge,x,h,z,.117,.13)
  b.cyl(iron,x,h+.096,z,.112,.082,10,0,0,.35)
  for(let y of [h-1.53,h-.11]){
   b.cyl(edge,x,y,z,.086,.064,10)
   b.rod(brass,[x+.051,y,z],[x+.158,y,z],.023)
  }
  if(!lite){
   b.cyl(iron,x,.39,z,.125,.42,8)
   for(let y of [.36,.55,1.32,h-1.81])b.cyl(edge,x,y,z,.13,.052,10)
   b.rod(0xaca699,[x-.119,.38,z],[x-.119,h,z],.011,5)
   b.box(iron,x-.124,1.3,z,.037,.235,.086)
   for(let j=0;j<8;j++){
    const angle=j*Math.PI/4
    b.cyl(edge,x+Math.cos(angle)*.41,.152,z+Math.sin(angle)*.41,.041,.07,6)
   }
  }
  const material=new T.MeshLambertMaterial({map:art,side:T.DoubleSide,emissive:0x070809})
  f.cloth=new T.Mesh(weave(i,lite),material)
  f.cloth.position.set(x+width*.5+.105,h-.82,z)
  f.cloth.name='objective/'+f.id
  scene.add(f.cloth)
 }
 b.finish(scene)
}
