// Keep the artwork inline so the icons remain sharp at every screen density.
const art={
 new:'<path fill="#ffd278" d="M6 19h32v19a4 4 0 0 1-4 4H10a4 4 0 0 1-4-4Z"/><path fill="#ff9466" d="M2 20 19 5q3-2 6 0l16 15-4 5-15-13L6 25Z"/><path fill="#fff9db" d="M14 42V30a5 5 0 0 1 10 0v12Z"/><circle fill="#35c89a" cx="36" cy="33" r="10"/><path stroke="white" stroke-width="3.4" d="M36 28v10m-5-5h10"/>',
 rooms:'<path stroke-width="9" d="m31 31 10 10"/><path stroke="#ffac57" stroke-width="4.5" d="m31 31 10 10"/><circle fill="#639efa" cx="20" cy="20" r="17"/><circle fill="#c4f4ff" cx="20" cy="20" r="12"/><path stroke="white" stroke-width="4" d="M13 18q1-5 6-6"/>',
 friends:'<path fill="#ffad70" d="M22 38v-6a11 11 0 0 1 23 0v4q0 4-5 4Z"/><circle fill="#ffdcac" cx="33" cy="16" r="9"/><path fill="#62d6b4" d="M3 37a13 13 0 0 1 26 0q0 5-5 5H8q-5 0-5-5Z"/><circle fill="#ffe3be" cx="16" cy="15" r="11"/><path fill="#664839" d="M5 16C3 1 28-2 27 15l-9-6q-3 6-13 7Z"/><path d="M13 18v1m7-1v1m13-3v1m6-1v1"/>',
 messages:'<path fill="#ff9d68" d="M5 17 24 5l19 12v20a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4Z"/><rect fill="#fffbee" x="10" y="8" width="28" height="25" rx="4"/><path stroke="#739ce6" d="M16 15h16m-16 6h11"/><path fill="#ffcc53" d="m5 18 19 13 19-13v19q0 4-4 4H9q-4 0-4-4Z"/><path d="m7 39 12-11m22 11L29 28"/>',
 profile:'<circle fill="#c9bcff" cx="24" cy="24" r="20"/><path fill="#866be9" d="M10 38q2-12 14-12t14 12q-14 12-28 0Z"/><circle fill="#ffdfbf" cx="24" cy="20" r="11"/><path fill="#76503e" d="M13 19C12 5 36 4 35 20q-6-1-9-6-4 5-13 5Z"/><path d="M20 22v1m8-1v1"/><path fill="#fff" d="m19 31 5 7 5-7"/>'
}
export function hallMenu(nav){
 nav.classList.add('hall-menu')
 nav.setAttribute('role','navigation')
 nav.setAttribute('aria-label','เมนูหลัก')
 for(const button of nav.children){
  const drawing=art[button.dataset.act]
  if(!drawing)continue
  button.querySelector('svg')?.remove()
  button.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 48 48">'+drawing+'</svg>')
 }
}
