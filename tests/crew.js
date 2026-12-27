import {Battle} from '../src/sim.js'
import {carClear} from '../src/level.js'
import assert from 'node:assert/strict'
for(let map of [0,1,2,3]){
 const g=new Battle({map})
 g.time=25
 for(let b of g.units){b.hp=0;b.respawn=600}
 for(let id of [1,13])g.spawn(g.units[id])
 const trail=[]
 for(let n=0;n<90*24;n++){
  g.update(1/90)
  if(n%270===0)trail.push(g.cars.map(c=>[c.x.toFixed(2),c.z.toFixed(2),c.station]))
  for(let c of g.cars){
   assert.ok(g.fits(c.x,c.z,c.yaw))
   assert.ok(c.occupied)
   assert.ok(g.units[c.driver].car)
  }
 }
 console.log('Map',map,JSON.stringify(trail))
 assert.ok(g.cars.every(c=>c.station===4))
}
