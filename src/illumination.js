import * as T from 'three'

// Convert the offline three.js CubeUV atlas to a filtered WebGL 2 shared-
// exponent format. Includes the extra roughness levels down to mip -2.
// Runtime captures, framebuffer writes and float blending are unnecessary.
export async function decodeProbe(stream){
 const size=128,w=size*3,h=size*4
 const raw=stream.pipeThrough(new DecompressionStream('deflate'))
 const bytes=new Uint8Array(await new Response(raw).arrayBuffer())
 if(bytes.length!==w*h*3)throw Error('Invalid radiance grid')
 const data=new Uint32Array(w*h),lut=new Float32Array(256)
 for(let i=0;i<256;i++)lut[i]=2**(5*(i/255)**2)-1
 for(let i=3;i<bytes.length;i++)bytes[i]+=bytes[i-3]
 for(let i=0,j=0;i<data.length;i++,j+=3){
  const r=lut[bytes[j]],g=lut[bytes[j+1]],b=lut[bytes[j+2]]
  const peak=Math.max(r,g,b)
  let e=Math.max(0,Math.floor(Math.log2(peak))+16)
  let scale=2**(24-e)
  if(Math.round(peak*scale)>511){e++;scale*=.5}
  data[i]=Math.round(r*scale)|(Math.round(g*scale)<<9)|(Math.round(b*scale)<<18)|(e<<27)
 }
 const tex=new T.DataTexture(data,w,h,T.RGBFormat,T.UnsignedInt5999Type)
 tex.mapping=T.CubeUVReflectionMapping
 tex.minFilter=tex.magFilter=T.LinearFilter
 tex.colorSpace=T.LinearSRGBColorSpace
 tex.needsUpdate=true
 return tex
}
export async function irradiance(g){
 const key=g.snow?'ridge':g.night?'neon':g.coast?'strait':'port'
 const url='probes/'+key+'.bin'
 try{
  const response=await fetch(window.assets?.[url]||url)
  if(!response.ok)throw Error('Probe '+response.status)
  return await decodeProbe(response.body)
 }catch(e){
  console.warn('Environment probe unavailable.',e.message)
  return null
 }
}
