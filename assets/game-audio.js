const key='nu-game-sound'
let ctx,noise,enabled=localStorage.getItem(key)!=='off'
let lastX,lastZ,seated,nextStep=0,left=false
function unlock(){
 if(!enabled||!window.AudioContext)return
 try{
  ctx??=new AudioContext()
  if(ctx.state==='suspended'||ctx.state==='interrupted')ctx.resume().catch(()=>{})
 }catch{}
}
for(const event of ['pointerdown','touchend','keydown'])window.addEventListener(event,unlock,{passive:true})
export function gameAudio(){
 return enabled&&!document.hidden&&ctx?.state==='running'?ctx:null
}
export function soundControl(button){
 function label(){
  button.textContent=enabled?'เสียงในเกม · เปิด':'เสียงในเกม · ปิด'
  button.setAttribute('aria-pressed',String(enabled))
 }
 label()
 button.onclick=()=>{
  enabled=!enabled
  localStorage.setItem(key,enabled?'on':'off')
  label()
  if(enabled)unlock()
  else ctx?.suspend().catch(()=>{})
 }
}
function effect(pitch,volume,duration,rising=false){
 const t=ctx.currentTime
 if(!noise){
  noise=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.25),ctx.sampleRate)
  const samples=noise.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
 }
 const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
 source.buffer=noise
 filter.type='bandpass'
 filter.frequency.setValueAtTime(pitch*7,t)
 filter.frequency.exponentialRampToValueAtTime(pitch*(rising?14:3),t+duration)
 source.connect(filter)
 const body=ctx.createOscillator()
 body.frequency.setValueAtTime(pitch,t)
 body.frequency.exponentialRampToValueAtTime(pitch*(rising?1.55:.48),t+duration)
 for(const [node,level] of [[filter,volume*1.8],[body,volume*.58]]){
  const gain=ctx.createGain()
  gain.gain.setValueAtTime(0,t)
  gain.gain.linearRampToValueAtTime(level,t+.006)
  gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
  node.connect(gain).connect(ctx.destination)
 }
 source.start(t);body.start(t);body.stop(t+duration)
}
export function footsteps(x,z,move,sitting,indoor){
 const distance=Math.hypot(x-lastX,z-lastZ)
 lastX=x;lastZ=z
 const changed=seated!==undefined&&seated!==sitting
 seated=sitting
 if(!gameAudio())return
 const volume=indoor?.042:.085
 if(changed){effect(sitting?128:155,volume,.23,!sitting);nextStep=ctx.currentTime+.2;return}
 if(sitting||!move||!(distance>.0001&&distance<2)||ctx.currentTime<nextStep)return
 left=!left
 const run=move===2
 effect((left?175:155)+Math.random()*10,volume*(run?1.25:1),run?.105:.14)
 nextStep=ctx.currentTime+(run?.235:.36)
}
