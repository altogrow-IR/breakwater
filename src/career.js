const storage='breakwater:service:v1'
const totals=['score','kills','deaths','captures','objective','revives','headshots','shots','hits','assists','tags','uploads']
export const accuracy=p=>p.shots?Math.round(100*p.hits/p.shots):0
export function serviceRecord(){
 const profile={matches:0,wins:0,seconds:0,topScore:0,topKills:0,training:0,plates:0,streak:0,drills:0,missions:[0,0,0,0],roles:[0,0,0]}
 for(const key of totals)profile[key]=0
 try{
  const data=JSON.parse(localStorage.getItem(storage)||'{}')
  for(const [k,v] of Object.entries(profile)){
   if(Array.isArray(v)){
    if(Array.isArray(data[k]))profile[k]=v.map((_,i)=>Number.isSafeInteger(data[k][i])?data[k][i]:0)
   }else if(Number.isFinite(data[k])&&data[k]>=0)profile[k]=data[k]
  }
 }catch{}
 return profile
}
export const distinctions=[
 {id:'sortie',name:'初陣',goal:'初めて勝利',test:r=>r.wins>0},
 {id:'sharpshooter',name:'精密射撃',goal:'ヘッドショットで10人撃破',test:r=>r.headshots>=10},
 {id:'rescuer',name:'救命班',goal:'味方を5回蘇生',test:r=>r.revives>=5},
 {id:'objective',name:'制圧完了',goal:'通算10拠点を制圧',test:r=>r.captures>=10},
 {id:'aces',name:'エース',goal:'1試合で20人撃破',test:r=>r.topKills>=20},
 {id:'theater',name:'遠征部隊',goal:'3つの戦場で勝利',test:r=>r.missions.filter(n=>n>0).length>=3},
 {id:'range',name:'狙撃章',goal:'射撃訓練で30枚に命中',test:r=>r.plates>=30},
 {id:'express',name:'伝令兵',goal:'コアラッシュで3回送信',test:r=>r.uploads>=3},
 {id:'observer',name:'空の目',goal:'ドローンで30回索敵に成功',test:r=>r.tags>=30},
 {id:'squad',name:'万能兵',goal:'各兵科で1勝',test:r=>r.roles.every(n=>n>0)}
]
export function award(r,g){
 if(g.report)return g.report
 const p=g.me
 const locked=distinctions.filter(a=>!a.test(r))
 const best=g.range?p.score>r.training:p.score>r.topScore
 if(g.range){
  r.drills++
  r.training=Math.max(p.score,r.training)
  r.plates=Math.max(p.kills,r.plates)
  r.streak=Math.max(g.highest,r.streak)
 }else{
  r.matches++;r.seconds+=Math.round(g.time)
  if(g.winner===0){r.wins++;r.missions[g.cfg.map||0]++;r.roles[p.primary]++}
  if(g.rush)r.uploads+=p.objective
  for(const key of totals)r[key]+=p[key]||0
  r.topScore=Math.max(p.score,r.topScore);r.topKills=Math.max(p.kills,r.topKills)
 }
 let saved=true
 try{localStorage.setItem(storage,JSON.stringify(r))}catch{saved=false}
 return g.report={earned:locked.filter(a=>a.test(r)),best,saved}
}
function cells(rows){
 return '<div class="stats">'+rows.map(([title,stat])=>'<div><small>'+title+'</small><b>'+stat+'</b></div>').join('')+'</div>'
}
function number(value){return Math.round(value).toLocaleString('ja-JP')}
export function records(r){
 const unlocked=distinctions.filter(a=>a.test(r)).length
 const hours=Math.floor(r.seconds/3600),minutes=Math.floor(r.seconds%3600/60)
 return '<div class="columns"><div><div class="row"><span>通算スコア　'+number(r.score)+'</span><span>'+hours+' 時間 '+minutes+' 分</span></div>'+
 cells([['試合',r.matches],['勝利',r.wins],['勝率',(r.matches?Math.round(r.wins*100/r.matches):0)+'%'],['最高スコア',number(r.topScore)],['撃破',r.kills],['アシスト',r.assists],['蘇生',r.revives],['制圧',r.captures],['命中率',accuracy(r)+'%'],['ヘッドショット',r.headshots],['K / D',(r.kills/Math.max(1,r.deaths)).toFixed(2)],['最高撃破数',r.topKills]])+
 '<div class="row"><span>射撃訓練の自己ベスト</span><span>'+number(r.training)+' PT　/　'+r.plates+' 枚</span></div>'+
 '</div><div><div class="row">勲章<span>'+unlocked+' / '+distinctions.length+'</span></div><div class="medals">'+distinctions.map(a=>'<div class="'+(a.test(r)?'earned':'locked')+'"><svg><use href="#award"/></svg><div><b>'+a.name+'</b><small>'+a.goal+'</small></div></div>').join('')+'</div></div></div><p class="privacy">完了した試合と訓練の記録を、このブラウザに保存します。</p>'
}
export function afterAction(g,report){
 const p=g.me
 const sorted=g.units.filter(a=>a.team===0).sort((a,b)=>b.score-a.score)
 const row=g.range?'<div class="row"><span>射撃訓練　/　目標 '+g.limit+' 枚</span><b>'+p.kills+' 枚命中</b></div>':
 '<div class="row"><b class="friendly">自軍　'+g.tickets[0]+'</b><span>チーム内 '+(sorted.indexOf(p)+1)+' 位</span><b class="opposing">敵軍　'+g.tickets[1]+'</b></div>'
 const results=g.range?[['発射数',p.shots],['命中率',accuracy(p)+'%'],['連続命中',g.highest],['頭部命中',p.headshots]]:
 [['撃破',p.kills],['戦闘不能',p.deaths],['アシスト',p.assists],['ヘッドショット',p.headshots],[g.rush?'送信':'制圧',p.captures],['蘇生',p.revives],[g.relay?'得点時間':'K / D',g.relay?p.objective+'s':(p.kills/Math.max(1,p.deaths)).toFixed(2)],['命中率',accuracy(p)+'%']]
 return row+cells(results)+'<div class="row"><span>スコア '+(report.best?'<small class="personal">自己ベスト</small>':'')+'</span><b>'+number(p.score)+' PT</b></div>'+
 (report.earned.length?'<div class="newMedal"><svg><use href="#award"/></svg> 勲章獲得　'+report.earned.map(a=>a.name).join(' ・ ')+'</div>':'')+
 (report.saved?'':'<p>ブラウザの設定により、今回は戦績を保存できません。</p>')
}
