// Optional, offline glTF output for editing. No export code or sampled
// keys ship in the WebGL build. Use uncompressed geometry with float normals.
import {Pack} from './pack.js'
import {joints} from './skeleton.js'
import {T} from '../../src/mesh.js'
import {Platoon} from '../../src/platoon.js'
import {inspectPose,sequence} from '../../src/inspection.js'
import {resetStride} from '../../src/stride.js'

export const clips=['Idle','Run','Crouch','Aim','Reload','Slide','Revive']
export const roles=['Assault','Medic','Scout']
export const factions=['Tide','Ridge']

// Game shaders apply faction dye to fabric, webbing, and IFF strips. Bake a
// constant tint here so an ordinary glTF viewer can distinguish the two units.
// Keep the original _SURFACE and all joints for further editing.
function tint(color,surface,team){
 const rgb=color.array.slice()
 const dye=team?[.981,.645,.438]:[.472,.641,.541]
 const strap=team?[1.04,.752,.56]:[.717,.794,.665]
 const band=new T.Color(team?0xff581f:0x1cc4f1).toArray()
 for(let i=0;i<color.count;i++){
  const kind=surface.getX(i)
  if(kind>2&&kind!==5)continue
  for(let k=0;k<3;k++){
   const value=kind===5?band[k]*.94:rgb[i*4+k]/65535*(kind===2?strap[k]:dye[k])
   rgb[i*4+k]=Math.round(65535*Math.min(1,value))
  }
 }
 return rgb
}

function attachPart(pack,team,name,geometry){
 const {position,normal,color,_surface,skinIndex,skinWeight}=geometry.attributes
 const pos=position.array
 if(!pos||!(normal.array instanceof Float32Array)||normal.array.length!==pos.length)
  throw new Error('Expected editable GLB file with float normals')
 geometry.computeBoundingBox()
 const {min,max}=geometry.boundingBox,normalized={normalized:true}
 pack.attach(name,{
  POSITION:pack.access(pos,5126,'VEC3',12,{min:min.toArray(),max:max.toArray()}),
  NORMAL:pack.access(normal.array,5126,'VEC3',12),
  JOINTS_0:pack.access(skinIndex.array,5121,'VEC4',4),
  WEIGHTS_0:pack.access(skinWeight.array,5121,'VEC4',4,normalized),
  COLOR_0:pack.access(tint(color,_surface,team),5123,'VEC4',8,normalized),
  _SURFACE:pack.access(_surface.array,5121,'VEC4',4)
 },geometry.index.array)
}

function sample(pack,rig,u,action){
 const length=sequence(u,action)
 const count=Math.ceil(length*30)
 const times=Float32Array.from({length:count+1},(_,i)=>length*i/count)
 const input=pack.access(times,5126,'SCALAR',4,{min:[0],max:[times[count]]},true)
 const name=clips[action]
 const samplers=[],channels=[]
 const tracks=[]
 const {nodes}=pack.json
 for(const [node,[key]] of joints.entries()){
  const bone=rig.skin.joints[key]
  for(const [path,source,width] of [['rotation',bone.quaternion,4],['translation',bone.position,3]]){
   tracks.push({node,path,source,width,data:new Float32Array(width*(count+1))})
  }
 }
 resetStride(rig)
 for(let frame=0;frame<=count;frame++){
  const t=Math.min(times[frame],length-1e-6)
  inspectPose(rig,u,action,t)
  for(const {path,source,width,data} of tracks){
   const offset=frame*width
   source.toArray(data,offset)
   if(path==='rotation'&&frame){
    // q and -q are the same orientation. Keep consecutive keys on the
    // same hemisphere, including while an elbow crosses a straight line.
    let dot=0
    for(let i=0;i<4;i++)dot+=data[offset+i]*data[offset+i-4]
    if(dot<0)for(let i=0;i<4;i++)data[offset+i]*=-1
   }
  }
 }
 for(const {node,path,width,data} of tracks){
  if(action===0)nodes[node][path]=Array.from(data.subarray(0,width))
  // Drop only channels that are identical to the default pose at ALL
  // times. A constant bent knee in a crouch still needs its own channel.
  const base=nodes[node][path]
  if(!data.some((v,i)=>Math.abs(v-base[i%width])>1e-6))continue
  if(action<=3){
   // Keep a perfect loop for breathing and running. The simulated head
   // scan uses its own slower clock. Bring it back over the final quarter.
   const from=Math.floor(.7*count)
   const end=count*width
   const a=new T.Quaternion(),offset=new T.Quaternion(),adjust=new T.Quaternion()
   if(width===4)offset.fromArray(data,end).invert().multiply(a.fromArray(data)).normalize()
   if(offset.w<0)offset.set(-offset.x,-offset.y,-offset.z,-offset.w)
   for(let f=from+1;f<=count;f++){
    const t=(f-from)/(count-from),mix=t*t*(3-2*t)
    if(width===4)a.fromArray(data,f*4).multiply(adjust.identity().slerp(offset,mix)).normalize().toArray(data,f*4)
    else for(let i=0;i<width;i++)data[f*width+i]+=mix*(data[i]-data[end+i])
   }
  }
  const output=pack.access(data,5126,width===4?'VEC4':'VEC3',width*4,{},true)
  channels.push({sampler:samplers.length,target:{node,path}})
  samplers.push({input,output,interpolation:'LINEAR'})
 }
 pack.json.animations.push({name,samplers,channels})
}

export function operator(bank,team,role){
 const pack=new Pack(false)
 const materials=[new T.MeshStandardMaterial(),new T.MeshStandardMaterial()]
 const platoon=new Platoon(bank,{},materials)
 const m=new T.Group(),rig={m,skin:platoon.create(team,m)}
 const u={id:1,hp:100,x:0,y:0,z:0,yaw:0,pitch:0,gun:role,primary:role,mod:0,aim:0,
  eye:1.62,reviving:-1,reload:0,vy:0,speed:0,recoil:0}
 platoon.equip(rig.skin,u,2)
 pack.json.animations=[]
 pack.json.scenes[0].name=factions[team]+' '+roles[role]
 for(const key of rig.skin.body.geometry.userData.pieces){
  const name=key+'_2'
  attachPart(pack,team,name,bank.parts[name])
 }
 for(let action=0;action<clips.length;action++)sample(pack,rig,u,action)
 platoon.dispose()
 return pack
}
