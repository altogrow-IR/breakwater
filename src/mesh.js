import * as T from 'three'
export {Batch,plain,unlit} from './batch.js'
export {T}
export const v=(x,y,z)=>new T.Vector3(x,y,z)
export function paint(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h
 draw(c.getContext('2d'),w,h)
 const tex=new T.CanvasTexture(c)
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=1
 return tex
}
export function label(text,color,bg,w=512,h=128){
 return new T.MeshLambertMaterial({transparent:!bg,alphaTest:.25,map:paint(w,h,(ctx)=>{
  if(bg){ctx.fillStyle=bg;ctx.fillRect(0,0,w,h)}
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold '+Math.floor(h*.76)+'px sans-serif'
  ctx.fillStyle=color;ctx.fillText(text,w/2,h*.54,w*.9)
 })})
}
export function surfaceList(winter,coast,night,range,quality){
 const list={
  ground:winter?'snow_04':'asphalt_02',wall:'concrete_wall_004',
  sky:winter?'peaks':coast?'strait':'sky',steel:'green_metal_rust',
  rough:'rough_concrete'
 }
 if(!winter)list.debris='concrete_debris'
 if(!winter&&!coast&&!night&&!range)list.ribs='worn_corrugated_iron'
 if(coast||winter)list.rock='rock_face_03'
 if(coast)list.canopy='canopy'
 if(winter)Object.assign(list,{snow:'snow_02',needles:'forest/needles',trees:'forest/crown'})
 const entries=[]
 for(const [name,asset] of Object.entries(list)){
  const backdrop=['peaks','strait','canopy'].includes(asset)
  const png=asset.startsWith('forest/')
  const url=asset+(backdrop?'.webp':png?'.png':'.jpg')
  const extra=quality>=2&&['snow_02','rock_face_03','asphalt_02','concrete_wall_004','worn_corrugated_iron','green_metal_rust'].includes(asset)
  const twoK=extra&&['asphalt_02','snow_02','rock_face_03'].includes(asset)
  entries.push({name,url:twoK?'surfaces/'+asset+'_ao.jpg':url,fallback:twoK?url:null,repeat:!png&&!backdrop||name==='sky'})
  if(extra)entries.push({name:name+'NR',url:'surfaces/'+asset+'_nr.jpg',linear:true,repeat:true})
 }
 return entries
}
export async function textures(winter=false,coast=false,loaded,quality=1,night=false,range=false){
 const list=surfaceList(winter,coast,night,range,quality)
 const loader=new T.TextureLoader(),maps={}
 const load=url=>loader.loadAsync(window.assets?.[url]||url)
 let complete=0
 await Promise.all(list.map(async ({name,url,fallback,linear,repeat})=>{
  let t
  try{t=await load(url)}
  catch(error){
   if(fallback)t=await load(fallback)
   else if(!linear)throw error
   else console.warn('Surface detail unavailable.',name)
  }
  loaded?.(.26+.41*(++complete/list.length))
  if(!t)return
  t.name=name
  t.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace
  t.anisotropy=repeat&&quality>=2?quality===3?8:4:2
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  maps[name]=t
 }))
 maps.ground.repeat.set(16,20)
 if(winter)maps.snowRoad=maps.ground
 return maps
}
