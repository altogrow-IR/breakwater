import {WebSocketServer,WebSocket} from 'ws'
import {Battle} from '../src/sim.js'
import {snapshot,wireInput,combine,held} from '../src/protocol.js'
import {createStream,confirm,frameFor,stageLimit} from './stream.js'

const slots=[0,12,4,16,8,20,11,23]
export function attachLan(server){
 const rooms=new Map()
 const wss=new WebSocketServer({server,path:'/match',maxPayload:1536,perMessageDeflate:false,
  verifyClient:({origin,req})=>{
   try{return new URL(origin).host===req.headers.host}catch{return false}
  }})
 function reject(socket,error){socket.send(JSON.stringify({error}));socket.close(1008)}
 wss.on('connection',socket=>{
  let room,actor,rate=0,last=Date.now()
  if(wss.clients.size>40)return reject(socket,'接続上限です')
  let due=last+150000
  const expire=()=>{if(!actor?.ready)socket.close(1008,'Loading timeout')}
  let deadline=setTimeout(expire,150000)
  socket.on('error',()=>socket.terminate())
  socket.on('close',code=>{
   clearTimeout(deadline)
   if(!actor)return
   if(process.env.REPORT)console.log('Left',actor.id,'code',code,'queue',socket.bufferedAmount)
   room.clients.delete(actor.id);room.input.delete(actor.id)
   if(room.clients.size===0){if(rooms.get(room.code)===room)rooms.delete(room.code)}
   else if(!room.done)room.game.setHuman(actor.id,false)
  })
  socket.on('message',(buffer,binary)=>{
   if(socket.readyState!==WebSocket.OPEN||binary)return
   const now=Date.now()
   if(now-last>=1000){last=now;rate=0}
   if(++rate>150)return socket.close(1008)
   let data
   try{data=JSON.parse(buffer.toString())}catch{return socket.close(1008)}
   if(!data||Array.isArray(data)||typeof data!=='object')return socket.close(1008)
   if(!actor){
    if(data.rule==null)data.rule=0
    if(data.mod==null)data.mod=0
    if(data.sidearm==null)data.sidearm=0
    if(![0,1,2].includes(data.sidearm))return reject(socket,'無効な副武器です')
    if(![0,1,2,3].includes(data.mod))return reject(socket,'無効なアタッチメントです')
    if(![0,1,2].includes(data.rule)||typeof data.join!=='string'||!/^\d{4}$/.test(data.join)||![0,1,2,3].includes(data.map)||![0,1,2].includes(data.weapon))return reject(socket,'部屋番号または装備が無効です')
    const code=data.join
    if(!rooms.has(code)){
     if(rooms.size>=4)return reject(socket,'部屋の数が上限です')
     const game=new Battle({rule:data.rule,map:data.map,difficulty:1,weather:1},now>>>0)
     game.units[0].human=false
     room={code,game,clients:new Map(),input:new Map(),steps:0,acc:0,done:false}
     rooms.set(code,room)
    }else room=rooms.get(code)
    if(room.game.rule!==data.rule)return reject(socket,'この部屋では別のルールを使用しています')
    if(room.game.cfg.map!==data.map)return reject(socket,'同じ番号の部屋で別の戦場が選択されています')
    const id=slots.find(i=>!room.clients.has(i))
    if(id==null)return reject(socket,'部屋は満員です')
    actor={id,socket,ack:0,seq:0,last:now,ready:false,joined:now,stage:0}
    room.clients.set(id,actor)
    room.game.setHuman(id,true,data.weapon,data.mod,data.sidearm)
    socket.send(JSON.stringify({welcome:true,id,state:snapshot(room.game)}))
    return
   }
   if(room.done)return
   if(!actor.ready&&data.stage!==undefined){
    const next=stageLimit(due,actor.joined,actor.stage,data.stage,now)
    if(next){
     actor.stage=next.step
     due=next.until
     clearTimeout(deadline)
     deadline=setTimeout(expire,due-now)
     if(process.env.REPORT)console.log('Loading',actor.id,actor.stage,now-actor.joined)
    }
    return
   }
   if(data.ready===true){
    if(!actor.ready){
     actor.stream=createStream(data.flow===1)
     if(process.env.REPORT)console.log("Ready",actor.id);actor.ready=true;room.game.spawn(room.game.units[actor.id])
     room.input.set(actor.id,wireInput({}))
     clearTimeout(deadline)
    }
    return
   }
   if(!actor.ready)return
   if(data.seen!==undefined)confirm(actor.stream,data.seen)
   if(!Number.isSafeInteger(data.seq)||actor.seq>=data.seq)return
   actor.last=now;actor.seq=data.seq
   room.input.set(actor.id,combine(room.input.get(actor.id),wireInput(data)))
  })
 })
 let stamp=performance.now()
 const timer=setInterval(()=>{
  const now=performance.now(),dt=Math.min(.12,(now-stamp)/1000)
  stamp=now
  for(const room of rooms.values()){
   if(!Array.from(room.clients.values()).some(a=>a.ready))continue
   room.acc+=dt
   const g=room.game
   while(room.acc>=1/90&&!room.done){
    room.acc-=1/90
    for(const a of room.clients.values()){
     if(!a.ready){g.units[a.id].inv=4;continue}
     if(Date.now()-a.last>420)room.input.set(a.id,wireInput({}))
    }
    g.update(1/90,{},room.input)
    for(const a of room.clients.values())if(a.ready){
     a.ack=a.seq
     room.input.set(a.id,held(room.input.get(a.id)))
    }
    if(++room.steps%3!==0&&g.winner===null)continue
    const data=snapshot(g)
    if(process.env.REPORT&&room.steps%900===0)console.log("Time",g.time,room.clients.size)
    for(const a of room.clients.values()){
     if(a.socket.readyState!==WebSocket.OPEN||(!a.ready&&g.winner===null))continue
     const stream=a.stream??=createStream(false)
     const frame=frameFor(stream,data,a.ack,a.socket.bufferedAmount,now)
     if(frame)a.socket.send(JSON.stringify(frame))
     else if(now-stream.blockedSince>90000)a.socket.close(1013,'No snapshot progress')
    }
    g.events.length=0
    if(g.winner!==null){
     room.done=true;rooms.delete(room.code)
     for(const a of room.clients.values())a.socket.close(1000)
    }
   }
  }
 },7)
 wss.on('close',()=>clearInterval(timer))
 return wss
}
