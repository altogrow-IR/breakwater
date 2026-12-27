// Safari can start a native text selection even after pointerdown has been
// handled. Keep native editing in dialogs and outside the active match.
export function guardCombat(surface,playing){
 const editable=el=>el?.isContentEditable||el?.closest?.('input,textarea,select')
 const prevent=e=>{
  if(playing()&&e.cancelable&&!editable(e.target))e.preventDefault()
 }
 for(const type of ['selectstart','contextmenu','dragstart','copy'])
  document.addEventListener(type,prevent,true)

 // WebKit may skip selectstart on a long press. Discard the selection
 // immediately, without clearing the clipboard or polling every frame.
 document.addEventListener('selectionchange',()=>{
  if(!playing())return
  const selection=document.getSelection()
  if(selection&&!selection.isCollapsed&&!editable(document.activeElement))
   selection.removeAllRanges()
 })

 // These controls use pointer events and pointer capture, including
 // simultaneous aim, movement and fire. Leave click-based UI alone.
 surface.addEventListener('touchstart',e=>{
  if(e.target.closest?.('#world,#touch [data-key],#stick'))prevent(e)
 },{passive:false,capture:true})
}
