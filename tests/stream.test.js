import test from 'node:test'
import assert from 'node:assert/strict'
import {confirm,createStream,frameFor,windowSize,stageLimit} from '../tools/stream.js'

test('a loading slot has bounded extension for new phases, never for repeated or expired claims',()=>{
 let due=150000
 const first=stageLimit(due,1000,0,1,1500)
 assert.deepEqual(first,{step:1,until:181500})
 due=first.until
 const second=stageLimit(due,1000,1,2,96000)
 assert.equal(second.until,276000)
 for(const step of [null,undefined,0,1,2,2.5,4,'3',Infinity])
  assert.equal(stageLimit(second.until,1000,2,step,192000),null)
 assert.equal(stageLimit(second.until,1000,2,3,276000),null)
 const last=stageLimit(second.until,1000,2,3,258000)
 assert.deepEqual(last,{step:3,until:301000})
 assert.equal(stageLimit(last.until,1000,3,3,285000),null)
})

function make(t,events=[]){
 return {t,events,units:[t],end:null}
}
test('a stalled LAN recipient cannot accumulate obsolete poses or delay another player',()=>{
 const a=createStream(true),b=createStream(true)
 for(let i=1;i<150;i++){
  const data=make(i/30,[{type:'shot',number:i}])
  const frame=frameFor(a,data,i,0,i*33)
  if(i<=windowSize)assert.equal(frame.frame,i)
  else assert.equal(frame,null)
  const live=frameFor(b,data,i,0,i*33)
  assert.equal(live.events.length,1)
  assert.equal(live.frame,i)
  assert.equal(data.frame,undefined)
  confirm(b,i)
 }
 assert.equal(a.sent,windowSize)
 assert.ok(a.events.length<=48)
 assert.equal(b.blockedSince,null)
 for(const invalid of [-1,.1,NaN,undefined,999,'3',Infinity])confirm(a,invalid)
 assert.equal(a.seen,0)
 confirm(a,4)
 confirm(a,2)
 assert.equal(a.seen,4)
 const data=make(5,[{type:'hit'}])
 const recovered=frameFor(a,data,150,0,5000)
 assert.equal(recovered.frame,windowSize+1)
 assert.deepEqual(recovered.units,[5])
 assert.equal(recovered.ack,150)
 assert.equal(recovered.events.at(-1).type,'hit')
 assert.deepEqual(recovered.events.slice(0,-1).map(e=>e.number),[143,144,145,146,147,148,149])
 assert.equal(a.blockedSince,null)
 assert.equal(a.events.length,0)
 assert.deepEqual(frameFor(a,make(5.033),151,0,5033).events,[])
})
test('a full socket suppresses intermediate states but never hides the final score',()=>{
 const stream=createStream(true)
 assert.equal(frameFor(stream,make(0),0,200000,21),null)
 assert.equal(frameFor(stream,make(.1),0,200000,31),null)
 assert.equal(stream.blockedSince,21)
 const final=frameFor(stream,{...make(.13),end:0},9,200000,43)
 assert.equal(final.end,0)
 assert.equal(final.ack,9)
 assert.equal(stream.blockedSince,null)
})
test('LAN clients without receipt tracking still receive every ordinary snapshot',()=>{
 const stream=createStream(false)
 for(let i=0;i<200;i++){
  const packet=frameFor(stream,make(i/30),1,0,i*33)
  assert.deepEqual(packet,{...make(i/30),ack:1})
 }
})
