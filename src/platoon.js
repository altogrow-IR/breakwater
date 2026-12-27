import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {T,v} from './mesh.js'
import {insignia} from './insignia.js'
import {fieldPrint} from './fieldkit.js'
import {SkinAtlas} from './skin-atlas.js'

// Both GLBs use the same inverse bind matrices. A unit keeps one skeleton
// across LOD, kit and weapon changes. Geometry and materials are shared.
export async function parsePatrol(data){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 const {scene}=await loader.parseAsync(data,'')
 const parts={}
 scene.traverse(o=>{if(o.isSkinnedMesh)parts[o.name]=o.geometry})
 return {parts,root:scene.getObjectByName('Pelvis'),bind:scene.children.find(o=>o.isSkinnedMesh).skeleton}
}
export async function patrolAssets(quality){
 async function read(name){
  const path='models/'+name+'.glb'
  const res=await fetch(window.assets?.[path]||path)
  if(!res.ok)throw Error('Could not load '+path+' ('+res.status+')')
  return parsePatrol(await res.arrayBuffer())
 }
 // A broken optional asset must never prevent deployment.
 try{
  const [base,full]=await Promise.all([read('patrol'),quality>0?read('vanguard').catch(()=>null):null])
  if(full)Object.assign(base.parts,full.parts)
  return base
 }catch(e){
  console.warn('Using built-in infantry.',e.message)
  return null
 }
}

const vertex=`
 attribute vec4 _surface;
 varying vec3 fieldPoint;
 varying vec3 fieldNormal;
 varying vec4 fieldStyle;
`
const fragment=`
 varying vec3 fieldPoint;
 varying vec3 fieldNormal;
 varying vec4 fieldStyle;
 uniform sampler2D pattern;
 uniform sampler2D fibres;
 #ifndef PATROL_LITE
 uniform sampler2D badges;
 #endif
 uniform vec3 dye,webbing,tagTint;
 uniform float damp;
`
const layers=`
 float kind=fieldStyle.x;
 vec3 local=fieldPoint;
 vec3 N=abs(fieldNormal);
 vec2 fabricUV=N.y>.65?local.xz:(N.x>.67?local.zy:local.xy);
 float weave=texture2D(fibres,fabricUV*2.4).g;
 float camo=texture2D(pattern,fabricUV*1.36).r;
 float occlusion=fieldStyle.y;
 float tinted=1.-step(.4,abs(kind-4.));
 float tape=1.-step(.4,abs(kind-5.));
 float cloth=1.-step(2.5,kind);
 float hard=1.-step(.45,abs(kind-3.));
 vec3 albedo=diffuseColor.rgb;
 if(kind<1.5){
  vec3 shade=mix(dye*vec3(.32,.33,.31),dye,smoothstep(.31,.62,camo));
  albedo*=mix(shade,webbing*1.27,smoothstep(.67,.82,camo))*(.84+weave*1.35);
 }else if(kind<2.5){
  albedo*=webbing*(.82+weave*1.35);
 }else if(tape>.5){
  albedo=tagTint*(.5+weave*.69+.28*occlusion);
 }else{
  albedo*=.83+weave*.93;
 }
 #ifndef PATROL_LITE
 // The full-resolution insignia have their own UVs. Clamped LOD avoids
 // bleeding between insignia when viewing a patch almost edge on.
 float mip=clamp(log2(max(1.,1024.*max(length(dFdx(fieldStyle.zw)),length(dFdy(fieldStyle.zw))))),0.,5.);
 if(abs(kind-8.)<.4)albedo*=textureLod(badges,fieldStyle.zw,mip).rgb;
 #endif
 float edging=1.-max(N.x,max(N.y,N.z));
 float dust=1.-smoothstep(.07,.46,fieldPoint.y);
 albedo+=vec3(.31,.26,.184)*dust*weave*.32;
 albedo+=vec3(.37,.4,.39)*hard*edging*weave;
 diffuseColor.rgb=albedo*(1.-.15*cloth*damp);
`
function suit(view,team,lite){
 const mat=lite?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true})
 const {maps}=view
 const dye=team?v(.981,.645,.438):v(.472,.641,.541)
 const webbing=team?v(1.04,.752,.56):v(.717,.794,.665)
 if(lite)mat.defines={...mat.defines,PATROL_LITE:1}
 const base=dye.clone(),straps=webbing.clone()
 mat.uniformFor=snow=>{
  dye.copy(base);webbing.copy(straps)
  if(snow){dye.lerp(v(1.63,1.71,1.79),.41);webbing.lerp(v(1.31,1.39,1.46),.14)}
 }
 mat.uniformFor(view.snow)
 const tagTint={value:new T.Color()}
 mat.refresh=(contrast,rain)=>{
  tagTint.value.set(contrast?team?0xffce26:0x3283ff:team?0xff581f:0x1cc4f1)
  damp.value=rain
 }
 const damp={value:0}
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{pattern:{value:maps.print},fibres:{value:maps.rough},dye:{value:dye},webbing:{value:webbing},tagTint,damp})
  if(!lite)s.uniforms.badges={value:maps.badges}
  s.vertexShader=vertex+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    fieldPoint=position;fieldNormal=normal;fieldStyle=vec4(_surface.x,_surface.yzw/255.);
  `)
  s.fragmentShader=fragment+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+layers)
  if(!lite)s.fragmentShader=s.fragmentShader.replace('#include <metalnessmap_fragment>',`
    float metalnessFactor=.55*hard+.24*tinted;
    roughnessFactor=clamp(.78+.12*cloth-.29*hard-.64*tinted+.23*(.24-weave)-.21*damp,.09,.99);
  `).replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    // Fabric wraps stay attached to the bone's bind pose.
    // Use surface derivatives to antialias the ribbing, even on a moving
    // shoulder. At distance the stitched pattern fades to its mean.
    vec2 uvThread=vec2(fabricUV.x+fabricUV.y*.175,fabricUV.y-fabricUV.x*.175);
    vec2 rate=vec2(332.,412.);
    vec2 weaveStep=uvThread*rate;
    vec2 across=dFdx(weaveStep),along=dFdy(weaveStep);
    float cover=1.-smoothstep(.26,.76,max(length(across),length(along)));
    float masking=1.-step(.4,abs(kind-9.));
    float textile=max(max(masking,cloth),tape);
    if(cover*textile>.002){
     vec2 strand=cos(weaveStep*6.2831853);
     float thread=mix(strand.x*.9+strand.y*.24,strand.y*.9+strand.x*.24,.5);
     vec2 ribs=abs(fract(weaveStep/6.5+.5)-.5);
     float ripstop=1.-smoothstep(.005,.093,min(ribs.x,ribs.y));
     float amplitude=.116*thread+.09*ripstop-.023;
     diffuseColor.rgb*=1.+cover*amplitude*textile;
     roughnessFactor=clamp(roughnessFactor+amplitude*cover*.4,.09,.99);
     vec2 slope=sin(weaveStep*6.2831853);
     vec2 bump=vec2(dot(slope,across),dot(slope,along));
     normal=normalize(normal+vec3(bump,.0)*(.14*cover*textile));
    }
  `).replace('#include <opaque_fragment>',`
    vec3 eyeDir=normalize(vViewPosition);
    float fres=1.-clamp(dot(eyeDir,normal),0.,1.);
    vec3 worldRef=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
    float skyline=smoothstep(-.12,.065,worldRef.y);
    vec3 visorTint=mix(vec3(.072,.058,.042),vec3(.38,.57,.74),skyline);
    float glint=1.-smoothstep(.02,.064,abs(worldRef.y-.045));
    outgoingLight+=tinted*(visorTint*(.079+.35*fres)+glint*vec3(.178,.162,.108));
    vec3 worldN=inverseTransformDirection(normal,viewMatrix);
    float upwards=smoothstep(-.43,.79,worldN.y);
    vec3 bounce=mix(vec3(.089,.068,.059),vec3(.118,.153,.192),upwards);
    float edgeWeight=pow(fres,2.63)*(.28+.72*occlusion);
    outgoingLight+=bounce*edgeWeight*(.79*cloth+.66*hard+.31*tinted);
    outgoingLight+=albedo*occlusion*(.067+.084*upwards)*(1.-tinted);
    outgoingLight+=tape*tagTint*(.125+.106*occlusion);
    float embroidered=1.-step(.4,abs(kind-8.));
    outgoingLight+=albedo*embroidered*.152;
    vec3 ray=normalize(reflect(-eyeDir,normal));
    vec2 band=abs(ray.xy+vec2(.34,-.3));
    float source=(1.-smoothstep(.035,.09,band.y))*(1.-smoothstep(.16,.35,band.x));
    outgoingLight+=tinted*vec3(.34,.47,.5)*source*(.58+.42*fres);
    #include <opaque_fragment>
  `)
 }
 mat.customProgramCacheKey=()=>lite?'patrol-lite-v2':'patrol-v2'
 return mat
}
export function loadoutLevel(q,distance,zoom,was=-1){
 // Hysteresis prevents oscillations near the transition. Perspective
 // dictates visible size, so scope views use the same density as walking in.
 const d=distance/Math.max(1,zoom)
 const near=[0,6.2,10,14][q],mid=[5.4,18,27,38][q]
 return near&&d<near*(was===2?1.12:1)?2:d<mid*(was>0?1.09:1)?1:0
}
export class Platoon{
 constructor(bank,view,materials){
  this.bank=bank
  this.atlas=new SkinAtlas(bank.parts)
  this.maxLevel=bank.parts.Body0_2?2:1
  if(!materials){
   fieldPrint(view)
   if(view.initialQuality)view.maps.badges??=insignia()
   materials=[0,1].map(team=>suit(view,team,!view.initialQuality))
  }
  this.materials=materials
  this.skins=[]
 }
 create(team,m){
  const root=this.bank.root.clone()
  const joints={}
  root.traverse(o=>joints[o.name]=o)
  const bind=this.bank.bind
  const skeleton=new T.Skeleton(bind.bones.map(b=>joints[b.name]),bind.boneInverses)
  this.skins.push(skeleton)
  m.add(root)
  const body=new T.SkinnedMesh(this.atlas.get(0,team,0,0),this.materials[team])
  body.name='infantry'+team
  body.bind(skeleton,new T.Matrix4())
  body.receiveShadow=true
  // Stable conservative bounds avoid CPU skinning during frustum tests.
  body.boundingSphere=new T.Sphere(v(0,.98,0),1.62)
  m.add(body)
  const legs=['L','R'].map((id,i)=>{
   const thigh=joints['Thigh'+id],shin=joints['Calf'+id],shoe=joints['Ankle'+id]
   return {thigh,shin,shoe,side:i?1:-1,upper:-shin.position.y,lower:-shoe.position.y}
  })
  const arms=['L','R'].map((id,i)=>({
   shoulder:joints['Arm'+id],elbow:joints['Elbow'+id],wrist:joints['Wrist'+id],side:i?1:-1,
   thumb:joints['Thumb'+id],fingers:[0,1,2,3].map(n=>joints['Digit'+n+id])
  }))
  return {team,root,joints,skeleton,legs,arms,body,level:-1}
 }
 equip(s,u,level){
  const gun=u.gun===4?u.primary:u.gun
  level=Math.min(this.maxLevel,level)
  const mod=gun<3&&level>0?u.mod||0:0
  if(s.level===level&&s.gunId===gun&&s.primary===u.primary&&s.mod===mod)return
  // A raised suppressed MR-72 extends beyond the standard infantry bounds.
  s.body.boundingSphere.radius=gun===2?1.8:1.62
  s.body.geometry=this.atlas.get(level,s.team,gun,u.primary,mod)
  s.silhouette=this.atlas.get(0,s.team,gun,0)
  s.level=level;s.gunId=gun;s.primary=u.primary;s.mod=mod
 }
 refresh(contrast,rain){
  for(const mat of this.materials)mat.refresh(contrast,rain)
 }
 dispose(){
  this.atlas.dispose()
  for(const skin of this.skins)skin.dispose()
  for(const g of Object.values(this.bank.parts))g.dispose()
  for(const m of this.materials)m.dispose()
 }
}
