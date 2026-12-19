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
