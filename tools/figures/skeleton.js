// Rest pose in metres. +Y is up, -Z is downrange. Bone coordinates are
// absolute here, relative to the parent in glTF. The gun is a sibling of
// the shoulders: either wrist can be released without moving the muzzle.
export const joints=[
 ['Pelvis',null,0,.900,0],
 ['Spine','Pelvis',0,1.036,0],
 ['Chest','Spine',0,1.228,0],
 ['Neck','Chest',0,1.472,-.013],
 ['Head','Neck',0,1.535,-.036],
 ['Weapon','Chest',.137,1.438,-.026],
 ['Magazine','Weapon',.137,1.383,-.42]
]
for(const s of [-1,1]){
 const id=s<0?'L':'R'
 joints.push(
  ['Thigh'+id,'Pelvis',s*.099,.90,0],
  ['Calf'+id,'Thigh'+id,s*.099,.446,0],
  ['Ankle'+id,'Calf'+id,s*.099,.092,0],
  ['Arm'+id,'Chest',s*.206,1.421,.006],
  ['Elbow'+id,'Arm'+id,s*.206,1.104,.006],
  ['Wrist'+id,'Elbow'+id,s*.206,.818,.006],
  ['Thumb'+id,'Wrist'+id,s*.206-s*.03,.829,.006-.047]
 )
 for(let i=0;i<4;i++){
  const p=s<0?[.034,.001,-.025-.021*i]:[-.021,.029-.021*i,-.075]
  joints.push(['Digit'+i+id,'Wrist'+id,s*.206+p[0],.818+p[1],.006+p[2]])
 }
}
export const index=Object.fromEntries(joints.map(([name],i)=>[name,i]))
export const rest=Object.fromEntries(joints.map(([name,,...p])=>[name,p]))
