if(window.chrome?.webview){
 const bridge=window.chrome.webview
 let remainingReports=10
 window.addEventListener('error',e=>{
   if(remainingReports-->0)bridge.postMessage('js:'+(e.lineno||0)+':'+(e.colno||0))
 })
 let full=false
 const button=document.createElement('button')
 button.type='button'
 button.title='F11 • Переключить режим окна'
 button.onclick=()=>bridge.postMessage('toggle')
 function mountScreenButton(){
   const sidebar=document.querySelector('aside')
   if(!sidebar.contains(button))sidebar.insertBefore(button,sidebar.lastElementChild)
 }
 function showMode(){button.textContent=full?'↙  В окно · F11':'⛶  Весь экран · F11'}
 showMode()
 mountScreenButton()
 new MutationObserver(mountScreenButton).observe(document.querySelector('aside'),{childList:true})
 bridge.addEventListener('message',e=>{full=e.data==='full';showMode()})
 document.addEventListener('keydown',e=>{
   if(e.repeat)return
   if(e.key==='F11'){
     e.preventDefault()
     bridge.postMessage('toggle')
   }else if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&full){
     e.preventDefault()
     bridge.postMessage('exit')
   }
 })
}
