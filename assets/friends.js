import {hall,hallWalk,hallPresence,currentSeat,level} from './hall.js'
import {indoor,walk} from '/classroom.js'
import {seatPose,isSeated,releaseSeat} from '/lesson.js'
const zone=hall?'hall':indoor?new URLSearchParams(location.search).get('id'):'plaza'
const tab=crypto.randomUUID(),peers=new Map()
let latest,started=false,first=true,lastOk=0,notify=()=>{},leaving=false
const slots=['Hair','Face','Top','Bottom','Shoes']
export function cloneRig(source){
 const copy=source.clone(true),nodes=new Map()
 function pair(a,b){nodes.set(a,b);a.children.forEach((child,i)=>pair(child,b.children[i]))}
 pair(source,copy)
 for(const [a,b] of nodes)if(a.isSkinnedMesh){
  b.skeleton=a.skeleton.clone()
  b.skeleton.bones=a.skeleton.bones.map(bone=>nodes.get(bone))
  b.bind(b.skeleton,a.bindMatrix)
 }
 return copy
}
export function subscribe(fn){notify=fn;fn([...peers.values()]);return ()=>{notify=()=>{}}}
function receive(rows){
 const ids=new Set()
 let changed=false
 for(const [id,x,z,yaw,sat,avatar,move,...colors] of rows){
  ids.add(id)
  const key=id+':'+avatar+':'+colors.join(',')
  let p=peers.get(id)
  if(!p||p.key!==key){
   p={id,key,avatar,outfit:Object.fromEntries(slots.map((k,i)=>[k,colors[i]])),x,z,yaw}
   peers.set(id,p);changed=true
  }
  Object.assign(p,{tx:x,tz:z,angle:yaw,sat,move})
 }
 for(const id of peers.keys())if(!ids.has(id)){peers.delete(id);changed=true}
 if(changed)notify([...peers.values()])
}
export function follow(p,root,model,mixer,clips,action,dt,V,Q){
 const alpha=p.sat||Math.hypot(p.tx-p.x,p.tz-p.z)>5?1:1-Math.exp(-11*dt)
 p.x+=(p.tx-p.x)*alpha;p.z+=(p.tz-p.z)*alpha
 p.yaw+=Math.atan2(Math.sin(p.angle-p.yaw),Math.cos(p.angle-p.yaw))*alpha
 const y=hall?level(p.x,p.z):0
 root.position.set(p.x,y,p.z);root.rotation.y=p.yaw
 const name=p.sat?'Idle':['Idle','Walk','Run'][p.move]
 const clip=clips.find(c=>c.name===name)||clips.find(c=>c.name==='Idle')
 if(clip&&action.current?.getClip()!==clip){
  action.current?.fadeOut(.12);action.current=mixer.clipAction(clip).reset().fadeIn(.12).play()
 }
 mixer.update(dt)
 seatPose(root,model,p.sat?{seat:[p.x,p.z,p.angle-Math.PI]}:null,V,Q,y)
}
const send=(action,pose)=>fetch('/api/'+action,{method:'POST',headers:{'X-NU':'1','Content-Type':'application/json'},body:JSON.stringify({tab,zone,pose}),keepalive:action==='leave',signal:AbortSignal.timeout(5000)})
async function sync(){
 if(leaving)return
 const {pose,seat,id,b}=latest
 const start=performance.now()
 let delay=180
 try{
  const r=await send('motion',pose)
  if(!r.ok)throw Error()
  const data=await r.json()
  if(data.full){delay=3000;receive([]);hallPresence([],'ห้องเต็ม · รอเข้า');return}
  lastOk=Date.now()
  if(data.seatTaken&&indoor&&seat&&seat===isSeated(id))releaseSeat(id)
  if(hall)hallPresence(data.all,'ออนไลน์ '+(1+data.all.length)+' / 100',data.seatTaken?seat:null)
  if(first&&!seat&&!pose[5]){
   const clear=(x,z)=>data.all.every(([,a,c])=>Math.hypot(x-a,z-c)>1.25)
   for(let i=1;i<=100&&!clear(b.x,b.z);i++){
    const x=pose[0]+(i%2?1:-1)*Math.ceil((i%10)/2)*1.45,z=pose[1]+Math.floor(i/10)*1.5
    if((hall?hallWalk(x,z):indoor?walk(x,z):Math.abs(x)<4&&z<6)&&clear(x,z)){b.x=x;b.z=z}
   }
  }
  first=false;receive(data.all)
  if(!data.all.length&&!pose[5])delay=850
 }catch{
  delay=1600
  if(Date.now()-lastOk>6000){receive([]);if(hall)hallPresence([],'ออฟไลน์')}
 }finally{setTimeout(sync,Math.max(45,delay-(performance.now()-start)))}
}
export function broadcast(b,root,id,move,outfit,V){
 if(!zone)return
 const d=new V(0,0,1).applyQuaternion(root.quaternion)
 const seat=hall?currentSeat():indoor?isSeated(id):null
 const pose=[b.x,b.z,Math.atan2(d.x,d.z),+!!seat,id,seat?0:move,...slots.map(k=>outfit[k]||0)].map(v=>Math.round(v*100)/100)
 latest={pose,seat,id,b}
 if(!started){started=true;sync()}
}
addEventListener('pagehide',()=>{leaving=true;if(started)send('leave').catch(()=>{})})
addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
