const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const starts=new Map()
const background='.scene,.gate,.access,#nu-dialog,#nu-invite'
document.addEventListener('pointerdown',e=>{
 if(e.isPrimary && e.button===0 && e.target.matches(background))
  starts.set(e.pointerId,[e.clientX,e.clientY,e.target])
},true)
document.addEventListener('pointercancel',e=>starts.delete(e.pointerId),true)
document.addEventListener('pointerup',e=>{
 const start=starts.get(e.pointerId)
 starts.delete(e.pointerId)
 if(!start || reduce.matches || start[2]!==e.target || Math.hypot(start[0]-e.clientX,start[1]-e.clientY)>9)return
 const host=e.target.closest('dialog,.scene,.gate')
 let layer=host.querySelector(':scope > .nu-water')
 if(!layer){
  layer=document.createElement('div')
  layer.className='nu-water'
  layer.setAttribute('aria-hidden','true')
  host.append(layer)
 }
 const r=layer.getBoundingClientRect()
 const wave=document.createElement('span')
 wave.style.left=e.clientX-r.left+'px'
 wave.style.top=e.clientY-r.top+'px'
 wave.innerHTML='<i></i><i></i><i></i>'
 if(layer.childElementCount>=6)layer.firstChild.remove()
 layer.append(wave)
 setTimeout(()=>wave.remove(),1650)
},true)

document.addEventListener('click',e=>{
 const button=e.target.closest(':is(#campus,#boardView,#lesson,#hall-bar,.wardrobe-panel) button:enabled')
 if(!button||reduce.matches||!button.animate)return
 button.animate({scale:[1,.94,1.025,1]},260)
 if(!button.matches(':focus-visible'))button.animate({outline:['2px solid #008aff99','2px solid transparent'],outlineOffset:['0px','9px']},400)
 button.querySelector('svg')?.animate({rotate:['0deg','15deg','-5deg','0deg']},310)
},true)

// Nested screens push left. A refresh of the same inbox stays still.
export function pushPanel(dialog){
 if(reduce.matches||!dialog.animate)return
 dialog.animate([{opacity:.35,translate:'42px 0'},{opacity:1,translate:'0 0'}],
  {duration:285,easing:'cubic-bezier(.22,.75,.24,1)'})
}
