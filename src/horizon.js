import * as T from 'three'

// Split a continuous height field AFTER computing its normals. All sectors
// use the exact same vertex values, including the edges between sectors.
// Do not rely on BufferGeometry's default sphere, which would include every
// vertex in all sectors, even the ones not referenced by this index buffer.
export function tileField(mesh,size,buried=null,margin=0){
 const grid=mesh.geometry
 const position=grid.attributes.position
 const index=grid.index.array
 const groups=new Map()
 const p=new T.Vector3(),q=new T.Vector3(),r=new T.Vector3()
 for(let k=0;k<index.length;k+=3){
  const a=index[k],b=index[k+1],c=index[k+2]
  p.fromBufferAttribute(position,a);q.fromBufferAttribute(position,b);r.fromBufferAttribute(position,c)
  if(buried?.(p)&&buried(q)&&buried(r))continue
  const x=Math.floor((p.x+q.x+r.x)/(3*size)),y=Math.floor((p.y+q.y+r.y)/(3*size))
  const key=x+','+y
  let entry=groups.get(key)
  if(!entry){
   entry={indices:[],box:new T.Box3()}
   groups.set(key,entry)
  }
  entry.indices.push(a,b,c)
  entry.box.expandByPoint(p).expandByPoint(q).expandByPoint(r)
 }
 let first=true
 if(!groups.size)grid.setDrawRange(0,0)
 for(const {indices,box} of groups.values()){
  const shape=new T.BufferGeometry()
  shape.attributes={...grid.attributes}
  shape.setIndex(indices)
  shape.boundingBox=box.expandByScalar(margin)
  const sphere=shape.boundingSphere=new T.Sphere()
  box.getCenter(sphere.center)
  let dist=0
  for(const n of indices){
   p.fromBufferAttribute(position,n)
   dist=Math.max(dist,p.distanceToSquared(sphere.center))
  }
  sphere.radius=Math.sqrt(dist)+margin
  if(first){mesh.geometry=shape;first=false;continue}
  const part=new T.Mesh(shape,mesh.material)
  part.onBeforeRender=mesh.onBeforeRender
  part.layers.mask=mesh.layers.mask
  part.name=mesh.name;part.renderOrder=mesh.renderOrder
  part.castShadow=mesh.castShadow;part.receiveShadow=mesh.receiveShadow
  mesh.add(part)
 }
 return mesh
}

export function waveGrid(lite){
 // Spend more of the channel's vertex budget near the main span. Outside
 // the islands the sea loses opacity before its outermost samples.
 const steps=lite?44:104
 const grid=new T.PlaneGeometry(536,536,steps,steps)
 const pos=grid.attributes.position
 const stretch=t=>t*(.646+(.354/268**4)*t**4)
 for(let i=0;i<pos.count;i++)pos.setXY(i,stretch(pos.getX(i)),stretch(pos.getY(i)))
 return grid
}
