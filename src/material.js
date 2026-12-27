import * as T from 'three'
// Local coordinates prevent the texture from swimming on moving equipment.
export function finishMaterial(mat,kind,maps){
 const code={
  hull:`
   vec3 n=abs(bwNormal);
   vec2 p=n.y>.6?bwLocal.xz:vec2(n.x>.65?bwLocal.z:bwLocal.x,bwLocal.y);
   vec3 wear=texture2D(bwNoise,p*.39).rgb;
   float value=dot(wear,vec3(.94,1.35,1.12));
   float lower=mix(.53,1.,smoothstep(0.,.85,bwLocal.y));
   float rust=smoothstep(.036,.112,wear.r-wear.g);
   diffuseColor.rgb=mix(diffuseColor.rgb*clamp(.52+value*2.5,.46,1.6),vec3(.19,.08,.035),rust*.78)*lower;
   diffuseColor.rgb+=max(0.,value-.29)*.20;
  `,
  cargo:`
   vec2 uv=vMapUv;
   float g=dot(sampledDiffuseColor.rgb,vec3(.86,1.24,.95));
   float rib=fract(uv.x*32.);
   float slope=smoothstep(.1,.16,rib)-smoothstep(.19,.25,rib);
   float trough=(smoothstep(.51,.57,rib)-smoothstep(.91,.97,rib));
   float side=abs(bwNormal.y)>.7?0.:1.;
   float corrugation=1.+(.26*slope-.23*trough)*side;
   float lip=smoothstep(0.,.14,min(uv.y,1.-uv.y));
   diffuseColor.rgb=mix(diffuseColor.rgb*clamp(g*1.37,.26,1.52)*corrugation*(.56+.48*lip),vec3(.22,.077,.021),smoothstep(.038,.115,sampledDiffuseColor.r-sampledDiffuseColor.g)*.58);
  `,
  road:`
   vec2 uv=bwLocal.xy;
   vec3 debris=texture2D(bwNoise,uv*.11).rgb;
   float blend=smoothstep(.16,.35,texture2D(bwNoise,uv*.016).g);
   diffuseColor.rgb=mix(diffuseColor.rgb,debris*.55,blend*.65);
   diffuseColor.rgb*=.7+debris.g*1.25;
  `,
  structure:`
   vec3 n=abs(bwNormal);
   vec2 uv=n.y>.75?bwLocal.xz:vec2(n.x>.65?bwLocal.z:bwLocal.x,bwLocal.y);
   vec3 wear=texture2D(bwNoise,uv*.16).rgb;
   float value=dot(wear,vec3(.94,1.35,1.12));
   float lower=mix(.52,1.,smoothstep(0.,.82,bwLocal.y));
   float rust=smoothstep(.041,.115,wear.r-wear.g);
   float paint=texture2D(bwRough,uv*.4).g;
   diffuseColor.rgb=mix(diffuseColor.rgb*clamp(.68+value*.76+paint*.67,.44,1.47),vec3(.22,.071,.02),rust*.43)*lower;
  `,
  cloth:`
   vec3 n=abs(bwNormal);
   vec2 p=n.y>.72?bwLocal.xz:n.x>.61?bwLocal.zy:bwLocal.xy;
   vec3 d=diffuseColor.rgb;
   float tag=step(.49,max(d.r,d.b));
   float seam=texture2D(bwNoise,p*1.72).r;
   float micro=texture2D(bwRough,p*1.36).g;
   float printMix=1.-smoothstep(.178,.3,abs(d.r-d.b));
   float cloth=smoothstep(.018,.066,max(d.g,d.r))*printMix;
   float camo=mix(.95,.36+seam*1.18,cloth);
   float shadow=mix(.69,1.,smoothstep(-.44,-.21,bwLocal.y));
   float sheen=smoothstep(.89,1.,n.y)*.04;
   vec3 textile=mix(vec3(.85,.81,.7),vec3(1.14,1.11,1.06),seam);
   diffuseColor.rgb=mix(d*textile*camo*(1.14+micro*.71)*shadow+vec3(sheen*.33),d*1.12,tag);
  `,
  gun:`
   vec3 n=abs(bwNormal);
   vec2 uv=(n.y>.65?bwLocal.xz:n.x>.65?bwLocal.zy:bwLocal.xy)*6.;
   vec3 steel=texture2D(bwNoise,uv).rgb;
   float s=dot(steel,vec3(.94,1.35,1.12));
   float scuff=clamp((s-.21)*3.1,0.,1.);
   float edge=1.-max(n.x,max(n.y,n.z));
   float patina=texture2D(bwRough,uv*.31).g;
   diffuseColor.rgb*=clamp(.23+s*2.+patina*1.15,.21,1.98);
   diffuseColor.rgb+=vec3(.52,.51,.47)*(.26*scuff+edge*(.16+patina*.29));
  `
 }[kind]
 mat.onBeforeCompile=shader=>{
  shader.uniforms.bwNoise={value:kind==='cloth'?maps.print:kind==='road'?maps.debris:maps.steel}
  shader.uniforms.bwRough={value:maps.rough}
  const vars='varying vec3 bwLocal; varying vec3 bwNormal;\n'
  shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nbwLocal = position; bwNormal = normal;')
  shader.fragmentShader=vars+'uniform sampler2D bwNoise; uniform sampler2D bwRough;\n'+shader.fragmentShader
  const hook=kind==='cargo'?'#include <map_fragment>':'#include <color_fragment>'
  shader.fragmentShader=shader.fragmentShader.replace(hook,hook+'\n{\n'+code+'\n}')
  if(kind==='cargo')shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>','vec4 sampledDiffuseColor=texture2D(map,vMapUv*vec2(4.,1.));')
 }
 mat.customProgramCacheKey=()=>kind
 mat.userData.surface=kind
 mat.needsUpdate=true
 return mat
}
