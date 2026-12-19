const roomPattern = /^NUStudy[a-f0-9]{32}$/
const fragment = new URLSearchParams(location.hash.slice(1))
const appRoom = fragment.get('class')
export const appAudience = roomPattern.test(appRoom || '')
const conferenceURL = room => 'https://meet.jit.si/' + room
let hostRoom, instructions, player, expanded = false
const screenCorners = []

export function openAppShare(notify) {
  if (instructions?.open) return
  hostRoom ||= 'NUStudy' + crypto.randomUUID().replaceAll('-', '')
  const room = hostRoom
  const invite = new URL('/?room', location.origin)
  invite.hash = new URLSearchParams({class: room})
  instructions = document.createElement('dialog')
  instructions.id = 'tabletHelp'
  instructions.innerHTML = `
    <div class="shareHeading"><h2>แชร์จอจากมือถือหรือแท็บเล็ต</h2><button class="dismiss">ปิด</button></div>
    <p>ส่งลิงก์ NU Connect นี้ให้ผู้เรียนก่อนเปิดแอป</p>
    <input readonly aria-label="ลิงก์สำหรับผู้เรียน"><button class="copyClass">คัดลอกลิงก์</button>
    <p>เปิดห้องด้วยแอป Jitsi Meet และลงชื่อเข้าใช้หากระบบถาม จากนั้นเปิดไมค์ กด <b>⋯ → แชร์หน้าจอ</b> และเลือกทั้งหน้าจอหากมีตัวเลือกนี้ แล้วสลับไปแอปที่ใช้สอน</p>
    <a class="launch" target="_blank" rel="noopener noreferrer">เปิด Jitsi Meet ↗</a>
    <p class="downloads">ติดตั้งจาก <a href="https://apps.apple.com/app/jitsi-meet/id1165103905" target="_blank" rel="noopener noreferrer">App Store</a> หรือ <a href="https://play.google.com/store/apps/details?id=org.jitsi.meet" target="_blank" rel="noopener noreferrer">Google Play</a></p>
    <p class="shareNote">ภาพและเสียงส่งผ่าน Jitsi ลิงก์นี้ใช้เข้าร่วมห้องได้ เมื่อสอนเสร็จให้หยุดแชร์และจบการประชุมในแอป</p>
    <button class="renew">สร้างลิงก์ห้องใหม่</button>`
  const panel = instructions
  const field = panel.querySelector('input')
  field.value = invite.href
  field.onclick = () => field.select()
  panel.querySelector('.dismiss').onclick = () => panel.close()
  panel.querySelector('.copyClass').onclick = async event => {
    try {
      await navigator.clipboard.writeText(invite.href)
      event.target.textContent = 'คัดลอกแล้ว ✓'
    } catch {
      field.select()
      event.target.textContent = 'แตะค้างที่ลิงก์เพื่อคัดลอก'
    }
  }
  const launch = panel.querySelector('.launch')
  launch.href = conferenceURL(room)
  launch.onclick = () => {
    panel.close()
    notify('เปิดไมค์และเริ่มแชร์หน้าจอในแอป Jitsi Meet')
  }
  panel.querySelector('.renew').onclick = () => {
    panel.close()
    hostRoom = null
    openAppShare(notify)
  }
  panel.addEventListener('close', () => panel.remove(), {once: true})
  document.body.append(panel)
  panel.showModal()
}

function setExpanded(value) {
  expanded = value
  player.classList.toggle('large', value)
  player.querySelector('.expand').hidden = value
  player.querySelector('.controls').hidden = !value
  if (value) player.querySelector('.mini').focus()
}

export function showAppStream(notify) {
  if (!appAudience) return
  if (player) {
    setExpanded(!expanded)
    return
  }
  const settings = new URLSearchParams({
    'config.startWithAudioMuted': 'true',
    'config.startWithVideoMuted': 'true',
    'config.disableDeepLinking': 'true',
    'config.deeplinking.disabled': 'true',
    'config.disableInitialGUM': 'true',
    'config.disablePermissionGuidanceDialog': 'true',
    'config.disablePermissionPromptDialog': 'true',
    'config.disableInviteFunctions': 'true',
    'config.toolbarButtons': '["fullscreen","tileview","hangup"]'
  })
  player = document.createElement('div')
  player.id = 'classStream'
  player.innerHTML = '<div class="controls"><strong>จอติวเตอร์</strong><button class="mini">ย่อเข้าจอในเกม</button><button class="leave">ออกจากจอ</button></div><iframe title="จอและเสียงจาก Jitsi Meet" allow="autoplay; fullscreen; camera \'none\'; microphone \'none\'; display-capture \'none\'" referrerpolicy="no-referrer"></iframe><button class="expand" aria-label="ขยายจอติวเตอร์"></button>'
  player.querySelector('iframe').src = conferenceURL(appRoom) + '#' + settings
  player.querySelector('.expand').onclick = () => setExpanded(true)
  player.querySelector('.mini').onclick = () => setExpanded(false)
  player.querySelector('.leave').onclick = () => {
    closeAppStream()
    notify('ออกจากจอติวเตอร์แล้ว')
  }
  document.body.append(player)
  setExpanded(true)
  notify('กดเข้าร่วมในจอนี้เพื่อดูภาพและฟังเสียง')
}

export function closeAppStream() {
  player?.remove()
  player = null
  expanded = false
}
export function appShareIsOpen() {
  return expanded || instructions?.open
}

export function positionAppStream(camera, Vector) {
  if (!player || expanded) return
  if (!screenCorners.length) screenCorners.push(new Vector(), new Vector(), new Vector())
  const [left, right, bottom] = screenCorners
  left.set(-2.48, 4.595, -4.29).project(camera)
  right.set(3.78, 4.595, -4.29).project(camera)
  bottom.set(-2.48, 1.225, -4.29).project(camera)
  const halfWidth = innerWidth / 2
  const halfHeight = innerHeight / 2
  const matrix = [
    (right.x - left.x) * halfWidth / 1280, (left.y - right.y) * halfHeight / 690,
    (bottom.x - left.x) * halfWidth / 1280, (left.y - bottom.y) * halfHeight / 690,
    (1 + left.x) * halfWidth, (1 - left.y) * halfHeight
  ]
  player.style.transform = 'matrix(' + matrix.join(',') + ')'
}
