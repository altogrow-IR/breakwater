import {T,paint} from './mesh.js'
import {rng} from './level.js'

// One shared patch sheet. The head unit, sleeves, radio, service watch,
// equipment and name tapes stay in the same skinned draw as the uniform.
// UVs live in .zw of the packed custom glTF attribute, in 8-bit units.
export const designs=['TIDE','RIDGE','K-14','R-07','TIME','RADIO','01','07','P-15','AR-36','VX-9','MR-72','SG-8','L-40','BW','PATROL']

const cloth='#1e2829',pale='#d4d3b6',steel='#848c82'
const shade=['#bad9d7','#edbf85']

export function insignia(){
 const rand=rng(817)
 const sheet=paint(1024,1024,c=>{
  const box=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
  const text=(ink,msg,x,y,s,max=218)=>{
   c.save()
   c.font='900 '+s+'px "DejaVu Sans",sans-serif'
   c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink
   c.translate(x,y);c.scale(max/c.measureText(msg).width,1);c.fillText(msg,0,0)
   c.restore()
  }
  const shape=(color,pts)=>{
   c.beginPath();c.moveTo(...pts[0])
   for(let p=1;p<pts.length;p++)c.lineTo(...pts[p])
   c.closePath();c.fillStyle=color;c.fill()
  }
  const seam=(ink,n=21)=>{
   c.strokeStyle=ink;c.lineWidth=3
   c.setLineDash([6,5])
   c.strokeRect(n,n,256-2*n,256-2*n)
   c.setLineDash([])
  }
  for(const [k,title] of designs.entries()){
   c.save()
   c.translate(k%4*256,Math.floor(k/4)*256)
   c.beginPath();c.rect(0,0,256,256);c.clip()
   const team=k%2,tone=shade[team]
   box(cloth,0,0,256,256)
   if(k<2){
    box('#181f20',0,0,256,256)
    box(team?'#534437':'#344343',13,13,230,230)
    seam(steel)
    shape(cloth,[[51,41],[205,41],[205,127],[128,187],[51,127]])
    if(team){
     shape(tone,[[54,146],[126,48],[158,90],[140,115],[126,97],[90,146]])
     shape(tone,[[125,146],[172,83],[211,146]])
    }else{
     shape(tone,[[62,123],[114,61],[186,59],[142,95],[103,96]])
     shape(tone,[[79,143],[132,105],[190,105],[143,144]])
     shape(tone,[[108,156],[157,156],[131,174]])
    }
    text(pale,title,128,203,38,154)
   }else if(k<4){
    box('#323837',11,11,234,234);seam(steel)
    text(tone,title,128,127,185,188)
   }else if(k===4){
    box('#08161b',0,0,256,256)
    for(let i=0;i<44;i++){
     const u=i*Math.PI/22
     const x=128+Math.cos(u)*94,y=124+Math.sin(u)*94
     box(i<36?'#89c3c4':'#f49536',x-3,y-4,6,8)
    }
    text('#e4f5c1','04 57',128,128,64,156)
    text('#ffb444','●',128,126,21,9)
    text('#a1dcd7','N   026',128,77,23,92)
    text('#a1dcd7','ALT  28',128,178,24,106)
   }else if(k===5){
    box('#171e1f',0,0,256,256)
    box(steel,20,19,216,12)
    text(pale,'RX',128,83,85,184)
    for(let i=0;i<14;i++)box(pale,29+i*14,146,4+rand()*7,62)
   }else if(k<8){
    box(team?'#504132':'#344442',0,0,256,256)
    text(pale,team?'RIDGE  07':'TIDE  01',128,126,207,203)
   }else if(k<14){
    box('#252b2b',0,0,256,256)
    text('#b2b7a6',title,85,99,136,127)
    text(steel,'SERIES    04    //    27',87,193,42,128)
    for(let i=0;i<7;i++)box(i%2?steel:'#151a1b',167+9*i,48,6,148)
   }else if(k===14){
    box('#242828',0,0,256,256)
    for(let i=0;i<3;i++)shape('#aba99a',[[30+47*i,201],[66+47*i,51],[98+47*i,51],[62+47*i,201]])
   }else{
    box('#3d4036',0,0,256,256)
    text(pale,'PATROL  /  4',128,132,134,201)
   }
   if(k<4||k===6||k===7||k>13){
    for(let j=0;j<256;j+=4){
     box('#ffffee12',0,j,256,2)
     box('#0a0e1231',j,0,2,256)
    }
   }
   for(let i=0;i<1650;i++)box(i%2?'#13141330':'#c6bd901a',rand()*256,rand()*256,rand()*4,rand()*4)
   c.restore()
  }
 })
 sheet.name='kit-graphics'
 sheet.anisotropy=4
 return sheet
}
