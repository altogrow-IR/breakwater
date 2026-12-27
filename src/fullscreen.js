// Request the whole document so menus, the 3D scene and touch controls
// stay together. Do this in the activation event, especially on mobile.
export function displayControls({touch,mode,pause,resize,toast}){
 const root=document.documentElement
 const help=document.getElementById('screenHelp')
 const installed=matchMedia('(display-mode: standalone)')
 const immersive=matchMedia('(display-mode: fullscreen)')
 const element=()=>document.fullscreenElement||document.webkitFullscreenElement
 const appMode=()=>navigator.standalone===true||installed.matches||immersive.matches
 const apple=/iPad|iPhone|iPod/.test(navigator.userAgent)||
  (/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)
 const request=root.requestFullscreen||root.webkitRequestFullscreen
 const exit=document.exitFullscreen||document.webkitExitFullscreen
 const enabled=()=>request&&exit&&(document.fullscreenEnabled??document.webkitFullscreenEnabled??true)
 const markup='<svg aria-hidden="true"><use href="#full"/></svg><span>全画面</span>'
 if(touch){
  const button=document.createElement('button')
  button.dataset.fullscreen=''
  button.innerHTML=markup
  document.getElementById('touch').append(button)
 }
 function sync(){
  const active=!!element()
  const fixed=!active&&appMode()&&(!enabled()||immersive.matches)
  const label=active?'全画面解除':fixed?'全画面中':'全画面'
  for(const button of document.querySelectorAll('[data-fullscreen]')){
   button.hidden=fixed&&!!button.closest('#touch')
   button.title=active?'全画面を解除':fixed?'全画面で起動中':'全画面にする'
   button.setAttribute('aria-label',button.title)
   button.setAttribute('aria-pressed',String(active||fixed))
   button.querySelector('use').setAttribute('href',active?'#shrink':'#full')
   button.querySelector('span').textContent=label
  }
 }
 function explain(title,body){
  if(mode()==='battle')pause()
  document.getElementById('screenTitle').textContent=title
  document.getElementById('screenSteps').innerHTML=body
  if(!help.open)help.showModal()
  help.scrollTop=0
 }
 function fallback(){
  if(appMode()){
   if(immersive.matches&&!touch)return toast('ブラウザーの表示メニューから全画面を解除できます')
   return explain('全画面で起動中','<p>ホーム画面からアプリとして起動しています。通常の表示に戻すには、このページをブラウザーで開いてください。</p>')
  }
  if(apple&&!window.assets){
   return explain('全画面で遊ぶには',
    '<p>Safariのアドレスバーを隠して遊ぶには、ホーム画面からゲームを起動します。</p>'+
    '<ol><li>Safariでこのページを開き、<b>共有</b>をタップします。「…」の中にある場合もあります。</li>'+
    '<li><b>ホーム画面に追加</b>を選び、「Webアプリとして開く」があればオンにして<b>追加</b>します。</li>'+
    '<li>ホーム画面の<b>BREAKWATER</b>から起動します。</li></ol>'+
    '<p class="screen-note">別の画面で起動するため、現在の試合は引き継がれません。</p>')
  }
  explain('全画面を利用できません','<p>このブラウザーでは全画面への切り替えが許可されていません。ゲームを新しいタブで直接開いてください。</p>'+
   (touch?'<p>ブラウザーに「アプリをインストール」がある場合は、インストールしてホーム画面から起動できます。</p>':'<p>PCではブラウザーの表示メニューからも全画面に切り替えられます。</p>'))
 }
 let pending=false
 async function toggle(){
  if(pending||help.open||mode()==='loading')return
  const leaving=!!element()
  if(!leaving&&(!enabled()||immersive.matches))return fallback()
  pending=true
  try{
   if(leaving)await exit.call(document)
   else await request.call(root,{navigationUI:'hide'})
  }catch{
   if(leaving)toast('ブラウザーの操作で全画面を解除してください')
   else fallback()
  }finally{pending=false;sync()}
 }
 function changed(){
  sync()
  requestAnimationFrame(resize)
 }
 document.addEventListener('fullscreenchange',changed)
 document.addEventListener('webkitfullscreenchange',changed)
 document.addEventListener('webkitfullscreenerror',()=>{if(!element()&&!help.open)fallback()})
 installed.addEventListener('change',changed)
 immersive.addEventListener('change',changed)
 window.addEventListener('pageshow',sync)
 window.addEventListener('keydown',e=>{
  if(help.open){
   e.stopImmediatePropagation()
   if(e.code==='Escape'){e.preventDefault();help.close()}
   return
  }
  if(e.altKey&&e.code==='Enter'&&!e.ctrlKey&&!e.metaKey&&!document.querySelector('dialog[open]')){
   e.preventDefault()
   e.stopImmediatePropagation()
   if(!e.repeat)toggle()
  }
 },true)
 sync()
 return {toggle,sync,help,markup}
}
