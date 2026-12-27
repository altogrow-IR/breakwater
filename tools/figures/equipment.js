// Third-person equipment. No invisible first-person forearms or scope glass
// carried around with the squad. All dimensions are in the weapon's frame.
const frame=0x43494a,rail=0x282e30,iron=0x5f6767,cap=0x1b2023,black=0x101417
const clip=0x858984,web=0x696d59,flap=0x908f78
export function firearm(b,key){
 b.set('Weapon','hardware')
 const marksman=key===2,pistol=key===3,scatter=key===5,launcher=key===6,smg=key===1
 const barrel=(color,y,z1,z2,r,n)=>b.tube(color,[0,y,z1],[0,y,z2],r,r,n)
 if(b.high){
  for(let s of [-1,1]){
   if(pistol)b.mark(8,s*.0234,.009,-.335,.068,.019,s*Math.PI/2)
   else if(launcher){
    b.box(rail,s*.086,.031,-.289,.007,.048,.135)
    b.mark(13,s*.09,.031,-.289,.124,.041,s*Math.PI/2)
   }else{
    b.box(rail,s*.033,-.004,-.266,.006,.016,.063)
    b.mark(scatter?12:9+key,s*.0364,-.004,-.266,.058,.014,s*Math.PI/2)
   }
  }
 }
 if(pistol){
  b.pad(rail,0,-.043,-.262,.045,.115,.059,.009,-.21)
  b.pad(frame,0,.01,-.313,.046,.057,.212,.007)
  b.box(cap,0,.044,-.221,.044,.011,.014)
  b.box(cap,0,.043,-.404,.006,.014,.009)
  barrel(black,.012,-.418,-.425,.016)
  b.box(rail,0,-.042,-.302,.019,.012,.077)
  b.box(rail,0,-.024,-.337,.018,.04,.009)
  if(b.high)for(let i=0;i<6;i++)b.box(cap,0,.016,-.23-.006*i,.049,.032,.003,-.14)
  return
 }
 b.pad(rail,0,-.075,-.259,.042,.118,.062,.008,-.23)
 b.pad(cap,0,-.052,-.307,.027,.012,.087,.005)
 b.box(iron,0,-.033,-.344,.019,.045,.013,.11)
 if(launcher){
  barrel(0x525e4d,.033,.235,-.834,.086,18)
  for(let z of [.195,-.176,-.38,-.72,-.83])barrel(cap,.033,z,z-.033,.094,14)
  barrel(black,.033,-.86,-.87,.08,16)
  barrel(rail,.033,.25,.21,.116,12)
  b.pad(cap,0,-.087,-.551,.054,.143,.051,.01)
  b.box(rail,0,.125,-.351,.053,.044,.13)
  barrel(rail,.163,-.201,-.456,.048,16)
  b.set('Weapon','visor');barrel(0x385665,.163,-.449,-.46,.037)
  return
 }
 const top=marksman?0x70705c:smg?0x444946:frame
 const end=smg?-.562:marksman?-.739:scatter?-.614:-.66
 const muzzle=smg?-.685:marksman?-1.022:scatter?-.912:-.867
 b.pad(rail,0,-.015,-.035,.061,.118,.111,.011)
 b.pad(black,0,-.021,.026,.062,.129,.018,.005)
 barrel(rail,0,-.027,-.205,.021)
 b.pad(frame,0,-.037,-.078,.052,.046,.095,.007,-.27)
 b.pad(rail,0,-.011,-.299,.065,.089,.244,.014)
 b.pad(top,0,.016,-.312,.069,.063,.263,.01)
 b.pad(rail,0,-.029,-.388,.065,.063,.089,.009)
 b.pad(top,0,.001,(end-.435)*.5,.063,.066,-end-.435,.012)
 barrel(iron,0,end,muzzle,.018,12)
 barrel(cap,0,muzzle+.092,muzzle,.023,12)
 barrel(black,0,muzzle,muzzle-.006,.014,12)
 if(scatter){
  barrel(rail,-.036,-.404,-.84,.019)
  b.pad(rail,0,-.036,-.535,.077,.063,.184,.015)
 }
 if(b.mid){
  b.pad(cap,0,.048,-.344,.043,.012,.35,.002)
  for(let i=0;i<17;i++)b.box(iron,0,.057,-.199-i*.018,.048,.007,.011)
  for(let s of [-1,1]){
   for(let k=0;k<(-end-.454)/.035;k++)b.box(cap,s*.031,.006,-.46-k*.035,.005,.014,.024)
   b.box(cap,s*.034,.014,-.313,.004,.029,.083)
   b.box(iron,s*.036,.016,-.299,.005,.016,.056)
   for(let z of [-.214,-.292,-.37,-.407])b.tube(black,[s*.031,-.016,z],[s*.038,-.016,z],.006)
   b.box(rail,s*.031,-.027,-.253,.012,.009,.035,.37)
  }
  b.tube(iron,[-.04,.031,-.245],[.044,.031,-.245],.008)
  if(b.high){
   for(let i=0;i<4;i++)barrel(frame,0,muzzle+.022*i+.007,muzzle+.022*i,.024,10)
   for(let i=0;i<5;i++)b.box(frame,0,-.007,-.012-i*.012,.066,.047,.005)
   for(let i=0;i<3;i++)b.box(clip,.036,.032,-.366-i*.011,.002,.012,.005)
  }
 }
 b.pad(cap,0,.069,-.312,.072,.021,.098,.004)
 if(marksman){
  barrel(rail,.113,-.198,-.45,.031,14)
  barrel(cap,.113,-.41,-.49,.043,14)
  for(let z of [-.248,-.361]){
   b.box(rail,0,.083,z,.055,.027,.027)
   barrel(frame,.113,z,z-.014,.038,14)
  }
  b.tube(iron,[0,.14,-.318],[0,.169,-.318],.014)
  b.set('Weapon','visor');barrel(0x387793,.113,-.482,-.495,.037,12)
 }else{
  b.pad(rail,0,.103,-.312,.061,.063,.077,.01)
  b.tube(iron,[.022,.095,-.31],[.04,.095,-.31],.011)
  b.set('Weapon','visor')
  b.pad(0x703821,0,.105,-.314,.049,.041,.081,.007)
 }
}

export function magazine(b,gun,large=false){
 b.set('Magazine','hardware')
 const length=(gun===1?.18:gun===2?.094:.152)*(large?1.28:1)
 const w=gun===1?.038:.074
 b.pad(rail,0,-length*.47,.024,.036,length,w,.006,.096)
 b.pad(cap,0,-length,.016,.044,.016,w+.006,.005,.096)
 if(b.mid)for(let z of [-.23,0,.23])b.box(iron,0,-length*.54,.019+w*z,.038,.69*length,.005,.096)
 if(large)b.box(0xbe8349,0,-length*.81,.016,.041,.012,w+.004,.096)
}
export function mount(b,gun,mod){
 b.set('Weapon','hardware')
 if(mod===1){
  const z=gun===1?-.499:-.535
  b.pad(cap,0,-.043,z,.066,.027,.092,.006)
  b.pad(frame,0,-.101,z+.008,.042,.12,.057,.013,.152)
  for(let i=0;i<5;i++)b.box(rail,0,-.074-i*.015,z+.004+i*.002,.046,.005,.061,.152)
 }else{
  const z=[-.867,-.685,-1.022][gun]
  b.tube(rail,[0,0,z+.059],[0,0,z-.146],.033,.034,16)
  b.tube(iron,[0,0,z+.039],[0,0,z+.008],.035,.035,16)
  b.tube(black,[0,0,z-.145],[0,0,z-.148],.022,.022,16)
  if(b.high)for(let i=0;i<6;i++)b.tube(cap,[0,0,z-i*.012],[0,0,z-i*.012-.004],.034,.034,16)
 }
}

export function specialty(b,role){
 b.set('Chest','cordura')
 if(role===0){
  b.pad(web,0,-.076,.318,.18,.135,.064,.018)
  b.mark(15,0,-.121,.351,.11,.021)
  for(let s of [-1,1]){
   b.pad(flap,.044*s,-.048,.36,.084,.043,.027,.007)
   b.box(rail,.044*s,-.079,.366,.023,.048,.021)
   b.box(iron,.044*s,-.075,.379,.016,.016,.007)
  }
  b.tube(web,[.157,-.124,.196],[.157,.049,.196],.044)
  b.tube(rail,[.157,.049,.196],[.157,.068,.196],.041)
 }else if(role===1){
  // A six-spoke rescue star identifies the medic at distance.
  b.pad(0x353f39,0,-.069,.337,.207,.158,.087,.02)
  b.pad(web,0,-.072,.35,.197,.144,.076,.018)
  b.set('Chest','patch')
  b.box(0xe8e4d8,0,-.071,.39,.094,.094,.006)
  for(let i=-1;i<=1;i++)b.box(0x116178,0,-.071,.397,.021,.079,.007,0,0,i*Math.PI/3)
  for(let i of [-1,1])b.box(0xe3a446,i*.077,-.067,.388,.011,.117,.014)
 }else{
  b.tube(rail,[.147,-.216,.233],[.153,.163,.285],.036,.036,12)
  b.tube(web,[.149,-.168,.24],[.152,.127,.281],.039,.039,12)
  for(let i=0;i<3;i++)b.tube(flap,[.148,-.142+i*.102,.246+i*.013],[.149,-.112+i*.102,.252+i*.013],.042)
  b.pad(web,-.065,-.081,.324,.081,.188,.072,.017)
  b.tube(cap,[-.065,.018,.324],[-.078,.371,.379],.004,.003)
  b.pad(rail,-.066,.035,.322,.051,.064,.051,.008)
 }
}
