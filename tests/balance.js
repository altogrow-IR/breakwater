import {Battle} from '../src/sim.js'
import {dist} from '../src/level.js'
const count=+(process.argv[2]||6),rate=+(process.argv[3]||30)
let summary=[],issues=[]
for(let i=0;i<count;i++){
 const g=new Battle({map:+(process.env.MAP||0),rule:+(process.env.RULE||0)}, 985*i+1325)
 let first=null,clump=0,pairs=0,stationary=0,bodies=0
 let firstFire=null,melee=0,peakFight=0
 const snaps=[]
 for(let tick=0;tick<rate*422&&g.winner===null;tick++){
  g.update(1/rate)
  for(let e of g.events){
   if(e.type==='kill'&&!first)first=g.time
   if(e.type==='shot'&&!firstFire)firstFire=g.time
  }
  g.events.length=0
  if(tick%rate)continue
  let combat=0
  for(let b of g.units.slice(1)){
   if(b.hp<=0||b.car||b.goal<0||b.reviving>=0)continue
   if(b.target&&dist(b.target,b)<1.5)melee++
   if(b.target)combat++
   bodies++
   const prev=snaps[b.id]
   let wait=prev&&prev.hp>0&&!b.target&&dist(b,prev)<.4&&dist(b,g.rush&&b.goal===1?g.core:g.flags[b.goal])>7?prev.wait+1:0
   if(wait===6)issues.push([i,b.id,b.goal,Math.round(b.x),Math.round(b.z)])
   if(wait>=6)stationary++
   snaps[b.id]={x:b.x,z:b.z,hp:b.hp,wait}
   const ally=g.units.filter(u=>u.team===b.team&&u!==b&&u.hp>0)
   if(ally.some(a=>dist(a,b)<1))clump++
   pairs++
  }
  peakFight=Math.max(peakFight,combat)
 }
 let stats=key=>[0,1].map(k=>g.units.filter(u=>u.team===k).reduce((a,b)=>a+b[key],0)).join('/')
 let row={seed:i,time:Math.round(g.time),rescues:stats('revives'),score:g.tickets.join('/'),kills:stats('kills'),captures:stats('captures'),first:Math.round(first),contact:Math.round(firstFire),clump:(100*clump/pairs).toFixed(2),stuck:(100*stationary/bodies).toFixed(2),peakFight,melee}
 summary.push(row)
}
console.table(summary)
console.log('Stalls over 6s:',issues.length,issues.slice(0,12))
