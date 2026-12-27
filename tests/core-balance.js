import {Battle} from '../src/sim.js'
import {dist} from '../src/level.js'
import {terminal} from '../src/core.js'
const count=Number(process.argv[2]||5)
const quick=Number(process.env.HZ||30)
const summary=[]
for(let map of process.env.MAP?[+process.env.MAP]:[0,1,2,3]){
for(let seed=0;seed<count;seed++){
 const g=new Battle({map,rule:2},985*seed+1325)
 if(process.env.BOTH)g.setHuman(0,false)
 const stat={map,seed,carry:0,drop:0,resets:0,near:0,score:0,meanTime:0,best:999,ages:0,early:0,camp:0,team0:0,team1:0}
 let start=0
 const log=[]
 while(g.winner===null){
  g.update(1/quick)
  if(g.core.player>=0){
   const b=g.units[g.core.player],d=dist(b,terminal(g,b))
   stat.best=Math.min(stat.best,d)
   if(d<8)stat.near+=1/quick
  }
  for(let e of g.events){
   if(e.type==='resetCore'){stat.resets++;continue}
   if(!['carry','drop','upload'].includes(e.type))continue
   const d=dist(e.u,terminal(g,e.u))
   if(e.type==='carry'){
    stat.carry++;start=g.time
    stat['team'+e.u.team]++
    if(d<9)stat.camp++
   }else{
    stat.ages+=g.time-start
    if(g.time-start<1)stat.early++
    if(e.type==='upload')stat.score++
    else stat.drop++
   }
   log.push([g.time.toFixed(1),e.type,e.u.id,Math.round(e.u.x),Math.round(e.u.z),Math.round(d),Number(e.u.hp.toFixed(0)),+(g.time-start).toFixed(2)])
  }
  g.events.length=0
 }
 stat.meanTime=+(stat.ages/stat.carry).toFixed(1)
 stat.near=Math.round(stat.near);stat.best=Math.round(stat.best)
 stat.time=Math.round(g.time)
 stat.result=g.tickets.join('/')
 if(process.env.LOG)for(const row of log)console.log(...row)
 delete stat.ages;summary.push(stat)
}
}
console.table(summary)
