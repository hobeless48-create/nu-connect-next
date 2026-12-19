const http=require('node:http'),assert=require('node:assert/strict')
const hall=require('./hall.cjs')
const server=http.createServer((req,res)=>hall(req,res,req.url))
server.listen(0,'127.0.0.1',async()=>{
 try{
 const send=async(token,path='/hall/sync',state=[0,7,0,0])=>{
  const r=await fetch('http://127.0.0.1:'+server.address().port+path,{method:'POST',body:JSON.stringify({token,state})})
  return [r.status,await r.json()]
 }
 const players=await Promise.all(Array.from({length:100},()=>send()))
 const tokens=players.map(([,p])=>p.token)
 assert.equal(new Set(tokens).size,100)
 for(let i=0;i<10;i++){
  const updates=await Promise.all(tokens.map(t=>send(t)))
  assert(updates.every(([status,p])=>status===200&&p.all.length===100))
 }
 assert.equal((await send())[0],409)
 await send(tokens[0],'/hall/leave')
 assert.equal((await send())[1].all.length,100)
 const sit=t=>send(t,'/hall/sync',[0,4.15,0,1])
 const race=await Promise.all(tokens.slice(1,3).map(sit))
 assert.equal(race.filter(([,p])=>p.seatTaken).length,1,'exactly one player must lose a simultaneous seat claim')
 const loser=race.findIndex(([,p])=>p.seatTaken)
 await send(tokens[2-loser])
 assert.equal((await sit(tokens[1+loser]))[1].seatTaken,false)
 for(const state of [[0,0,0,2],[33,0,0,0],[0,25,0,0],[0,0,1e308,0]]){
  assert.equal((await send(tokens[3],'/hall/sync',state))[0],400)
 }
 console.log('PASS simultaneous seat reservation, release, invalid states')
 console.log('PASS 100 clients, 1000 updates, 101st rejected, released slot reused')
 }finally{server.close()}
})
