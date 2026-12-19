# NU Connect Mobile — กู้จาก Vercel

ชุดนี้กู้จาก https://nu-connect-mobile.vercel.app/ (deployment dpl_E8Zo9YpYneKzcWJZZ9EMqeEf2esP)
ประกอบด้วย HTML, JavaScript ที่ build แล้ว, CSS และโมเดล GLB ทั้ง 12 ไฟล์
ตรวจ SHA-1 ของไฟล์ใน assets ตรงกับรายการ deployment

## เปิดเล่น
ติดตั้ง Node.js แล้วเปิด Terminal ในโฟลเดอร์นี้

```sh
npm run dev
```

เปิด http://localhost:5173
หากเล่นบนมือถือใน Wi-Fi เดียวกัน ให้เปิด http://IP-เครื่องคอม:5173
อาจต้องอนุญาตพอร์ต 5173 ในไฟร์วอลล์

ไม่มี dependencies ที่ต้องติดตั้งเพิ่มเติม

## ขอบเขตการกู้
JavaScript เป็นไฟล์ที่ build และย่อแล้ว ยังไม่มีซอร์ส React/TypeScript ต้นฉบับจาก deployment นี้
server.cjs และ package.json จัดทำเพิ่มเพื่อเปิดเกมในเครื่อง

## Study Room
เปิด http://localhost:5173/?room หลังรัน npm run dev ด้วย Node 22
กด E ใกล้เก้าอี้เพื่อนั่งและลุก หรือกดบริเวณหน้ากระดานเพื่อขยายจอ กดดูจอได้ขณะนั่ง

ติวเตอร์เปิด https://nu-study-live.vercel.app/?room แล้วเลือกสร้างลิงก์ → คัดลอกลิงก์ ส่งให้ผู้เรียนโดยตรง ลิงก์มีสิทธิ์ฟังเสียงและดูภาพจนจบห้อง กดลองดูเพื่อทดสอบด้วยแท็บผู้ชม (ควรปิดเสียงป้องกันเสียงสะท้อน)
กดเปิดไมค์และแชร์หน้าจอแยกกัน เลือกทั้งหน้าจอในตัวเลือกของระบบหากรองรับ ปิดการแจ้งเตือนส่วนตัวก่อนแชร์ ใช้ดูจอเพื่อเขียนทับภาพหรือเขียนบนกระดานเปล่า จบห้องจะล้างกระดานและหยุดแทร็กทั้งหมด
ใช้ PeerJS 1.5.5 และ PeerJS Cloud เพื่อจับคู่ WebRTC ไม่มีระบบบันทึกบทเรียน ต้องเชื่อมต่ออินเทอร์เน็ต เครือข่ายที่บล็อก WebRTC อาจใช้งานไม่ได้ การเดินและนั่งเป็นสถานะในแต่ละเครื่อง

## กระดานสดผ่านเว็บ
เปิดห้องแล้วกดสร้างลิงก์ ส่งลิงก์ผู้เรียนที่มี #watch ให้ผู้เรียน เปิดกระดานสดเพื่อแชร์รูป PNG/JPEG/WebP และวาดทับ ล้างหมึกจะแยกจากการเอารูปออก เปิดปิดไมค์ในกระดานได้ รูปที่เลือกจะส่งให้ทุกคนในห้อง รวมถึงผู้ที่เข้ามาทีหลังระหว่างที่รูปยังอยู่
การแชร์ทั้งจอขึ้นอยู่กับ getDisplayMedia ของเบราว์เซอร์ หากไม่มีจะใช้กระดานสดแทน การแชร์รูปเป็นภาพนิ่ง เปิดเว็บค้างไว้ระหว่างสอน

## สมุด PDF
ใช้เบราว์เซอร์รุ่นปัจจุบันที่รองรับ WebRTC และเปิดผ่าน HTTPS หรือ localhost เลือกสร้างลิงก์ แล้วคัดลอกให้ผู้เรียน กดกระดาน · PDF → เปิด PDF หรือ ลอง PDF เพื่อใช้โจทย์ตัวอย่าง 2 หน้า เปิดไมค์แล้วอนุญาต ผู้เรียนเปิดลิงก์ กดฟังเสียงและดูจอ
กด + หรือ − แล้วเลือกเลื่อนเพื่อขยับกระดาษ กดตัวเลขเปอร์เซ็นต์เพื่อพอดีหน้า โหมดเฉพาะปากกาสำหรับอุปกรณ์ที่รายงานปลายปากกาเป็น pen ใช้นิ้วเลื่อนหน้าได้ หากใช้ปากกาที่ระบบมองเป็นนิ้วให้ปิดโหมดนี้
ไฟล์ PDF ต้นฉบับอ่านบนเครื่องติวเตอร์ ผู้เรียนได้รับภาพส่วนที่แสดงและหมึกผ่าน WebRTC ใช้ไฟล์ไม่ล็อกรหัส ลายเส้นแต่ละหน้าเก็บในหน่วยความจำเท่านั้น การปิด PDF เปลี่ยนไฟล์ จบห้อง รีโหลด หรือออกจากหน้าเว็บจะล้างโน้ต ปิดหน้าต่างกระดานเพื่อกลับเกมได้โดยไม่ปิดไฟล์

## Grand Hall
ใช้ Node.js 22 รัน npm start แล้วเปิด http://localhost:5173/?hall
เพื่อนในเครือข่ายเดียวกันใช้ IP ของเครื่องที่เปิดเซิร์ฟเวอร์แทน localhost ถ้าไฟร์วอลล์อนุญาต
กด WASD หรือใช้จอย เดินใกล้เก้าอี้แล้วกด E นั่งหรือลุก ซูมด้วย + และ -
เดินเก็บดาว 5 ดวง ข้ามสะพาน และเหยียบคีย์เปียโนเพื่อเล่นเสียง ปุ่มมุมมองใช้สลับภาพรวมกับกล้องตามตัวละคร
โถงใช้เซิร์ฟเวอร์ Node เดียว เก็บตำแหน่งชั่วคราวในหน่วยความจำ ไม่มีบัญชีหรือระบบห้องส่วนตัว ใช้ในเครือข่ายที่เชื่อถือได้
ทดสอบเซิร์ฟเวอร์แยกด้วย node test-hall.cjs

## Supabase
Node 22, npm ci, npm start. Microsoft login is paused. Guest identity uses a signed HttpOnly cookie for 30 days. Logout clears the browser cookie. Positions and seat leases stay in Node memory. Profiles, room records, messages and invitations use Supabase. Rooms expire from discovery after 75 seconds without a heartbeat.
Set SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, CAMPUS_KEY (random 32 bytes encoded as hex) and NU_ORIGIN in the server environment. Keep .env private. For a new database apply the migration and insert only the SHA-256 digest of the UTF-8 CAMPUS_KEY into nu_campus.access_key.digest as bytea. Do not expose nu_campus via the Data API.
