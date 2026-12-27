import {T,v} from './mesh.js'

// Each panorama has a different exposure and sun longitude. Sphere scale.x
// is negative, so increasing U increases world azimuth before Y rotation.
export function directionFor(g){
 const [longitude,azimuth,elevation]=g.night?[.622,.38,.76]:g.coast?[.773,.84,.892]:g.snow?[.078,.877,.887]:[.621,-.463,.358]
 const horizontal=Math.cos(elevation)
 const vector=v(Math.sin(azimuth)*horizontal,Math.sin(elevation),-Math.cos(azimuth)*horizontal)
 const yaw=T.MathUtils.euclideanModulo((longitude-.025)/.95*Math.PI*2+Math.PI/2-azimuth+Math.PI,Math.PI*2)-Math.PI
 return {vector,yaw}
}

const celestial=`
 uniform vec3 star;
 uniform sampler2D cloudLayer;
 uniform vec3 horizonColor;
 uniform vec2 barometer;
 uniform vec3 sunHue;
 varying vec3 skyWorld;
 vec3 weatherLight(vec3 color){
  vec3 eye=normalize(skyWorld-cameraPosition);
  float haze=1.-min(1.,abs(eye.y)*4.38);
  float time=barometer.x,cloud=barometer.y;
  float storm=cloud*cloud;
  float alignment=max(0.,dot(eye,star));
  float visibility=(1.-storm)*(1.-cloud*.61);
  float noon=pow(alignment,10.);
  float halo=pow(alignment,156.);
  float point=smoothstep(.99987,.999965,alignment);
  vec3 energy=sunHue*visibility;
  vec2 uv=eye.xz/(.46+abs(eye.y))*.384;
  vec3 grain=texture2D(cloudLayer,uv+vec2(.00197,-.0015)*time).rgb;
  vec3 detail=texture2D(cloudLayer,uv*.571+vec2(-.0013,.0009)*time).rgb;
  float shadows=smoothstep(.164,.481,grain.r+detail.r);
  float film=mix(1.048,.78,shadows);
  float base=dot(color,vec3(.213,.715,.072));
  vec3 dull=mix(color,vec3(base)*vec3(.69,.802,.914),.67)*(.536+.384*film);
  color=mix(color,dull*film,cloud*.82);
  color=mix(color,horizonColor,cloud*.251+haze*haze*.117);
  color+=energy*film*(.095*noon+.539*halo+5.55*point);
  return color;
 }
`
export function skyLight(view){
 const {sky,sun,scene}=view,{vector,yaw}=directionFor(view)
 sky.rotation.y=yaw
 sun.position.copy(vector).multiplyScalar(116)
 const flare=view.flare
 flare.scale.setScalar(view.snow?89:view.coast?97:122)
 const skyMat=sky.material
 const barometer={value:new T.Vector2()}
 // The highest opaque draw order lets the depth test reject sky fragments
 // hidden by terrain and buildings before doing the atmosphere work.
 sky.renderOrder=995
 skyMat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{
   star:{value:vector},barometer,cloudLayer:{value:view.maps.rough},
   horizonColor:{value:scene.fog.color},sunHue:{value:view.night?v(0,0,0):view.coast?v(1,.96,.846):view.snow?v(.918,.955,1):v(1,.786,.467)}
  })
  shader.vertexShader='varying vec3 skyWorld;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   skyWorld=(modelMatrix*vec4(position,1.)).xyz;
  `)
  shader.fragmentShader=celestial+shader.fragmentShader.replace('#include <map_fragment>',`
    // Crossfade a small overlap in the landscape at the meridian.
    vec2 coord=vec2(.025+.95*vMapUv.x,vMapUv.y);
    vec3 skyImage=texture2D(map,coord).rgb;
    float seam=1.-smoothstep(.0,.024,min(vMapUv.x,1.-vMapUv.x));
    if(seam>0.){
     vec3 other=texture2D(map,coord+vec2(coord.x<.5?.95:-.95,0.)).rgb;
     skyImage=mix(skyImage,other,.5*seam);
    }
    diffuseColor.rgb*=skyImage;
    diffuseColor.rgb=weatherLight(diffuseColor.rgb);
    ${view.snow?'diffuseColor.rgb=mix(horizonColor,diffuseColor.rgb,smoothstep(.493,.571,vMapUv.y));':''}
  `)
 }
 skyMat.customProgramCacheKey=()=>view.snow?'dome-ridge':'dome'
 return (t,w)=>{
  barometer.value.set(t,w)
  flare.position.copy(view.camera.position).addScaledVector(vector,231)
  flare.material.opacity=(view.coast?.152:view.snow?.124:view.night?0:.238)*(1-w)
 }
}
