import {ask} from './assets/confirm.js'
import {dropdown,pinch} from './assets/room-controls.js'
// Page images stay on the tutor's device. Only the visible viewport is broadcast.
export function notebook({dialog,board,ink,redraw,queueInk,background,say,viewer}){
  const q=s=>dialog.querySelector(s), tools=q('.tools'),pen=ink.getContext('2d')
  if(viewer)return {reset(){}}
  tools.innerHTML=`<button class="pdfOpen">เปิด PDF</button><input hidden class="pdfFile" type="file" accept=".pdf,application/pdf">
    <div class="pen-group"><button class="pen-toggle" aria-label="เครื่องมือวาด" aria-controls="pen-options"><svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 16L17 3l4 4L8 20l-5 1zM14 6l4 4"/></svg> ▾</button><div id="pen-options" hidden><button data-ink="#164dc0" class="picked">น้ำเงิน</button><button data-ink="#d4314c">แดง</button><button data-ink="high">ไฮไลต์</button><button data-ink="erase">ยางลบ</button></div></div>
    <button class="undo">ย้อน</button><button class="redo">ทำซ้ำ</button><button class="clear">ล้างหมึก</button>
    <button class="stylus">เฉพาะปากกา</button>`
  dropdown(q('.pen-toggle'),q('#pen-options'))
  const nav=document.createElement('div')
  nav.className='pages';nav.hidden=true
  nav.innerHTML=`<button class="prev">‹ ก่อนหน้า</button><span class="counter"></span><button class="next">ถัดไป ›</button>
    <button class="minus" aria-label="ซูมออก PDF">−</button><button class="fit">100%</button><button class="plus" aria-label="ซูมเข้า PDF">+</button><button data-ink="move">เลื่อน</button><button class="closePDF">ปิด PDF</button>`
  board.before(nav)
  const W=ink.width,H=ink.height
  let pdf=null,paper=null,index=0,busy=false,version=0,pointer=null,stroke,last,onlyPen=false,color='#164dc0'
  let pages=new Map(),state,revision=0,panTimer
  function current(i){
    if(!pages.has(i))pages.set(i,{lines:[],redo:[],zoom:1,x:0,y:0})
    state=pages.get(i)
  }
  current(0)
  function transform(){
    const w=paper?.width||W,h=paper?.height||H,k=Math.min(W/w,H/h)*state.zoom
    const limitX=Math.max(0,(w*k-W)/2),limitY=Math.max(0,(h*k-H)/2)
    state.x=Math.max(-limitX,Math.min(limitX,state.x));state.y=Math.max(-limitY,Math.min(limitY,state.y))
    return {k,x:(W-w*k)/2+state.x,y:(H-h*k)/2+state.y}
  }
  function update(){
    nav.hidden=!pdf
    q('.pdfOpen').disabled=busy
    q('.prev').disabled=busy||index<=1;q('.next').disabled=busy||index>=pdf?.numPages
    q('.counter').textContent=busy?'เปิดไฟล์…':index+' / '+(pdf?.numPages||0)
    q('.fit').textContent=Math.round(state.zoom*100)+'%'
    q('.minus').disabled=state.zoom<=1;q('.plus').disabled=state.zoom>=5
    q('.undo').disabled=!state.lines.length;q('.redo').disabled=!state.redo.length
  }
  function path(line,start=0){
    if(line.clear){pen.clearRect(0,0,W,H);return}
    const {k,x,y}=transform(),a=line.points
    pen.save();pen.translate(x,y);pen.scale(k,k)
    pen.globalCompositeOperation=line.color==='erase'?'destination-out':'source-over'
    pen.strokeStyle=line.color==='high'?'rgba(255,204,0,.38)':line.color
    pen.lineCap=pen.lineJoin='round';pen.lineWidth=line.width
    pen.beginPath();pen.moveTo(a[start],a[start+1])
    if(a.length===2)pen.lineTo(a[0]+.01,a[1])
    for(let j=start+2;j<a.length;j+=2)pen.lineTo(a[j],a[j+1])
    pen.stroke();pen.restore()
  }
  function replay(){
    pen.clearRect(0,0,W,H)
    for(const l of state.lines)path(l)
    redraw();queueInk();update()
  }
  function viewport(){
    if(!paper)return
    const {x,y,k}=transform(),tmp=document.createElement('canvas')
    tmp.width=W;tmp.height=H
    const g=tmp.getContext('2d');g.fillStyle='#e8edf4';g.fillRect(0,0,W,H)
    g.drawImage(paper,x,y,paper.width*k,paper.height*k)
    const rev=++revision
    background(tmp,null);replay()
    clearTimeout(panTimer)
    panTimer=setTimeout(()=>tmp.toBlob(async blob=>{
      if(!blob)return
      const bytes=await blob.arrayBuffer()
      if(rev===revision)background(tmp,bytes)
    },'image/jpeg',.93),65)
  }
  function choose(value){
    color=value
    for(const b of dialog.querySelectorAll('[data-ink]'))b.classList.toggle('picked',b.dataset.ink===value)
    board.style.cursor=color==='move'?'grab':'crosshair'
  }
  function release(doc){
    const owner=doc?.loadingTask||doc
    owner?.destroy?.()
  }
  function reset(){
    version++;revision++;clearTimeout(panTimer);pointer=null;busy=false
    release(pdf);pdf=null;paper=null;index=0;pages=new Map();current(0)
    choose('#164dc0');background(null,null);pen.clearRect(0,0,W,H);redraw();queueInk();update()
  }
  async function load(n,input){
    if(busy||pointer!=null)return
    if(input&&pdf&&!await ask('เปลี่ยนไฟล์ PDF?','ลายเส้นของไฟล์ปัจจุบันจะถูกลบ','เปิดไฟล์ใหม่'))return
    const v=++version
    busy=true;update()
    let doc=pdf
    try{
      if(input){
        say('กำลังเปิด PDF ในเบราว์เซอร์…')
        const lib=await import('/assets/pdf/pdf.min.mjs')
        lib.GlobalWorkerOptions.workerSrc='/assets/pdf/pdf.worker.min.mjs'
        const data=await input.arrayBuffer()
        doc=await lib.getDocument({data,isEvalSupported:false,cMapUrl:'/assets/pdf/cmaps/',cMapPacked:true,standardFontDataUrl:'/assets/pdf/standard_fonts/',wasmUrl:'/assets/pdf/wasm/'}).promise
      }
      const pg=await doc.getPage(n),base=pg.getViewport({scale:1})
      const view=pg.getViewport({scale:Math.min(2600/Math.max(base.width,base.height),Math.sqrt(4800000/(base.width*base.height)))})
      const tmp=document.createElement('canvas');tmp.width=Math.ceil(view.width);tmp.height=Math.ceil(view.height)
      await pg.render({canvas:tmp,canvasContext:tmp.getContext('2d'),viewport:view}).promise
      pg.cleanup()
      if(v!==version){if(input)release(doc);return}
      if(input){release(pdf);pages=new Map();pdf=doc;choose('#164dc0')}
      index=n;paper=tmp;current(n);viewport()
      if(input)say('เปิดแล้ว '+doc.numPages+' หน้า · ลายเส้นอยู่จนกว่าจะปิดไฟล์หรือรีโหลด')
    }catch(err){
      if(v===version)say(err.name==='PasswordException'?'กรุณาใช้ PDF ที่ไม่ล็อกรหัสผ่าน':'เปิด PDF ไม่ได้ ลองไฟล์อื่นหรืออัปเดตเบราว์เซอร์')
      if(input&&doc!==pdf)release(doc)
    }finally{if(v===version){busy=false;update()}}
  }
  q('.pdfOpen').onclick=()=>q('.pdfFile').click()
  q('.pdfFile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)load(1,f)}
  q('.prev').onclick=()=>load(index-1);q('.next').onclick=()=>load(index+1)
  q('.closePDF').onclick=async()=>{if(![...pages.values()].some(p=>p.lines.length)||await ask('ปิด PDF?','ลายเส้นทุกหน้าจะถูกลบ','ปิด PDF'))reset()}
  function zoom(z){
    const factor=z/state.zoom
    state.x*=factor;state.y*=factor;state.zoom=z;viewport()
  }
  q('.fit').onclick=()=>zoom(1)
  q('.minus').onclick=()=>zoom(Math.max(1,state.zoom-.5))
  q('.plus').onclick=()=>zoom(Math.min(5,state.zoom+.5))
  for(const b of dialog.querySelectorAll('[data-ink]'))b.onclick=()=>{
    choose(b.dataset.ink)
    q('.pen-toggle').style.color=({high:'#b87b00',erase:'#536278',move:'#2456c9'})[b.dataset.ink]||b.dataset.ink
  }
  q('.undo').onclick=()=>{if(state.lines.length)state.redo.push(state.lines.pop());replay()}
  q('.redo').onclick=()=>{if(state.redo.length)state.lines.push(state.redo.pop());replay()}
  q('.clear').onclick=()=>{state.lines.push({clear:true});state.redo=[];replay()}
  q('.stylus').onclick=e=>{onlyPen=!onlyPen;e.currentTarget.classList.toggle('picked',onlyPen);say(onlyPen?'เขียนด้วยปากกา ใช้นิ้วเลื่อน PDF':'เขียนด้วยนิ้วหรือปากกา')}
  function point(e){
    const r=board.getBoundingClientRect()
    return [(e.clientX-r.left)*W/r.width,(e.clientY-r.top)*H/r.height]
  }
  let savedRedo
  pinch(board,()=>state.zoom,z=>{if(pdf&&!busy)zoom(Math.min(5,Math.max(1,z)))},()=>{
    if(!pdf||busy)return
    if(pointer!=null&&stroke&&state.lines.at(-1)===stroke){
      state.lines.pop();state.redo=savedRedo;replay();update()
    }
    pointer=null;stroke=null
  })
  board.onpointerdown=e=>{
    if(!e.isPrimary&&e.pointerType==='touch')return
    if(pointer!=null||busy||e.button!==0)return
    const move=color==='move'||(onlyPen&&e.pointerType==='touch')
    if(move&&!pdf)return
    pointer=e.pointerId;board.setPointerCapture(pointer);last=point(e);stroke=null
    if(move)return
    const {k,x,y}=transform()
    stroke={color,width:(color==='erase'?38:color==='high'?25:4.5)/k,points:[(last[0]-x)/k,(last[1]-y)/k]}
    savedRedo=state.redo;state.lines.push(stroke);state.redo=[];path(stroke);redraw();queueInk();update()
  }
  board.onpointermove=e=>{
    if(e.pointerId!==pointer)return
    const p=point(e)
    if(!stroke){
      state.x+=p[0]-last[0];state.y+=p[1]-last[1];last=p;viewport();return
    }
    const {k,x,y}=transform(),a=stroke.points,start=a.length-2
    a.push((p[0]-x)/k,(p[1]-y)/k)
    if(color==='high')replay()
    else{path(stroke,start);redraw();queueInk()}
  }
  board.onlostpointercapture=e=>{if(pointer===e.pointerId){pointer=null;queueInk()}}
  update()
  return {reset,hasPDF:()=>!!pdf}
}
