import {T} from './mesh.js'
import {Fixture,half} from './fixtures.js'

// Parked traffic is cover. Only the wheels and the chassis need to be in
// the sun pass. Trim always follows the same damage ID as the base vehicle.
const sides=[-1,1],dark=0x131b20,glass=0x203e4c,rubber=0x17191b,cladding=0x333b40
const alloy=0x86949a,red=0xf34829,amber=0xff9d3e,ice=0xf0edde,paint=0xdbe1e6
const shell=-1,windowPane=-2,bright=-3
const range=[0x5d7482,0xa9a097,0x506878,0xc47a36,0x7b4041]
const face=new T.BufferGeometry()
const vertex=new T.Float32BufferAttribute(new Float32Array(12),3)
face.setAttribute('position',vertex)
face.setIndex([0,1,2,0,2,3])

function quad(b,col,style,a,c,d,e){
 vertex.setXYZ(0,...a);vertex.setXYZ(1,...c);vertex.setXYZ(2,...d);vertex.setXYZ(3,...e)
 face.computeVertexNormals()
 b.add(face,col,0,0,0,1,1,1,0,0,0,style)
}

// Sweep an octagonal section along the wheelbase. A rounded shoulder
// transitions from paint to a raked windscreen and a separate roof skin.
function body(b,van){
 const w=van?1.055:.985,h=van?2.51:1.512,d=van?2.577:2.375
 const axle=van?1.642:1.48
 const sections=van?[
  [-d,.863,.95,.761],[ -2.474,1.086,1.12,.949],[-2.288,1.127,1.15,.956],
  [-1.74,2.031,2.112,.876],[-1.53,2.127,2.19,.837],[-1.12,2.365,h,.91],
  [2.363,2.368,h,.919],[d,2.281,2.398,.847]
 ]:[
  [-d,.798,.862,.787],[-2.211,.912,.97,.887],[-1.369,.99,1.034,.903],
  [-.726,1.36,1.457,.779],[-.463,1.428,h,.753],[.478,1.424,h,.758],
  [.868,1.369,1.45,.808],[1.62,1.011,1.059,.918],[2.178,.987,1.04,.927],[d,.863,.931,.843]
 ]
 const rows=sections.map(([z,a,y,x])=>{
  const shoulder=Math.min(van?1.131:.968,a-.04)
  const extent=w*(1-Math.max(0,Math.abs(z)-d+.3)*.271)
  const hip=Math.min(.773,shoulder-.026)
  return [[-extent,hip,z],[-extent*.988,shoulder,z],[-x,a,z],[-x*.86,y,z],[0,y+.018,z],
   [x*.86,y,z],[x,a,z],[extent*.988,shoulder,z],[extent,hip,z]]
 })
 for(let i=1;i<rows.length;i++){
  const prev=rows[i-1],cur=rows[i]
  const wind=i===3||!van&&i===7
  for(let j=0;j<8;j++){
   const side=(j===1||j===6)
   const panel=side&&(van?i===3||i===4: i>=3&&i<=7)||wind&&j>1&&j<6
   quad(b,panel?glass:paint,panel?windowPane:shell,prev[j],cur[j],cur[j+1],prev[j+1])
  }
 }
 for(let side of sides){
  const row=rows[side>0?rows.length-1:0]
  for(let j=0;j<4;j++){
   const faces=[row[j],row[8-j],row[7-j],row[j+1]]
   if(side<0)faces.reverse()
   if(j===3){
    const [a,c,d]=side>0?faces:[faces[0],faces[2],faces[3]]
    const end=new T.BufferGeometry()
    end.setAttribute('position',new T.Float32BufferAttribute([...a,...c,...d],3))
    end.computeVertexNormals()
    b.add(end,paint,0,0,0,1,1,1,0,0,0,shell)
   }else quad(b,paint,shell,...faces)
  }
 }
 b.box(dark,0,.498,0,w*1.46,.423,2*d-.121)
 b.box(paint,0,.573,0,w*2,.402,axle*2-.818,0,0,0,shell)
 b.box(cladding,0,.354,0,w*2+.025,.108,axle*2-.794)
 for(const s of sides){
  const z=s*(axle+(d-axle+.382)/2)
  b.box(paint,0,.561,z,2*w-.083,.427,d-axle-.385,0,0,0,shell)
  b.box(cladding,0,.393,z,w*2-.047,.152,d-axle-.318)
  b.box(dark,0,.473,d*s,1.79,.089,.064)
  b.box(ice,0,.532,(d+.043)*s,.38,.174,.023)
  const sideX=s*w
  if(van){
   b.box(0x244d60,s*.995*w,1.235,.7,.044,.213,3.28)
   b.box(0x208098,s*.99*w,1.382,.7,.038,.087,3.28)
   b.box(dark,s*.411,1.737,d+.003,.722,.715,.037)
   b.box(glass,s*.411,1.737,d+.021,.661,.662,.032,0,0,0,windowPane)
   b.box(dark,0,1.445,d+.014,.029,1.882,.041)
   b.box(red,s*.876,1.284,d+.023,.132,.803,.038,0,0,0,.5)
   b.box(ice,s*.876,1.386,d+.046,.123,.105,.026)
   b.rod(dark,[s*1.034,1.11,-1.28],[s*.892,2.16,-1.28],.047,5)
   b.box(paint,sideX,1.587,-.973,.057,.862,.274,0,0,0,shell)
   b.box(glass,sideX*.983,1.583,-1.317,.058,.767,.399,0,0,-s*.125,windowPane)
  }else{
   b.rod(dark,[s*.974,.966,.052],[s*.756,1.436,.083],.053,5)
   b.rod(cladding,[s*.953,.96,-1.381],[s*.762,1.42,-.641],.046,6)
   b.rod(cladding,[s*.953,1.,1.51],[s*.785,1.391,.789],.066,6)
   b.rod(dark,[s*.974,.972,-1.331],[s*.974,.982,1.427],.02,5)
   b.box(dark,s*.66,.782,d,.524,.21,.064)
   b.box(red,s*.66,.795,d+.028,.489,.152,.053,0,0,0,.71)
   b.box(amber,s*.818,.791,d+.058,.15,.063,.014,0,0,0,.41)
   b.box(ice,s*.554,.79,d+.058,.154,.036,.014,0,0,0,.43)
  }
  b.box(dark,s*.667,.746,-d,.493,.212,.044)
  b.box(ice,s*.664,.747,-d-.026,.451,.141,.049,0,0,0,1.86)
  b.box(amber,s*.879,.748,-d-.061,.094,.138,.031,0,0,0,.697)
  b.box(dark,s*w*1.039,van?1.445:1.014,van?-2.119:-1.102,.224,van?.261:.126,.127)
  for(let j of sides){
   const z=j*axle
   b.rod(rubber,[s*(w-.284),.352,z],[s*(w+.015),.352,z],.354,14,true)
   b.rod(alloy,[s*w,.352,z],[s*(w+.021),.352,z],.235,12,true)
   b.rod(cladding,[s*w,.352,z],[s*(w+.026),.352,z],.181,10,true)
   b.box(ice,s*w,.91,j*.843,.038,.047,.198)
   // A recessed wheel well, open at road level.
   const profile=[[-.409,.319],[-.39,.532],[-.252,.683],[0,.748],[.252,.683],[.39,.532],[.409,.319]]
   for(let i=1;i<profile.length;i++){
    const [a,t]=profile[i-1],[q,h]=profile[i]
    const shape=[[sideX,t,z+a],[sideX,.791,z+a],[sideX,.791,z+q],[sideX,h,z+q]]
    if(s<0)shape.reverse()
    quad(b,paint,shell,...shape)
   }
  }
 }
 b.box(dark,0,.736,-d-.014,.814,.224,.043)
 for(let i=-1;i<=1;i++)b.box(alloy,0,.738+.055*i,-d-.047,.773,.017,.021)
}

function trim(b,van){
 const w=van?1.055:.985,d=van?2.577:2.375,axle=van?1.642:1.48
 for(let s of sides){
  b.plate(van?32:33,0,.535,(d+.057)*s,.367,.163,.12,s<0?Math.PI:0)
  for(const n of [-1,1]){
   const z=n*axle
   b.hoop(0x4a5054,s*(w+.017),.352,z,.28,.009,18,0,half)
   b.hoop(alloy,s*(w+.026),.352,z,.226,.013,17,0,half)
   b.rod(0x747d81,[s*(w+.018),.352,z],[s*(w+.052),.352,z],.096,10,true)
   for(let i=0;i<7;i++){
    const phi=i*2*Math.PI/7
    b.box(0xa5a7a9,s*(w+.039),.352+.149*Math.cos(phi),z+.149*Math.sin(phi),.021,.139,.044,phi)
   }
   const pts=Array.from({length:9},(_,k)=>{
    const a=k*Math.PI/8
    return [s*(w+.014),.345+.402*Math.sin(a),z+.412*Math.cos(a)]
   })
   for(let i=1;i<pts.length;i++)b.rod(dark,pts[i-1],pts[i],.023,5)
  }
  b.box(alloy,s*(w+.008),.417,0,.033,.033,2*axle-.835)
  for(let j=0;j<4;j++){
   const x=s*(.507+.078*j)
   b.box(0xe4f6fb,x,.81,-d-.062,.067,.021,.024,0,0,0,2.2)
   b.box(red,x,.814,d+.057,.067,.02,.014,0,0,0,.77)
  }
  const z=van?-2.271:-1.343
  b.rod(rubber,[s*.695,van?1.176:1.072,z],[s*.328,van?1.316:1.151,z+.083],.018,5)
  b.rod(rubber,[s*.782,van?1.258:1.134,z+.063],[s*.171,van?1.383:1.193,z+.124],.014,5)
  b.rod(alloy,[s*.961,.947,z+.135],[s*(w+.145),van?1.399:1.013,van?-2.119:-1.102],.021,6)
  if(van){
   b.plate(34,s*1.026,1.751,.768,2.347,.534,.032,s*half,0,s*.004)
   b.box(cladding,s*.46,.96,d+.032,.343,.077,.056)
   b.box(alloy,s*.463,.976,d+.068,.281,.038,.025)
   for(let y of [.871,1.8,2.171])b.box(alloy,s*.787,y,d+.044,.155,.077,.071)
   for(let j of [-.748,2.182])b.rod(dark,[s*1.041,1.17,j],[s*.934,2.343,j],.013,5)
   b.box(dark,s*.962,2.321,.575,.031,.042,3.14)
   for(let i=0;i<3;i++)b.box(alloy,s*.813,1.223+i*.126,d+.071,.109,.021,.017)
  }else{
   b.box(dark,s*.968,.94,.047,.045,.096,.027)
   for(const j of [0,.956,-1.036])b.box(cladding,s*.987,.669,j,.012,.58,.011)
   b.box(alloy,s*.697,.925,d+.038,.33,.018,.026)
   b.rod(dark,[s*.641,.393,d-.28],[s*.641,.328,d+.032],.063,9,true)
  }
 }
 b.box(dark,0,.751,-d-.063,.109,.11,.019)
 b.box(alloy,0,.756,-d-.078,.064,.065,.018,0,0,Math.PI*.25,bright)
}
function finish(site){
 const {view}=site
 const lite=view.initialQuality===0
 const mat=lite?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true})
 mat.name='motor-paint'
 mat.onBeforeCompile=s=>{
  const vs='varying float component; varying vec3 platePoint;varying vec3 carLocal;varying vec3 viewLocal;'
  s.vertexShader=vs+'attribute vec3 printing;\n'+s.vertexShader.replace('#include <color_vertex>',`
    #include <color_vertex>
    component=printing.z;
    carLocal=position;
    platePoint=(instanceMatrix*vec4(position,1.)).xyz;
    viewLocal=(platePoint-cameraPosition)*mat3(instanceMatrix);
    if(abs(component+1.)>.5)vColor=color;
  `)
  s.uniforms.wet=site.materials.fixture.userData.wet||{value:0}
  s.uniforms.spall={value:view.maps?.rough}
  s.fragmentShader=vs+'uniform float wet; uniform sampler2D spall;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    float paint=1.-step(.48,abs(component+1.));
    float pane=1.-step(.48,abs(component+2.));
    float bright=1.-step(.48,abs(component+3.));
    float dirt=texture2D(spall,vec2(platePoint.x+.863*platePoint.z,platePoint.y)*.943).r;
    float soil=(1.-pane)*(1.-smoothstep(.31,1.08,platePoint.y))*(.19+.57*dirt);
    diffuseColor.rgb=mix(diffuseColor.rgb*(.831+.73*dirt),vec3(.058,.046,.029),soil);
    if(pane>.5){
     // Shift the seats and opposite windows behind smoked safety glass
     // with the eye, retaining an opaque depth and shadow silhouette.
     vec3 ray=normalize(viewLocal);
     vec3 cabin=carLocal+ray*(.53/max(.34,max(abs(ray.x),abs(ray.z))));
     float seat=abs(ray.z)>abs(ray.x)?abs(abs(cabin.x)-.424):abs(abs(cabin.z)-.543);
     float cushion=1.-smoothstep(.134,.171,length(vec2(seat,(cabin.y-1.169)*1.06)));
     float base=1.-smoothstep(.11,.14,abs(carLocal.y-1.286));
     float visor=step(1.33,carLocal.z)*step(1.061,carLocal.y)*step(carLocal.y,1.434);
     float stripes=smoothstep(.76,.96,cos(carLocal.y*122.))*(1.-smoothstep(.011,.031,fwidth(carLocal.y)));
     diffuseColor.rgb*=.324+.462*base;
     totalEmissiveRadiance+=vec3(.022,.034,.045)*(.59+.42*base)*(1.-cushion);
     totalEmissiveRadiance+=vec3(.113,.082,.054)*stripes*visor;
    }
    totalEmissiveRadiance+=max(.0,component)*diffuseColor.rgb;
  `)
  if(!lite)s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`
    float metalnessFactor=.36*paint+.38*pane+.758*bright;
    roughnessFactor=clamp(.72-.417*paint-.609*pane-.249*bright-.116*wet+.24*dirt,.068,.852);
  `).replace('#include <opaque_fragment>',`
    vec3 R=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float sky=smoothstep(-.17,.095,R.y);
    float edge=1.-max(.0,dot(normal,normalize(vViewPosition)));
    float block=step(.68,fract(sin(floor(atan(R.z,R.x)*17.)*13.49)*3191.13));
    float gleam=(.37+.63*edge)*sky*(1.-.57*block*(1.-smoothstep(.04,.23,R.y)));
    outgoingLight=mix(outgoingLight,outgoingLight*.52+vec3(.076,.117,.162)*gleam,pane);
    outgoingLight+=paint*(1.-pane)*gleam*vec3(.036,.047,.056);
    #include <opaque_fragment>
  `)
 }
 mat.customProgramCacheKey=()=>lite?'coach-economy':'coach'
 return mat
}

export function motorPool(site,g,lite){
 if(!g.night&&!g.coast)return
 const material=finish(site)
 const bodies=new Map()
 for(const o of g.objects){
  if(o.kind!=='sedan'&&o.kind!=='van')continue
  const van=o.kind==='van',name=o.kind
  if(!bodies.has(name)){
   const b=new Fixture()
   body(b,van)
   bodies.set(name,{geometry:b.make(),material})
  }
  const angle=(o.w>o.d?half:0)+(o.z<0&&g.coast?Math.PI:0)
  site.place(name,bodies.get(name),o.x,0,o.z,angle,Infinity,o)
  const group=site.groups.get(name)
  group.base=true
  group.list.at(-1).paint=new T.Color(van?0xadb9bc:range[o.id%range.length])
  if(!lite)site.place(name+'-trim',b=>trim(b,van),o.x,0,o.z,angle,16,o)
 }
}
