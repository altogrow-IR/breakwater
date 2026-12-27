const list=[
 ['KeyW','前進'],['KeyS','後退'],['KeyA','左へ移動'],['KeyD','右へ移動'],
 ['ShiftLeft','ダッシュ ・ 砲塔正面'],['KeyC','しゃがむ ・ 下降'],['Space','跳躍 ・ 上昇'],['KeyV','近接攻撃'],
 ['KeyR','リロード'],['KeyE','乗降 ・ 蘇生'],['KeyF','兵科特技'],['KeyZ','分隊指示'],
 ['KeyG','手榴弾'],['KeyX','煙幕'],['KeyT','偵察ドローン'],['KeyH','支援ヘリ'],
 ['KeyQ','支援砲撃'],['KeyM','戦術マップ'],['Tab','戦績'],['KeyP','一時停止']
]
const named={ShiftLeft:'SHIFT',Space:'SPACE',Tab:'TAB',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
 Comma:',',Period:'.',Slash:'/',Minus:'−',Equal:'=',BracketLeft:'[',BracketRight:']',Backslash:'\\',Semicolon:';',Quote:"'"}
const defaults=Object.fromEntries(list.map(([k])=>[k,k]))
export const admissible=code=>typeof code==='string'&&(/^Key[A-Z]$/.test(code)||Object.hasOwn(named,code))
export const normalizeKey=code=>code==='ShiftRight'?'ShiftLeft':code
export function bindings(stored){
 const copy={...defaults}
 if(stored===null||typeof stored!=='object')return copy
 for(const k in defaults)if(admissible(stored[k]))copy[k]=stored[k]
 return new Set(Object.values(copy)).size===list.length?copy:{...defaults}
}
export function setBinding(map,k,code){
 code=normalizeKey(code)
 if(!admissible(code)||!Object.hasOwn(defaults,k))return false
 const previous=Object.keys(map).find(key=>map[key]===code)
 if(previous)map[previous]=map[k]
 map[k]=code
 return true
}
export function getCode(map,code){
 code=normalizeKey(code)
 if(!map)return code
 if(code==='ControlLeft')return 'KeyC'
 for(const key in map)if(map[key]===code)return key
 return Object.hasOwn(defaults,code)?'':code
}
export function binding(map,key){
 const name=map?.[key]||key
 return named[name]||name.slice(3)
}
export function keysInText(map,text){
 return text.replace(/\b(SPACE|SHIFT|TAB|WASD|[A-Z])\b/g,k=>{
  if(k==='WASD')return Array.from(k,a=>binding(map,'Key'+a)).join('')
  return binding(map,({SPACE:'Space',TAB:'Tab',SHIFT:'ShiftLeft'})[k]||'Key'+k)
 })
}
function buildDialog(){
 const dialog=document.createElement('dialog')
 dialog.id='keyBindings'
 dialog.setAttribute('aria-labelledby','bindTitle')
 dialog.innerHTML='<h3 id="bindTitle">キー割り当て</h3>'+
 '<p id="bindHint" aria-live="polite"></p>'+
 '<div class="binding-list">'+list.map(([key,label])=>
  '<button data-bind="'+key+'"><span>'+label+'</span><kbd></kbd></button>').join('')+'</div>'+
 '<div class="binding-tools"><button id="defaultKeys">初期設定に戻す</button><button id="doneKeys">閉じる</button></div>'
 document.body.append(dialog)
 return dialog
}
export class KeyEditor{
 constructor(cfg,save){
  this.save=save;this.cfg=cfg
  const dialog=this.dialog=buildDialog()
  this.hint=dialog.querySelector('#bindHint')
  this.active=null
  this.buttons=[...dialog.querySelectorAll('button[data-bind]')]
  dialog.addEventListener('click',e=>{
   const button=e.target.closest('button')
   if(!button)return
   if(button.id==='doneKeys'){this.close();return}
   if(button.id==='defaultKeys'){
    this.cfg.bindings=bindings();this.active=null;this.save();this.reflect();return
   }
   this.active=this.active===button?null:button;this.reflect()
  })
  dialog.addEventListener('cancel',e=>{e.preventDefault();this.back()})
  // Capture before gameplay shortcuts and tab navigation.
  window.addEventListener('keydown',e=>{
   if(!dialog.open)return
   if(e.code==='Escape'||this.active){
    e.preventDefault();e.stopImmediatePropagation()
    if(e.repeat)return
    if(e.code==='Escape')return this.back()
    if(e.ctrlKey||e.altKey||e.metaKey||!setBinding(this.cfg.bindings,this.active.dataset.bind,e.code)){
     this.hint.textContent='このキーは使えません。英字、矢印、記号などを押してください。'
     return
    }
    this.active=null;this.save();this.reflect()
   }else e.stopImmediatePropagation()
  },true)
 }
 back(){if(this.active){this.active=null;this.reflect()}else this.close()}
 close(){this.active=null;this.dialog.close()}
 show(){
  this.active=null;this.reflect();this.dialog.showModal()
  this.dialog.scrollTop=0
 }
 reflect(){
  this.hint.textContent=this.active?'割り当てるキーを押してください。Esc でキャンセル。':'操作を選んでキーを入力。使用中のキーは入れ替わります。'
  for(const b of this.buttons){
   b.setAttribute('aria-pressed',String(this.active===b))
   b.querySelector('kbd').textContent=this.active===b?'…':binding(this.cfg.bindings,b.dataset.bind)
  }
 }
}
