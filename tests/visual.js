// Matched, fixed-camera renders of the real game. The lab hooks are only
// injected into this test bundle. Run with "npm start" serving the game.
import {chromium} from 'playwright-core'
import {build} from 'esbuild'
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import path from 'node:path'
const {env}=process
const folder=env.QA_PATH||'../qa/visual'
mkdirSync(folder,{recursive:true})
const w=+(env.W||1152),h=+(env.H||648)
const js=await build({stdin:{contents:readFileSync('src/main.js','utf8')+`
window.prepare=async (map,quality)=>{
  Object.assign(cfg,{map,range:false,quality,weather:${Number(env.WEATHER||0)},rule:0,adaptive:0,shake:0,contrast:+(new URLSearchParams(location.search).get('contrast')||0)})
  menu.hidden=true;game.hidden=false;mode='lab'
  g=new Battle(cfg,57)
  if(view)view.dispose()
  view=new View(canvas,cfg)
  const start=performance.now()
  await view.init(g,(progress,stage)=>console.log('progress',progress,stage,performance.now()-start))
  console.log('progress','scene built',performance.now()-start)
  let r=view.renderer
  r.info.autoReset=false
  window.b=g;window.p=g.me;window.vw=view;window.r=r
  const gl=r.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
  const finish=()=>gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
  let draws
  if(window.recordDraws){
    const draw=r.renderBufferDirect.bind(r)
    r.renderBufferDirect=(cam,scene,geo,mat,obj,group)=>{
      const pass=cam===view.camera?'world':cam===view.lens?'hands':cam===view.finish?.shadows?.cam?'moving':scene===view.finish?.scene?'finish':cam.isOrthographicCamera?'shadow':'reflection'
      const kind=obj.isSkinnedMesh?'skin':obj.isInstancedMesh?'instances':obj.isSprite?'sprites':'mesh'
      const name=[pass,kind,mat.name||mat.userData?.surface||mat.map?.name||mat.type].join('/')
      const rec=draws[name]??={calls:0,tri:0,largest:0,label:''}
      const before=r.info.render.triangles,n=r.info.render.calls
      draw(cam,scene,geo,mat,obj,group)
      const tri=r.info.render.triangles-before
      rec.calls+=r.info.render.calls-n;rec.tri+=tri
      if(tri>rec.largest){rec.largest=tri;rec.label=obj.name||obj.parent?.name||geo.type}
    }
  }
  finish()
  window.drawFrame=(hudOn,dt=0)=>{
    draws=window.recordDraws?{}:undefined
    r.info.reset()
    let start=performance.now()
    view.render(g,dt)
    let cpu=performance.now()-start
    finish()
    let elapsed=performance.now()-start
    if(hudOn)hud.draw(g,view,.016,{})
    const err=gl.getError();if(gl.isContextLost()||err)throw Error('WebGL error '+err)
    return {ms:Math.round(elapsed),cpu:+cpu.toFixed(2),calls:r.info.render.calls,tri:r.info.render.triangles,...r.info.memory,draws}
  }
  return {map,quality,renderer:ext&&gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),size:[gl.drawingBufferWidth,gl.drawingBufferHeight],init:Math.round(performance.now()-start)}
}
`,resolveDir:process.cwd()+'/src'},format:'iife',bundle:true,write:false})
const browser=await chromium.launch({executablePath:env.CHROME||'/usr/bin/chromium',args:env.NATIVE?[]:['--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader']})
const reports=[],errors=[]
const scenes=[
 {capture:[1.03,4.12,.04,.346,2.12],containers:[-2,44.8,-.97,-.04],yard:[1,16,-.074,.04],pipeline:[-22,27,-1.23,.23],sheds:[-35,20,-1.3,.1],dock:[17,37,.52,.0],
  factory:[-35,2,-1.47,.194],tanks:[-32,27,-1.94,.12],doors:[-3.78,49,-2.05,-.036],rib:[-15,46,-3.01,.05],case:[-10,40,.97,-.175],
  harbor:[47.54,3,1.178,-.161],hull:[50.2,20,1.89,-.32,5],street:[0,51,.074,-.495],drain:[7.4,47,1.16,-.34],
  sun:[5.8,23,-.395,.268],sunset:[-24,30,-.56,.259],backlit:[-14.7,44.1,-.441,.242],gunsight:[-1.43,49,.27,-.062]},
 {bunker:[2,19,.24,.16],ridge:[-26,15,1.06,-.12,3.6],fir:[-26,37,-.86,.11],base:[3,49,1.13,.08],inside:[0,6,-.23,.042],
  relay:[4,7,1.325,.023],exterior:[-7,40,-1.226,.089],rocks:[-28,38,-1.012,-.028],pass:[31,35,-.29,.12],
  treeline:[40,-32,1.086,.28],powder:[-38,24,.17,.053],forest:[43,-58,1.431,.36],prints:[-27,42,0,-.58]},
 {city:[-.73,29,-.13,.17],alley:[-9,30,-1.97,.16],shop:[-7,19,-1.56,.02],indoor:[-26,17,1.69,.02],rail:[21,0,-1.58,.1],
  tickets:[-22,21,-2.318,.018],station:[-16,16,-1.71,.137],front:[-7,37,-1.68,.062],pier:[7,8,.42,.173],
  parking:[-.34,37,.755,-.169],bonnet:[1.2,28,2.652,-.182],freight:[7.15,49.3,.718,-.119]},
 {pylon:[-2,41,-.32,.26],sea:[-24,12,-.85,-.16],booth:[-22,23,-2.47,.035],coast:[-25,24,1.19,.01],channel:[13,11,.86,-.19],
  land:[-28,14,-.971,.15],light:[-45,-19,-1.176,.23,6.23],overhead:[21,44,2.149,-.285,22],pierwater:[-26,12,-.34,-.73],
  parking:[5.16,43.47,1.024,-.137],bonnet:[11.29,35.37,-2.699,-.13],freight:[13.47,58.71,.599,-.059],
  motor:[13.9,50,2.57,-.024],broadside:[4.91,39.4,1.671,-.159]}
]
try{
 const page=await browser.newPage({viewport:{width:w,height:h}})
 if(env.DRAWS)await page.addInitScript(()=>window.recordDraws=true)
 page.setDefaultNavigationTimeout(90000)
 if(env.PROFILE)page.on('console',m=>{if(m.text().startsWith('progress'))console.log(m.text())})
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.stack)})
 page.on('console',m=>{if(m.type()==='warning'&&m.text().includes('INVALID')) console.warn(m.text().slice(0,280)); if(m.type()==='error'){errors.push(m.text());console.error(m.text().slice(0,2500))}})
 await page.route('**/app.js',route=>route.fulfill({body:js.outputFiles[0].text,contentType:'text/javascript'}))
 await page.goto((env.URL||'http://localhost:3000/')+'?contrast='+(env.CONTRAST||0))
 await page.evaluate(()=>document.fonts.ready)
 for(let quality of (env.Q||'2').split(',').map(Number))for(let map of (env.MAP||'0,1,2,3').split(',').map(Number)){
  if(reports.length&&!env.REUSE)await page.reload()
  const report=await page.evaluate(([m,q])=>prepare(m,q),[map,quality]);console.log(report)
  report.frames={};reports.push(report)
  const filter=new RegExp(env.ONLY||'.')
  const snap=async (name,position,mode='')=>{
   if(!filter.test(name))return
   const data=await page.evaluate(({position,mode,repeat,hudOn,time})=>{
    const [x,z,yaw,pitch,y=0]=position
    b.time=time
    Object.assign(p,{x,z,yaw,pitch,y,inv:180})
    if(mode!=='live')for(const u of b.units.slice(1))Object.assign(u,{hp:0,respawn:0,rescuable:false})
    vw.hands.visible=hudOn
    if(!hudOn)document.querySelector('#hud').hidden=true
    if(mode==='prints'){
     const layer=vw.footprints
     layer.reset()
     for(let i=0;i<200;i++){
      Object.assign(p,{z:z-8+i*.04,x:x+Math.cos(i*.042)*.22,yaw:Math.PI+.15*Math.sin(i*.042),vy:0,speed:4})
      b.time=time-2+i*.01
      layer.step(b,vw.troops)
     }
     Object.assign(p,{x,z,yaw,speed:0})
     b.time=time
    }else if(mode==='wreck'){
     for(const o of b.objects)if(Math.hypot(o.x-p.x,o.z-p.z)<10&&Number.isFinite(o.hp)){
      o.hp=0;o.brokenAt=b.time-120;if(vw.static[o.id])vw.static[o.id].visible=false
     }
    }else if(mode==='rescue'||mode==='fall'||mode==='release'){
     for(let r of vw.troops)r.time=-1
     const a=b.units[1],bystander=b.units[2]
     Object.assign(a,{x:.18,y:0,z:47.75,yaw:1.5,pitch:0,hp:0,aim:0,speed:0,respawn:3.8,rescuable:true,inv:0,gun:1,primary:1,reload:0,downAt:b.time-(mode==='fall'?.257:1.256)})
     if(mode==='rescue')Object.assign(bystander,{x:.3,y:0,z:46.7,yaw:2.98,pitch:-.15,hp:97,aim:0,speed:0,inv:0,gun:1,primary:1,reload:0,eye:1.02,reviving:a.id,aid:.51})
    }else if(mode==='live'){
     for(let i=0;i<90;i++)b.update(1/90,{z:1})
    }else if(mode){
     for(let r of vw.troops)r.time=-1
     const detail=mode==='detail',side=mode==='side'
     if(!vw.platoon&&!location.search.includes('baseline'))throw Error('Missing skinned infantry')
     const units=[b.units[1],b.units[12],b.units[13]]
     for(const [i,u] of units.entries()){
      const zz=detail?1.18:side?2.5:2.87
      const xx=detail?[-.34,.34,2]:[-1.22,0,1.29]
      Object.assign(u,{vy:0,slide:0,vault:0,recoil:0,x:p.x+xx[i],y:0,z:p.z-zz,yaw:(side?[1.52,-1.48,.23]:[.57,-2.76,2.45])[i],gun:i,primary:i,
       eye:mode==='crouch'?1.02:1.62,aim:i===1?.45:0,speed:mode==='run'?3.8:0,hp:detail&&i===2?0:100,reload:mode==='load'?[.96,.55,1.47][i]:0,inv:999})
     }
    }
    let stats=[]
    for(let i=0;i<repeat;i++)stats.push(window.drawFrame(hudOn))
    return stats
   },{position,mode,hudOn:!!env.HUD,repeat:+(env.REPEAT||1),time:+(env.TIME||4.2)})
   assert.deepEqual(errors,[])
   report.frames[name]=data
   console.log(name,data.at(-1))
   if(!env.NOSNAP)await page.screenshot({path:path.join(folder,'q'+quality+'m'+map+'-'+name+'.jpg'),quality:96,timeout:150000})
  }
  await snap('spawn',[1,51,0,0],'live')
  await snap('silhouette',[1,49,0,-.32],'squad')
  await snap('passage',[12,32,0,-.19],'squad')
  if(map===0||env.SQUAD){
   for(let key of ['fall','release','rescue'])await snap(key,[.08,49.49,.02,-.601],key)
   for(let key of ['squad','detail','side','load','crouch','run'])await snap(key,[1,49,0,key==='detail'?-.092:key==='crouch'?-.334:-.23],key)
  }
  for(const [key,pos] of Object.entries(scenes[map]))await snap(key,pos,key==='prints'?key:'')
  await snap('wreck',[[-2,47,0,-.4],[6,14,.17,-.32],[-11,23,-1.48,-.36],[-2.4,44,0,-.41]][map],'wreck')
  writeFileSync(path.join(folder,'metrics.json'),JSON.stringify(reports,null,2))
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
