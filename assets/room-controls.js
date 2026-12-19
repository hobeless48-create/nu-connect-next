export function dropdown(trigger,list){
 function toggle(open){
  trigger.setAttribute('aria-expanded',String(open))
  list.hidden=!open
  if(open){
   list.style.translate='0'
   const box=list.getBoundingClientRect()
   list.style.translate=Math.max(8-box.left,Math.min(0,innerWidth-8-box.right))+'px'
  }
 }
 toggle(false)
 trigger.onclick=()=>toggle(list.hidden)
 list.addEventListener('click',e=>{if(e.target.closest('button'))toggle(false)})
 document.addEventListener('pointerdown',e=>{
  if(!list.hidden&&!trigger.contains(e.target)&&!list.contains(e.target))toggle(false)
 },true)
 window.addEventListener('keydown',e=>{
  if(!list.hidden&&e.key==='Escape'){
   e.preventDefault();e.stopImmediatePropagation();toggle(false);trigger.focus()
  }
 },true)
 list.closest('dialog')?.addEventListener('close',()=>toggle(false))
}
export function pinch(surface,read,change,begin=()=>{}){
 let start=0,scale=1
 const distance=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY)
 surface.addEventListener('touchstart',e=>{
  if(e.touches.length!==2)return
  start=distance(e.touches);scale=read();begin()
  e.preventDefault()
 },{passive:false})
 surface.addEventListener('touchmove',e=>{
  if(!start||e.touches.length!==2)return
  e.preventDefault()
  change(scale*distance(e.touches)/start)
 },{passive:false})
 for(const type of ['touchend','touchcancel'])surface.addEventListener(type,()=>{start=0})
}
export function roomControls(dock){
 document.body.classList.add('study-mode')
 const settings=document.createElement('div')
 settings.className='room-settings'
 settings.innerHTML='<button type="button" aria-label="ตั้งค่า" aria-controls="room-options"><svg viewBox="0 0 24 24"><path d="M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="9" cy="18" r="2"/></svg></button><div id="room-options"></div>'
 const options=settings.lastChild
 options.append(...dock.querySelectorAll('[data-act=invite],[data-act=lock],[data-act=friends],[data-act=messages],[data-act=profile]'))
 dock.append(settings)
 dropdown(settings.firstChild,options)
}
