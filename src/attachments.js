import {guns} from './level.js'

export const mods=[
 {name:'標準',code:'STD',desc:'標準の照準器と弾倉を装備。'},
 {name:'グリップ',code:'GRP',desc:'反動を 25% 抑える。照準に移る速度が 12% 低下。'},
 {name:'拡張弾倉',code:'MAG',desc:'装弾数が 30% 増加。リロード時間が 22% 延長。'},
 {name:'消音器',code:'SUP',desc:'発砲音と火炎を抑え、銃声で位置を探知されない。有効射程が 20% 短縮。'}
]
const variants=guns.map((base,id)=>mods.map((_,m)=>{
 const g={...base,ads:17,quiet:false,mod:0}
 if(id>=3)return g
 g.mod=m
 if(m===1){g.kick*=.75;g.ads*=.88}
 if(m===2){g.mag=Math.round(g.mag*1.3);g.reload*=1.22}
 if(m===3){g.quiet=true;g.fall*=.8}
 return g
}))
export function spec(gun,mod=0){return variants[gun]?.[mod]||variants[gun][0]}
export function weapon(p){return spec(p.gun,p.mod)}
export function attachment(cfg,id=cfg.weapon??0){
 const v=cfg['mod'+id]
 return mods[v]?v:0
}
export function loadoutKey(cfg){return [0,1,2].map(n=>attachment(cfg,n)).join('')}
export function readout(cfg,id=cfg.weapon){
 const g=spec(id,id<3?attachment(cfg):0)
 const metrics=[
  ['ダメージ',g.damage,id===5?' × 9':'',Math.min(1,g.damage*(id===5?9:1)/100)],
  ['連射速度',Math.round(60/(g.delay+(id===6?g.reload:0))),' RPM',.06/g.delay],
  ['装弾数',g.mag,' 発',g.mag/54],
  ['リロード',g.reload.toFixed(2),' 秒',g.reload/3],
  ['有効射程',Math.round(g.fall),' m',g.fall/88],
  ['反動',Math.round(g.kick*1000),'',Math.min(1,g.kick/.05)]
 ]
 return '<div class="metrics">'+metrics.map(([title,value,unit,fraction])=>'<div><span>'+title+'</span><b>'+value+' <small>'+unit+'</small></b><i><em style="width:'+Math.min(100,Math.round(fraction*100))+'%"></em></i></div>').join('')+'</div>'
}
