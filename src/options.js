import {keysInText,bindings} from './bindings.js'
import {clamp} from './level.js'
import {padGuide} from './controller.js'
const keys=[['移動','W A S D'],['視点','マウス'],['射撃','左クリック'],['照準','右長押し'],['ダッシュ','SHIFT'],['しゃがむ / 滑走','C'],['跳躍 / 乗り越え','SPACE'],['近接攻撃','V'],['リロード','R'],['主武器 / 副武器','1 / 2'],['手榴弾 / 煙幕','G / X'],['装甲車乗降','E'],['蘇生','E 長押し'],['支援砲撃 / ヘリ','Q / H'],['戦術マップ','M'],['戦績','TAB'],['一時停止','ESC / P'],['兵科特技','F'],['分隊指示','Z'],['ドローン発進 / 帰還','T'],['上昇 / 下降','SPACE / C'],['拠点指定','M + 1〜3']]
const fields={
 map:[0,0,3],sidearm:[0,0,2],mod0:[0,0,3],mod1:[0,0,3],mod2:[0,0,3],rule:[0,0,2],weather:[1,0,2],radio:[76,0,100],subtitles:[1,0,1],volume:[68,0,100],mouse:[100,15,220],
 music:[52,0,100],effects:[92,0,100],weapon:[0,0,2],difficulty:[1,0,2],fov:[70,55,90],
 quality:[1,0,3],mute:[0,0,1],shake:[1,0,1],controller:[100,25,220],invert:[0,0,1],
 contrast:[0,0,1],reticle:[0,0,3],stats:[0,0,1],adaptive:[1,0,1],tips:[1,0,1]
}
export function preferences(touch,storage,reduced){
 const cfg={}
 for(let [key,[def,min,max]] of Object.entries(fields)){
  if(key==='quality'&&touch)def=0
  if(key==='shake'&&reduced)def=0
  const a=storage?.[key]
  cfg[key]=typeof a==='boolean'&&max===1?+a:Number.isFinite(a)?Math.round(clamp(a,min,max)):def
 }
 cfg.bindings=bindings(storage?.bindings)
 return cfg
}
export const tab=(key,n,buttons)=>'<div class="tabs">'+buttons.map((name,i)=>'<button data-'+key+'="'+i+'" aria-pressed="'+(i===n)+'">'+name+'</button>').join('')+'</div>'
export function guide(which,map){
 const index=+which
 const help=tab('guide',index,['マウス・キー','ゲームパッド','タッチ','戦い方'])
 if(index===3)return help+fieldGuide()
 const texts=[
  '戦闘不能時は 1～3 で安全な拠点、4～6 で次の兵科を指定。射撃訓練では 1～6 で武器を切替。装甲車は W S で前後、A D で旋回、SHIFT で砲塔を正面に戻します。Alt + Enter で全画面を切り替えます。',
  '標準配列に対応。LS / RS はスティック押し込み。メニューは十字キーで移動、A で決定、B で戻り、LB / RB でタブ切替。',
  '横画面を推奨します。全画面は右上の四隅のアイコン、または一時停止メニューから選べます。iPhoneでは画面の案内に沿ってホーム画面から起動してください。'
 ]
 const body=index!==2?'<div class="keys">'+(index?padGuide:keys).map(([a,b])=>'<div class="row">'+a+'<kbd>'+(index?b:keysInText(map,b))+'</kbd></div>').join('')+'</div>':
 '<div class="gestures">'+[
 ['移動とダッシュ','画面左をドラッグ。大きく前に倒すとダッシュします。'],
 ['視点と射撃','画面右をドラッグ。射撃ボタンを押したまま視点も動かせます。'],
 ['姿勢と照準','「屈む」「照準」はタップで切り替え。ダッシュ中に屈むと滑走します。'],
 ['乗降と蘇生','車両の近くで「乗車」を押します。倒れた味方の近くでは「蘇生」を長押し。'],
 ['ドローン','「飛行」で発進し、上昇・下降を押し続けて高度を調整します。パルスは3発。'],
 ['再出撃','戦闘不能時は次の兵科を選択。コンクエストでは安全な拠点も選べます。'],
 ['分隊指示','左上のマップをタップし、A・B・C のボタンで目標を選びます。']
 ].map(([a,b])=>'<div class="row"><strong>'+a+'</strong><span>'+b+'</span></div>').join('')+'</div>'
 return help+body+'<p class="instruction">'+(index?texts[index]:keysInText(map,texts[index]))+'<br>支援が100%になると砲撃かヘリを要請できます。使い方は「戦い方」へ。</p>'
}
export function options(cfg,part=0,lan=false,rangeMode=false,inGame=false){
 const range=(name,k)=>{
  const [,lo,hi]=fields[k]
  return '<label class="row">'+name+'<span><input type="range" data-value="'+k+'" value="'+cfg[k]+'" min="'+lo+'" max="'+hi+'"><output>'+cfg[k]+'</output></span></label>'
 }
 const pick=(name,k,items,disabled=false)=>'<label class="row">'+name+'<select data-value="'+k+'" '+(disabled?'disabled':'')+'>'+items.map((a,i)=>'<option value="'+i+'" '+(+cfg[k]===i?'selected':'')+'>'+a+'</option>').join('')+'</select></label>'
 const bool=['オフ','オン']
 const tabs=tab('settings',part,['ゲーム','映像','操作','サウンド','楽曲'])
 const notice=s=>'<p class="instruction">'+s+'</p>'
 return tabs+[
  pick('難易度','difficulty',['ルーキー','レギュラー','ベテラン'],lan)+pick('天候','weather',['晴れ','時間で変化',cfg.map===1?'吹雪':'雷雨'],lan||rangeMode)+pick('操作ヒント','tips',bool)+pick('識別色','contrast',['水色・朱色','青・黄'])+pick('照準の色','reticle',['標準','緑','黄','紫'])+
  notice(lan?'LAN 対戦では難易度はレギュラー、天候は時間で変化します。':rangeMode?'射撃訓練では天候は固定です。':'ルーキーは支援100%で開始。難易度で敵の射撃精度とダメージ、訓練の的の速度が変わります。'),
  pick('画質','quality',['軽量','標準','高画質','最高画質'])+pick('解像度の自動調整','adaptive',bool)+range('視野角','fov')+pick('画面の振動・稲光','shake',bool)+pick('FPS 表示','stats',bool)+
  (inGame?notice('画質の変更は次の出撃時にすべて反映されます。'): '<button class="edit-keys run-bench" id="benchStart"><span>描画テストを開始</span><span>20 秒　›</span></button>'+
   notice('選択中の戦場で、解像度の自動調整を切って計測します。保存済みの設定や戦績は変わりません。'))+
  notice('高画質以上では精細な質感や動く影を描画します。動きが重いときは「軽量」をお試しください。'),
  range('マウス・タッチ感度','mouse')+range('パッド感度','controller')+pick('上下反転','invert',bool)+'<button class="edit-keys" id="editKeys">キー割り当てを変更　›</button>'+notice('照準時は倍率に応じて感度が下がります。ブラウザがマウスの固定を許可しない場合は、右・中ボタンのドラッグか矢印キーで視点を動かせます。'),
  range('マスター音量','volume')+range('効果音量','effects')+range('BGM 音量','music')+range('無線音量','radio')+pick('無線字幕','subtitles',bool)+pick('ミュート','mute',bool)+notice('ヘッドホンを使うと、発砲や着弾、車両の方向を聞き分けやすくなります。'),
  ''
 ][part]
}
function fieldGuide(){
 const rows=[
  ['01','最初の出撃','設定で難易度を「ルーキー」にすると支援が満タンで始まります。まずは味方と動き、遮蔽物から次の目標を確認しましょう。'],
  ['A','コンクエスト','拠点の半径8 m以内で味方の人数が敵を上回ると占領が進みます。拠点数で優勢なら2秒ごとに敵の戦力が減り、0にすると勝利。'],
  ['B','リレー','45秒ごとに目標が移動します。指定拠点を占領し、敵がいない状態で守ると毎秒1点。先に120点で勝利。'],
  ['C','コアラッシュ','中央のコアに歩兵で近づいて回収。敵の端末付近に1.2秒留まると送信できます。先に3回で勝利。運搬中は乗車・航空機の操作ができません。'],
  ['02','兵科と蘇生','突撃兵は装甲を50追加。衛生兵は半径12 mを治療し、蘇生も高速です。偵察兵は半径55 mを10秒間索敵。どの兵科も倒れた味方を長押しで蘇生できます。'],
  ['03','分隊と煙幕','目標を見ながら分隊に指示すると、指定が35秒続きます。同じ目標で解除。煙幕は約11秒間、敵から姿を隠せます。弾は通るので移動を。'],
  ['04','装甲車と破壊','出撃地点の近くにある味方の装甲車に乗れます。機関砲は16発。壁や車両を爆発で壊すと射線が通ります。燃料タンクの誘爆に注意。'],
  ['05','偵察ドローン','屋外で発進。24秒間の偵察で敵の位置を共有し、パルスを3発撃てます。帰還から44秒で再使用可能。機体の操作中も地上の自分は狙われます。'],
  ['06','支援砲撃とヘリ','占領・撃破・蘇生で支援を100%に。照準地点への砲撃8発か、ヘリの遠隔操縦を選べます。ヘリの飛行は26秒、機関砲は36発。連射すると過熱します。']
 ]
 return '<div class="fieldguide">'+rows.map(([n,label,desc])=>'<article><i>'+n+'</i><div><strong>'+label+'</strong><p>'+desc+'</p></div></article>').join('')+'</div>'
}
