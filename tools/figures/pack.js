// Offline hemispherical visibility bake. Rasterize orthographic depth from
// a Fibonacci sphere and integrate the unblocked cosine-weighted directions
// per vertex. No runtime occlusion rays and no per-character light textures.
import {MeshoptEncoder as codec} from 'meshoptimizer'
import fs from 'node:fs'
import {joints,rest,index} from './skeleton.js'

function visibility({position:p,normal,indices},samples=36){
 const count=p.length/3,size=856,scale=365
 const depth=new Float32Array(size*size),light=new Float32Array(count),weight=new Float32Array(count)
 const x=new Float32Array(count),y=x.slice(),z=x.slice()
 for(let k=0;k<samples;k++){
  const ay=2*(k+.5)/samples-1,a=k*2.399963,ca=Math.cos(a),sa=Math.sin(a)
  const r=Math.sqrt(1-ay*ay),ax=ca*r,az=sa*r
  depth.fill(-Infinity)
  for(let i=0,j=0;i<count;i++,j+=3){
   const X=p[j],Y=p[j+1]-1.03,Z=p[j+2]+.091
   x[i]=size*.5+(X*sa-Z*ca)*scale
   y[i]=size*.5+(Y*r-ay*(ca*X+sa*Z))*scale
   z[i]=X*ax+Y*ay+Z*az
  }
  for(let i=0;i<indices.length;i+=3){
   const l=indices[i],m=indices[i+1],n=indices[i+2]
   const x0=x[l],y0=y[l],x1=x[m]-x0,x2=x[n]-x0,y1=y[m]-y0,y2=y[n]-y0
   const area=x1*y2-x2*y1
   if(Math.abs(area)<.02)continue
   const inv=1/area
   const minX=Math.max(0,Math.ceil(Math.min(x0,x[m],x[n]))),minY=Math.max(0,Math.ceil(Math.min(y0,y[m],y[n])))
   const maxX=Math.min(size-1,Math.floor(Math.max(x0,x[m],x[n]))),maxY=Math.min(size-1,Math.floor(Math.max(y0,y[m],y[n])))
   for(let j=minY;j<=maxY;j++)for(let h=minX;h<=maxX;h++){
    const u=((h-x0)*y2-(j-y0)*x2)*inv,v=((j-y0)*x1-(h-x0)*y1)*inv
    if(u>=0&&v>=0&&u+v<=1){
     const off=j*size+h
     depth[off]=Math.max(depth[off],(1-u-v)*z[l]+u*z[m]+v*z[n])
    }
   }
  }
  for(let i=0,j=0;i<count;i++,j+=4){
   const dot=(normal[j]*ax+normal[j+1]*ay+normal[j+2]*az)/127
   if(dot<=0)continue
   const delta=(depth[Math.round(y[i])*size+Math.round(x[i])]??-Infinity)-z[i]
   weight[i]+=dot
   if(delta<.0028+.0015/dot)light[i]+=dot
  }
 }
 return light.map((v,i)=>weight[i]>0?v/weight[i]:1)
}
const align=n=>(n+3)&~3
export class Pack{
 constructor(compress=true){
  this.compress=compress
  this.chunks=[]
  this.json={asset:{version:'2.0',generator:'BREAKWATER / Tailor'},scene:0,scenes:[{nodes:[0]}],
   nodes:joints.map(([name,parent,x,y,z])=>{
    const origin=rest[parent]||[0,0,0]
    const children=joints.filter(j=>j[1]===name).map(j=>index[j[0]])
    return {name,translation:[x-origin[0],y-origin[1],z-origin[2]],...(children.length?{children}:{})}
   }),
   buffers:[{byteLength:0}],accessors:[],bufferViews:[],meshes:[],skins:[],
   materials:[{name:'Field',pbrMetallicRoughness:{metallicFactor:.07,roughnessFactor:.68}}]}
  if(compress){
   this.json.extensionsUsed=this.json.extensionsRequired=['EXT_meshopt_compression','KHR_mesh_quantization']
   this.json.buffers.push({byteLength:0,extensions:{EXT_meshopt_compression:{fallback:true}}})
  }
  const inverse=new Float32Array(joints.flatMap(([,,x,y,z])=>[1,0,0,0,0,1,0,0,0,0,1,0,-x,-y,-z,1]))
  const bind=this.access(inverse,5126,'MAT4',64)
  this.json.skins.push({inverseBindMatrices:bind,joints:joints.map((j,i)=>i),skeleton:0})
 }
 access(data,componentType,type,stride,meta={},track=false){
  const {buffers,accessors,bufferViews}=this.json
  const raw=new Uint8Array(data.buffer),count=raw.length/stride
  const mode=type==='SCALAR'?'TRIANGLES':'ATTRIBUTES'
  const bytes=this.compress?codec.encodeGltfBuffer(raw,count,stride,mode):raw
  const offset=buffers[0].byteLength
  const view={buffer:+this.compress,byteOffset:buffers[+this.compress].byteLength,byteLength:raw.length}
  if(!track&&type!=='MAT4')view.target=mode==='TRIANGLES'?34963:34962
  if(!track&&(type==='VEC3'||type==='VEC4'))view.byteStride=stride
  if(this.compress){
   buffers[1].byteLength+=align(raw.length)
   view.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:offset,byteLength:bytes.length,byteStride:stride,count,mode}}
  }
  buffers[0].byteLength+=align(bytes.length)
  this.chunks.push(Buffer.from(bytes),Buffer.alloc(align(bytes.length)-bytes.length))
  const bufferView=bufferViews.push(view)-1
  return accessors.push({bufferView,componentType,type,count,...meta})-1
 }
 mesh(name,tailor){
  const data=tailor.build(),{position,normal,skinIndex,skinWeight,color,surface}=data
  const tris=[]
  for(let i=0;i<data.indices.length;i+=3){
   const a=data.indices[i],b=data.indices[i+1],c=data.indices[i+2]
   if(a!==b&&a!==c&&b!==c)tris.push(a,b,c)
  }
  const indices=Uint32Array.from(tris)
  const ambient=visibility(data,tailor.high?48:24)
  const [remap,count]=codec.reorderMesh(indices,true,true)
  if(count>=65535)throw Error('Split '+name+' into smaller parts')
  const xyz=new Float32Array(count*3),norm=this.compress?new Int8Array(count*4):new Float32Array(count*3)
  const ink=new Uint16Array(count*4),flags=new Uint8Array(count*4),bones=flags.slice(),weights=flags.slice()
  const min=[Infinity,Infinity,Infinity],max=min.map(x=>-x)
  for(let i=0;i<remap.length;i++){
   const j=remap[i]
   if(j===0xffffffff)continue
   const length=Math.hypot(normal[4*i],normal[4*i+1],normal[4*i+2])
   if(!length)throw Error('Missing vertex normal in '+name)
   for(let k=0;k<3;k++){
    const p=position[3*i+k]
    xyz[j*3+k]=p
    min[k]=Math.min(min[k],p);max[k]=Math.max(max[k],p)
    if(this.compress)norm[4*j+k]=normal[4*i+k]
    else norm[3*j+k]=normal[4*i+k]/length
    ink[4*j+k]=Math.round(color[3*i+k]*65535*(.4+.6*ambient[i]))
   }
   ink[j*4+3]=65535
   flags[j*4]=surface[i*4];flags[j*4+1]=Math.round(255*ambient[i])
   flags[j*4+2]=surface[i*4+2];flags[j*4+3]=surface[i*4+3]
   for(let k=0;k<4;k++){
    bones[4*j+k]=skinIndex[4*i+k];weights[4*j+k]=skinWeight[4*i+k]
   }
  }
  const normalized={normalized:true}
  const attributes={
   POSITION:this.access(xyz,5126,'VEC3',12,{min,max}),
   NORMAL:this.compress?this.access(norm,5120,'VEC3',4,normalized):this.access(norm,5126,'VEC3',12),
   COLOR_0:this.access(ink,5123,'VEC4',8,normalized),
   JOINTS_0:this.access(bones,5121,'VEC4',4),
   WEIGHTS_0:this.access(weights,5121,'VEC4',4,normalized),
   _SURFACE:this.access(flags,5121,'VEC4',4)
  }
  this.attach(name,attributes,new Uint16Array(indices))
  console.log(name,count,'vertices',indices.length/3,'triangles')
 }
 attach(name,attributes,indices){
  const primitive={attributes,indices:this.access(indices,5123,'SCALAR',2),material:0}
  const mesh=this.json.meshes.push({name,primitives:[primitive]})-1
  this.json.scenes[0].nodes.push(this.json.nodes.push({mesh,skin:0,name})-1)
 }
 bytes(){
  const json=Buffer.from(JSON.stringify(this.json)),text=Buffer.concat([json,Buffer.alloc(align(json.length)-json.length,32)])
  const word=(...a)=>Buffer.from(new Uint32Array(a).buffer)
  const bytes=this.json.buffers[0].byteLength
  return Buffer.concat([word(0x46546c67,2,28+text.length+bytes,text.length,0x4e4f534a),text,word(bytes,0x004e4942),...this.chunks])
 }
 write(file){
  fs.writeFileSync(file,this.bytes())
  console.log(file,fs.statSync(file).size,'bytes')
 }
}
