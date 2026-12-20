import {ask} from './confirm.js'
const labels={incoming:'คำขอเป็นเพื่อน',friend:'เพื่อนของฉัน',outgoing:'ส่งคำขอแล้ว',available:'ผู้เล่นออนไลน์'}
const actions={request:'เพิ่มเพื่อน',accept:'ยอมรับ',decline:'ปฏิเสธ',cancel:'ยกเลิกคำขอ',remove:'ลบเพื่อน'}
export function friendPanel({api,modal,btn,esc,avatar,thread,online,compose,dialog}){
 let peer,version=0
 const here=()=>dialog()?.open&&dialog().querySelector('#friendView')
 const back=()=>btn('backFriends','กลับไปที่รายชื่อ','','wide')
 function draw(links){
  const all=new Map(online().map(p=>[p.id,{...p,status:'available'}]))
  for(const link of links)all.set(link.id,link)
  let html=''
  const p=all.get(peer)
  if(p){
   const isOnline=online().some(x=>x.id===peer)
   const ops={available:['request'],incoming:['accept','decline'],outgoing:['cancel'],friend:['remove']}[p.status]
   html='<h2>'+esc(p.name)+'</h2><p>'+labels[p.status]+' · '+(isOnline?'ออนไลน์':'ออฟไลน์')+'</p>'
   if(p.demoBio){
    const [faculty,major,year,bio]=p.demoBio
    html+='<div class="bio"><b>คณะ'+esc(faculty)+'</b><br>'+esc(major)+' · ปี '+esc(year)+'<p>'+esc(bio)+'</p></div>'
   }
   if(p.status==='friend'){
    html+=btn('friendMessage','ส่งข้อความ','mail','wide primary')
    if(window.nuHosting&&isOnline)html+=btn('friendInvite','เชิญเข้าห้อง','plus','wide')
   }
   for(const op of ops)html+=btn(op,actions[op],'',op==='accept'||op==='request'?'wide primary':'wide')
   html+=back()
  }else{
   peer=null
   for(const [status,label] of Object.entries(labels)){
    const rows=[...all.values()].filter(x=>x.status===status)
    if(!rows.length)continue
    html+='<h3>'+label+' · '+rows.length+'</h3>'
    for(const x of rows)html+='<button class="friendRow" data-status="'+status+'" data-act="person/'+esc(x.id)+'">'+avatar(x.name,x.id)+esc(x.name)+'<span>›</span></button>'
   }
   html=(html||'<p>ยังไม่มีผู้เล่นออนไลน์</p>')+btn('friends','รีเฟรชรายชื่อ','','wide')
  }
  modal(p?'โปรไฟล์':'เพื่อน','<div id="friendView">'+html+'</div>')
 }
 async function load(op='list'){
  const v=++version
  modal('เพื่อน','<p id="friendView" role="status">กำลังโหลด…</p>')
  try{
   const links=await api('friends',{op,peer})
   if(v===version&&here())draw(links)
  }catch{
   if(v===version&&here())modal('เพื่อน','<div id="friendView">ยังยืนยันข้อมูลไม่ได้ กรุณาตรวจสอบรายชื่ออีกครั้ง'+back()+'</div>')
  }
 }
 return a=>{
  if(a==='friends'||a==='backFriends'){peer=null;load()}
  else if(a.startsWith('person/')){peer=a.slice(7);load()}
  else if(here()&&peer&&Object.hasOwn(actions,a)){
   if(a!=='remove')load(a)
   else ask('ลบเพื่อน?','ต้องการลบเพื่อนคนนี้ออกจากรายชื่อหรือไม่','ลบเพื่อน').then(ok=>{if(ok&&here())load(a)})
  }else if(here()&&peer&&(a==='friendMessage'||a==='friendInvite')){
   if(a==='friendMessage')return thread(peer,here().querySelector('h2').textContent)
   compose(true,{id:peer,name:here().querySelector('h2').textContent})
  }else return false
  return true
 }
}

