import {T} from './mesh.js'
import {granite} from './cleavage.js'
import {rng,clamp} from './level.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

const tau=Math.PI*2

// Ring cuts for the loose, partially buried talus below the granite.
export function scree(o){
 const r=rng(o.id*17627+56980)
 const n=9
 const levels=[[-.16,.83],[.18,1],[.72,.84],[.91,.52],[1,.09]]
 const xyz=[],ink=[],indices=[],cols=[]
 const k=r()*12.09,tilt=(r()-.5)*.12
 const power=.695
 const shape=l=>Math.sign(l)*Math.abs(l)**power
 for(let i=0;i<n;i++){
  const a=(i+(r()-.5)*.42)*tau/n
  const dx=shape(Math.sin(a)),dz=shape(Math.cos(a))
  const shift=.035*Math.sin(a*3+k)+.014*Math.sin(a*7+k)
  const crack=r()<.154?.08:.005
  cols.push({dx,dz,shift,crack,tint:.83+.21*r()})
 }
 let prev
 for(const [j,[height,width]] of levels.entries()){
  const row=[]
  for(let i=0;i<n;i++){
   const {dx,dz,shift,crack,tint}=cols[i]
   const top=clamp((height-.78)*4.5)
   const drift=Math.sin(k+4.38*height+i*1.71)*.044
   const rise=(shift+tilt*dx+drift*.29)*(1-.81*top)
   const y=Math.min(1,height+rise)
   const facet=width*(1-crack+shift*(1-top)+drift*.42)
   const X=clamp(dx*facet+tilt*height*(.34+top*.66),-1,1)
   const Z=clamp(dz*(facet+.023*width*Math.cos(i))-.04*height,-1,1)
   const h=clamp(height)
   const ao=clamp(.49+1.94*height,.42,1)
   row.push([o.x+X*.5*o.w,o.y+y*o.h,o.z+Z*.5*o.d,ao*tint,h,1])
  }
  if(prev){
   const offset=xyz.length/3
   for(const pt of [...prev,...row]){
    xyz.push(pt[0],pt[1],pt[2]);ink.push(pt[3],pt[4],pt[5])
   }
   for(let i=0;i<n;i++){
    const a=offset+i,d=offset+(i+1)%n
    if(i%2===0)indices.push(a,d,d+n,a,d+n,a+n)
    else indices.push(a,d,a+n,d,d+n,a+n)
   }
   if(j===levels.length-1)for(let i=1;i<n-1;i++)indices.push(offset+n,offset+n+i,offset+n+i+1)
  }
  prev=row
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 g.setAttribute('color',new T.Float32BufferAttribute(ink,3));g.setIndex(indices)
 g.computeVertexNormals()
 return g
}
function stoneMaterial(maps){
 const material=new T.MeshLambertMaterial({vertexColors:true})
 const vars='varying vec3 rockVertex; varying vec3 rockSlope;\n'
 material.onBeforeCompile=shader=>{
  shader.uniforms.snowLayer={value:maps.snow}
  shader.uniforms.granite={value:maps.rough}
  shader.uniforms.cliffTexture={value:maps.rock}
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    rockVertex=position;
    rockSlope=normal;
  `)
  shader.fragmentShader=vars+'uniform sampler2D snowLayer,granite,cliffTexture;\n'+shader.fragmentShader
  .replace('#include <color_fragment>',`
   vec3 p=rockVertex*vec3(.218,.201,.218);
   p.y+=.125*p.x+.136*sin(p.z*.78)+sin(p.x*.63+p.z)*.054;
   vec3 slope=normalize(rockSlope);
   vec3 weights=pow(abs(slope),vec3(4.));
   weights/=max(.0001,weights.x+weights.y+weights.z);
   vec3 skin=texture2D(cliffTexture,p.zy).rgb*weights.x+texture2D(cliffTexture,p.xz).rgb*weights.y+texture2D(cliffTexture,p.xy).rgb*weights.z;
   vec2 layer=vec2(p.x+p.z,p.y);
   float grit=texture2D(granite,layer*3.45).r;
   float pattern=sin(layer.y*41.+grit*4.+skin.g*8.)*.12;
   float crack=smoothstep(.03,.175,skin.g+grit*.26);
   float band=.71+pattern+grit*1.21;
   vec3 rock=mix(vec3(.081,.102,.133),skin*vec3(.443,.584,.679),.834)*band*(.47+.71*crack);
   vec3 ice=texture2D(snowLayer,p.xz*.656+vec2(.139,.29)).rgb;
   float runs=texture2D(granite,p.xz*.53+vec2(.22,.08)).r;
   float frost=smoothstep(.52,.935,slope.y+pow(vColor.y,3.)*.59+grit*.67+skin.g*.62-vColor.b*.19);
   float cover=max(smoothstep(.875,.957,vColor.y+grit*.138+runs*.194-vColor.b*.043),frost);
   float seam=.5+.5*sin(p.y*26.22+sin(p.x*7.16+p.z*3.92)+grit*3.61+skin.r*9.97);
   float split=smoothstep(.83,.981,seam)*(1.-smoothstep(.25,.63,skin.r+grit*.71));
   rock*=1.-.38*split;
   rock=mix(rock,vec3(.39,.415,.449),.09*smoothstep(.35,.56,skin.g+grit*.51));
   float ground=1.-smoothstep(.031,.307,rockVertex.y-.21*ice.r+.23*grit);
   cover=max(cover,ground*.971);
   diffuseColor.rgb=mix(rock,ice*vec3(.91,.987,1.08)*(.86+.54*grit),cover)*vColor.r;
  `)
 }
 material.customProgramCacheKey=()=> 'shale'
 material.userData.surface='granite'
 return material
}
// Snow windrows curl around the toe of the cliff and taper to the existing
// horizontal gameplay surface. Keep their outer lip below ankle height.
export function drift(o,r,n){
 const vertices=[],idx=[],uv=[],colors=[]
 for(let j=0;j<5;j++){
  for(let i=0;i<n;i++){
   const a=i*tau/n
   const shape=t=>Math.sign(t)*Math.pow(Math.abs(t),.345)
   const bend=.38+.17*Math.cos(3*a+o.id)+.09*Math.sin(7*a-o.id)+.123*r()
   const edge=[-.49,-.074,.247,.68,1.286][j]
   const x=o.x+shape(Math.sin(a))*(o.w*.5+edge*(1.15+bend))
   const z=o.z+shape(Math.cos(a))*(o.d*.5+edge*(.74+bend))
   const y=[.835,.714,.448,.126,-.075][j]*bend
   vertices.push(x,y,z)
   uv.push(x/165+.5,.5-z/170)
   const c=.854+.214*(j/4)-.056*r();colors.push(c*.973,c,c*1.017)
   if(j){
    const u=n*(j-1)+i,t=n*(j-1)+(i+1)%n
    idx.push(u,u+n,t,u+n,t+n,t)
   }
  }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 g.setIndex(idx);g.computeVertexNormals()
 return g
}
export function ridgeGeology(scene,level,maps,lite){
 const r=rng(9435),m=stoneMaterial(maps)
 const blanket=new T.MeshLambertMaterial({map:maps.snow,color:0xd6e1ea,vertexColors:true})
 const zones=new Map()
 const accumulate=(cell,geo,material)=>{
  const key=material.id+':'+Math.floor(cell.x/42)+':'+Math.floor(cell.z/46)
  if(!zones.has(key))zones.set(key,{material,parts:[]})
  zones.get(key).parts.push(geo)
 }
 for(const o of level.objects){
  if(o.kind==='bunker'&&!o.y&&o.w>=4.5&&o.d>=4.5){
   accumulate(o,drift(o,r,lite?20:37),blanket)
  }
  if(o.kind!=='rock')continue
  accumulate(o,granite(o,lite),m)
  accumulate(o,drift(o,r,lite?15:31),blanket)
  // Smaller stones emerge from a toe of windblown powder. Do not place
  // boulders outside cover that could shelter a camera but not block a shot.
  for(let j=0;j<(lite?3:11);j++){
   const a=r()*tau,rock=.123+r()**2*.669
   const x=o.x+Math.sign(Math.sin(a))*Math.pow(Math.abs(Math.sin(a)),.41)*(o.w*.5+.167+r())
   const z=o.z+Math.sign(Math.cos(a))*Math.pow(Math.abs(Math.cos(a)),.41)*(o.d*.5+.167+r())
   const little={id:o.id*150+j,x,z,y:-.019,w:rock,d:rock*(.56+r()),h:rock*(.21+r()*.226)}
   accumulate(o,scree(little),m)
  }
 }
 for(const {material,parts} of zones.values()){
  const mesh=new T.Mesh(mergeGeometries(parts),material)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.name=material===m?'rock':'drift'
  scene.add(mesh)
 }
}
