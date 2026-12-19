// Local demo transport for the same join/broadcast messages used on Supabase.
const {WebSocketServer}=require('ws')
const grants=new Map()
function grant(uid,topic){
 grants.set(uid+':realtime:'+topic,Date.now()+30000)
}
function attach(server,campus){
 const hub=new WebSocketServer({server,path:'/realtime/v1/websocket',maxPayload:1100000})
 hub.on('connection',(ws,req)=>{
  const uid=campus.user(req)?.uid
  if(!uid||req.headers.origin!=='http://'+req.headers.host)return ws.close()
  ws.on('message',raw=>{
   try{
    const m=JSON.parse(raw)
    if(m.event==='phx_join'){
     const key=uid+':'+m.topic
     if(!(grants.get(key)>Date.now()))return ws.close()
     grants.delete(key)
     ws.topic=m.topic
     return ws.send(JSON.stringify({topic:m.topic,event:'phx_reply',payload:{status:'ok'},ref:m.ref}))
    }
    if(!ws.topic||m.topic!==ws.topic||m.event!=='broadcast')return
    for(const other of hub.clients)if(other!==ws&&other.topic===ws.topic&&other.readyState===1&&other.bufferedAmount<1500000)other.send(raw.toString())
   }catch{ws.close()}
  })
  ws.on('error',()=>ws.terminate())
 })
 setInterval(()=>{for(const [key,t] of grants)if(t<Date.now())grants.delete(key)},30000).unref()
}
module.exports={grant,attach}
