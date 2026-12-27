import {paint} from './mesh.js'
import {rng} from './level.js'

export const atlasRows=9
// One mipmapped sheet for every facility. Leave bleed in each cell to avoid
// unrelated notices leaking in when filtering across oblique sign faces.
export function signAtlas(quality){
 const size=quality>1?2048:1024,r=rng(372)
 const map=paint(size,size,c=>{
  c.scale(size/2048,size/(atlasRows*256))
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function type(label,x,y,size,col='#f3f0e3',width=460,align='left',mono=false){
   c.fillStyle=col;c.font='bold '+size+'px '+(mono?'monospace':'sans-serif')
   c.textAlign=align;c.textBaseline='middle'
   c.fillText(label,x,y,width)
  }
  function rect(x,y,w,h,col,line=4){c.strokeStyle=col;c.lineWidth=line;c.strokeRect(x,y,w,h)}
  function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
  const cream='#ebeddf',black='#191d20',gold='#f2b53d',blue='#16314b',red='#b92f23',aqua='#82f2ff'
  function stripe(a,b){
   box(0,0,512,256,a)
   for(let x=-272;x<696;x+=156){
    c.fillStyle=b;c.beginPath();c.moveTo(x,0);c.lineTo(x+75,0)
    c.lineTo(x+299,256);c.lineTo(x+224,256);c.fill()
   }
  }
  function sign(bg,fg,title,sub){
   box(0,0,512,256,bg);rect(15,15,482,226,fg,5)
   type(title,256,102,94,fg,445,'center')
   type(sub,256,193,31,fg,446,'center',true)
  }
  function label(text,code){
   box(0,0,512,256,cream)
   rect(15,15,482,226,black,4)
   type(text,28,57,51,black,453)
   box(26,91,454,4,black)
   type(code,28,123,30,black,448,'left',true)
   for(let x=29;x<475;x+=7){const w=1+Math.floor(r()*5);box(x,157,w,58,black)}
  }
  function map(lines){
   let k=0
   for(const col of lines){
    const x=38+r()*27,y=65+k*38
    const dx=65+r()*30
    for(let i=0;i<5;i++){
     const t=x+i*dx
     box(t,y,dx,7,col)
     dot(t,y+4,9,cream);dot(t,y+4,5,col)
     box(t-8,y-19,28,4,cream)
    }
    k++
   }
  }
  function board(header){
   box(0,0,512,256,'#0a141b')
   type(header,24,36,27,aqua,465)
   box(22,59,468,3,'#61bbbd')
   const places=['西 埠 頭','北 浜','中 央','新 市 街','東 港','海 洋 館']
   for(let i=0;i<6;i++){
    const y=i*29+78,col=i===2?'#ffba52':'#bafae7'
    type('1'+(6+Math.floor(i/4))+'：'+String((44+i*5)%60).padStart(2,'0'),27,y,21,cream,69)
    type(i%3?'普通':'急行',112,y,20,col,70)
    type(places[i],213,y,19,col,110)
    type(i===2?'遅延':'定刻',356,y,18,col,64)
    type(String(1+i%4),461,y,21,col)
    box(22,y+14,468,1,'#7e9b9c6f')
   }
  }
  const plates=[
   ()=>sign(gold,black,'立入禁止','RESTRICTED   /   03'),
   ()=>sign('#114764',cream,'荷役棟','KIRISHIMA   PORT   /   05'),
   ()=>sign(red,cream,'火気厳禁','FLAMMABLE  •  NO SMOKING'),
   ()=>sign(cream,red,'高 電 圧','DANGER    6.6 kV'),
   ()=>label('物 資  /  SUPPLY','UNIT 42    JP / 000-0486'),
   ()=>label('装 備  /  KIT','4127 – 62     WT   038 KG'),
   ()=>sign(red,cream,'消 火 器','FIRE  EXTINGUISHER'),
   ()=>label('JPN   870 412 5','22G1   MAX GR.   30 480 KG'),
   ()=>sign('#193654',cream,'通信指令室','RELAY  /  B   207'),
   ()=>sign('#b34426',cream,'関係者専用','OPERATIONS   /   STAFF'),
   ()=>{box(0,0,512,256,blue)
    for(let i=0;i<512;i+=24){box(i,0,1,256,'#345361');box(0,i,512,1,'#345361')}
    type('SECTOR  7     /     TERRAIN',22,26,20,aqua)
    for(let i=0;i<22;i++){
     c.strokeStyle=i%3?'#80aaba':'#9adbcf';c.lineWidth=i%3?1:2;c.beginPath()
     for(let j=-1;j<48;j++){
      const a=j*.142
      c.lineTo(236+(159-i*6)*(Math.cos(a)*1.33+.26*Math.cos(3*a)),153+(125-i*4)*(Math.sin(a)+.13*Math.cos(a*5)))
     }
     c.stroke()
    }
    for(let i=0;i<6;i++){const x=r()*329+88,y=r()*146+65;rect(x,y,10,10,gold,3);type('0'+(i+1),x+15,y+4,14,gold)}
   },
   ()=>{box(0,0,512,256,'#0a191e')
    for(let i=0;i<4;i++){c.strokeStyle='#61cdac';c.lineWidth=1;c.beginPath();c.arc(151,128,24+i*29,0,6.29);c.stroke()}
    for(let i=0;i<19;i++)dot(80+r()*137,65+r()*144,2,r()<.3?'#ffd178':'#72fcd5')
    box(48,126,210,2,aqua);box(150,20,2,216,aqua);type('SAT • 02',284,39,29,aqua)
    for(let i=0;i<11;i++)box(286,64+14*i,41+r()*147,5,i%4?'#7eafa6':gold)
   },
   ()=>sign('#1d7c64',cream,'← 非常口','EMERGENCY   EXIT'),
   ()=>sign('#ca512b',cream,'観 測 棟','OBSERVATION   /   02'),
   ()=>sign(gold,black,'回転注意','ROTATING   EQUIPMENT'),
   ()=>label('BW   003 – 22','FREQ. 50 Hz  /  2600 VA'),
   ()=>board('発車案内　/　DEPARTURES'),
   ()=>{box(0,0,512,256,'#163443');type('星川駅　路線図',24,28,25,cream);map(['#eca54e','#2ab7d7','#ce6078','#52b884','#a59dce'])},
   ()=>sign('#2a625b',cream,'きっぷ','TICKETS    /    IC'),
   ()=>{box(0,0,512,256,blue);type('行き先を選択',22,32,27,aqua)
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
     box(23+j*118,62+i*58,108,49,i?'#526c78':'#157c99')
     type(String(150+(4*i+j)*30),78+j*118,85+i*58,25,cream,96,'center')
    }
   },
   ()=>{box(0,0,512,256,'#112e47')
    dot(382,106,77,'#e4ab65')
    for(let i=0;i<11;i++)box(0,124+i*12,512,5,i%2?'#286585':'#b7d7d2')
    type('島めぐり',25,71,59,cream,260);box(0,193,512,64,blue);type('汐見　/　FERRY  TERMINAL',26,219,28,cream)
   },
   ()=>{box(0,0,512,256,'#eed498');dot(130,121,96,'#be3925')
    type('夏',130,118,147,cream,224,'center');type('星川祭',249,101,72,blue,226)
    type('8.17　—　8.19',245,164,31,blue);box(234,202,242,5,blue)
   },
   ()=>sign('#1c6286',cream,'防犯カメラ','AREA  UNDER  CCTV'),
   ()=>label('保 守  /  SERVICE','NO. 316  –  009  –  046'),
   ()=>sign('#16534e',cream,'汐見大橋','SHIOMI   /   SERVICE   07'),
   ()=>sign(blue,cream,'監 視 室','TRAFFIC   CONTROL'),
   ()=>sign(gold,black,'徐　行','SLOW    /    20  km/h'),
   ()=>sign('#254858',cream,'P – 03','SHIOMI    MAIN  TOWER'),
   ()=>sign(cream,'#184045','工 具','MAINTENANCE'),
   ()=>sign('#1d7069',cream,'東口　→','EAST   EXIT   /    2'),
   ()=>stripe(black,gold),
   ()=>stripe('#bd3624',cream),
   ...['76-53','21-84'].map((value,i)=>()=>{
    const ink='#164435'
    box(0,0,512,256,cream);rect(16,13,480,230,ink,4)
    type(i?'星 川  371':'汐 見  841',256,64,61,ink,346,'center')
    type(i?'そ':'あ',71,169,58,ink,60,'center')
    type(value,297,167,139,ink,355,'center',true)
   }),
   ()=>{box(0,0,512,256,'#e3e7da')
    type('海　洋　物　流',256,93,69,blue,396,'center')
    box(0,154,512,80,'#125476');type('KAIYO    /    LOGISTICS',256,194,31,cream,441,'center',true)
   },
   ()=>sign('#254858',cream,'保守車両','HIGHWAY   SERVICE')
  ]
  plates.forEach((draw,i)=>{
   c.save();c.translate(i%4*512,Math.floor(i/4)*256)
   c.beginPath();c.rect(0,0,512,256);c.clip();draw()
   if(![10,11,16,17,19].includes(i)){
    for(let j=0;j<4;j++){const x=j%2?488:24,y=j>1?230:26;dot(x,y,6,'#0009');dot(x-1,y-2,4,'#b9bbaf')}
    for(let k=0;k<500;k++)box(r()*512,r()*256,r()*6,1+r()*4,r()<.6?'#17130a21':'#eddfbc28')
   }
   c.restore()
  })
 })
 map.anisotropy=4
 return map
}
