// Motion graphics. This renders only the transparent type pass and end titles.
import {chromium} from 'playwright-core'
import {readFileSync,writeFileSync,mkdirSync,copyFileSync} from 'node:fs'
const {PROOF,OUTPUT='../qa/type'}=process.env
mkdirSync(OUTPUT,{recursive:true})
const html=readFileSync('src/index.html','utf8')
const logo=html.match(/symbol id="logo"[^>]*><path[^>]* d="([^"]*)"/)[1]
const fonts=[['Teko','teko'],['Raj','rajdhani'],['Barlow','barlow-condensed']].map(([name,file])=>
 '@font-face{font-family:'+name+';src:url(data:font/woff2;base64,'+readFileSync('public/'+file+'.woff2').toString('base64')+')}').join('')
const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--disable-gpu']})
try{
 const page=await browser.newPage()
 await page.setContent('<meta charset="utf-8"><style>'+fonts+'</style>')
 await page.evaluate(async path=>{
  const mark=new Path2D(path)
  await Promise.all(['Teko','Raj','Barlow'].map(f=>document.fonts.load('72px '+f)))
  let seed=429842
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
  const W=1280,H=720,FPS=24
  function context(w=W,h=H){
   const el=document.createElement('canvas')
   el.width=w;el.height=h
   return el.getContext('2d')
  }
  const c=context(),orange='#ff772d',chalk='#f4f5ef',ja='"Noto Sans CJK JP",sans-serif'
  const clip=x=>Math.max(0,Math.min(1,x)),smooth=x=>(x=clip(x),x*x*(3-2*x)),ease=x=>1-(1-clip(x))**4
  function rule(x,y,w,h,color){
   c.fillStyle=color;c.fillRect(x,y,w,h)
  }
  function label(s,x,y,font,color,space=0,align='left'){
   c.font=font;c.textAlign=align;c.fillStyle=color
   c.letterSpacing=space+'px'
   c.fillText(s,x,y)
  }
  function feather(x,y,w,h,start,mid,end){
   let grad=c.createLinearGradient(x,0,x+w,0)
   grad.addColorStop(0,start);grad.addColorStop(.5,mid);grad.addColorStop(1,end)
   rule(x,y,w,h,grad)
  }
  const black=context()
  for(let [x,y,size,color,zero] of [[.42,.44,713,'#264550','#0a1117'],[.84,.48,490,'#bf654229','#fa6e1e00'],[.17,.78,387,'#131d23ad','#0c151d00']]){
   const g=black.createRadialGradient(x*W,y*H,0,x*W,y*H,size)
   g.addColorStop(0,color);g.addColorStop(1,zero)
   black.fillStyle=g;black.fillRect(0,0,W,H)
  }
  const grain=black.getImageData(0,0,W,H)
  for(let k=0;k<grain.data.length;k+=4){
   const v=(random()-.52)*10
   for(let p=0;p<3;p++)grain.data[k+p]+=v
  }
  black.putImageData(grain,0,0)
  const type=context(2048,416)
  type.font='337px Teko';type.letterSpacing='-6px';type.textAlign='center'
  const msg='BREAKWATER',metric=type.measureText(msg)
  type.translate(type.canvas.width/2,type.canvas.height/2)
  type.scale(1872/metric.width,1872/metric.width)
  type.fillStyle=chalk
  type.fillText(msg,0,(metric.actualBoundingBoxAscent-metric.actualBoundingBoxDescent)/2)
  type.setTransform(1,0,0,1,0,0)
  type.globalCompositeOperation='destination-out'
  for(let i=0;i<24100;i++){
   type.globalAlpha=random()**2*.86;type.fillRect(random()*2048,random()*416,.84+random()**5*11,random()*4+.36)
  }
  for(let i=0;i<102;i++){
   type.globalAlpha=random()*.61;type.fillRect(random()*2048,random()*416,4+random()*126,.5+random()*1.8)
  }
  const dust=Array.from({length:119},()=>[random(),random(),random()**3,random()*6.28])
  const places=[
   [.17,3.91,'SUNBREAK','汐見海峡','12:18',4],
   [9,10.49,'WHITEOUT','白峰レーダー基地','08:25',2],
   [12.5,14.997,'BLACK RAIN','星川駅前','22:10',3],
   [21.55,23.56,'BREAKWATER','霧島港','17:40',1]
  ]
  const voice=[[.31,3.55,'全隊、橋を確保。両側を守れ。'],[12.52,15.364,'駅を突破しろ。屋上に注意。']]
  function theatre(t,stop,name,location,time,num){
   const fade=ease(t/.28)*smooth(stop/.16),d=1-ease(t/.451)
   c.save()
   const g=c.createRadialGradient(53,568,83,63,555,421)
   g.addColorStop(0,'#041018b3');g.addColorStop(1,'#08121a00')
   c.globalAlpha=fade;rule(0,0,W,H,g)
   c.translate(67-16*d,572)
   c.shadowColor='#02111988';c.shadowBlur=6;c.shadowOffsetY=2
   rule(0,-67,37-31*d,3,orange)
   label('OP.  0'+num+'   /   '+time+'  JST',49,-60,'21px Raj',chalk,1.21)
   label(name,-2,1,'62px Teko',chalk,-.83)
   label(location,0,30,'700 21px '+ja, '#f2f6f5',2.62)
   c.restore()
  }
  function caption(t,stop,s){
   c.save()
   c.globalAlpha=ease(t/.11)*smooth(stop/.11)
   c.font='700 25px '+ja;c.letterSpacing='1px'
   const width=c.measureText(s).width
   feather(640-width/2-40,621,width+80,51,'#07101b00','#06111abb','#07101b00')
   c.shadowColor='#000';c.shadowBlur=5;c.shadowOffsetY=2
   c.lineWidth=4;c.lineJoin='round';c.strokeStyle='#0009';c.textAlign='center'
   c.strokeText(s,640,655)
   label(s,640,655,c.font,'#fff',1,'center')
   c.restore()
  }
  function title(t){
   const fade=smooth(t/.609)
   const lift=1-ease((t-.16)/.72)
   c.save()
   c.globalAlpha=fade
   c.drawImage(black.canvas,0,0)
   for(const [x,y,s,f] of dust){
    const a=((x+t*.026*(1+s))%1)*W,b=H*(1-(y+t*.042*(1+s))%1)
    const height=Math.abs((b-360)/245)
    c.globalAlpha=fade*(.5+.49*Math.cos(t*2+f))*(.148+clip(height)*.55)
    c.shadowColor='#ff6d22';c.shadowBlur=s*10
    c.strokeStyle='#ffb05a';c.lineWidth=.77+1.9*s
    c.beginPath();c.moveTo(a,b);c.lineTo(a+2+s*7,b-2-s*7);c.stroke()
   }
   c.restore()
   c.save()
   c.translate(640,356)
   const r=1+lift*.195-.009*t
   c.scale(r,r)
   c.save()
   c.globalAlpha=ease(t/.512)
   c.translate(-38.75,-189)
   c.scale(1.25,1.25);c.fillStyle=orange
   c.fill(mark)
   c.restore()
   c.globalAlpha=ease((t-.135)/.48)
   c.shadowColor='#03091188';c.shadowOffsetY=5;c.shadowBlur=16
   c.drawImage(type.canvas,-557,-113,1114,226)
   c.shadowBlur=0;c.shadowOffsetY=0
   const alpha=smooth((t-.289)/.44)
   c.globalAlpha=alpha
   const line=179*ease((t-.31)/.59)
   rule(-line-161,142,line,2,orange);rule(161,142,line,2,orange)
   label('ブレイクウォーター',3,152,'700 23px '+ja,'#f2f3ee',6,'center')
   c.restore()
  }
  window.renderType=i=>{
   const t=i/FPS
   c.clearRect(0,0,W,H)
   let drawn=false
   for(const [a,b,...args] of places)if(t>=a&&t<b){theatre(t-a,b-t,...args);drawn=true}
   for(const [a,b,s] of voice)if(t>=a&&t<b){caption(t-a,b-t,s);drawn=true}
   if(t>=28.28){title(t-28.28);drawn=true}
   if(!drawn&&i)return null
   return c.canvas.toDataURL('image/png').split(',')[1]
  }
 },logo)
 const file=i=>OUTPUT+'/'+String(i).padStart(5,'0')+'.png'
 for(let i=0;i<768;i++){
  if(PROOF&&![0,14,35,191,229,324,363,520,532,683,686,690,695,700,730,756].includes(i))continue
  const bytes=await page.evaluate(i=>window.renderType(i),i)
  if(bytes)writeFileSync(file(i),Buffer.from(bytes,'base64'))
  else copyFileSync(file(0),file(i))
 }
 console.log('rendered',OUTPUT)
}finally{await browser.close()}
