import {T,plain} from './mesh.js'

// Select one packed sample per fragment for most surfaces. The material
// scripts upstream supply UVs, paint and rust, and still work if an
// optional normal map fails to arrive.
const plans={
 road:   ['ground','vMapUv',.66,.027],
 blanket:['snow','vMapUv',.75,.012],
 rock:   ['rock','vMapUv',.81,.033],
 cargo:  ['ribs','vMapUv*vec2(4.,1.)',.39,.25],
 wall:   ['wall','vMapUv',.59,.013],
 gun:    ['steel','surfacePlan(bwLocal,bwNormal)*6.',.48,.37],
 hull:   ['steel','surfacePlan(bwLocal,bwNormal)*.39',.55,.21],
 structure:['steel','surfacePlan(bwLocal,bwNormal)*.16',.52,.264],
 hardware:['steel','surfacePlan(objectPosition,objectNormal)*.39',.45,.224],
 granite:['rock','weights.x>weights.z?p.zy:p.xy',.91,.025],
 island: ['rock','mixWeight.x>mixWeight.z?p.zy:p.xy',.79,.022]
}
const inputs=`
 uniform sampler2D relief;
 uniform vec2 rainfall;
 varying vec3 surfacePoint;
 vec2 surfacePlan(vec3 p,vec3 n){
  vec3 a=abs(n);
  return a.y>.68?p.xz:(a.x>.68?p.zy:p.xy);
 }
 // Derive the cotangent frame locally, including on instanced and
 // mirrored surfaces, with a finite fallback at a collapsed projection.
 vec3 rippleNormal(vec3 N,vec3 eye,vec2 uv,vec2 xy){
  vec3 x=dFdx(eye),y=dFdy(eye);
  vec2 a=dFdx(uv),b=dFdy(uv);
  vec3 east=cross(y,N),north=cross(N,x);
  vec3 tangent=east*a.x+north*b.x;
  vec3 bi=east*a.y+north*b.y;
  float scale=inversesqrt(max(1.e-15,max(dot(tangent,tangent),dot(bi,bi))));
  float z=sqrt(max(.081,1.-dot(xy,xy)));
  return normalize((tangent*xy.x+bi*xy.y)*scale+z*N);
 }
`
const paving=`
 vec2 groundPoint=surfacePoint.xz;
 float rain=rainfall.y;
 float pooled=texture2D(gravelDetail,groundPoint*.0397).r;
 float dabs=texture2D(gravelDetail,groundPoint*.103+vec2(.163,.835)).g;
 float grime=smoothstep(.062,.344,dabs);
 float wet=rain*smoothstep(.036,.243,pooled+rain*.052-.071*grime);
 float pool=wet*smoothstep(.087,.199,pooled-.21*grime);
 diffuseColor.rgb*=mix(vec3(.96,.99,1.047),vec3(.512,.571,.641),wet);
 roughnessFactor=mix(roughnessFactor,.237,wet);
 roughnessFactor=mix(roughnessFactor,.122,pool);
 metalnessFactor=.025+.043*wet;
 normalXY*=1.-.766*pool;
 if(rain>.06){
  vec2 rippleCell=groundPoint*1.49;
  vec2 flow=fract(rippleCell)-.5;
  float pseudo=fract(sin(dot(floor(rippleCell),vec2(5.817,8.935)))*13717.269);
  float k=fract(.929*rainfall.x+pseudo);
  float length2=length(flow);
  float delta=length2-k*.489;
  float wave=(1.-smoothstep(.001,.121,abs(delta)))*sin(delta*71.);
  normalXY+=flow*wave*pool*.222*(1.-k);
 }
`
const powder=`
 // Fine ice crystals follow the viewing direction. Fade to the continuous
 // specular lobe well before sub-pixel sparkles would start to shimmer.
 vec3 incident=normalize(vViewPosition);
 vec2 grainUV=vMapUv*3.185+vec2(.182,.377);
 vec2 grainNR=texture2D(relief,grainUV).rg*2.-1.;
 normalXY+=grainNR*.21;
 float facets=dot(grainNR,vec2(.734,.261))+dot(incident,vec3(.211,.279,.102));
 float sparkle=smoothstep(.514,.71,facets)*(1.-smoothstep(.75,6.4,length(vViewPosition)));
 totalEmissiveRadiance+=vec3(.163,.186,.193)*sparkle;
 roughnessFactor=clamp(roughnessFactor+.051,.57,.947);
`
function script(kind){
 if(kind==='road')return paving
 if(kind==='blanket')return powder
 if(kind==='granite')return `
  float iceCover=smoothstep(.36,.906,cover);
  normalXY=mix(normalXY,texture2D(iceRelief,p.xz*.656+vec2(.139,.29)).rg*2.-1.,iceCover);
  surfaceUV=mix(surfaceUV,p.xz*.656,step(.64,cover));
  roughnessFactor=mix(roughnessFactor,.786,iceCover);
 `
 if(kind==='island')return `
  roughnessFactor=mix(roughnessFactor,.315,splash);
  normalXY*=1.-.49*splash;
 `
 if(kind==='gun')return `
  float raised=smoothstep(.063,.51,max(max(diffuseColor.g,diffuseColor.r),diffuseColor.b));
  metalnessFactor=mix(.407,.151,raised);
  roughnessFactor=clamp(.282+.493*nr.b+raised*.091-rainfall.y*.094,.23,.833);
 `
 if(kind==='hardware')return `
  float enamel=step(.0,inkUV.x);
  metalnessFactor*=1.-enamel;
  roughnessFactor=mix(roughnessFactor,.477,enamel);
  normalXY*=1.-.92*enamel;
 `
 if(kind==='wall')return 'roughnessFactor=clamp(roughnessFactor+.046,.54,.971);'
 return `
  float gloss=rainfall.y*.2;
  roughnessFactor=clamp(.219+.64*nr.b-gloss,.23,.863);
  diffuseColor.rgb*=1.-rainfall.y*.096;
 `
}
function typeOf(source,maps){
 if(source.userData.surface)return source.userData.surface
 if(source===plain)return 'hull'
 if(source.map){
  if(source.map===maps.ground)return 'road'
  if(source.map===maps.wall)return 'wall'
  if(source.map===maps.snow)return 'blanket'
  if(source.map===maps.rock)return 'rock'
 }
 return null
}
function convert(source,maps,kind,rainfall){
 const [key,uv,scale,metalness]=plans[kind]
 const mat=new T.MeshStandardMaterial({color:source.color,map:source.map,side:source.side,vertexColors:source.vertexColors,
  roughness:.875,metalness,flatShading:!!source.flatShading})
 const compose=source.onBeforeCompile.bind(source)
 mat.onBeforeCompile=(shader,renderer)=>{
  compose(shader,renderer)
  Object.assign(shader.uniforms,{rainfall,relief:{value:maps[key+'NR']}})
  let declarations=inputs
  if(kind==='road'){
   shader.uniforms.gravelDetail={value:maps.debris||maps.rough}
   declarations+='uniform sampler2D gravelDetail;\n'
  }
  if(kind==='granite'){
   shader.uniforms.iceRelief={value:maps.snowNR||maps.rockNR}
   declarations+='uniform sampler2D iceRelief;\n'
  }
  shader.vertexShader='varying vec3 surfacePoint;\n'+shader.vertexShader.replace('#include <project_vertex>',`
    #include <project_vertex>
    vec4 localPt=vec4(transformed,1.);
    #ifdef USE_INSTANCING
     localPt=instanceMatrix*localPt;
    #endif
    surfacePoint=(modelMatrix*localPt).xyz;
  `)
  shader.fragmentShader=declarations+shader.fragmentShader
   .replace('#include <metalnessmap_fragment>',`
    #include <metalnessmap_fragment>
    vec2 surfaceUV=${uv};
    vec3 nr=texture2D(relief,surfaceUV).rgb;
    vec2 normalXY=(nr.rg*2.-1.)*${scale};
    roughnessFactor=clamp(.14+nr.b*.847,.287,.968);
    ${script(kind)}
   `)
   .replace('#include <normal_fragment_maps>',`
    normal=rippleNormal(normal,-vViewPosition,surfaceUV,normalXY);
   `)
 }
 mat.name='pbr/'+kind
 mat.userData.surface=kind
 mat.customProgramCacheKey=()=>mat.name+':'+source.customProgramCacheKey()
 return mat
}
export function surfaces(view){
 if(view.initialQuality<2)return
 const table=new Map(),rainfall=view.rainfall={value:new T.Vector2()}
 for(let root of [view.hands,view.scene])root.traverse(obj=>{
  const source=obj.material
  if(!source||!obj.isMesh||source.transparent||source.isMeshBasicMaterial||source.isShaderMaterial||source.isMeshStandardMaterial)return
  if(table.has(source)){obj.material=table.get(source);return}
  const kind=typeOf(source,view.maps)
  const key=plans[kind]?.[0]
  if(!key||!view.maps[key+'NR'])return
  const mat=convert(source,view.maps,kind,rainfall)
  table.set(source,mat)
  obj.material=mat
 })
 return table
}
