const campus=require('../campus.cjs'),hall=require('../hall.cjs')
module.exports=(req,res)=>{
 const path=new URL(req.url,'https://localhost').pathname
 if(path==='/hall/sync'||path==='/hall/leave'){
  if(!campus.user(req))return res.writeHead(401).end()
  return hall(req,res,path)
 }
 return campus.handle(req,res,path)
}
