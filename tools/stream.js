// The network thread can drain a WebSocket while the main thread is
// blocked in a shader compile. Track what the page has actually consumed.
// Limit each client independently so one slow tab cannot stall the battle.
export const windowSize=6
const deferredLimit=48
// Reservation time is bounded even when assets or GPU compilation hang.
// Only three genuine steps can extend it. An idle, unjoined socket gets
// no extension, and repeated progress reports cannot hold a slot forever.
export function stageLimit(stage,joinedAt,lastStage,next,now){
 const step=Number.isInteger(next)&&next>lastStage&&next<=3?next:0
 if(!step||now>=stage)return null
 return {step,until:Math.max(stage,Math.min(now+180000,joinedAt+300000))}
}
export function createStream(enabled){
 return {enabled,sent:0,seen:0,events:[],blockedSince:null}
}
export function confirm(stream,frame){
 if(!stream.enabled||!Number.isSafeInteger(frame)||frame<=stream.seen||frame>stream.sent)return
 stream.seen=frame
}
export function frameFor(stream,data,ack,buffered,now){
 const stalled=stream.enabled&&stream.sent-stream.seen>=windowSize
 if(data.end===null&&(stalled||buffered>128*1024)){
  stream.blockedSince??=now
  for(const event of data.events)stream.events.push({event,t:data.t})
  if(stream.events.length>deferredLimit)stream.events.splice(0,stream.events.length-deferredLimit)
  return null
 }
 // State is complete, so obsolete snapshots can be skipped. Replay a
 // brief gap's sounds, but never a multi-second burst of stale gunfire.
 const events=stream.events.filter(e=>data.t-e.t<=.24).map(e=>e.event)
 stream.events.length=0
 stream.blockedSince=null
 const out={...data,ack}
 if(events.length)out.events=events.concat(data.events)
 if(stream.enabled)out.frame=++stream.sent
 return out
}
