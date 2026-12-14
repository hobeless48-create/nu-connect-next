import type {
  AvatarConfig,
  CafeCoupon,
  CampusRoom,
  ChatMessage,
  MatchGoal,
  NpcStudent,
  PlayerProfile,
} from '../types';

export const PROTOTYPE_DATA_BADGE = 'Prototype / ข้อมูลจำลอง';

export const DEFAULT_PLAYER_AVATAR: AvatarConfig = {
  presetId: 'preset_01_nu_uniform',
  enabledLayerIds: [
    'shadow',
    'hair_back_01',
    'body_base',
    'outfit_01_nu_uniform',
    'face_01_happy',
    'hair_front_01',
    'acc_01_nu_cap_or_cat',
  ],
  flipped: false,
  walkBounce: false,
};

export const DEFAULT_PLAYER_PROFILE: PlayerProfile = {
  nickname: 'ต้นข้าว',
  faculty: 'คณะวิศวกรรมศาสตร์',
  year: 'ปี 2',
  hobbies: ['บอร์ดเกม / UNO', 'ติวเขียนโค้ด'],
  todayGoal: 'study',
  verifiedDemoEmail: 'tonkhao68@nu.ac.th',
};

export const FACULTY_OPTIONS: string[] = [
  'ทุกคณะ (เปิดกว้าง)',
  'คณะวิศวกรรมศาสตร์',
  'คณะวิทยาศาสตร์',
  'คณะมนุษยศาสตร์',
  'คณะบริหารธุรกิจ เศรษฐศาสตร์และการสื่อสาร',
  'คณะแพทยศาสตร์',
  'คณะเภสัชศาสตร์',
  'คณะสถาปัตยกรรมศาสตร์ ศิลปะและการออกแบบ',
];

export const STUDENT_FACULTIES: string[] = FACULTY_OPTIONS.filter(
  (f) => f !== 'ทุกคณะ (เปิดกว้าง)'
);

export const YEAR_OPTIONS: string[] = [
  'ปี 1',
  'ปี 2',
  'ปี 3',
  'ปี 4',
  'บัณฑิตศึกษา',
];

export const HOBBY_TAGS: string[] = [
  'บอร์ดเกม / UNO',
  'หมากรุกสากล',
  'ติวเขียนโค้ด',
  'อ่านหนังสือหอสมุด',
  'คาเฟ่ฮอปปิ้ง',
  'ถ่ายรูป / คอนเทนต์',
  'ฟังเพลงอินดี้',
  'กีฬา / วิ่งรอบ ม.',
];

export const MATCH_GOALS: MatchGoal[] = [
  {
    id: 'study',
    title: 'หาเพื่อนติวหนังสือ',
    subtitle: 'ติวสอบ อ่านชีท นั่งทำงานกลุ่มที่ซุ้มหรือหอสมุด',
    targetZoneId: 'study_gazebo',
    targetPoint: { x: 1090, y: 615 },
    actionType: 'quick_match',
    actionLabel: 'เดินไปซุ้มติว มน.',
  },
  {
    id: 'uno',
    title: 'ขาดคนเล่น UNO',
    subtitle: 'หาเพื่อนครบ 4 คน เปิดวงเล่น UNO Party ทันที',
    targetZoneId: 'uno_table',
    targetPoint: { x: 495, y: 715 },
    actionType: 'uno',
    actionLabel: 'ไปโต๊ะ UNO Party',
  },
  {
    id: 'cafe',
    title: 'หาเพื่อนไปคาเฟ่',
    subtitle: 'ชวนกันไปนั่งชิลโซนท่าโพธิ์ พร้อมรับคูปองส่วนลด',
    targetZoneId: 'cafe_booth',
    targetPoint: { x: 1095, y: 815 },
    actionType: 'cafe_coupon',
    actionLabel: 'ไปบูธคาเฟ่ท่าโพธิ์',
  },
  {
    id: 'chess',
    title: 'หาเพื่อนเล่นหมากรุก',
    subtitle: 'ท้าดวลหมากรุกสากล 8×8 ในห้องชมรมหรือลานกิจกรรม',
    targetZoneId: 'uno_table',
    targetPoint: { x: 495, y: 715 },
    actionType: 'chess',
    actionLabel: 'เปิดกระดานหมากรุก 8×8',
  },
];

export const CAMPUS_ROOMS: CampusRoom[] = [
  {
    id: 'nu_plaza',
    name: 'ลานน้ำพุ NU Plaza',
    shortName: 'ลานน้ำพุ',
    subtitle: 'ห้องกลางสาธารณะสำหรับทักทาย เดินเล่น และจับคู่กิจกรรม',
    isPrivate: false,
    occupancy: 24,
    maxCapacity: 30,
    bannerText: 'ลานน้ำพุ NU Plaza · ห้องสาธารณะ (24/30 คน)',
    ambientOverlay: 'rgba(255, 255, 255, 0)',
  },
  {
    id: 'library_study',
    name: 'โซนติวหอสมุด มน.',
    shortName: 'โซนติวหอสมุด',
    subtitle: 'บรรยากาศโฟกัสอ่านหนังสือ ติวโค้ด และแลกชีทสรุป',
    isPrivate: false,
    occupancy: 18,
    maxCapacity: 30,
    bannerText: 'โซนติวหอสมุด มน. · โหมดโฟกัสอ่านหนังสือ (18/30 คน)',
    ambientOverlay: 'rgba(13, 148, 136, 0.10)',
  },
  {
    id: 'boardgame_club',
    name: 'ห้องชมรมบอร์ดเกม & หมากรุก 🔒',
    shortName: 'ชมรมบอร์ดเกม 🔒',
    subtitle: 'ห้องชมรมส่วนตัวสำหรับสมาชิกเล่น UNO Party และหมากรุกสากล',
    isPrivate: true,
    password: 'NU2026',
    passwordHint: 'รหัสสำหรับเดโม: NU2026',
    occupancy: 12,
    maxCapacity: 25,
    bannerText: 'ห้องชมรมบอร์ดเกม & หมากรุก (Private Club · 12/25 คน)',
    ambientOverlay: 'rgba(49, 46, 129, 0.14)',
  },
];

export const MOCK_NPCS: NpcStudent[] = [
  {
    id: 'npc_pim',
    name: 'พิมรดา (ตัวอย่าง)',
    nickname: 'พิม',
    faculty: 'คณะมนุษยศาสตร์',
    year: 'ปี 2',
    hobbies: ['ถ่ายรูป / คอนเทนต์', 'คาเฟ่ฮอปปิ้ง', 'ฟังเพลงอินดี้'],
    goal: 'cafe',
    position: { x: 695, y: 615 },
    avatar: {
      presetId: 'preset_01_nu_uniform',
      enabledLayerIds: [
        'shadow',
        'hair_back_01',
        'body_base',
        'outfit_01_nu_uniform',
        'face_01_happy',
        'hair_front_01',
        'acc_01_nu_cap_or_cat',
      ],
      flipped: false,
      walkBounce: false,
    },
    preferredLayers: [
      'shadow',
      'hair_back_02_bob',
      'body_base',
      'outfit_05_cafe_casual',
      'face_02_wink',
      'hair_front_02_bob',
      'acc_04_thai_tea_cup',
    ],
    speechLines: [
      'เจอกันที่ลานน้ำพุ มน. นะ!',
      'เย็นนี้ใครแวะคาเฟ่ท่าโพธิ์บ้าง?',
    ],
    roomSpeechLines: {
      library_study: ['กำลังจดสรุปวิชา Eng อยู่โซนหอสมุดเลย', 'พักเบรกแวะซื้อชาไทยท่าโพธิ์กันมั้ย?'],
      boardgame_club: ['ห้องชมรมมีทั้ง UNO กับหมากรุกครบเลย!'],
    },
    meetingSpot: 'ลานน้ำพุ NU Plaza (พื้นที่สาธารณะ)',
    isMock: true,
  },
  {
    id: 'npc_ton',
    name: 'ต้นกล้า (ตัวอย่าง)',
    nickname: 'ต้น',
    faculty: 'คณะวิศวกรรมศาสตร์',
    year: 'ปี 3',
    hobbies: ['บอร์ดเกม / UNO', 'หมากรุกสากล', 'ติวเขียนโค้ด'],
    goal: 'uno',
    position: { x: 515, y: 760 },
    avatar: {
      presetId: 'preset_02_eng_workshop',
      enabledLayerIds: [
        'shadow',
        'hair_back_01',
        'body_base',
        'outfit_02_eng_workshop',
        'face_01_happy',
        'hair_front_01',
      ],
      flipped: true,
      walkBounce: false,
    },
    preferredLayers: [
      'shadow',
      'hair_back_03_short',
      'body_base',
      'outfit_02_eng_workshop',
      'face_03_focused',
      'hair_front_03_short',
      'acc_02_glasses',
    ],
    speechLines: [
      'โต๊ะ UNO ขาดอีก 1 คน มากดแจมได้เลย!',
      'หรือใครอยากดวลหมากรุก 8×8 ก็ทักมานะ',
    ],
    roomSpeechLines: {
      library_study: ['วันนี้มานั่งแก้บั๊กโปรเจกต์ที่หอสมุดครับ'],
      boardgame_club: ['ยินดีต้อนรับเข้าชมรม! โต๊ะ UNO กับกระดานหมากรุกพร้อมแล้ว'],
    },
    meetingSpot: 'โต๊ะบอร์ดเกม ลานสมเด็จฯ',
    isMock: true,
  },
  {
    id: 'npc_fern',
    name: 'เฟิร์น (ตัวอย่าง)',
    nickname: 'เฟิร์น',
    faculty: 'คณะวิทยาศาสตร์',
    year: 'ปี 2',
    hobbies: ['อ่านหนังสือหอสมุด', 'ติวเขียนโค้ด', 'หมากรุกสากล'],
    goal: 'study',
    position: { x: 1030, y: 585 },
    avatar: {
      presetId: 'preset_01_nu_uniform',
      enabledLayerIds: [
        'shadow',
        'hair_back_01',
        'body_base',
        'outfit_01_nu_uniform',
        'face_01_happy',
        'hair_front_01',
      ],
      flipped: false,
      walkBounce: false,
    },
    preferredLayers: [
      'shadow',
      'hair_back_04_ponytail',
      'body_base',
      'outfit_03_med_coat',
      'face_03_focused',
      'hair_front_04_ponytail',
      'acc_02_glasses',
    ],
    speechLines: [
      'กำลังติว Cal กับ Algo ที่ซุ้ม มน. จ้า',
      'ใครมีชีทสรุปแวะมานั่งด้วยกันได้นะ',
    ],
    roomSpeechLines: {
      library_study: ['โถงหอสมุดชั้น 1 เงียบกำลังดี มีปลั๊กด้วยนะ!'],
      boardgame_club: ['พักอ่านหนังสือมาฝึกเดินหมากรุกสักกระดานกัน'],
    },
    meetingSpot: 'ซุ้มอ่านหนังสือ NU Study Gazebo',
    isMock: true,
  },
  {
    id: 'npc_khao',
    name: 'ข้าวปั้น (ตัวอย่าง)',
    nickname: 'ข้าวปั้น',
    faculty: 'คณะบริหารธุรกิจฯ',
    year: 'ปี 1',
    hobbies: ['คาเฟ่ฮอปปิ้ง', 'ฟังเพลงอินดี้', 'กีฬา / วิ่งรอบ ม.'],
    goal: 'cafe',
    position: { x: 1025, y: 825 },
    avatar: {
      presetId: 'preset_01_nu_uniform',
      enabledLayerIds: [
        'shadow',
        'hair_back_01',
        'body_base',
        'outfit_01_nu_uniform',
        'face_01_happy',
        'hair_front_01',
        'acc_01_nu_cap_or_cat',
      ],
      flipped: true,
      walkBounce: false,
    },
    preferredLayers: [
      'shadow',
      'hair_back_01',
      'body_base',
      'outfit_04_nu_hoodie',
      'face_01_happy',
      'hair_front_01',
      'acc_03_headphones',
    ],
    speechLines: [
      'บูธท่าโพธิ์มีคูปองลด 20% ด้วย!',
      'รับคูปองแล้วชวนกันไปนั่งทำงานร้านใกล้ ม.',
    ],
    roomSpeechLines: {
      library_study: ['ซื้อกาแฟจากท่าโพธิ์มานั่งติวด้วยกันได้นะ'],
      boardgame_club: ['เชียร์เพื่อนเล่น UNO อยู่โต๊ะข้างๆ ค่า'],
    },
    meetingSpot: 'โซนร้านคาเฟ่ ประตูท่าโพธิ์',
    isMock: true,
  },
  {
    id: 'npc_mek',
    name: 'เมฆินทร์ (ตัวอย่าง)',
    nickname: 'เมฆ',
    faculty: 'คณะวิศวกรรมศาสตร์',
    year: 'ปี 2',
    hobbies: ['บอร์ดเกม / UNO', 'หมากรุกสากล', 'กีฬา / วิ่งรอบ ม.'],
    goal: 'chess',
    position: { x: 350, y: 495 },
    avatar: {
      presetId: 'preset_02_eng_workshop',
      enabledLayerIds: [
        'shadow',
        'hair_back_01',
        'body_base',
        'outfit_02_eng_workshop',
        'face_01_happy',
        'hair_front_01',
        'acc_01_nu_cap_or_cat',
      ],
      flipped: false,
      walkBounce: false,
    },
    preferredLayers: [
      'shadow',
      'hair_back_03_short',
      'body_base',
      'outfit_04_nu_hoodie',
      'face_02_wink',
      'hair_front_03_short',
      'acc_03_headphones',
    ],
    speechLines: [
      'พักแล็บมาเดินเล่นลาน NU Plaza',
      'เย็นนี้วิ่งรอบอ่างเก็บน้ำ มน. หรือเล่นหมากรุกดี?',
    ],
    roomSpeechLines: {
      library_study: ['อ่านทวน Lab ก่อนสอบพรุ่งนี้ครับ'],
      boardgame_club: ['รอท้าดวลหมากรุก 8×8 ในชมรมอยู่เลย!'],
    },
    meetingSpot: 'ลานกิจกรรมหน้าอาคารขวัญเมือง',
    isMock: true,
  },
];

export const MOCK_CAFE_COUPONS: CafeCoupon[] = [
  {
    id: 'coupon_craft_roastery',
    cafeName: 'Craft & Campus Roastery (จำลอง)',
    zoneLabel: 'ซอยท่าโพธิ์ ใกล้ประตู 4 มน.',
    discountBadge: 'ลด 20% เครื่องดื่มทุกเมนู',
    description: 'กาแฟสเปเชียลตี้ & โซนปลั๊กไฟอ่านหนังสือสำหรับนิสิต มน.',
    code: 'NU-THAPHO-20',
    expiresAt: '31 ธ.ค. 2026 (ข้อมูลจำลอง)',
    terms: 'แสดง QR นี้พร้อมบัตรนิสิต มน. 1 สิทธิ์/ใบเสร็จ (ข้อมูลตัวอย่างสำหรับเดโม)',
    isMock: true,
  },
  {
    id: 'coupon_library_toast',
    cafeName: 'บ้านสมุด ชานม & โทสต์ (จำลอง)',
    zoneLabel: 'หน้า มน. ฝั่งท่าโพธิ์',
    discountBadge: 'ฟรี! ท็อปปิ้ง 1 อย่าง / ลด 15.-',
    description: 'ชานมไข่มุกและฮันนี่โทสต์ เหมาะนั่งติวกลุ่มหลังเลิกเรียน',
    code: 'NU-STUDY-15B',
    expiresAt: '31 ธ.ค. 2026 (ข้อมูลจำลอง)',
    terms: 'ใช้ได้เมื่อสั่งเครื่องดื่ม 2 แก้วขึ้นไป นั่งโต๊ะกลุ่มได้ 4–6 คน',
    isMock: true,
  },
  {
    id: 'coupon_siam_matcha',
    cafeName: 'Siam Corner Matcha & Boardgame (จำลอง)',
    zoneLabel: 'ถนนท่าโพธิ์ หลังหอใน',
    discountBadge: 'ลด 25% + ฟรีค่าโต๊ะบอร์ดเกม 1 ชม.',
    description: 'มัทฉะแท้และมุมบอร์ดเกมสำหรับชาว NU CONNECT',
    code: 'NU-BOARD-25',
    expiresAt: '31 ธ.ค. 2026 (ข้อมูลจำลอง)',
    terms: 'จับคู่ใน NU CONNECT 2 คนขึ้นไป รับสิทธิ์โต๊ะเกมฟรี 1 ชั่วโมง',
    isMock: true,
  },
];

export const SAFETY_PUBLIC_SPOTS: string[] = [
  'โถงชั้น 1 สำนักหอสมุด ม.นเรศวร (มี รปภ. และคนพลุกพล่าน)',
  'ลานสมเด็จพระนเรศวร / ลานน้ำพุกลาง NU Plaza เวลากลางวัน',
  'ศูนย์อาหาร / อาคารขวัญเมือง หรือโรงอาหารกลาง',
  'คาเฟ่พาร์ตเนอร์โซนท่าโพธิ์ที่มีที่นั่งส่วนกลางชัดเจน',
];

export const INITIAL_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg_sys_1',
    senderId: 'system',
    senderName: 'ระบบ NU CONNECT',
    text: 'ยินดีต้อนรับสู่ NU Plaza (Prototype / ข้อมูลจำลอง) คลิกพื้นเพื่อเดิน หรือคลิกทักรุ่นพี่ในฉากได้เลย',
    timestamp: Date.now() - 120000,
    isSystem: true,
    isMock: true,
    roomId: 'nu_plaza',
  },
  {
    id: 'msg_npc_ton',
    senderId: 'npc_ton',
    senderName: 'ต้น (วิศวะ ปี 3)',
    text: 'ใครว่างมาแจมโต๊ะ UNO หรือดวลหมากรุก 8×8 ได้เลยนะ!',
    timestamp: Date.now() - 45000,
    isMock: true,
    roomId: 'nu_plaza',
  },
];

export const QUICK_EMOJIS: string[] = ['👋', '✨', '📚', '🃏', '♟️', '☕', '🧡'];
