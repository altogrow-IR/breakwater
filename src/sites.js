import {Site,half} from './fixtures.js'
import {terminal} from './terminal.js'
import {outpost} from './outpost.js'
import {arcade} from './arcade.js'
import {crossing} from './crossing.js'
import {debris} from './fracture.js'
import {pavement} from './pavement.js'
import {motorPool} from './motorpool.js'
import {charcoal,iron,zinc,ivory,amber} from './utilities.js'
const sides=[-1,1]
function boxBody(b){
 b.box(0x918365,0,.5,0,.971,.884,.971)
 for(let j of [.077,.923])b.box(0x695e44,0,j,0,1,.154,1)
 for(let i of sides){
  b.box(iron,i*.32,.5,0,.049,1.007,1.01)
  b.box(0xc5b999,0,.56,i*.504,.32,.159,.023)
  b.box(0x675941,i*.462,.5,0,.09,1,1.01)
 }
}
function fuel(b,lite){
 const n=lite?9:16
 b.rod(0xb54224,[0,0,0],[0,1.14,0],.39,n,true)
 for(let y of [.04,.36,.8,1.13])b.rod(charcoal,[0,y-.025,0],[0,y+.025,0],.405,n,true)
 b.rod(ivory,[0,.46,0],[0,.7,0],.393,n)
 b.rod(charcoal,[.2,1.14,0],[.2,1.175,0],.043,7,true)
}
function crate(b){
 for(let s of sides){
  for(let j=-2;j<=2;j++){
   b.box(0x534531,s*.5,.52+j*.151,0,.021,.014,.973)
   b.box(0x6d543a,0,.52+j*.151,s*.5,.964,.014,.02)
   b.box(0x433321,j*.173,1.003,0,.016,.009,.997)
  }
  b.box(0x675438,s*.498,.482,0,.04,.064,1.117,.752*s)
  for(const x of sides){
   const k=x*.434
   b.box(0x634424,s*.498,.483,k,.022,.94,.075)
   b.box(iron,s*.319,.307,x*.511,.092,.121,.035)
   b.box(zinc,s*.319,.307,x*.529,.052,.072,.012)
   for(let y of [.064,.938])b.box(zinc,s*.439,y,x*.507,.067,.074,.022)
   b.box(0x3b3530,s*.28,.039,x*.516,.211,.096,.018)
  }
  b.plate(4,0,.57,.525*s,.414,.213,0,s>0?0:Math.PI)
  b.plate(5,s*.529,.685,0,.297,.157,0,s*half)
  for(let i=0;i<4;i++)b.box(0x41392f,-.108+i*.066,.299,s*.512,.032,.109,.013)
 }
}
function drum(b){
 for(let s of sides){
  b.plate(2,0,.581,.4*s,.373,.173,0,s>0?0:Math.PI)
  b.box(amber,s*.394,.585,0,.018,.176,.175,0,0,0)
  b.hoop(zinc,0,s>0?1.154:.061,0,.377,.012,19,half)
 }
 b.rod(iron,[.2,1.138,0],[.2,1.181,0],.067,8,true)
 b.rod(zinc,[-.163,1.138,.084],[-.163,1.179,.084],.047,8,true)
}
function shutter(b){
 b.plate(30,0,.145,.016,.959,.155)
 for(let i of [-1,1]){
  b.rod(zinc,[i*.312,.204,.019],[i*.312,2.269,.019],.026,6)
  b.box(charcoal,i*.312,1.267,.036,.047,.264,.066)
  b.box(ivory,i*.312,1.267,.085,.013,.053,.022)
 }
 b.plate(0,0,2.033,.037,.311,.532)
}
export function facilities(view,g,lite,materials){
 const site=new Site(view,materials)
 if(g.snow)outpost(site,g,lite)
 else if(g.night)arcade(site,g,lite)
 else if(g.coast)crossing(site,g,lite)
 else terminal(site,g,lite)
 motorPool(site,g,lite)
 for(const o of g.objects){
  const {x,y,z,w,d,h,kind}=o
  if(kind==='case'||kind==='drum'){
   const box=kind==='case',key=box?'case-body':'drum-body'
   site.place(key,box?boxBody:b=>fuel(b,lite),x,y,z,0,Infinity,o,box?w:1,box?h:1,box?d:1)
   site.groups.get(key).base=true
  }
  if(kind==='case'&&!lite)site.place('crate',crate,x,y,z,0,16,o,w,h,d)
  if(kind==='drum'&&!lite)site.place('drum',drum,x,y,z,0,15,o)
  if(kind==='panel'&&!lite){
   const wide=w>d
   for(let s of sides)site.place('shutter',shutter,x+(wide?0:w*.536*s),y,z+(wide?d*.536*s:0),
    wide?s<0?Math.PI:0:s*half,22,o,Math.max(w,d),h/2.68,1)
  }
 }
 debris(site,g,lite)
 pavement(site,g,lite)
 return site
}
