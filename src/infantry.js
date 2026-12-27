import {T,Batch} from './mesh.js'
const boot=0x242526,gun=0x292f30,band=0x1b1d1c,latch=0x697272
// Cross sections measured from the joint along the bone, with a centre offset at each ring.
function form(b,color,sections,n=10){
 const pts=[],uv=[],indices=[]
 for(let j=0;j<sections.length;j++){
  const [height,w,d,x=0,z=0]=sections[j]
  for(let k=0;k<n;k++){
   let a=k*Math.PI*2/n
   pts.push(x+w*Math.sin(a),height,z+d*Math.cos(a));uv.push(k/n,j/(sections.length-1))
   if(j){
    let p=(j-1)*n+k,q=(j-1)*n+(k+1)%n
    indices.push(p,q,p+n,p+n,q,q+n)
   }
  }
 }
 let i=(sections.length-1)*n
 for(let j=1;j<n-1;j++)indices.push(0,j+1,j,i,i+j,i+j+1)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeVertexNormals()
 b.add(geo,color,0,0,0,1,1,1)
}

export function operator(team){
 const root=new T.Group,b=new Batch,uniform=team?0x79634c:0x586252,vest=team?0x544637:0x424943,nylon=team?0x96754c:0x717459,arm=team?0xe04b22:0x31a9d0
 form(b,uniform,[[.84,.16,.109],[.92,.216,.148],[1.03,.183,.134],[1.22,.193,.148],[1.39,.244,.16],[1.47,.216,.142],[1.522,.104,.111]])
 form(b,vest,[[1,.194,.142],[1.05,.22,.165],[1.26,.242,.196],[1.4,.224,.176],[1.48,.145,.12]])
 b.cyl(boot,0,1.51,0,.106,.168,10)
 b.cyl(band,0,.974,0,.205,.072,12)
 b.box(0x887557,0,.974,-.191,.104,.054,.023)
 for(let s of [-1,1]){
  b.rod(nylon,[s*.139,1.406,-.154],[s*.147,1.491,-.063],.044)
  b.rod(vest,[s*.147,1.49,-.076],[s*.153,1.45,.158],.047)
  b.box(band,s*.145,1.429,-.149,.078,.04,.035)
  b.box(vest,s*.19,.975,.061,.112,.161,.153)
  b.box(nylon,s*.19,1.014,.066,.116,.054,.16)
  b.box(band,s*.237,.961,.039,.032,.067,.035)

 }
 // Radio, hydration carrier and layered MOLLE webbing.
 b.box(vest,0,1.243,.191,.352,.402,.116)
 b.ball(vest,0,1.268,.228,.397,.428,.217)
 b.box(vest,0,1.21,.291,.307,.245,.087)
 for(let j=0;j<5;j++){
  b.box(nylon,0,1.108+j*.039,.338,.275,.016,.012)
  for(let i of [-1,0,1])b.box(vest,.087*i,1.108+j*.039,.344,.013,.028,.009)
 }
 for(let s of [-1,1]){
  b.box(nylon,s*.134,1.219,.345,.026,.276,.021)
  b.box(band,s*.134,1.124,.356,.036,.042,.021)
  b.cyl(vest,s*.199,1.17,.18,.053,.213,8)
  b.cyl(boot,s*.199,1.281,.18,.049,.038,8)
 }
 for(let s of [-1,1]){
  b.rod(band,[s*.20,1.44,.061],[s*.221,1.117,.137],.016)
  b.box(boot,.092*s,1.323,.331,.049,.027,.026)
  for(let k=0;k<3;k++)b.box(nylon,.177*s,1.16+.063*k,.201,.049,.017,.144)
 }
 // Harness stitching, light tabs and loop on the top of the pack.
 b.rod(band,[-.092,1.437,.179],[.092,1.437,.179],.014)
 b.box(boot,0,1.363,.322,.186,.059,.023);b.box(arm,0,1.36,.336,.116,.021,.009)
 b.box(band,-.186,1.344,.149,.084,.179,.092)
 b.cyl(boot,-.186,1.608,.14,.007,.386,5)
 for(let i=-1;i<=1;i++){
  b.box(vest,i*.108,1.152,-.187,.105,.18,.119)
  b.box(nylon,i*.108,1.211,-.193,.107,.069,.132)
  b.box(band,i*.108,1.169,-.255,.033,.053,.013)
 }
 const chest=b.finish(root,false)
 // Helmet, ear protection, balaclava and smoked visor.
 b.ball(boot,0,1.631,-.025,.277,.335,.318)
 b.ball(0x946347,0,1.651,-.13,.231,.136,.145)
 form(b,uniform,[[1.642,.155,.171,0,-.008],[1.687,.174,.194,0,-.018],[1.753,.161,.192,0,-.015],[1.802,.118,.136],[1.828,.062,.073]],14)
 b.rod(vest,[-.161,1.692,-.154],[.161,1.692,-.154],.039)
 b.box(band,0,1.712,-.2,.07,.088,.035,.22)
 b.box(0x55554d,0,1.735,-.224,.057,.047,.014,.2)
 b.ball(boot,0,1.576,-.13,.218,.146,.172)
 b.rod(0x10181d,[-.139,1.65,-.142],[.139,1.65,-.142],.042,8)
 for(let s of [-1,1]){
  b.ball(0x142631,s*.061,1.65,-.185,.144,.082,.073)
  b.box(0x926546,s*.067,1.663,-.217,.084,.014,.012)
  b.cyl(boot,s*.152,1.624,.003,.075,.058,10,0,Math.PI/2)
  b.box(vest,s*.18,1.632,.003,.032,.085,.105)
  b.rod(boot,[s*.161,1.633,.021],[s*.135,1.747,.054],.017)
 }
 for(let side of [-1,1]){
  for(let k=0;k<4;k++)b.box(0x333637,.162*side,1.714,-.059+.037*k,.023,.033,.016)
  b.box(0xaeb09e,.146*side,1.684,.097,.027,.015,.043)
  b.box(0x838375,.052*side,1.546,-.202,.018,.008,.008)
 }
 b.box(vest,0,1.765,.13,.143,.049,.065)
 for(let j=-2;j<=2;j++)b.box(band,j*.026,1.769,.164,.014,.024,.009)
 b.rod(band,[.18,1.606,0],[.093,1.55,-.226],.009)
 b.box(band,.076,1.55,-.216,.049,.024,.04)
 b.box(boot,0,1.724,.166,.164,.061,.021)
 b.box(arm,0,1.723,.178,.067,.015,.006)
 const head=b.finish(chest,false)
 head.name='helmet';head.position.y=1.55
 head.children[0].geometry.translate(0,-1.55,0)
 for(let s of [-1,1]){
  b.ball(uniform,s*.224,1.379,.003,.202,.204,.225)
  b.rod(uniform,[s*.219,1.379,0],[s*.318,1.185,-.149],.107,10)
  b.rod(arm,[s*.258,1.31,-.057],[s*.278,1.263,-.093],.113,10)
  b.ball(vest,s*.305,1.198,-.147,.196,.166,.186)
  const hand=[s>0?.113:.064,s>0?1.376:1.404,s>0?-.301:-.605]
  let fore=[s*.306,1.193,-.152]
  b.rod(uniform,fore,hand,.078,9)
  b.rod(boot,fore.map((a,i)=>.21*a+.79*hand[i]),hand,.079,9)
  b.ball(band,...hand,.132,.139,.174)
  for(let i=0;i<4;i++)b.box(0x40403b,hand[0]-.037,hand[1]+.025,hand[2]+(i-1.5)*.028,.058,.071,.024)
 }
 // Rifle shouldered right.
 b.box(gun,.104,1.441,-.367,.081,.103,.617)
 b.box(boot,.104,1.427,-.154,.108,.148,.231)
 b.box(boot,.104,1.34,-.43,.062,.194,.097,.13)
 b.box(gun,.104,1.526,-.344,.085,.083,.13)
 b.cyl(gun,.104,1.444,-.733,.025,.324,8,Math.PI/2)
 b.cyl(boot,.104,1.444,-.877,.032,.105,8,Math.PI/2)
 for(let i=0;i<10;i++)b.box(latch,.104,1.497,-.47-i*.02,.067,.011,.013)
 const shoulders=b.finish(chest,false)
 shoulders.name='shoulders';shoulders.position.y=1.391
 shoulders.children[0].geometry.translate(0,-1.391,0)
 for(let s of [-1,1]){
  form(b,uniform,[[-.489,.081,.087],[-.423,.095,.105],[-.366,.102,.113],[-.334,.093,.103],[-.289,.107,.12],[-.117,.114,.137],[-.041,.103,.13],[.064,.091,.1]])
  b.box(vest,s*.084,-.198,.027,.077,.185,.176)
  b.box(nylon,s*.084,-.14,.027,.091,.075,.189)
  b.cyl(vest,0,-.324,0,.116,.035,10)
  b.ball(boot,0,-.427,-.071,.169,.188,.126)
  b.ball(vest,0,-.426,-.094,.129,.138,.12)
  const thigh=b.finish(root,false)
  thigh.position.set(s*.117,.929,0);thigh.rotation.z=s*.073
  form(b,uniform,[[-.324,.069,.079],[-.283,.091,.092],[-.25,.081,.085],[-.215,.093,.106],[-.104,.091,.107],[-.056,.082,.107],[.014,.084,.09]])
  b.cyl(vest,0,-.094,0,.105,.039,9)
  const shin=b.finish(thigh,false);shin.position.y=-.456
  b.cyl(boot,0,-.342,0,.083,.146,10)
  b.ball(boot,0,-.393,-.052,.171,.124,.313)
  b.box(band,0,-.439,-.048,.154,.038,.274)
  for(let i=0;i<4;i++)b.box(latch,0,-.355+i*.019,-.081,.087,.007,.02)
  const foot=b.finish(shin,false)
  foot.name='boot';foot.position.y=-.345;foot.children[0].geometry.translate(0,.345,0)
 }
 return root
}
