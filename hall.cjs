const {randomUUID}=require('node:crypto')
const players=new Map()
let seq=0
module.exports=function hall(req,res,path){
 const send=(code,data)=>res.writeHead(code,{'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(data))
 if(req.method!=='POST'||req.headers['sec-fetch-site']==='cross-site')return send(403,null)
 let body=''
 req.on('data',data=>{if(body.length<512)body+=data})
 req.on('end',()=>{
  let input
  try{input=JSON.parse(body)}catch{return send(400,null)}
  const {token,state}=input||{}
  if(path==='/hall/leave'){players.delete(token);return send(200,null)}
  if(!Array.isArray(state)||state.length!==4||!state.every(Number.isFinite)||Math.abs(state[0])>32||Math.abs(state[1])>24||Math.abs(state[2])>Math.PI+.01||![0,1].includes(state[3]))return send(400,null)
  const now=Date.now()
  for(const [key,p] of players)if(now-p.time>15000)players.delete(key)
  let id=token,p=players.get(id)
  if(!p){
   if(players.size>=100)return send(409,null)
   id=randomUUID();p={n:++seq};players.set(id,p)
  }
  const next=[p.n,...state.map(v=>Math.round(v*100)/100)]
  const seatTaken=next[4]===1&&Array.from(players.values()).some(other=>
   other!==p&&other.state[4]===1&&Math.hypot(other.state[1]-next[1],other.state[2]-next[2])<.5)
  p.time=now
  p.state=seatTaken?[p.n,p.state?.[1]??0,p.state?.[2]??7,0,0]:next
  send(200,{token:id,me:p.n,seatTaken,all:Array.from(players.values(),v=>v.state)})
 })
}
