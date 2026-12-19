import {buildRoom} from '/classroom.js'
import {seatPose} from '/lesson.js'
export const hall=new URLSearchParams(location.search).has('hall')
const pi=Math.PI,S=Math.sin,C=Math.cos,chairs=[],blocks=[]
const wood='#cb7944',oak='#f6b76e',pale='#ffe3ae',teal='#228e88',mint='#63cabc',blue='#24466b',gold='#ffb528',orange='#f37a48',ivory='#fff5db'
const level=(x,z)=>z<=-14?5.5:Math.abs(Math.abs(x)-25)<3&&z< -3?(-3-z)*.5:
 Math.abs(z-3)<1.6&&Math.abs(x-16)<7?.85*C((x-16)*pi/14):0
export function hallWalk(x,z){
 const ax=Math.abs(x),stair=Math.abs(ax-25)
 if(ax>31.25||z>23.45||z< -23.1||Math.hypot(x,z)<5.1)return false
 if(Math.abs(z+14)<.45&&stair>2.5)return false
 if(z< -2.8&&z>-14&&Math.abs(stair-3)<.48)return false
 if(Math.abs(z-3)>1.22&&(Math.hypot(x-16,z-3)<6.8||Math.abs(x-16)<7&&Math.abs(z-3)<1.96))return false
 return !blocks.some(([a,b,w,d])=>Math.abs(x-a)<w&&Math.abs(z-b)<d)
}
export function buildHall(T){
 chairs.length=blocks.length=0
 return buildRoom(T,({box,ball,drum,plant,room,round})=>{
 const block=(...v)=>blocks.push(v)
 function sign(text,x,y,z,w,h,bg=blue,fg=ivory,a=0){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w)
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,canvas.height)
  ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 '+canvas.height*.62+'px sans-serif';ctx.fillText(text,512,canvas.height*.53,940)
  const tex=new T.Texture(canvas);tex.colorSpace='srgb';tex.needsUpdate=true
  const m=new T.Mesh(new T.Box(w,h,.04),new T.Basic({map:tex}));m.position.set(x,y,z);m.rotation.y=a;room.add(m)
 }
 // Tiled atrium and tall glazed facades
 box(wood,0,-.46,0,64.5,.8,48.5)
 for(let i=0;i<32;i++)for(let j=0;j<24;j++)box(['#ffdfb7','#ffe5be','#ffe8ca'][(i*j+i+j)%3],2*i-31,-.06,2*j-23,1.982,.12,1.982)
 box(pale,0,5.8,-24,64.5,11.6,.46)
 box('#a2dcf6',-32,5.8,0,.38,11.6,48)
 for(let z=-24;z<=24;z+=2)box(blue,-31.75,5.8,z,.18,11.55,.12)
 for(let y of [1,4,7,10.8])box(blue,-31.72,y,0,.19,.15,48)
 for(let z=-24;z<=24;z+=6){
  box(pale,-31.6,5.8,z,.7,11.6,.55)
  box(wood,-31.17,8,z,.24,2,.42);box('#fffbd4',-31,8,z,.18,1.6,.34)
 }
 box(wood,-32,11.58,0,.9,.55,48.6);box(wood,0,11.58,-24,64.6,.55,.9)
 for(let x=-26;x<30;x+=7){
  box(teal,x,8.45,-23.64,3.3,5.9,.25)
  for(let i=0;i<5&&x<23;i++)box(oak,x+2+i*.54,8.45,-23.59,.28,5.9,.3)
  box(blue,x,10.72,-23.1,3.95,.26,.48);box('#fffce6',x,10.56,-23.1,3.8,.1,.42)
 }
 // Pinboards above the gallery
 for(const x of [-19,2,23]){
  box(wood,x,8.44,-23.37,5.4,2.96,.18)
  box('#edab63',x,8.44,-23.24,5.12,2.7,.12)
  for(let i=0;i<4;i++){
   const px=x-1.83+1.21*i,py=8.5+(i%2?.21:-.18)
   box([ivory,teal,orange,pale][i],px,py,-23.12,1.03,1.64,.08,0,0,(i-2)*.065)
   ball(blue,px,py+.66,-23.05,.075,.075,.075)
   for(let j=0;j<3;j++)box(i===1?pale:wood,px,py+.24-.24*j,-23.04,.67,.054,.035)
  }
 }
 // Gallery and staircase
 box(wood,0,5.19,-19,64,.52,10);box(pale,0,5.46,-19,64,.08,10)
 for(const sx of [-25,25])for(let i=0;i<22;i++)box(i%2?oak:pale,sx,(i+1)*.125,-3.25-i*.5,6,(i+1)*.25,.502)
 for(let x of [-28,-22,22,28]){
  for(let i=0;i<=11;i++)box(blue,x,1+i*.5,-3-i,.15,2,.15)
  for(let y of [1,1.96])box(y===1?teal:wood,x,y+2.75,-8.5,.21,.2,12.5,0,Math.atan(.5))
 }
 for(let [x,w] of [[-30,4],[0,44],[30,4]]){
  for(let i=0;i<=w;i+=2)box(blue,x-w/2+i,6.34,-14,.14,1.7,.14)
  for(let y of [5.95,7.16])box(y>6?wood:teal,x,y,-14,w,.18,.2)
 }
 // Coffee bar and bakery
 box(teal,4,2.55,-13.85,16,5,.4)
 box(oak,4,1,-11.6,14,2,1.6);block(4,-12.5,7.6,2.3)
 for(let i=0;i<35;i++)box(wood,-2.8+i*.4,1,-10.76,.14,2,.1)
 round(ivory,4,2.06,-11.6,14.4,.22,1.95)
 for(let i=0;i<18;i++)box(i%2?ivory:orange,-2.8+.8*i,4.62,-12.82,.8,.33,2,0,.15)
 sign('★   CAMPUS COFFEE',4,4.27,-11.63,9,1.24)
 box(blue,8,2.72,-11.66,2,1.2,1);box('#99bed1',8,2.6,-11.12,1.63,.55,.1)
 for(let i=0;i<9;i++)ball(i%2?wood:gold,-2+i*.58,2.32,-11.46,.26,.18,.36)
 for(let x of [4,5,6])drum(ivory,x,2.4,-11.42,.22,.5,.22)
 for(let x of [-4,12]){plant(x,0,-11.45,2);block(x,-11.45,1,1)}
 // Reading wall
 for(let i=0;i<5;i++){
  const z=-7.9+i*3.3
  box(wood,-31,3,z,1.1,6,3.24)
  for(let k=0;k<5;k++){
   box(oak,-30.68,1.12*k+.4,z,1.26,.17,3.2)
   for(let j=0;j<9;j++)box([orange,teal,pale,blue,gold,mint][(k+j*i+j)%6],-30.42,1.12*k+.88,z-1.3+j*.32,.68,.8-j%3*.08,.28)
  }
 }
 block(-31,0,1.5,9.9)
 box(teal,-31,3.75,12,.6,7.5,9)
 sign('★  NU CONNECT',-30.6,6.4,12,8,1.55,blue,ivory,pi/2)
 box(ivory,-30.6,3.9,12,.12,3.18,7)
 for(let i=0;i<4;i++)box([mint,gold,orange,teal][i],-30.48,3.9,10+i*1.36,.08,2.35,1.13)
 round(wood,-28.85,1,12,1.7,2,7,.28);round(ivory,-28.85,2,12,2,.26,7.25,.12);block(-29.75,12,2.36,4.15)
 plant(-28.8,2.12,14,.7);box(blue,-28.85,2.7,12,.24,1.15,1.8)
 // Circular garden
 for(let [r,y,c] of [[6.25,.02,wood],[5.96,.04,pale],[5.5,.06,'#e9ad70'],[3.67,.58,ivory],[3.34,1.1,'#925636']])drum(c,0,y/2,0,r,y,r)
 for(let i=0;i<20;i++){
  let a=i*pi/10,x=S(a),z=C(a)
  round(i%5?teal:orange,x*4,.56,z*4,1.25,.88,1.55,.18,a)
  round(mint,x*3.38,1.31,z*3.38,1.13,1.32,.46,.18,a)
  chairs.push([4.15*x,4.15*z,a+pi])
  ball(i%2?'#9dd744':'#449a4f',2.49*x,1.49,2.49*z,.62,.78,.62)
 }
 drum('#98502b',0,3.3,0,.59,5.8,.59)
 for(let i=0;i<9;i++){
  let a=i*pi*2/9
  drum('#a46332',1.15*S(a),4.72,1.15*C(a),.22,3.86,.22,a,.72)
  ball(['#62b93d','#8acf32','#459e46'][i%3],2.34*S(a),6.5+i%2*.7,2.34*C(a),1.97,1.78,1.96)
 }
 ball('#9cdb39',0,8,0,2.96,2.31,2.85)
 function table(x,z,y,index){
  const c=index%2?teal:orange
  box(index%2?'#a3d8c1':'#f8c18b',x,y+.03,z,7.56,.05,5.9)
  round(oak,x,y+1.49,z,5.96,.26,2.34,.12)
  for(let dx of [-2.42,2.42])for(let dz of [-.8,.8])box(wood,x+dx,y+.74,z+dz,.25,1.48,.25)
  for(let side of [-1,1])for(let dx of [-2.22,-.74,.74,2.22]){
   const X=x+dx,Z=z+side*1.88
   chairs.push([X,Z,side===1?0:pi])
   drum(wood,X,y+.46,Z,.17,.84,.17)
   round(c,X,y+.87,Z,1.18,.32,1.13,.14)
   round(c,X,y+1.43,Z+side*.49,1.2,1.18,.27,.13)
  }
  block(x,z,3.4,2.63)
  plant(x,y+1.62,z,.66)
  box(blue,x-1.62,y+1.68,z+.34,1.17,.11,.8);box(blue,x-1.62,y+2,z,1.18,.8,.1,0,-.18)
  box(ivory,x+1.6,y+1.7,z,.92,.15,.69,.23)
  drum(gold,x+.87,y+1.86,z,.14,.46,.14)
 }
 ;[[-16,-19],[-5,-19],[6,-19],[17,-19],[12,17],[24,16]].forEach(([x,z],i)=>table(x,z,level(x,z),i))
 for(const [x,z] of [[-30,21],[30,21],[30,-2],[-30,-12],[-29,7],[30,-20],[-30,-20],[0,-22],[19,-11],[-19,-11],[-9,18],[6,18]]){
  plant(x,level(x,z),z,1.85);block(x,z,1,1)
 }
 for(const x of [-15,-8,16]){
  box(wood,x,2.44,-13.95,.62,5,.64)
  round(teal,x,.56,-12.46,5,1.1,1.76,.25);round(mint,x,1.48,-13.23,5,1.8,.43,.2)
  for(const d of [-1.64,1.64])round(orange,x+d,1.41,-12.72,1,.88,.46,.21,.12,.22)
  block(x,-12.55,2.98,1.55)
  for(let i=-1;i<=1;i++)chairs.push([x+i*1.42,-12.2,pi])
 }
 buildPark({box,ball,drum,plant,round,block,sign,T,room})
 })
}
let local,seat,back,token,others=[],online=false,bar
export const hallSat=()=>!!seat
let hintUntil=0
function hint(text){
 hintUntil=performance.now()+1600
 bar.querySelector('button').textContent=text
}
function sit(){
 hintUntil=0
 if(!local)return
 if(!seat&&playMusic(local.b))return
 const {b}=local
 if(seat){Object.assign(b,back);seat=null}
 else{
  const dist=([x,z])=>Math.hypot(b.x-x,b.z-z)
  const near=chairs.filter(([x,z])=>level(x,z)===b.y&&!others.some(([,u,v,,s])=>s&&Math.hypot(x-u,z-v)<.5)).sort((a,c)=>dist(a)-dist(c))[0]
  if(!near||dist(near)>3){hint('เดินใกล้เก้าอี้ก่อน');return}
  back={x:b.x,z:b.z};seat={seat:near};[b.x,b.z]=near
 }
 bar.querySelector('button').textContent=seat?'E · ลุก':'E · นั่ง'
}
async function sync(){
 try{
  const requestedSeat=local.state[3]?seat:null
  const res=await fetch('/hall/sync',{method:'POST',body:JSON.stringify({token,state:local.state}),signal:AbortSignal.timeout(5000)})
  if(!res.ok)throw Error(res.status)
  const data=await res.json()
  if(data.seatTaken&&requestedSeat&&requestedSeat===seat){
   Object.assign(local.b,back)
   seat=null
   hint('ที่นั่งนี้มีคนแล้ว')
  }
  others=data.all.filter(([id])=>id!==data.me)
  if(!token&&!seat&&local.b.x===0&&local.b.z===7){
   for(let i=0;i<100;i++){
    const x=(i%10-5)*1.48,z=7+Math.floor(i/10)*1.4
    if(!others.some(([,a,b])=>Math.hypot(local.b.x-a,local.b.z-b)<1.2))break
    if(hallWalk(x,z))Object.assign(local.b,{x,z})
   }
  }
  token=data.token;online=true
  bar.firstChild.textContent='ออนไลน์ '+data.all.length+' / 100'
 }catch(e){
  online=false;others=[]
  bar.firstChild.textContent=e.message==='409'?'ห้องเต็ม · รอเข้า':'ออฟไลน์'
 }
 setTimeout(sync,online?150:3000)
}
export function hallTick(b,root,model,V,Q){
 b.y=level(b.x,b.z);root.position.y=b.y
 seatPose(root,model,seat,V,Q,b.y)
 const dir=new V(0,0,1).applyQuaternion(root.quaternion)
 local={b,state:[b.x,b.z,Math.atan2(dir.x,dir.z),seat?1:0]}
 if(bar){animatePark(b);return}
 bar=document.createElement('div');bar.id='hall-bar'
 bar.innerHTML='<span>กำลังเชื่อมต่อ</span><button>E · นั่ง</button><b>★ 0/5</b><button>มุมมอง</button>'
 document.body.append(bar)
 bar.querySelector('button').onclick=sit
 bar.lastChild.onclick=()=>window.dispatchEvent(new Event('hall-view'))
 addEventListener('keydown',e=>{if(e.code==='KeyE'&&!e.repeat)sit()})
 addEventListener('pagehide',()=>{if(token)navigator.sendBeacon('/hall/leave',JSON.stringify({token}))})
 sync()
}
if(hall)document.documentElement.classList.add('grand-hall')

let stars=[],fish=[],keys=[],audioCtx,activeNote=-1,found=0
function buildPark({box,ball,drum,plant,round,block,sign,T,room}){
 stars=[];fish=[];keys=[];found=0
 const pink='#ff8ca4',rose='#ffb4bf',aqua='#43ccde'
 // Wide promenade with inset mosaic borders
 for(const z of [-7.3,11.3])for(const dz of [-1.45,1.45]){
  box('#efb375',0,.011,z+dz,55,.018,.2)
  for(let i=-26;i<28;i+=2)box(teal,i,.025,z+dz,.31,.02,.31,pi/4)
 }
 for(const x of [-25,0,25])for(const side of [-1,1]){
  box('#efb375',x+side*1.65,.011,4, .18,.02,14)
 }
 for(const x of [-25,25])for(const i of [0,1,2])for(const side of [-1,1])
  box(teal,x+.35*side,.03,-1+i*1.25,.98,.03,.22,-side*.57)
 // Koi garden with a curved timber footbridge
 for(const [r,h,c] of [[6.55,.28,wood],[6.38,.39,ivory],[5.96,.44,aqua]])drum(c,16,h/2,3,r,h,r)
 for(let i=0;i<14;i++){
  const a=i*pi/7,x=16+4.96*C(a),z=3+4.96*S(a)
  if(Math.abs(z-3)<2)continue
  drum(i%2?'#47aa85':'#79c950',x,.47,z,.73,.05,.58,a)
  if(i%3)for(let j=0;j<6;j++)ball(j%2?pink:ivory,x+.22*S(j),.62,z+.22*C(j),.16,.2,.17)
 }
 for(let i=0;i<4;i++){
  const koi=new T.Group()
  for(const [x,w,h,d,c] of [[0,.58,.14,.23,i%2?orange:ivory],[-.61,.18,.11,.28,orange],[.24,.2,.16,.21,i%2?ivory:orange]]){
   const part=new T.Mesh(new T.Ball(1,9,6),new T.Material({color:c}))
   part.position.x=x;part.scale.set(w,h,d);koi.add(part)
  }
  room.add(koi);fish.push(koi)
 }
 for(let i=0;i<28;i++){
  const dx=-6.75+i*.5,y=level(16+dx,3),a=-.19*S(dx*pi/14)
  box(i%2?oak:'#f8c687',16+dx,y+.015,3,.49,.18,3.42,0,0,a)
  for(const z of [1.42,4.58]){
   box('#bc5035',16+dx,y+1.14,z,.53,.18,.18,0,0,a)
   if(i%3===0){box(wood,16+dx,y+.64,z,.2,1.25,.21);ball(gold,16+dx,y+1.32,z,.18,.18,.18)}
  }
 }
 // Flower beds and cherry trees
 function cherry(x,z,s){
  drum(teal,x,.25,z,2.55*s,.5,2.55*s)
  drum('#8ec950',x,.51,z,2.34*s,.1,2.34*s)
  block(x,z,2.55*s+.32,2.55*s+.32)
  drum('#915032',x,2.23*s,z,.35*s,4.36*s,.35*s)
  for(let i=0;i<7;i++){
   const a=i*2*pi/7
   ball([pink,rose,'#ff7192'][i%3],x+s*1.35*S(a),(4.33+i%2*.62)*s,z+s*1.35*C(a),1.7*s,1.52*s,1.69*s)
   for(let j=0;j<3;j++)ball([ivory,gold,pink][j],x+1.8*s*S(a+j*.19),.74,z+1.8*s*C(a+j*.19),.23,.25,.23)
  }
  ball(rose,x,5.85*s,z,1.98*s,1.52*s,1.98*s)
 }
 for(const p of [[-20,-2,1],[27,7.5,1.15],[-22,16,1.14],[-5,16,.85],[7,-3,.72]])cherry(...p)
 // Walkable piano stage
 drum(blue,-13,.042,3,6,.084,5.24)
 drum('#4f72b4',-13,.087,3,5.75,.022,5)
 for(let i=0;i<8;i++){
  const key=new T.Mesh(new T.Box(1.18,.12,4.65),new T.Basic({color:ivory}))
  key.position.set(-17.375+i*1.25,.17,3);room.add(key);keys.push(key)
  if(![2,6,7].includes(i))round('#19335d',key.position.x+.625,.31,2,.66,.2,2.5)
 }
 for(const x of [-17.3,-8.7]){
  round(blue,x,1.38,-.62,1.55,2.76,1.44,.19);block(x,-.62,1.13,1)
  for(const y of [.78,2]){
   drum(gold,x,y,.13,.54,.12,.54,0,pi/2);drum('#22304c',x,y,.21,.38,.11,.38,0,pi/2)
  }
 }
 sign('♫  MUSIC WALK',-13,1.54,-.7,6.8,1.57,blue)
 block(-13,-.7,3.5,.44)
 // Conversation nook
 round('#86cbbb',-13,.06,17,9,.1,7,.04)
 for(const side of [-1,1]){
  const z=17+side*2.22
  round(orange,-13,.56,z,6,1.05,1.74,.32)
  round('#ff9d51',-13,1.28,z+.75*side,6,1.65,.51,.23)
  for(let i=-1;i<=1;i++)chairs.push([-13+i*1.67,z,side>0?0:pi])
  block(-13,z,3.45,1.25)
 }
 round(oak,-13,.76,17,3.3,.27,1.32,.13);box(wood,-13,.38,17,2,.76,1)
 plant(-13,.91,17,.54);block(-13,17,2,.9)
 // Pickups use a transparent star sprite that faces the camera
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const ctx=cv.getContext('2d');ctx.beginPath()
 for(let i=0;i<10;i++){const a=i*pi/5,r=i%2?29:56;ctx.lineTo(64+r*S(a),64-r*C(a))}
 ctx.closePath();ctx.lineJoin='round';ctx.strokeStyle='#fff';ctx.lineWidth=10;ctx.stroke();ctx.fillStyle='#ffb100';ctx.fill()
 const tex=new T.Texture(cv);tex.colorSpace='srgb';tex.needsUpdate=true
 for(const [x,z] of [[-25,-1],[0,-18],[16,3],[-13,4],[0,18]]){
  const m=new T.Mesh(new T.Box(1.86,1.86,.001),new T.Basic({map:tex,alphaTest:.44}))
  m.rotation.set(-.6,.465,0,'YXZ');m.position.set(x,level(x,z)+1.6,z);room.add(m);stars.push(m)
  drum(gold,x,level(x,z)+.12,z,.77,.04,.77)
 }
}
function noteAt(b){
 return Math.abs(b.z-3)<2.34&&Math.abs(b.x+13)<5?Math.floor((b.x+18)/1.25):-1
}
function enableAudio(){
 if(!hall||!window.AudioContext)return
 audioCtx??=new AudioContext()
 if(audioCtx.state==='suspended')audioCtx.resume().catch(()=>{})
}
if(hall)for(const type of ['keydown','pointerdown'])addEventListener(type,enableAudio,{passive:true})
function tone(index,delay=0){
 if(!audioCtx)return
 const oscillator=audioCtx.createOscillator(),volume=audioCtx.createGain(),t=audioCtx.currentTime+delay
 oscillator.frequency.value=[262,294,330,349,392,440,494,523][index]
 volume.gain.setValueAtTime(.0001,t);volume.gain.exponentialRampToValueAtTime(.14,t+.015);volume.gain.exponentialRampToValueAtTime(.0001,t+.68)
 oscillator.connect(volume).connect(audioCtx.destination);oscillator.start(t);oscillator.stop(t+.7)
}
function playMusic(b){
 const n=noteAt(b)
 if(n<0)return false
 tone(n);return true
}
function animatePark(b){
 const t=performance.now()/1000
 fish.forEach((f,i)=>{
  const a=t*(.42+i*.05)+i*pi/2,r=2.6+i*.46
  f.position.set(16+r*C(a),.49,3+r*S(a));f.rotation.y=-a-pi/2
 })
 const n=noteAt(b)
 if(n!==activeNote){
  if(activeNote>=0)keys[activeNote].material.color.set(ivory)
  if(n>=0){keys[n].material.color.set(gold);tone(n)}
  activeNote=n
 }
 const label=seat?'E · ลุก':n>=0?'E · เล่นโน้ต':'E · นั่ง'
 if(performance.now()>hintUntil&&bar.querySelector('button').textContent!==label)bar.querySelector('button').textContent=label
 stars.forEach((m,i)=>{
  if(!m.visible)return
  const p=m.position
  p.y=level(p.x,p.z)+1.74+.23*S(t*2+i)
  if(Math.hypot(p.x-b.x,p.z-b.z)<1.24){
   m.visible=false;found++
   bar.querySelector('b').textContent=found===5?'★ ครบ 5 ดวง':'★ '+found+'/5'
   tone(4);tone(7,.13)
  }
 })
}
