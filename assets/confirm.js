let pending=false
export function ask(title,message,accept,link){
 if(pending)return Promise.resolve(false)
 pending=true
 return new Promise(resolve=>{
  const box=document.createElement('dialog')
  box.id='nu-confirm'
  box.setAttribute('aria-labelledby','decision-title')
  box.setAttribute('aria-describedby','decision-text')
  box.innerHTML='<h2 id="decision-title"></h2><p id="decision-text"></p><form method="dialog"><button value="cancel" autofocus>ยกเลิก</button><button value="accept"></button></form>'
  box.querySelector('h2').textContent=title
  box.querySelector('p').textContent=message
  box.querySelector('[value=accept]').textContent=accept
  if(link){
   const field=document.createElement('input')
   field.value=link;field.readOnly=true;field.setAttribute('aria-label',title)
   field.onfocus=()=>field.select()
   box.querySelector('form').before(field)
   box.querySelector('[value=cancel]').hidden=true
  }
  box.onclose=()=>{pending=false;box.remove();resolve(box.returnValue==='accept')}
  box.onclick=e=>{
   if(e.target!==box)return
   const r=box.getBoundingClientRect()
   if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)box.close()
  }
  box.onkeydown=e=>e.stopPropagation()
  document.body.append(box)
  box.showModal()
  box.querySelector('input')?.focus()
 })
}
