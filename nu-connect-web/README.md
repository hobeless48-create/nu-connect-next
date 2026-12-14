# NU CONNECT — Interactive 2.5D Campus Social Web Prototype

เว็บแอปต้นแบบสำหรับนิสิตมหาวิทยาลัยนเรศวร (ม.นเรศวร) แนว **LINE PLAY / 2.5D Campus Plaza** พร้อมระบบตัวละคร **2D Skeletal Rig 10 กระดูก (60 FPS)**, มินิเกมหมากรุกสากล 8×8 & UNO Party, ระบบจับคู่ตามความสนใจ, แชตซิงก์ข้ามแท็บ, เสียงเอฟเฟกต์ Web Audio และหน้าจอแบบ Mobile-First

> **หมายเหตุ:** ข้อมูลนิสิต NPC, คูปองคาเฟ่ และสถานะห้องในเวอร์ชันนี้เป็นข้อมูลจำลอง (`src/data/mockCampusData.ts`) เพื่อใช้เดโมและต่อยอดเชื่อม Backend จริง

---

## 1. เริ่มรันโปรเจกต์ (Quick Start)

**ความต้องการระบบ:** Node.js `v20+` (ทดสอบบน `Node v22` / `npm 10`)

```bash
git clone https://github.com/kitnongton01/nu-connect.git
cd nu-connect/nu-connect-web
npm install
npm run dev
```

คำสั่งอื่นๆ:
- `npm run build` — ตรวจ TypeScript (`tsc -b`) และบิลด์ไฟล์พร้อมขึ้นเว็บลง `dist/` (ใช้ `base: './'` เปิดจาก subpath ได้ทันที)
- `npm run preview` — พรีวิวไฟล์บิลด์จาก `dist/` แบบเดียวกับโปรดักชัน

**ข้อมูลเดโมที่ใช้ทดสอบบ่อย:**
- รหัสผ่านเข้าห้องชมรมบอร์ดเกม (`ชมรมบอร์ดเกม 🔒`): **`NU2026`**
- กดปุ่ม **เริ่มเดโมใหม่** บนแถบด้านบนเพื่อรีเซ็ต Onboarding กลับไปหน้าสร้างตัวตน 3 ขั้นตอนได้ทุกเมื่อ

---

## 2. ฟีเจอร์ที่มีครบแล้วในเวอร์ชันนี้

- **Onboarding 3 ขั้นตอน:** ตั้งชื่อเล่น/คณะ/ชั้นปี → เลือกแท็กความสนใจและเป้าหมายวันนี้ → เลือกชุดเริ่มต้นแบบสด (บันทึกใน `localStorage`)
- **2.5D Campus Plaza & Mobile Controls:** เดินด้วยการคลิกพื้น, คีย์บอร์ด `WASD`/ลูกศร และ **360° Thumb Joystick** บนมือถือ พร้อมระบบชนสิ่งกีดขวางและสลับ 3 ห้อง (`ลานน้ำพุ`, `โซนติวหอสมุด`, `ชมรมบอร์ดเกม 🔒`)
- **2D Skeletal Rig 10 กระดูก (`Spine 2D style` + Live2D Look-At):**
  - แอนิเมชัน `idle` (หายใจ + กะพริบตาอัตโนมัติแยกจังหวะต่อตัว + ผมแกว่ง), `walk` (ก้าวขา-แกว่งแขนสลับเฟส + ฝุ่นฝีเท้า), `wave` (โบกมือ), `jump` (กระโดด)
  - ปุ่มท่าทางด่วน `👋 โบกมือ`, `🎉 กระโดด` และรีแอ็กชันลอยบนหัว (`❤️`, `✨`, `🔥`, `☕`, `🎵`)
  - ในหน้า **แต่งตัว** มีโหมด **แสดงโครงกระดูก (Spine Rig)** และมองตามเมาส์/นิ้ว (Look-At)
- **ตู้แต่งตัว Chibi v2 (22 เลเยอร์ / 5 Presets):** 5 ชุดคณะ/ไลฟ์สไตล์, 4 ทรงผม (สลับผมหน้า-หลังคู่กัน), 3 ใบหน้า (พร้อมภาพหลับตากะพริบครบทั้ง 3 แบบ), 4 ไอเทมเสริมใส่ซ้อนได้ (แก้วชาเย็นแกว่งตามแขนซ้าย `arm_l`)
- **NPC & Compatibility:** การ์ดโปรไฟล์ NPC แสดง % ความเข้ากันได้และแท็กที่ตรงกัน กดทักทายแล้ว NPC โบกมือ+เด้งรีแอ็กชันตอบกลับ
- **มินิเกมครบ 2 เกม:**
  - **หมากรุกสากล 8×8 (`chessEngine.ts`):** ครบทุกกติกาพิเศษ (Castling, En Passant, Pawn Promotion, Check/Checkmate/Stalemate, Undo) พร้อมบอตตอบโต้
  - **UNO Party (`unoEngine.ts`):** วง 4 คนพร้อมไพ่พิเศษและจั่วไพ่
- **ระบบเสียงเอฟเฟกต์ Web Audio (`soundEffects.ts`):** สังเคราะห์เสียงเบาๆ ในตัว (0 KB ไฟล์เสียง) ครบทั้งปุ่ม, ฝีเท้า, โบกมือ, กระโดด, รีแอ็กชัน, ไพ่ UNO, หมากรุก, แชต พร้อมปุ่มปิด/เปิดเสียงบน HUD
- **ความปลอดภัย & คูปอง:** หน้าบล็อก/ปิดเสียง/รายงาน (`SafetyModal`) และคูปองคาเฟ่พร้อม QR (`CafeCouponModal`)
- **ซิงก์ข้ามแท็บ (`BroadcastChannel`):** เปิด 2 แท็บพร้อมกันจะซิงก์แชต, ตำแหน่ง, การสลับห้อง และรีแอ็กชันได้ทันทีโดยไม่ต้องมีเซิร์ฟเวอร์

---

## 3. โครงสร้างโฟลเดอร์

### แอปหลัก (`nu-connect-web/`)
```text
nu-connect-web/
├── index.html
├── package.json
├── vite.config.ts                # base: './', React + Tailwind CSS v4
├── public/
│   ├── manifest.json             # PWA manifest
│   └── assets/
│       ├── avatar/               # ไฟล์ภาพ Chibi v2 (22 เลเยอร์) + avatar-catalog.json
│       │   └── rig/              # ชิ้นส่วน Skeletal Rig 34 PNG + rig-manifest.json
│       └── map/                  # พื้นหลังลาน + 6 พร็อพ + map-zones.json
├── src/
│   ├── App.tsx                   # State หลัก, Realtime wiring และ QA hook
│   ├── index.css                 # สไตล์รวม + Real-Phone rules (overscroll, touch-action)
│   ├── types/index.ts            # TypeScript interfaces ทั้งหมด
│   ├── data/mockCampusData.ts    # ข้อมูล NPC, ห้อง, เป้าหมาย, คูปองจำลอง
│   ├── components/
│   │   ├── CampusPlazaCanvas.tsx # ลาน 2.5D Canvas + 6 ตัวละคร Rig + รีแอ็กชันลอย
│   │   ├── AvatarCanvas.tsx      # พรีวิวตัวละครสด (ใช้ใน Wardrobe/Onboarding/NPC Card)
│   │   ├── PlazaHud.tsx          # แถบ HUD ด้านบน, แชต, ปุ่มเสียง/ท่าทาง/รีแอ็กชัน
│   │   ├── ThumbJoystick.tsx     # จอยสติ๊ก 360° สำหรับมือถือ
│   │   ├── QrCodeSvg.tsx         # สร้าง QR คูปอง
│   │   └── modals/               # Onboarding, Wardrobe, NpcProfile, RoomSwitcher,
│   │                             # QuickMatch, Chess, UnoParty, CafeCoupon, Safety, ModalShell
│   ├── services/
│   │   ├── avatarRig.ts          # เอ็นจิน 2D Skeletal Rig (10 กระดูก, FK, TrimmedSprite cache)
│   │   ├── avatarLoader.ts       # โหลด avatar-catalog.json และเลเยอร์ทั้งหมด (CORS-safe)
│   │   ├── mapLoader.ts          # โหลด map-zones.json และพร็อพฉาก
│   │   ├── realtimeAdapter.ts    # อินเทอร์เฟซ Realtime (ปัจจุบันใช้ BroadcastChannel)
│   │   └── soundEffects.ts       # Web Audio API synthesizer + mute persistence
│   └── utils/
│       ├── chessEngine.ts        # กติกาหมากรุกสากล 8×8 + AI บอต
│       ├── unoEngine.ts          # กติกา UNO Party 4 คน
│       ├── collision.ts          # ตรวจชนวงรีและขอบเขตเดินบนแผนที่
│       └── compatibility.ts      # คำนวณ % ความเข้ากันได้จากคณะ/แท็กความสนใจ
```

### ไฟล์ต้นฉบับงานศิลป์ (`assets-source/`)
ถ้าต้องการแก้ไขลายเส้น SVG หรือเพิ่มชุด/ทรงผม/ฉากใหม่ สามารถแก้จากสคริปต์ Python + SVG ต้นฉบับได้โดยตรง:
- `nu-connect-avatar-poc/` — ต้นแบบ Avatar v1 (`generate_avatar.py` + SVG)
- `nu-connect-avatar-expansion/` — ชุดขยาย v2 (`generate_expansion.py` + SVG ครบ 5 ชุด/4 ทรงผม/3 ใบหน้า)
- `nu-connect-avatar-rig/` — ชิ้นส่วนแยกกระดูก 2D Rig (`generate_rig.py`, `rig-manifest.json`, `preview_rig_poses.png`)
- `nu-connect-map-assets/` — พื้นหลังลาน มน. และพร็อพ 6 ชิ้น (`generate_map_assets.py` + SVG)

---

## 4. กฎสำคัญที่ต้องรักษาไว้ตอนพัฒนาต่อ

1. **รักษาความลื่น 60 FPS บนมือถือ:**
   - **ห้ามใส่ `backdrop-blur`** ทับ `<canvas>` เด็ดขาด (ทำให้เฟรมเรตตกหนักบนมือถือ)
   - ใน `CampusPlazaCanvas.tsx` ต้องคงการ **หยุด `requestAnimationFrame` loop ทันที** เมื่อเปิดหน้าต่าง Modal หรือ Onboarding (`modalOpen || onboardingOpen`)
   - ใช้ `qualityScale: 0.5` ในลาน (`CampusPlazaCanvas`) และ `1.0` ในหน้าพรีวิว (`AvatarCanvas`) พร้อมแคช `TrimmedSprite` ใน `avatarRig.ts`
2. **ห้ามทำลายความเข้ากันได้ในกรอบ Sandbox / CDN:**
   - การโหลดรูปลง Canvas ต้องคง `crossOrigin = 'anonymous'` และ fallback ใน `avatarRig.ts` ไว้ เพื่อป้องกัน `SecurityError` ตอนครอปพิกเซล (`getImageData`)
3. **การออกแบบสำหรับมือถือจริง (iOS / Android):**
   - คงขนาดฟอนต์ `text-[16px]` บนมือถือสำหรับ `<input>`, `<select>`, `<textarea>` เพื่อกัน iOS Safari ซูมหน้าจออัตโนมัติ
   - คง `env(safe-area-inset-*)` และ `overscroll-behavior: none` เพื่อกันรอยบากบังปุ่มและกันดึงรีเฟรชตอนลากจอยสติ๊ก
4. **เพิ่มชุดใหม่เข้า 2D Rig:**
   - ขนาดผ้าใบทุกชิ้น `512×512` px `PNG-RGBA` ไม่ crop, จุดยึด `anchor = (256, 448)`
   - ชิ้นแขน/ขาต้องทำปลายข้อต่อกลมมนครอบจุดหมุนไหล่ `(224,308)` / `(288,308)` และสะโพก `(238,386)` / `(274,386)` เพื่อไม่ให้ฉีกเวลาเดินหรือโบกมือ แล้วลงทะเบียนใน `public/assets/avatar/avatar-catalog.json` และ `public/assets/avatar/rig/rig-manifest.json`

---

## 5. แนวทางต่อยอด (Next Steps สำหรับทีม)

1. **เชื่อมเล่นหลายคนข้ามเครื่องด้วย Supabase Realtime:**
   - สร้างคลาส `SupabaseRealtimeAdapter` ที่ implement `RealtimeAdapter` ใน `src/services/realtimeAdapter.ts`
   - ใช้ Supabase Channel (`presence` + `broadcast`) สำหรับ `sendChatMessage`, `broadcastPosition`, `broadcastRoomSwitch`, `broadcastReaction` แล้วสลับมาใช้แทน `MockRealtimeAdapter` ใน `src/App.tsx` (แทบไม่ต้องแก้โค้ด UI)
2. **ระบบยืนยันตัวตนนิสิต (`@nu.ac.th`):**
   - เชื่อม Supabase Auth / Google OAuth จำกัดโดเมน `@nu.ac.th` แทนอีเมลเดโมใน `OnboardingModal.tsx`
3. **ระบบตรวจสอบและ QA Hook (`window.__NU_CONNECT__`):**
   - เปิด DevTools Console เพื่อสั่งทดสอบฟีเจอร์ได้อย่างรวดเร็ว เช่น:
     - `window.__NU_CONNECT__.getState()` — ดูตำแหน่ง, ห้อง, โปรไฟล์, สถานะโหลด asset
     - `window.__NU_CONNECT__.getRigStatus()` — ตรวจสถานะ 10 กระดูก/5 ชุด/3 ใบหน้ากะพริบตา
     - `window.__NU_CONNECT__.playEmote('wave')` / `setShowBones(true)`
     - `window.__NU_CONNECT__.triggerReaction('✨')` / `getAudioState()`
     - `window.__NU_CONNECT__.switchRoom('club_boardgame', 'NU2026')`
