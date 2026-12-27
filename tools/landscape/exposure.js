import {PMREMGenerator,Mesh,SphereGeometry,MeshBasicMaterial,Vector3,DataUtils} from 'three'

// Sample a fixed capture point on each battlefield. Movable gear, soldiers,
// tracers, vehicles and weather sprites do not belong in the radiance probe.
export function expose(view,map,size){
 const {scene,renderer}=view
 const entry=[[3.2,3.15,12.5],[14.7,3.12,13.55],[-8.49,2.61,18.31],[-5,3.86,18.9]][map]
 const pos=new Vector3(...entry)
 const {camera}=view
 camera.position.copy(pos);camera.lookAt(0,2,0);camera.updateMatrixWorld()
 view.sky.position.copy(pos)
 view.flare.visible=false
 view.sky.material.color.multiplyScalar(map===2?1.11:1.265)
 for(let {m} of view.troops)m.visible=false
 for(let {car} of view.vehicles)car.visible=false
 // All base vehicles and cover must be present for every face of the cube.
 for(const entry of view.facilities.groups.values())if(!entry.base)entry.mesh.visible=false
 if(view.heli)view.heli.visible=false
 scene.traverse(o=>{
  if(o.isSprite||o.isPoints||o.material?.transparent&&o.name!=='sea')o.visible=false
  if(o.isMesh&&o.material?.isMeshBasicMaterial&&o.material.vertexColors){
   o.material=o.material.clone();o.material.color.multiplyScalar(map===2?3.5:1.3)
  }
 })
 if(map!==2){
  // Exaggerate the disk just enough for it to survive a 128px capture.
  // The wider glow and the cloud illumination come from the skydome.
  const sun=new Mesh(new SphereGeometry(5.1,16,12),new MeshBasicMaterial({color:view.sun.color.clone().multiplyScalar(21)}))
  sun.position.copy(view.sun.position).setLength(208).add(pos)
  scene.add(sun)
 }
 const image=new PMREMGenerator(renderer)
 const target=image.fromScene(scene,0,.121,363,{size,position:pos})
 const {width,height}=target
 const pixels=new Uint16Array(width*height*4)
 renderer.readRenderTargetPixels(target,0,0,width,height,pixels)
 const data=new Uint8Array(width*height*3)
 let maximum=0,total=0
 for(let i=0;i<width*height;i++)for(let c=0;c<3;c++){
  const linear=DataUtils.fromHalfFloat(pixels[i*4+c])
  if(!Number.isFinite(linear))throw Error('Invalid PMREM radiance')
  const v=Math.min(31,Math.max(0,linear))
  maximum=Math.max(maximum,v);total+=v
  // Gamma-encoded log radiance balances precision in the shadow range
  // against highlight range. Pixel differences improve lossless deflation.
  const encoded=Math.round(255*Math.sqrt(Math.log2(1+v)*.2))
  data[3*i+c]=encoded
 }
 for(let j=data.length-1;j>=3;j--)data[j]-=data[j-3]
 if(maximum<.2||total<data.length*.003)throw Error('Empty HDR environment')
 let ascii=''
 for(let i=0;i<data.length;i+=16384)ascii+=String.fromCharCode(...data.subarray(i,i+16384))
 image.dispose();target.dispose()
 return {width,height,maximum,avg:total/data.length,bytes:btoa(ascii)}
}
