const fs=require('fs'),path=require('path'),crypto=require('crypto')
const root=__dirname
const {PGlite}=require('@electric-sql/pglite')
const db=new PGlite()
process.env.CAMPUS_KEY=crypto.randomUUID()
const samples=[
 ['ฟ้า','Calculus · ลิมิตและอนุพันธ์','สอบเสร็จแล้ว 🎉','เย็นนี้ไปอ่านหนังสือที่ห้องสมุดกันไหม'],
 ['เหนือ','English Conversation','ฝึกพูดกันไหม?','ส่งหัวข้อฝึกพูดให้แล้วนะ'],
 ['ต้น','Python เบื้องต้น','กาแฟสักแก้ว ☕','ได้เลย เดี๋ยวช่วยดูโค้ดให้'],
 ['มะลิ','เคมี · พันธะเคมี','ติวเคมี 18.00','เจอกันในห้องติวตอนหกโมงนะ'],
 ['พิม','ซ้อมพรีเซนต์งาน'],['นนท์','สถิติสำหรับมือใหม่']
].map(([name,title,note,message])=>({name,title,note,message,id:crypto.randomUUID()}))
const bios=[
 ['วิทยาศาสตร์','คณิตศาสตร์',3,'ชอบแก้โจทย์และอ่านหนังสือที่หอสมุด'],
 ['มนุษยศาสตร์','ภาษาอังกฤษ',4,'ชวนฝึกพูดภาษาอังกฤษหลังเลิกเรียน'],
 ['วิทยาศาสตร์','วิทยาการคอมพิวเตอร์',2,'เขียน Python และทำเกมเล็ก ๆ'],
 ['วิทยาศาสตร์','เคมี',3,'ชอบสรุปเคมีเป็นภาพ'],
 ['บริหารธุรกิจ เศรษฐศาสตร์และการสื่อสาร','นิเทศศาสตรบัณฑิต',2,'กำลังฝึกพูดหน้าชั้น'],
 ['วิทยาศาสตร์','สถิติประยุกต์และการวิเคราะห์ข้อมูล',4,'สนใจการวิเคราะห์ข้อมูล']
]
const replies=['ไปสิ เจอกันตรงไหนดี','ขอบคุณนะ ฝึกกันกี่โมงดี','ขอบคุณ ลองรันอีกทีแล้วผ่านเลย','ต้องเตรียมอะไรบ้าง']
const answers=['ชั้นสอง ตรงโต๊ะริมหน้าต่างนะ','หนึ่งทุ่มนะ สักครึ่งชั่วโมง','เยี่ยมมาก ไว้ลองโจทย์ต่อไปกัน','เตรียมแค่กระดาษกับปากกาก็พอ']
async function seed(){
 for(const [i,x] of samples.entries()){
  await db.query('insert into nu_campus.players(id,name,avatar) values($1,$2,$3)',[x.id,x.name,i%2])
  await db.query("insert into nu_campus.accounts(uid,login,salt,verifier,profile,paid_until) values($1,$2,'','', '{}',now()+interval '1 month')",[x.id,'sample:'+i])
  if(x.note)await db.query('insert into nu_campus.notes(author,content) values($1,$2)',[x.id,x.note])
  if(i>=4)continue
  const {rows}=await db.query("insert into nu_campus.rooms(owner,name,friends_only,started,locked,updated) values($1,$2,$3,$4,$5,'infinity') returning id",[x.id,x.title+' · Demo',i===2,i%2===1,i===3])
  x.room=rows[0].id
  if(i===1)await db.query('update nu_campus.rooms set secret=$1 where id=$2',[crypto.createHmac('sha256',process.env.CAMPUS_KEY).update('room-password:2468').digest('hex'),x.room])
 }
}
const seeded=new Map()
function ensureSamples(uid){
 if(!seeded.has(uid))seeded.set(uid,welcome(uid).catch(err=>{seeded.delete(uid);throw err}))
 return seeded.get(uid)
}
async function welcome(uid){
 for(const [i,x] of samples.entries()){
  if(i===5)break
  await call(x.id,'friends',{op:'request',peer:uid})
  if(!x.note)continue
  await call(uid,'friends',{op:'accept',peer:x.id})
  if(i===2)await call(uid,'send',{to:x.id,text:'ติดโจทย์ Python นิดหน่อย ช่วยดูให้หน่อยได้ไหม'})
  await call(x.id,'send',{to:uid,text:x.message})
  await call(uid,'send',{to:x.id,text:replies[i]})
  await call(x.id,'send',{to:uid,text:answers[i]})
 }
}
async function call(id,op,args={}){
if(op==='demoStudent'||op==='demoTutor'){
 return db.transaction(async tx=>{
  await tx.exec('set local role none')
  const query=op==='demoStudent'?
   "update nu_campus.accounts set demo_until=paid_until,demo_renew=renew,paid_until=null,renew=false where uid=$1 and paid_until>now() and not exists(select from nu_campus.rooms where owner=$1 and updated>now()-interval '75 seconds')":
   "update nu_campus.accounts set paid_until=demo_until,renew=demo_renew,demo_until=null where uid=$1 and demo_until>now() and paid_until is null"
  return (await tx.query(query,[id])).affectedRows===1
 })
}
const fn=op==='friends'?'nu_friends':op==='feed'?'nu_room_feed':['motion','leave'].includes(op)?'nu_motion':'nu_campus_api'
try{const result=(await db.query('select public.'+fn+'($1,$2,$3) v',[id,op,args])).rows[0].v;if(op==='profile'||(op==='account'&&result?.profile))await ensureSamples(id)
 if(op==='account'&&result)result.canRestore=(await db.query('select nu_campus.demo_restore($1) v',[id])).rows[0].v
 if(op==='state'){
  const ids=[...new Set([...result.notes.map(n=>n.id),...result.messages.flatMap(m=>[m.from,m.to])])]
  result.faces=Object.fromEntries((await db.query("select * from nu_campus.demo_faces($1::uuid[])",[ids])).rows.map(x=>[x.id,x.avatar]))
  samples.forEach((x,i)=>{result.faces[x.id]=i%4})
 }
 if(op==='friends'||op==='state')for(const person of op==='friends'?result:result.people){
  const index=samples.findIndex(x=>x.id===person.id)
  if(index>=0)person.demoBio=bios[index]
 }
 return result}catch(e){throw Error(e.code)}
}
async function start(){
await db.exec('create role anon; create role authenticated')
for(const file of fs.readdirSync(root+'/supabase/migrations').sort())await db.exec(fs.readFileSync(root+'/supabase/migrations/'+file,'utf8'))
await db.exec(`
 alter table nu_campus.accounts add column demo_until timestamptz, add column demo_renew boolean;
 create function nu_campus.demo_restore(who uuid) returns boolean language sql security definer set search_path='' as $$
 select exists(select from nu_campus.accounts where uid=who and demo_until>now() and paid_until is null) $$;
 create function nu_campus.demo_faces(ids uuid[]) returns table(id uuid,avatar int) language sql security definer set search_path='' as $$
 select id,avatar from nu_campus.players where id=any(ids) $$;
`)
await seed()
await db.exec("insert into nu_campus.access_key values (sha256(convert_to('test','UTF8')));set role anon")
await db.query("select set_config('request.headers',$1,false)",[JSON.stringify({'x-campus-key':'test'})])
process.env.NU_DEMO='1'
process.env.NU_LOCAL_FIXTURES='1'
setInterval(()=>db.exec("reset role; delete from nu_campus.rooms where updated<=now()-interval '75 seconds';set role anon"),15000)
require.cache[require.resolve(root+'/db.cjs')]={exports:call,loaded:true}
process.env.PORT ||= '5198'
require('./server.cjs')
}
start().catch(e=>{console.error(e.message);process.exit(1)})

