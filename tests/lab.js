import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
// Inject a deterministic simulation clock only in test builds, no access in shipped game.
const js=await build({stdin:{contents:readFileSync('src/main.js','utf8')+`
window.lab={
 async init(quality,seed,map,range,rule){
  cfg.range=range;cfg.rule=rule
  cfg.map=map;
  cfg.quality=quality
  menu.hidden=true;game.hidden=false;mode='lab'
  g=new Battle(cfg,seed);view=new View(canvas,cfg)
  await view.init(g)
 },
 get g(){return g},get view(){return view},
 draw(n=0,k={},effects=0){
  for(let i=0;i<n;i++){
   g.update(1/90,k)
   for(const e of g.events){
    if(i>=n-effects)view.effect(e,g.me)
    hud.event(e,g)
   }
   g.events.length=0
  }
  controls.mobile?.draw(g,hud)
  view.render(g,Math.min(n/90,.016),k)
  hud.draw(g,view,.016,k)
 }
}
`,resolveDir:process.cwd()+'/src'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
try{
 const page=await browser.newPage({viewport:{width:+process.env.W||1280,height:+process.env.H||720},hasTouch:!!process.env.TOUCH,isMobile:!!process.env.TOUCH})
 const errors=[]
 page.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,220));errors.push(m.text().slice(0,200))}})
 await page.route('**/app.js',route=>route.fulfill({body:js.outputFiles[0].text,contentType:'text/javascript'}))
 await page.goto('http://localhost:3000/')
 await page.evaluate(()=>document.fonts.ready)
 console.time('init')
 await page.evaluate(async args=>{await lab.init(...args);window.b=lab.g;window.p=b.me;window.r=lab.view.renderer;r.info.autoReset=false;r.info.reset()},[+(process.env.Q??1),57,+(process.env.MAP??0),!!process.env.RANGE,+(process.env.RULE??0)])
 console.timeEnd('init')
 async function snap(n){await page.screenshot({path:'../qa/'+(process.env.PREFIX||'')+n+'.jpg',quality:95,timeout:150000})}
 if(process.env.DRIVE){
  await page.evaluate(()=>{b.interact();lab.draw(90,{z:1})})
  assert(await page.evaluate(()=>p.car))
  await snap('drive')
  await page.evaluate(()=>{lab.draw(46,{z:1,aim:true})})
  await snap('gunner')
  await page.evaluate(()=>{lab.draw(1,{aim:true,fire:true},1)})
  await snap('fire1')
  await page.evaluate(()=>{lab.draw(39,{aim:true});lab.draw(1,{aim:true,fire:true},1)})
  await snap('fire2')
  await page.evaluate(()=>{lab.draw(1,{reload:true});p.yaw+=.77;lab.draw(95,{})})
  await snap('reload')
  console.log(await page.evaluate(()=>({hp:b.car.hp,mag:p.mag,draws:r.info.render.calls})))
 }else if(process.env.PROFILE){
  console.log(await page.evaluate(async count=>{
   let c=r.getContext(),pix=new Uint8Array(4)
   const flush=()=>c.readPixels(0,0,1,1,c.RGBA,c.UNSIGNED_BYTE,pix)
   flush()
   let data=[]
   for(let i=0;i<count;i++){
    if(i===3)lab.view.scene.visible=false
    if(i===4){lab.view.scene.visible=true;lab.view.hands.visible=false;lab.view.clouds.forEach(c=>c.s.visible=false)}
    if(i===5)lab.view.scene.traverse(c=>{if(c.isMesh&&c.geometry.attributes.position.count>35000)c.visible=false})
    if(i===6)lab.view.troops.forEach(o=>o.m.clear())
    r.info.reset()
    let start=performance.now();lab.draw(2);const cpu=performance.now()-start;flush()
    data.push({cpu:Math.round(cpu),total:Math.round(performance.now()-start),...r.info.render})
   }
   return data
  },Number(process.env.PROFILE)))
  await snap('bench')
 }else if(process.env.MARCH){
  await page.evaluate(()=>{
   Object.assign(p,{x:1.1,z:49,yaw:.037,pitch:-.16,inv:999})
   for(let u of b.units.slice(1)){u.hp=0;u.respawn=300}
   Object.assign(b.units[1],{x:-.29,z:45.84,yaw:.071,hp:100,inv:999})
   Object.assign(b.units[2],{x:1.65,z:45.62,yaw:.88,hp:100,inv:999})
   Object.assign(b.units[12],{x:3.37,z:45.58,yaw:-2.88,hp:100,inv:999})
   b.time=1;lab.draw()
  })
  await snap('stance')
  for(let i=0;i<3;i++){
   await page.evaluate(i=>{
    const group=[b.units[1],b.units[2],b.units[12]]
    for(let [idx,u] of group.entries()){
     u.speed=idx?2.48:3.54;u.x+=idx===1?.22:.044;u.z+=idx===0?-.29:idx===2?.2:.03
     u.reload=idx===1?1.13:0;u.recoil=idx===2?.68:0
     u.eye=i===2?1.02:1.62
    }
    b.time+=.08;lab.draw()
   },i)
   await snap('stride'+i)
  }
  for(const [width,height] of [[660,388],[960,540],[389,700],[870,490]]){
   await page.setViewportSize({width,height})
   const stats=await page.evaluate(()=>{
    lab.view.resize();hudSafe()
    function hudSafe(){lab.view.render(b,1/60)}
    return [r.domElement.width,r.domElement.height,lab.view.finish?.field.width,r.getContext().getError()]
   })
   console.log('size',...stats)
   if(+process.env.Q===2)assert.equal(stats[0],stats[2])
   assert.equal(stats[3],0)
  }
  await page.evaluate(()=>lab.draw());await snap('resized')
 }else if(process.env.GRADE){
  await page.evaluate(()=>{p.inv=300;p.x=1;p.z=17;p.yaw=.03;lab.draw(1350,{},8)});await snap('action')
  await page.evaluate(()=>{window.finished=lab.view.finish;lab.view.finish=null;lab.draw()});await snap('raw')
  await page.evaluate(()=>{lab.view.finish=window.finished;p.pitch=.32;p.x=1.5;p.z=49.6;p.yaw=.11;lab.draw()});await snap('sky')
  await page.evaluate(()=>{p.pitch=-.043;p.yaw=-.12;p.x=1.2;p.z=34.31;p.aim=.68;lab.draw()});await snap('optic')
  console.log(await page.evaluate(()=>({time:b.time,draw:r.info.render})))
 }else if(process.env.HELI){
  await page.evaluate(()=>{p.inv=50;b.time=13;b.support=100;lab.draw(1,{heli:true});if(!p.drone?.heavy)throw Error('No TERN available');lab.draw(257,{z:1,x:-.24},4)});await snap('sortie')
  await page.evaluate(()=>{p.drone.x=4;p.drone.z=24;p.drone.y=b.coast?41:24;p.drone.pitch=-.86;lab.draw(16,{fire:true,aim:true},16)});await snap('gunrun')
  await page.evaluate(()=>{p.drone.pitch=-.59;lab.draw(117,{fire:true},5)});await snap('heat')
  await page.evaluate(()=>{let u=b.units[12];u.drone=p.drone;p.drone=null;u.drone.y=9.72;u.drone.z=37;u.drone.yaw=2.59;p.x=.3;p.z=53;p.yaw=.21;p.pitch=.413;lab.view.updateEffects(2);lab.draw(0)});await snap('pass')
  console.log(await page.evaluate(()=>({time:b.time,draw:r.info.render})))
 }else if(process.env.FABRIC){
  await page.evaluate(()=>{p.x=1.2;p.z=49;p.yaw=.15;p.pitch=-.19;p.inv=999;for(let u of b.units.slice(1)){u.hp=0;u.respawn=300}
   Object.assign(b.units[1],{x:1,z:46.2,yaw:.89,hp:100,inv:999})
   Object.assign(b.units[12],{x:2.54,z:46.14,yaw:-2.63,hp:100,inv:999})
   b.time=.3;lab.draw()});await snap('squad')
  await page.evaluate(()=>{p.pitch=0;p.yaw=0;p.aim=1;lab.draw()});await snap('optics')
  await page.evaluate(()=>{p.yaw=1.66;p.aim=0;p.z=48.7;p.x=-.19;p.pitch=-.16;lab.draw(0)});await snap('wheel')
  await page.evaluate(()=>{b.damage(p,200,b.units[12]);p.inv=0;b.damage(p,200,b.units[12]);lab.draw(2,{kit:2})});await snap('respawn')
  console.log(await page.evaluate(()=>({time:b.time,kit:p.loadout,hp:p.hp,draw:r.info.render})))
 }else if(process.env.SIDE){
  await page.evaluate(()=>{p.inv=36;p.x=1;p.z=47;p.pitch=-.1;p.yaw=.09;b.time=4;p.alternate=5;lab.draw(1,{swap:2});lab.draw(51,{})})
  await snap('pump')
  await page.evaluate(()=>lab.draw(24,{fire:true,pressed:true},24));await snap('rack')
  await page.evaluate(()=>lab.draw(80,{aim:true}));await snap('iron')
  await page.evaluate(()=>{p.alternate=6;lab.draw(1,{swap:2});lab.draw(56,{});p.yaw=-.484;p.pitch=.016});await snap('rocket')
  await page.evaluate(()=>lab.draw(24,{aim:true}));await snap('tube')
  await page.evaluate(()=>{lab.draw(11,{pressed:true},11)});await snap('flight')
  await page.evaluate(()=>{lab.draw(27,{},24)});await snap('impact')
  await page.evaluate(()=>{lab.draw(113,{},1)});await snap('reload')
  console.log(await page.evaluate(()=>({mag:p.mag,gun:p.gun,rockets:b.rockets.length,error:r.getContext().getError()})))
 }else if(process.env.FLARE){
  await page.evaluate(()=>{p.inv=99;p.x=2;p.z=17;p.yaw=0;p.pitch=-.097;b.time=4;b.units.slice(1).forEach(u=>{u.hp=0;u.respawn=0});lab.draw(1)})
  await snap('street')
  await page.evaluate(()=>{lab.draw(2,{fire:true},2)})
  await snap('shot')
  await page.evaluate(()=>{b.explode({x:1.4,y:.1,z:11},4,90,p);lab.draw(1,{},1)})
  await snap('charge')
  await page.evaluate(()=>{const s=lab.view;s.updateEffects(.18);s.transients.draw(b,.18);s.fx.tick(p,.18);lab.draw(9)})
  await snap('dust')
  console.log(await page.evaluate(()=>({lights:lab.view.transients.lamps.map(l=>l.intensity),error:r.getContext().getError()})))
 }else if(process.env.BREACH){
  await page.evaluate(()=>{window.o=b.coast?b.objects.find(o=>o.kind==='barrier'&&o.z===41):b.night?b.objects.find(o=>o.kind==='panel'):b.snow?b.objects.find(o=>o.kind==='panel'&&o.z===10&&o.x>0):b.objects.find(o=>o.kind==='tank'&&o.z===21);p.inv=15
    p.x=b.night?o.x-5.5:b.coast?o.x:b.snow?o.x:o.x+16;p.z=b.night?o.z:b.snow?o.z+6:b.coast?o.z+8:o.z+10
    p.yaw=Math.atan2(o.x-p.x,p.z-o.z);p.pitch=b.snow||b.night?0:b.coast?-.14:.24
    b.units.slice(1).forEach(u=>{u.hp=0;u.respawn=300});lab.draw(1,{})});await snap('before')
  await page.evaluate(()=>{b.explode({x:o.x,y:1,z:o.z},5,300,p);lab.draw(3,{},6)});await snap('crack')
  await page.evaluate(()=>{b.time+=1.2;lab.view.updateEffects(1.2);lab.view.transients.draw(b,1.2);lab.view.fx.tick(p,1.2);lab.draw(7)});await snap('aftermath')
  console.log(await page.evaluate(()=>({id:o.id,hp:o.hp,kind:o.kind,draw:r.info.render})))
 }else if(process.env.MIST){
  await page.evaluate(()=>{p.inv=36;p.z=16.4;p.x=-.35;p.yaw=0;b.smokes.push({x:0,y:0,z:4,start:-1});b.grenades.push({x:2.7,y:.13,z:14,t:1.32,vx:.1,vy:.5,vz:-1,by:12});lab.draw(5,{})});await snap('danger')
  await page.evaluate(()=>{p.z=4.2;lab.draw(7,{})});await snap('fog')
  await page.evaluate(()=>{p.z=10;lab.draw(110,{},5)});await snap('blast')
  await page.evaluate(()=>{p.inv=0;b.damage(p,150,b.units[12]);lab.draw(5,{kit:1})});await snap('death')
  console.log(await page.evaluate(()=>({time:b.time,kit:p.loadout,hp:p.hp,draw:r.info.render})))
 }else if(process.env.CORE){
  await page.evaluate(()=>{lab.draw(235,{z:1,sprint:true},18)});await snap('out')
  await page.evaluate(()=>{p.inv=99;lab.draw(570,{},10)});await snap('fight')
  await page.evaluate(()=>{p.x=0;p.z=1;p.yaw=.51;for(const u of b.units.slice(1)){u.hp=0;u.respawn=30};b.core.player=-1;b.core.x=b.core.z=0;b.core.ready=0;lab.draw(8,{})});await snap('carry')
  await page.evaluate(()=>{p.x=b.flags[2].x;p.z=b.flags[2].z+4;p.yaw=0;lab.draw(69,{},3)});await snap('upload')
  await page.evaluate(()=>{lab.draw(66,{},3)});await snap('score')
  console.log(await page.evaluate(()=>({time:b.time,tickets:b.tickets,carry:p.captures,score:p.score})))
 }else if(process.env.DRONE){
  await page.evaluate(()=>{lab.draw(1,{drone:true});if(!p.drone)throw Error('Takeoff failed');lab.draw(86,{lift:true,z:1})});await snap('launch')
  await page.evaluate(()=>{p.inv=300;for(let i=0;i<475;i++)b.update(1/90,{z:1,crouch:i<140,lift:i>=290});if(p.drone){p.drone.pitch=-.79;p.drone.yaw=-.64}lab.draw(16,{x:-.4},8)});await snap('track')
  await page.evaluate(()=>{lab.draw(5,{fire:true},5)});await snap('pulse')
  await page.evaluate(()=>{lab.draw(1,{drone:true});p.inv=30;const n=b.units[12];n.hp=100;n.x=p.x+3;n.y=0;n.z=p.z-12;n.drone={by:12,x:p.x+2,y:4.6,z:p.z-8,vx:0,vy:0,vz:0,hp:60};p.pitch=.316;lab.draw()});await snap('enemy')
  console.log(await page.evaluate(()=>({time:b.time,tags:p.tags,next:p.nextDrone,hp:p.hp,draw:r.info.render})))
 }else if(process.env.RANGE){
  await page.evaluate(()=>{lab.draw();r.info.reset()});await snap('ready')
  await page.evaluate(()=>lab.draw(1,{pressed:true,fire:true},3));await snap('hit')
  await page.evaluate(()=>{lab.draw(275);console.log(p.kills)});await snap('targets')
  await page.evaluate(()=>{lab.draw(5,{slot:2});lab.draw(90,{aim:true})});await snap('ads')
  console.log(await page.evaluate(()=>({time:b.time,kills:p.kills,guns:p.ammo,draw:r.info.render})))
 }else{
  await page.evaluate(()=>lab.draw(90,{z:1}));await snap('spawn'); if(process.env.TOUCH){await page.evaluate(()=>{p.inv=300;p.x=1;p.z=17;p.yaw=.03;lab.draw(1350,{},8)});await snap('battle');assert.deepEqual(errors,[]);await browser.close();process.exit(0)}
  await page.evaluate(()=>{p.inv=300;p.x=1;p.z=17;p.yaw=.03;lab.draw(1350,{},8)});await snap('battle')
  if(+process.env.MAP===3){
   await page.evaluate(()=>{p.x=-2;p.z=41;p.y=0;p.yaw=-.12;p.pitch=.44;lab.draw()});await snap('pylon')
   await page.evaluate(()=>{p.x=-23;p.z=12;p.y=0;p.yaw=-.65;p.pitch=-.28;lab.draw()});await snap('sea')
   await page.evaluate(()=>{p.x=-27;p.z=26;p.y=0;p.yaw=1.17;p.pitch=.14;lab.draw()});await snap('west')
   await page.evaluate(()=>{p.x=15.6;p.z=-31;p.y=0;p.yaw=2.72;p.pitch=.01;lab.draw()});await snap('east')
   if(process.env.QUICK){assert.deepEqual(errors,[]);await browser.close();process.exit(0)}
  }else if(+process.env.MAP===2){
   await page.evaluate(()=>{p.x=-1.2;p.z=29;p.y=0;p.yaw=-.08;p.pitch=.22;b.time=7.1;lab.draw()});await snap('cross')
   await page.evaluate(()=>{p.x=-7;p.z=18;p.y=0;p.yaw=-1.65;p.pitch=0;lab.draw()});await snap('shop')
   await page.evaluate(()=>{p.x=-26;p.z=17;p.y=0;p.yaw=1.8;p.pitch=0;lab.draw()});await snap('inside')
   await page.evaluate(()=>{p.x=20;p.z=0;p.y=0;p.yaw=-1.65;p.pitch=.12;lab.draw()});await snap('bridge')
  }else if(+process.env.MAP===1){
   await page.evaluate(()=>{p.x=-26;p.z=15;p.y=3.6;p.yaw=1.18;p.pitch=-.08;lab.draw()});await snap('deck')
   await page.evaluate(()=>{p.x=0;p.z=6;p.y=0;p.yaw=-.18;p.pitch=0;lab.draw()});await snap('inside')
   await page.evaluate(()=>{p.x=20;p.z=30;p.y=0;p.yaw=1.12;p.pitch=.37;lab.draw()});await snap('dish')
  }
  await page.evaluate(()=>{p.x=12;p.z=6;p.yaw=1.93;lab.draw()});await snap('crane')
  await page.evaluate(()=>{p.x=-18;p.z=27;p.yaw=-1.16;lab.draw()});await snap('tank')
  await page.evaluate(()=>{p.x=4;p.z=52;p.yaw=1;lab.draw()});await snap('armor')
  await page.evaluate(()=>{b.interact();lab.draw(45,{z:1})});await snap('driving')
  await page.evaluate(()=>{b.interact();p.gun=2;p.mag=12;p.aim=1;lab.draw()});await snap('scope')
  await page.evaluate(()=>{p.gun=3;p.mag=15;p.aim=0;lab.draw()});await snap('pistol');await page.evaluate(()=>{b.rain=1;p.gun=0;p.mag=30;lab.draw()});await snap('rain')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
