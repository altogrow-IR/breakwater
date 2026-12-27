import {rng} from '../../src/level.js'
// Hand-build a branch texture at two scales: the lateral needle sprays use
// short tapered strokes while distant trees use a whole, asymmetric crown.
export function needles(far=false){
 const r=rng(far?393:3354)
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=far?1024:512
 const c=canvas.getContext('2d',{willReadFrequently:true})
 {
  c.lineCap='round';c.lineJoin='round'
  function line(x,y,X,Y,w,tint){
   c.beginPath();c.strokeStyle=tint;c.lineWidth=w;c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
  }
  function spray(x,y,tx,ty,f,cold){
   const dx=tx-x,dy=ty-y
   const cone=far?7:12
   const a=Math.atan2(dy,dx)
   const tone=r()<.56?'#1a3024':'#283d31'
   line(x,y,tx,ty,3*f,tone)
   for(let k=0;k<cone;k++){
    const t=k/cone,l=f*(.31+r()*.31)*(1.34-t)
    const x0=x+dx*t,y0=y+dy*t
    for(let s of [-1,1]){
     const ang=a+(.31+r()*.68)*s
     const span=(far?17:31)*l
     const x1=x0+Math.cos(ang)*span,y1=y0+Math.sin(ang)*span
     line(x0,y0,x1,y1,(far?4.2:5.6)*f,tone)
     line(x0,y0-1,x1,y1-1,2.4*f,r()<.5?'#365044':'#587261')
     if(!far)for(let n=0;n<5;n++){
      const theta=ang+(r()-.5)*1.97,u=.19*n
      const bx=x0+(x1-x0)*u,by=y0+(y1-y0)*u
      line(bx,by,bx+Math.cos(theta)*9*f,by+Math.sin(theta)*9*f,1.26*f,n%3?'#4d6958':'#1c3a2d')
     }
     if(cold>.14&&r()<cold){
      const depth=(1-t*.47)*f
      line(x0,y0-2*f,x1,y1-f,6.96*depth,'#8ba4ad')
      line(x0,y0-4*f,x1,y1-3*f,5.36*depth,r()<.5?'#dce9e7':'#e4f0f4')
     }
    }
   }
  }
  if(far){
   line(256,1023,258,55,14,'#232a22')
   for(let i=0;i<46;i++){
    const y=875-i*18.1,w=(1-i/52)*208
    for(let s of [-1,1]){
     const reach=w*(.58+r()*.49),fall=18+reach*(r()*.63-.19),x=259+Math.cos(i*.4)*4
     line(x,y,x+reach*s,y+fall,4,'#32342f')
     for(let n=0;n<9;n++){
      const j=n*.106
      const X=x+reach*j*s,Y=y+fall*j+Math.sin(j*3.14)*17
      const span=(.43+r()*.57)*33
      spray(X,Y,X+span*s,Y+span*.751-6-28*r(),.8+r()*.54,.13+r()*.8)
     }
    }
   }
   spray(258,108,261,23,1.34,.81)
  }else{
   // Bottom centre is anchored to the trunk.
   line(253,511,257,37,6,'#403c32')
   for(let i=0;i<31;i++)for(let s of [-1,1]){
    const t=i/31,x=256+7*Math.sin(t*7),y=483-392*t
    const length=197*(1-.85*t)*(.66+r()*.409)
    const X=x+length*s,Y=y-length*(.39+r()*.233)-17
    line(x,y,X,Y,5*(1-.53*t),'#273e2e')
    const cold=.232+.62*r()
    for(let j=0;j<8;j++){
     const k=j/8
     const px=x+(X-x)*k,py=y+(Y-y)*k
     const extent=22+r()*31
     spray(px,py,px+s*extent*(.36+r()*.73),py-extent,1.17-.43*t,cold)
    }
   }
   spray(253,101,255,26,.91,.77)
  }
 }
 return canvas.toDataURL('image/png')
}
