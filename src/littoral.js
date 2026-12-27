import {T, v} from './mesh.js'
import {rng,clamp} from './level.js'
export const shoals=[
 [-81,-32,26,27,14,true],[-77,83,33,32,23],[82,64,34,31,15],[78,-76,33,26,24],
 [17,-116,36,29,18],[-35,-110,26,26,23],[-17,116,36,29,18],[35,110,26,26,23]
]
export function coastRadius(nx,nz){
 const a=Math.atan2(nx,nz)
 return 1+Math.sin(5*a+2)*.065+Math.sin(12*a+nx)*.049+Math.sin(2*a+nz*7)*.036
}
export function shoreProfile(dx,dz,sx,sz,height,light){
 const nx=dx/sx,nz=dz/sz,d=Math.hypot(nx,nz)
 if(light&&d<.18)return height
 const cut=Math.min(1,d/coastRadius(nx,nz))
 const ledge=1-Math.pow(cut,1.7),rise=clamp((.98-cut)*2.8)
 const fissures=(Math.sin(.72*dx+.61*dz)+Math.sin(.43*dx-.27*dz)+Math.cos(1.61*dx-.19*dz))*.036
 return -14+(height+14)*(ledge*.55+rise*.45+fissures*Math.min(1,cut*3))-5*Math.pow(cut,13)
}
// A narrow signed distance band around all eight islands in world space.
// Built once, so the surf shader doesn't have to visit a list of islands.
export function shoreField(res=512){
 const field=new Uint8Array(res*res)
 const meter=res/360
 for(const [x,z,w,d] of shoals){
  const rx=w*1.31+16,rz=d*1.31+16
  const top=Math.max(0,Math.floor(meter*(z-rz+180))),bottom=Math.min(res,Math.ceil(meter*(z+rz+180)))
  const left=Math.max(0,Math.floor(meter*(x-rx+180))),right=Math.min(res,Math.ceil(meter*(x+rx+180)))
  for(let j=top;j<bottom;j++)for(let i=left;i<right;i++){
   const nx=((i+.5)/meter-180-x)/w,nz=((j+.5)/meter-180-z)/d
   const distance=(Math.hypot(nx,nz)-coastRadius(nx,nz)*.922)*Math.min(w,d)
   const t=j*res+i
   field[t]=Math.max(field[t],Math.round(255*clamp((18-distance)/26)))
  }
 }
 const map=new T.DataTexture(field,res,res,T.RedFormat)
 map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
 return map
}
export const breakers=`
 float foam=smoothstep(1.27-storm*.16,1.48,h);
 float surf=texture2D(shore,p/360.+.5).r;
 float shoreDistance=18.-surf*26.;
 vec2 pier=abs(abs(p)-vec2(12.9,25.))-vec2(2.61,3.27);
 float edge=min(shoreDistance,length(max(pier,vec2(0.))));
 float rolling=sin(edge*1.73+time*1.78+h*5.63);
 float breaker=1.-smoothstep(1.13,8.+storm*4.,edge+h*1.74-1.);
 float chalk=texture2D(waves,p*.025+time*vec2(.003,-.009)).r;
 float white=smoothstep(.7,1.58,h+.33*rolling+.49*chalk);
 float beach=1.-smoothstep(1.39,14.,shoreDistance);
 ocean=mix(ocean,vec3(.086,.481,.432)*(.81+.41*h),beach*.62);
 foam=max(foam,(.093+.92*white)*breaker);
 // Extra foam propagates along the ship's elliptical path. At the stern,
 // a moving pair of bow waves spreads into the wake and dissipates.
 vec2 orbit=p/vec2(48.,31.);
 float theta=time*.0349-2.15;
 vec2 tangent=vec2(cos(theta),-sin(theta));
 vec2 radial=vec2(sin(theta),cos(theta));
 float phase=atan(dot(orbit,tangent),dot(orbit,radial));
 float x=(length(orbit)-1.)*39.;
 float y=-39.*phase;
 float span=abs(x)+.71*sin(time*1.65+x*1.83+h*4.4);
 float wakeWidth=1.83+.194*(6.1+y);
 float trail=1.-smoothstep(.48,1.996,abs(span-wakeWidth));
 float rear=(1.-smoothstep(1.1,4.,span))*smoothstep(5.,9.,y);
 float ripple=(trail+rear*.7)*smoothstep(-7.,1.,y)*(1.-smoothstep(10.,35.,y));
 foam=max(foam,clamp(ripple*(.22+.61*chalk+.23*h),0.,.945));
 ocean=mix(ocean,vec3(.756,.961,.99),foam*.942);`

// Small articulated blocks hug the shallow shelf, grading into broken
// pillars in the interior. Individual islands get independent draw bounds.
export function cliffBands(x,z,w,d,height,light,lite){
 const r=rng(Math.abs(x*739+z*281))
 const pos=[],ink=[],normal=[],index=[]
 const pt=v(),side=v()
 function tri(a,b,c,tint){
  const n=pt.subVectors(b,a).cross(side.subVectors(c,a)).normalize()
  const start=pos.length/3
  for(const q of [a,b,c]){
   const ao=tint*(.83+.17*clamp((q.y+14)/10))
   pos.push(q.x,q.y,q.z);normal.push(n.x,n.y,n.z);ink.push(ao,ao,ao)
  }
  index.push(start,start+1,start+2)
 }
 const count=lite?29:76
 for(let i=0;i<count;i++){
  const a=(i+r()*.729)*Math.PI*2/count
  const nx=Math.sin(a),nz=Math.cos(a),rad=.62+r()*.466
  const dx=nx*w*rad,dz=nz*d*rad,cx=x+dx,cz=z+dz
  const y=shoreProfile(dx,dz,w,d,height,light),high=Math.max(-13.36,y+1.1+r()*2.844)
  const low=Math.max(-17.72,high-(7.8+r()*15.7))
  const scale=.78+r()*2.66,thin=.55+r()*.659
  const flow=.19+r()*.173
  const n=5+Math.floor(3*r())
  const layers=lite?[[0,1.29],[.84,.921],[1,.64]]:[[0,1.139],[.44,1.211],[.76,.94],[.913,1.014],[1,.646]]
  const edge=Array.from({length:n},(_,k)=>{
   const b=(k+.21*r())*Math.PI*2/n
   return [Math.sin(b)*(.774+r()*.497),Math.cos(b)*(.833+r()*.37),r()*.113]
  })
  const tone=.695+r()*.59
  let prev
  for(let [f,radius] of layers){
   const row=edge.map(([u,v0,alt])=>{
    const shift=scale*(radius+r()*.19)
    return v(cx+shift*(nz*u+nx*thin*v0)+(f-.55)*flow*(high-low),
     low+(high-low)*(f-alt*.63),cz+shift*(-nx*u+nz*thin*v0)+1.29*f)
   })
   if(prev)for(let k=0;k<n;k++){
    const j=(k+1)%n
    tri(prev[k],prev[j],row[j],tone)
    tri(row[j],row[k],prev[k],tone)
   }
   prev=row
  }
  for(let i=1;i<n-1;i++)tri(prev[0],prev[i],prev[i+1],tone)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
 g.setAttribute('color',new T.Float32BufferAttribute(ink,3))
 g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length/3*2),2))
 g.setIndex(index)
 return g
}
