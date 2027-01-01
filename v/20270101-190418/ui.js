// Everything the players see above the island: screens, HUD, dialogs and small effects.
// ui.js only draws and asks; main.js owns the game, the 3D world, the link and the sound (all reached through `api`).
import * as T from './texts.js';

export const $ = s => document.querySelector(s);
export const api = {};
/** v: latest shown view, mode: placing something, d: open dialog {n, s}, scr: open screen, lock: an animation still hides the new state */
export const S = { v: null, rules: null, mode: null, d: null, back: null, scr: null, away: false, lock: false, wait: false, online: true, link: '', gone: [], seats: [], saves: [], set: {}, lobby: {}, join: {}, log: [], lastDice: null, prev: null, seenTurn: 0 };
const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const still = () => calm.matches;

// ---------- html with automatic escaping ----------
class Raw { constructor(s) { this.s = s; } }
const esc = s => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const flat = x => x == null || x === false || x === true ? '' : x instanceof Raw ? x.s : Array.isArray(x) ? x.map(flat).join('') : esc(String(x));
export const h = (s, ...a) => new Raw(s.reduce((o, t, i) => o + flat(a[i - 1]) + t));
/** Replaces the content only when it really changed, so pictures and focus survive. */
function put(el, x) { const s = flat(x); if (el._h === s) return false; const y = el.querySelector('.scroll')?.scrollTop; el._h = s; el.innerHTML = s; const sc = el.querySelector('.scroll'); if (sc && y && !sc.dataset.top) sc.scrollTop = y; return true; }
const md = s => new Raw(esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'));

// ---------- own icons, 24 x 24 ----------
const I = {
  holz: '<g stroke="#5b341c" stroke-width="1.6"><rect x="3" y="13" width="17" height="7" rx="3.5" fill="#a9683a"/><rect x="5" y="5" width="16" height="7" rx="3.5" fill="#c4844f"/><circle cx="18" cy="8.5" r="3.5" fill="#f0c890"/><circle cx="17" cy="16.5" r="3.5" fill="#f0c890"/></g>',
  wolle: '<g stroke="#8d86a8" stroke-width="1.5" fill="#fff"><path d="M6 17a4 4 0 0 1-1-7.5A4.5 4.5 0 0 1 12 5.5 4.5 4.5 0 0 1 19 9.5 4 4 0 0 1 18 17a4 4 0 0 1-6 1.5A4 4 0 0 1 6 17z"/><path d="M9 12a3 3 0 1 1 4 2" fill="none"/></g>',
  korn: '<g stroke="#a86a10" stroke-width="1.3" fill="#ffc83a"><path d="M12 23V9" fill="none" stroke-width="2"/><path d="M12 8c-2.5-2-2.5-5 0-7 2.5 2 2.5 5 0 7zM12 13c-4 0-5.5-2-5.5-5 3.5 0 5.5 2 5.5 5zM12 13c4 0 5.5-2 5.5-5-3.5 0-5.5 2-5.5 5zM12 19c-4 0-5.5-2-5.5-5 3.5 0 5.5 2 5.5 5zM12 19c4 0 5.5-2 5.5-5-3.5 0-5.5 2-5.5 5z"/></g>',
  lehm: '<g stroke="#7c2a14" stroke-width="1.5"><path d="M6 9c-3 3-3 11 2 13h8c5-2 5-10 2-13z" fill="#d9633a"/><path d="M7 4h10l-1.5 5h-7z" fill="#f0905f"/><path d="M4.5 14.5h15" fill="none" stroke="#ffd0a8"/></g>',
  erz: '<g stroke="#4a4468" stroke-width="1.5"><path d="M3 18 6 9l6-5 7 4 2.5 9-5 4.5h-9z" fill="#9f9abf"/><path d="m6 9 6 3 7-4M12 12l-1 9.5" fill="none"/><path d="m13.5 14 4-1.5 1 4-3 2z" fill="#ffb14a" stroke="none"/></g>',
  gold: '<g stroke="#8a5a00" stroke-width="1.5" stroke-linejoin="round"><path d="m2.500 19 2-6h7l2 6z" fill="#ffd23f"/><path d="m11 19 2-6h7l2 6z" fill="#ffc21f"/><path d="m6.700 12 2-6h7l2 6z" fill="#ffe27a"/><path d="m10 8.500h3.500" stroke="#fff" fill="none"/></g>',
  fisch: '<g stroke="#1d5674" stroke-width="1.5" stroke-linejoin="round"><path d="M16 12c1.500-1.500 3.500-3.500 6-4-1 2.500-1 5.500 0 8-2.500-.5-4.500-2.500-6-4z" fill="#3f9fc4"/><path d="M2 12c3-6 11-7 15 0-4 7-12 6-15 0z" fill="#6cc6e4"/><path d="M10 8.500c1.500 2 1.500 5 0 7" fill="none"/><circle cx="6.300" cy="11" r="1.100" fill="#1d5674" stroke="none"/></g>',
  fest: '<g stroke="#7c2a14" stroke-width="1.5"><path d="M2 5c6 4 14 4 20 0" fill="none"/><path d="M4 6.500 5 14l4-6zM10 8l2 8 2-8zM15 8l4 6 1-7.500z" fill="#ff8a4a"/></g>',
  schild: '<path d="M12 2 21 5v7c0 5-4 8.500-9 10.500C7 20.500 3 17 3 12V5z" fill="#4f86d8" stroke="#223a78" stroke-width="1.6"/><path d="m12 6 3.800 2.200v4.600L12 15l-3.800-2.200V8.200z" fill="#ffd45e"/>',
  wabe: '<g stroke="#a35c00" stroke-width="1.4" stroke-linejoin="round" fill="#ffc83a"><path d="m12 2 4 2.300v4.600L12 11.200 8 8.900V4.300z"/><path d="m7.800 10 4 2.300v4.600L7.800 19.200l-4-2.300v-4.600z" fill="#ffb21f"/><path d="m16.200 10 4 2.300v4.600l-4 2.300-4-2.300v-4.600z" fill="#ffdc75"/></g>',
  hammer: '<g stroke="#5b341c" stroke-width="1.5" stroke-linejoin="round"><path d="m12.300 9.300 2.600 2.600-8.800 9c-1.700 1.500-4-.8-2.600-2.500z" fill="#c4844f"/><path d="M8 5.500C10.500 2.500 14 2 16.500 3.500l5 5-2.300 2.500-1.700-1.200-3 3-5-5 1.500-1.600z" fill="#a9a4c4" stroke="#4a4468"/></g>',
  korb: '<g stroke="#6b3a12" stroke-width="1.5" stroke-linejoin="round"><path d="M5 11C6 3 18 3 19 11" fill="none" stroke-width="2"/><circle cx="9" cy="9.500" r="2.500" fill="#e2483d"/><circle cx="14.500" cy="9.500" r="2.500" fill="#ffc83a"/><path d="M3 11h18l-2.500 10h-13z" fill="#d99a4e"/><path d="M4 15.500h16M9 11.500l1 9M15 11.500l-1 9" fill="none" stroke="#a9683a"/></g>',
  ruf: '<g stroke="#7c2a14" stroke-width="1.5" stroke-linejoin="round"><path d="M3 9.500h4l9-5.500v15l-9-5.500H3z" fill="#ffb14a"/><path d="M6.500 14 8 20.500h3L9.500 15" fill="#d9633a"/><path d="M19 8.500c1.500 1.800 1.500 4.200 0 6M21 6c2.500 3.500 2.500 7.500 0 11" fill="none" stroke-linecap="round"/></g>',
  brief: '<g stroke="#7a4a12" stroke-width="1.500" stroke-linejoin="round"><path d="M5 3h12c1.500 0 2.500 1 2.500 2.500V19c0 1.500-1 2.500-2.500 2.500H7.500C6 21.500 5 20.500 5 19z" fill="#fff1c9"/><path d="M8.500 7.500h7.500M8.500 11h7.500" fill="none" stroke="#c99a4c"/><circle cx="12.300" cy="16.300" r="2.700" fill="#e2483d" stroke="#8d1f18"/></g>',
  winkel: '<g stroke="#5b341c" stroke-width="1.5" stroke-linejoin="round"><path d="M3 3v18h18z" fill="#ffc83a"/><path d="M7.500 13v4h4z" fill="#fff6df"/><path d="M3 7h2M3 10.500h2M10 21v-2M13.500 21v-2" fill="none"/></g>',
  fernrohr: '<g stroke="#4a2c12" stroke-width="1.500" stroke-linejoin="round"><path d="m2.500 15 3 5 5-3-3-5z" fill="#ffd45e"/><path d="m6.500 11.500 3.500 6 5.500-3.300-3.300-5.700z" fill="#c4844f"/><path d="m11.500 7.500 4 7 6-3.500L17.500 4z" fill="#8a5230"/><path d="m17.500 4 4 7" stroke="#ffd45e" stroke-width="2"/></g>',
  wetter: '<g stroke="#3d4470" stroke-width="1.500" stroke-linejoin="round"><path d="M6 14.500a4 4 0 0 1 0-8A5.500 5.500 0 0 1 16.500 6 4.300 4.300 0 0 1 18 14.500z" fill="#a9b2dd"/><path d="m12.500 11-4 6h3l-1.500 5 5.500-7h-3l2-4z" fill="#ffd23f" stroke="#9a6500"/></g>',
  nebel: '<g stroke="#5d7a92" stroke-width="1.500" stroke-linejoin="round"><path d="M6 13.500a4 4 0 0 1 0-8A5.500 5.500 0 0 1 16.500 5 4.300 4.300 0 0 1 18 13.500z" fill="#f4fbff"/><path d="M4 17h12M8 20.500h12" fill="none" stroke-width="2.200" stroke-linecap="round" stroke="#8fb0c8"/></g>',
  markt: '<g stroke="#7c2a14" stroke-width="1.500" stroke-linejoin="round"><path d="M4 11v10h16V11" fill="#fff1c9"/><path d="M4 3h16l2 7c0 3-4 3-4 0 0 3-4 3-4 0 0 3-4 3-4 0 0 3-4 3-4 0 0 3-4 3-4 0z" fill="#ff8a4a"/><path d="M8.500 3 6 10M12 3v7M15.500 3l2.500 7" fill="none"/><path d="M4 16h16" /></g>',
  tatze: '<g fill="#8a5230" stroke="#4a2c12" stroke-width="1.400"><path d="M12 11c3.500 0 6 3.500 6 6.500 0 2.500-2 3.500-3.500 3-1.700-.6-3.300-.6-5 0-1.500.5-3.500-.5-3.500-3C6 14.500 8.500 11 12 11z"/><ellipse cx="4.800" cy="11.500" rx="2" ry="2.700"/><ellipse cx="9" cy="6.500" rx="2.100" ry="2.900"/><ellipse cx="15" cy="6.500" rx="2.100" ry="2.900"/><ellipse cx="19.200" cy="11.500" rx="2" ry="2.700"/></g>',
  geschenk: '<g stroke="#8d1f3c" stroke-width="1.500" stroke-linejoin="round"><path d="M4 11h16v10H4z" fill="#ff7f9c"/><path d="M2.500 7.500h19V11h-19z" fill="#ff9db4"/><path d="M10 7.500h4V21h-4z" fill="#ffd45e"/><path d="M12 7.500C8 7.500 6 5.500 7 3.500s4-.5 5 4c1-4.500 4-6 5-4s-1 4-5 4z" fill="#ffd45e"/></g>',
  weg: '<g stroke="#5b341c" stroke-width="1.400" fill="#c4844f"><rect x="1.500" y="13.800" width="5" height="8" rx="1.600" transform="rotate(-28 4 18)"/><rect x="6.300" y="10.600" width="5" height="8.500" rx="1.600" transform="rotate(-28 9 15)" fill="#d99a5e"/><rect x="11.300" y="7.500" width="5" height="8.500" rx="1.600" transform="rotate(-28 14 12)"/><rect x="16.300" y="4.300" width="5" height="8.500" rx="1.600" transform="rotate(-28 19 8.500)" fill="#d99a5e"/></g>',
  haus: '<g stroke="#6b3a12" stroke-width="1.500" stroke-linejoin="round"><path d="M5.500 14.500h13V21h-13z" fill="#fff1c9"/><path d="M3.500 14.500C3.500 7 8 2.500 12 2.500s8.500 4.500 8.500 12z" fill="#ffb21f"/><path d="M4.500 10.700c5 1.600 10 1.600 15 0M6.800 6.800c3.500 1.200 7 1.200 10.400 0" fill="none"/><path d="M10 21v-2.500a2 2 0 0 1 4 0V21z" fill="#6b3a12"/></g>',
  anker: '<g fill="none" stroke="#2b5d8a" stroke-width="2.300" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="4.800" r="2.300"/><path d="M12 7.300V21M8 10.500h8M4 13.500c0 5 4 7.500 8 7.500s8-2.500 8-7.500M2.500 15.500l1.500-2.300 2.300 1.500M21.500 15.500 20 13.200l-2.300 1.500"/></g>',
  karten: '<g stroke="#7a4a12" stroke-width="1.500" stroke-linejoin="round"><rect x="3" y="5.500" width="10.500" height="15" rx="2" transform="rotate(-12 8 13)" fill="#ffc83a"/><rect x="10" y="4" width="10.500" height="15" rx="2" transform="rotate(9 15 11)" fill="#fff6df"/><path d="m15.800 7.800 2.600 1.900-.4 3.300-3 1.300-2.600-2 .4-3.200z" fill="#ffb21f" stroke-width="1.200"/></g>',
  hand: '<g stroke="#7a4a12" stroke-width="1.500" stroke-linejoin="round" fill="#fff6df"><rect x="2.500" y="6.500" width="8" height="12.500" rx="1.800" transform="rotate(-14 6 13)"/><rect x="8" y="4.500" width="8" height="12.500" rx="1.800"/><rect x="13.500" y="6.500" width="8" height="12.500" rx="1.800" transform="rotate(14 18 13)"/></g>',
  schnecke: '<g stroke="#6b3a12" stroke-width="1.500" stroke-linejoin="round" stroke-linecap="round"><path d="M2 20.500h17c2 0 2.500-2 2-4.500l-1-5c-.3-1.500-2.800-1.500-3 0l-.5 5H5c-2 0-3 2-3 4.500z" fill="#ffdca0"/><circle cx="9.500" cy="12" r="6.500" fill="#ff8a4a"/><path d="M9.500 12a1.700 1.700 0 1 1 1.700 1.700c-2.700 0-4.200-1.700-4.200-3.500" fill="none"/><path d="m18 9.500-1-3.500M20 9.500l1.200-3.300" fill="none"/></g>',
  stern: '<path d="m12 2.500 2.900 6.200 6.800.8-5 4.700 1.300 6.700-6-3.300-6 3.300 1.300-6.700-5-4.700 6.800-.8z" fill="#ffd23f" stroke="#a86a10" stroke-width="1.500" stroke-linejoin="round"/>',
  schaf: '<g stroke="#5a5470" stroke-width="1.500"><path d="M8.500 18v3.500M15 18v3.500" stroke-width="2.200" stroke-linecap="round"/><path d="M9 18.500c-3 .5-5-1.500-4.500-3.500-2.500-1.500-2-5 .5-5.500.5-3 4-4 6-2.500 2-1.500 5-.8 5.500 1.500 3 0 4 3 2.500 4.800.8 2.200-1 4.700-3.500 4.200-1.500 1.700-4.500 2-6.500 1z" fill="#fff"/><path d="M2.500 9c1-2.500 5-2.500 6 0 .5 2-1 5-3 5s-3.500-3-3-5z" fill="#4a4460"/></g>',
  flasche: '<g stroke="#1f6e5a" stroke-width="1.500" stroke-linejoin="round" transform="rotate(35 12 12)"><path d="M10 6h4v3.500c2 .8 3 2 3 4V20c0 1.500-1 2.500-2.500 2.500h-5C8 22.500 7 21.500 7 20v-6.500c0-2 1-3.200 3-4z" fill="#a8ecd6"/><path d="M10 2h4v4h-4z" fill="#c4844f" stroke="#5b341c"/><path d="M9.500 14h5v5h-5z" fill="#fff6df" stroke="#c99a4c" stroke-width="1.200"/></g>',
  post: '<g stroke="#7a4a12" stroke-width="1.500" stroke-linejoin="round"><rect x="2.500" y="5" width="19" height="14.500" rx="2" fill="#fff1c9"/><path d="m3 6.500 9 7 9-7" fill="none"/><circle cx="12" cy="13.500" r="2.500" fill="#e2483d" stroke="#8d1f18"/></g>',
  pokal: '<g stroke="#8a5a00" stroke-width="1.500" stroke-linejoin="round"><path d="M6.500 5H3c0 4 1.500 6.500 5 6.500M17.500 5H21c0 4-1.500 6.500-5 6.500" fill="none"/><path d="M6.500 3h11v5c0 4-2 6.500-5.500 6.500S6.500 12 6.500 8z" fill="#ffd23f"/><path d="M10.500 14.500h3v4h-3z" fill="#ffb21f"/><path d="M7.500 18.500h9V21.500h-9z" fill="#c4844f" stroke="#5b341c"/></g>',
  krone: '<path d="M3 18.500 2 7l5.500 4L12 4l4.500 7L22 7l-1 11.500z" fill="#ffd23f" stroke="#8a5a00" stroke-width="1.500" stroke-linejoin="round"/><circle cx="12" cy="14" r="2" fill="#e2483d"/>',
  fahne: '<g stroke="#5b341c" stroke-width="1.500" stroke-linejoin="round"><path d="M5 2.500V22" stroke-width="2.200" stroke-linecap="round"/><path d="M5.500 4c5-2.500 8 2.500 14 0v9c-6 2.500-9-2.500-14 0z" fill="#e8417a" stroke="#8d1f3c"/></g>',
  glocke: '<g stroke="#8a5a00" stroke-width="1.500" stroke-linejoin="round"><circle cx="12" cy="20" r="2.200" fill="#c4844f"/><path d="M12 2.500c4.500 0 6.500 3.500 6.500 7.500 0 4.500 2.500 5 2.500 8H3c0-3 2.500-3.500 2.500-8 0-4 2-7.500 6.500-7.500z" fill="#ffd23f"/></g>',
  wuerfel: '<g stroke="#7a4a12" stroke-width="1.500"><rect x="3" y="3" width="18" height="18" rx="4.500" fill="#fff"/><g fill="#c9271f" stroke="none"><circle cx="8" cy="8" r="1.900"/><circle cx="16" cy="8" r="1.900"/><circle cx="12" cy="12" r="1.900"/><circle cx="8" cy="16" r="1.900"/><circle cx="16" cy="16" r="1.900"/></g></g>',
  tausch: '<g stroke="#5b341c" stroke-width="1.500" stroke-linejoin="round"><path d="M2.500 9.500h11V13L21 7.500 13.500 2v3.500h-11z" fill="#ffc83a"/><path d="M21.500 14.500h-11V11L3 16.500 10.500 22v-3.500h11z" fill="#7cc75a" stroke="#33691e"/></g>',
  weiter: '<path d="m7 4 9 8-9 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  zurueck: '<path d="m16 4-9 8 9 8" fill="none" stroke="currentColor" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>',
  zu: '<path d="m5.500 5.500 13 13M18.500 5.500l-13 13" stroke="currentColor" stroke-width="3.600" stroke-linecap="round"/>',
  ja: '<path d="m4 12.500 5.500 6L20 6" fill="none" stroke="currentColor" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round"/>',
  plus: '<path d="M12 4.500v15M4.500 12h15" stroke="currentColor" stroke-width="3.800" stroke-linecap="round"/>',
  minus: '<path d="M4.500 12h15" stroke="currentColor" stroke-width="3.800" stroke-linecap="round"/>',
  menue: '<path d="M4 6.500h16M4 12h16M4 17.500h16" stroke="#6b3a12" stroke-width="3" stroke-linecap="round"/>',
  buch: '<g stroke="#223a78" stroke-width="1.500" stroke-linejoin="round"><path d="M12 6C9 3.500 5 3.500 2.500 4.500v14C5 17.500 9 17.500 12 20c3-2.500 7-2.500 9.500-1.500v-14C19 3.500 15 3.500 12 6z" fill="#8fb8f2"/><path d="M12 6v14" fill="none"/><path d="M5.500 8.500c1.500-.3 2.700-.2 4 .3M5.500 12c1.500-.3 2.700-.2 4 .3M18.500 8.500c-1.500-.3-2.700-.2-4 .3M18.500 12c-1.500-.3-2.700-.2-4 .3" fill="none" stroke="#fff"/></g>',
  zahnrad: '<g stroke="#4a4468" stroke-width="1.500" stroke-linejoin="round"><path d="m10 2-.6 2.700-2 .9L5 4.200 2.800 7l1.600 2.200-.6 2.200L1.500 12.600l.8 3.300 2.700.3 1.300 1.700-.6 2.700 3 1.400 1.900-2h2.300l1.900 2 3-1.400-.6-2.700 1.300-1.700 2.700-.3.8-3.300-2.300-1.200-.6-2.200L21.200 7 19 4.200l-2.400 1.400-2-.9L14 2z" fill="#a9a4c4"/><circle cx="12" cy="12" r="3.500" fill="#fff6df"/></g>',
  ton: '<g stroke="#5b341c" stroke-width="1.500" stroke-linejoin="round"><path d="M3 9h4l6-5v16l-6-5H3z" fill="#ffc83a"/><path d="M16.500 8.500c1.800 2 1.800 5 0 7M19.500 5.500c3.200 3.700 3.200 9.300 0 13" fill="none" stroke-width="2" stroke-linecap="round"/></g>',
  musik: '<g stroke="#8d1f3c" stroke-width="1.500" stroke-linejoin="round"><path d="M9 18V5.500L20 3v12.500" fill="none" stroke-width="2.500"/><path d="M9 9 20 6.500" fill="none"/><ellipse cx="6.300" cy="18" rx="3.500" ry="2.800" fill="#ff7f9c"/><ellipse cx="17.300" cy="15.500" rx="3.500" ry="2.800" fill="#ff7f9c"/></g>',
  uhr: '<g stroke="#5b341c" stroke-width="1.600" stroke-linecap="round"><circle cx="12" cy="12" r="9.500" fill="#fff6df"/><path d="M12 6v6l4 2.500" fill="none" stroke-width="2.200"/></g>',
  tablet: '<g stroke="#4a4468" stroke-width="1.500"><rect x="2" y="5" width="20" height="14" rx="2.500" fill="#6d678c"/><rect x="4.500" y="7" width="13" height="10" rx="1" fill="#9fe0ee"/><circle cx="19.700" cy="12" r=".8" fill="#fff" stroke="none"/></g>',
  bot: '<g stroke="#4a4468" stroke-width="1.500" stroke-linejoin="round"><path d="M12 2.800V6" stroke-linecap="round"/><circle cx="12" cy="2.600" r="1.300" fill="#f2a21e"/><rect x="1.200" y="11" width="3.200" height="5.500" rx="1.400" fill="#f2a21e"/><rect x="19.600" y="11" width="3.200" height="5.500" rx="1.400" fill="#f2a21e"/><rect x="3.800" y="6" width="16.400" height="15" rx="4.500" fill="#ffd968"/><path d="M8.800 17.200q3.200 2 6.400 0" fill="none" stroke-linecap="round"/></g><circle cx="8.800" cy="12.300" r="1.700" fill="#4a4468"/><circle cx="15.200" cy="12.300" r="1.700" fill="#4a4468"/>',
  tuer: '<g stroke="#5b341c" stroke-width="1.500" stroke-linejoin="round"><path d="M4 2.500h11v19H4z" fill="#c4844f"/><circle cx="12" cy="12.500" r="1.100" fill="#ffd23f"/><path d="M17.500 12H23M20.500 9l3 3-3 3" fill="none" stroke-width="2" stroke-linecap="round"/></g>',
  auge: '<g stroke="#223a78" stroke-width="1.700"><path d="M1.500 12C5 6 8.500 4.500 12 4.500S19 6 22.500 12C19 18 15.500 19.500 12 19.500S5 18 1.500 12z" fill="#fff"/><circle cx="12" cy="12" r="4" fill="#4f86d8"/><circle cx="12" cy="12" r="1.500" fill="#223a78"/></g>',
  funk: '<g fill="none" stroke="#c9271f" stroke-width="2.600" stroke-linecap="round"><path d="M4 9.500c5-4.500 11-4.500 16 0M7.500 13.500c3-2.500 6-2.500 9 0"/><circle cx="12" cy="18" r="1.300" fill="#c9271f"/><path d="M4 3l16 18"/></g>',
  bluete: '<g stroke="#8d1f5c" stroke-width="1.400" stroke-linejoin="round"><g fill="#ff8fc0"><circle cx="12" cy="5.800" r="3.900"/><circle cx="18" cy="10.200" r="3.900"/><circle cx="15.700" cy="17.200" r="3.900"/><circle cx="8.300" cy="17.200" r="3.900"/><circle cx="6" cy="10.200" r="3.900"/></g><circle cx="12" cy="12" r="3.400" fill="#ffd23f"/></g>',
  teurer: '<g stroke="#5b341c" stroke-width="1.500" stroke-linejoin="round"><circle cx="8.500" cy="14.500" r="6.500" fill="#ffc83a"/><path d="M8.500 11v7M5 14.500h7" fill="none" stroke-width="2" stroke-linecap="round"/><path d="M18 20V10.500h-3L19.200 4l4.300 6.500h-2.700V20z" fill="#e2452f"/></g>',
  wind: '<g fill="none" stroke="#2f8f86" stroke-width="2.600" stroke-linecap="round"><path d="M2.500 9h11.500a3.200 3.200 0 1 0-3.200-3.200"/><path d="M5 13.200h13a3 3 0 1 1-3 3"/><path d="M2.500 17.400h6.500a2.300 2.300 0 1 1-2.300 2.300" stroke="#6cc6b8"/></g>',
  bank: '<g stroke="#5b341c" stroke-width="1.500" stroke-linejoin="round"><path d="M2.500 9 12 3l9.500 6z" fill="#ffc83a"/><path d="M5 9.500v8M10 9.500v8M14 9.500v8M19 9.500v8" stroke-width="2.600" stroke="#c99a4c"/><path d="M2.500 17.500h19V21h-19z" fill="#ffdc9a"/></g>',
};
export const svg = k => new Raw(`<svg viewBox="0 0 24 24" aria-hidden="true">${I[k] || ''}</svg>`);
const ware = w => svg(T.WARE_ICON[w]);
/** A rendered picture; until it is ready the icon stands in for it. */
const pic = (name, icon) => h`<i class="ph p-${name}">${svg(icon)}</i>`;
export function addPicture(name, url) { const s = $('#fotos'); s.append(`.p-${name}{background-image:url(${url})}.p-${name}>svg{display:none}\n`); }

const die = n => h`<span class="die">${{ 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }[n]?.map(i => h`<i style="grid-area:${Math.ceil(i / 3)}/${(i - 1) % 3 + 1}"></i>`)}</span>`;
const btn = (a, label, { cls = '', why, icon } = {}) => h`<button type="button" class="b ${cls} ${why ? 'off' : ''}" data-a="${a}"${why ? h` data-why="${why}" aria-disabled="true"` : ''}>${icon ? svg(icon) : ''}<span>${label}</span></button>`;
const sum = a => a.reduce((x, y) => x + y, 0);
const five = [0, 1, 2, 3, 4];
const group = () => S.v.players.length > 2, others = (v = S.v) => v.players.slice(1).map((_, i) => (v.you + 1 + i) % v.players.length); // in turn order after me
const foe = () => others()[0], name = p => S.v.players[p].name, names = a => T.und(a.map(name)), asked = o => o.to?.length ? o.to : others().filter(p => p !== o.from), forMe = o => o && o.from !== S.v.you && (!o.to?.length || o.to.includes(S.v.you)), mine = () => S.v.active === S.v.you, res = () => S.v.players[S.v.you].res;
const wares = () => S.v.ext.goods ? [...five, 5] : five;
const humans = () => others().filter(p => !S.v.players[p].bot);
const costRow = (c, own) => { // short prices show every good, long ones count them
  const have = own ? [...own] : null, all = sum(c); if (!all) return h`<span class="cost"><em>gratis</em></span>`;
  if (all > 5) return h`<span class="cost">${c.map((n, w) => n > 0 && h`<span class="gr"><b>${n}</b><i class="${have && have[w] < n ? 'fehlt' : ''}">${ware(w)}</i></span>`)}</span>`;
  return h`<span class="cost ${all > 4 ? 'eng' : ''}">${c.map((n, w) => Array.from({ length: n }, () => h`<i class="${have && have[w]-- <= 0 ? 'fehlt' : ''}">${ware(w)}</i>`))}</span>`;
};

// ---------- HUD ----------
const thinking = a => a.length > 2 ? 'Die anderen überlegen noch' : `${names(a)} ${a.length > 1 ? 'überlegen' : 'überlegt'} noch`;
const dropping = v => { const a = others().filter(p => v.drop[p]); return a.length > 2 ? 'Einige geben Karten ab' : `${names(a)} ${a.length > 1 ? 'geben' : 'gibt'} Karten ab`; };
export function status() {
  const v = S.v, me = mine(), n = name(v.active), m = S.mode;
  if (m) {
    if (m.how === 'bear') return ['Wohin geht der Bär?', 'Tippe auf ein leuchtendes Feld'];
    if (m.how === 'play') return [T.CARD[m.k].name, 'Tippe auf ein leuchtendes Feld'];
    if (v.phase === 'hut0') return [v.step < v.players.length ? 'Stell deine erste Hütte auf' : 'Stell deine zweite Hütte auf', 'Tippe auf eine leuchtende Ecke'];
    if (v.phase === 'road0') return ['Leg einen Weg daran', 'Tippe auf eine leuchtende Kante'];
    return [v.free && m.kind === 'road' ? `Noch ${v.free} ${v.free > 1 ? 'Wege' : 'Weg'} gratis` : T.BUILD[m.kind].name + ' bauen', T.BUILD[m.kind].where];
  }
  if (v.phase === 'over') return [v.winner === v.you ? 'Du hast gewonnen!' : `${name(v.winner)} hat gewonnen`, 'Die Partie ist zu Ende'];
  if (v.phase === 'drop') return v.drop[v.you] ? ['Zu viele Karten', `Gib ${v.drop[v.you]} Karten ab`] : ['Kurz warten', dropping(v)];
  if (v.phase === 'wish') return ['Eine Sternschnuppe!', v.seen?.wish?.mine == null ? 'Wünsch dir etwas' : thinking(others())];
  if (!me) return [`${n} ist dran`, v.offer ? (v.offer.from === v.you ? 'Dein Vorschlag wird geprüft' : forMe(v.offer) ? 'Möchte mit dir tauschen' : 'Schlägt einen Tausch vor') : { hut0: 'Stellt eine Hütte auf', road0: 'Legt einen Weg an', roll: 'Gleich wird gewürfelt', bear: 'Schickt den Bären los', rob: 'Sucht sich jemanden aus', spy: v.spy == null || v.spy === v.you ? 'Schaut sich deine Karten an' : `Schaut sich die Karten von ${name(v.spy)} an` }[v.phase] || 'Baut und handelt'];
  if (v.offer) return ['Du bist dran', v.offer.from === v.you ? thinking(asked(v.offer)) : `${name(v.offer.from)} schlägt etwas vor`];
  return ['Du bist dran', { roll: 'Würfle zuerst', main: v.master ? 'Baumeister: der nächste Bau ist günstiger' : 'Bauen, handeln oder Zug beenden', rob: 'Wen soll der Bär bestehlen?', spy: 'Such dir eine Karte aus' }[v.phase] || 'Einen Moment'];
}
export function buildWhy(k) {
  const v = S.v, R = S.rules; if (v.phase === 'over') return 'Die Partie ist zu Ende.'; if (!mine()) return `Gerade ist ${name(v.active)} dran.`;
  if (v.phase === 'hut0' || v.phase === 'road0') return 'Erst stellt ihr eure Hütten auf.';
  if (!(v.phase === 'main' || (k === 'road' && v.free && v.phase === 'roll'))) return v.phase === 'roll' ? 'Erst würfeln, dann bauen.' : 'Erst den angefangenen Schritt beenden.';
  if (k === 'card' ? !v.left : !R.left(k)) return k === 'card' ? 'Der Kartenstapel ist leer.' : 'Davon hast du schon alle gebaut.';
  if (!R.pays(k)) { const c = R.cost(k), r = res(), miss = five.map(w => Math.max(0, c[w] - r[w])); return `Dir fehlt noch: ${T.goods([...miss, 0])}${v.ext.goods && r[5] ? ' (Gold schon eingerechnet: ' + r[5] + ')' : ''}.`; }
  if (k !== 'card' && !R.spots(k).length) return { road: 'Hier ist gerade kein Platz für einen Weg.', hut: 'Kein freier Platz. Baue zuerst Wege weiter.', town: 'Dafür brauchst du eine Hütte.', castle: 'Dafür brauchst du ein Dorf.', post: 'Dafür brauchst du ein Haus ohne Anbau.', tower: 'Dafür brauchst du ein Haus ohne Anbau.', balloon: 'Dafür brauchst du ein Haus ohne Anbau.', kitchen: 'Dafür brauchst du ein Haus ohne Anbau.', palace: v.ext.buildings ? 'Dafür brauchst du eine Burg.' : 'Dafür brauchst du ein Dorf.', shop: 'Dafür brauchst du ein Haus an einem Feld.', pave: 'Dafür brauchst du einen eigenen Weg.', bridge: 'Dafür muss dein Weg an einem fremden Haus enden.' }[k];
  return '';
}
const BASE = ['road', 'hut', 'town', 'card'], NEW = ['palace', 'balloon', 'kitchen'], more = v => [...(v.ext.buildings ? ['castle', 'post', 'tower', 'shop'] : []), ...(v.ext.streets ? ['pave', 'bridge'] : [])];
const kindPic = (k, p = S.v?.you ?? 0) => k === 'card' ? h`<span class="stapel"><i></i><i>${svg('wabe')}</i></span>` : pic(k + p, { road: 'weg', pave: 'weg', bridge: 'weg' }[k] || 'haus');
export function hud() {
  const v = S.v; if (!v) return; const me = v.you, P = v.players, R = S.rules, busy = S.lock || S.wait;
  document.body.classList.toggle('busy', busy);
  const st = (icon, n, hot) => h`<span class="${hot ? 'hot' : ''}">${svg(icon)}${n}</span>`;
  document.body.classList.toggle('gruppe', group()); const turn = p => v.active === p && v.phase !== 'over' ? 'dran' : '', wind = p => v.wind?.[p] > 0 && st('wind', '', true);
  const plate = (p, title, rest) => h`<button type="button" class="plate panel ${turn(p)}" data-p="${p}" data-a="open:punkte" aria-label="Punkte ansehen"><div class="hex" style="--c:var(--p${p})"><b>${v.points[p].sum}</b></div><div class="wer"><strong>${title}</strong><span class="werte">${rest}</span></div></button>`;
  const award = (p, all) => [(all || v.best_guard === p) && st('schild', all ? P[p].guards : '', v.best_guard === p), (all || v.best_road === p) && st('weg', all ? v.len[p] : '', v.best_road === p)], small = group();
  put($('#foe'), others().map(f => plate(f, P[f].bot ? h`${svg('bot')}${P[f].name}` : P[f].name, [st('hand', v.hands[f]), st('karten', v.cards[f]), award(f, !small), !small && v.ext.goods && st('fisch', P[f].fish), P[f].shield && st('brief', ''), wind(f)])));
  put($('#me'), plate(me, 'Du', [h`<span class="ziel">Ziel ${v.target}</span>`, award(me, !small), P[me].shield && st('brief', ''), wind(me)]));
  const [a, b] = status(), ev = v.event;
  put($('#top'), [h`<div class="turn panel ${mine() ? 'ich' : ''}"><b>${a}</b><small>${b}</small></div>`, ev && h`<button type="button" class="ev panel" data-a="info:event">${svg(T.EVENT[ev.k].icon)}<b>${T.EVENT[ev.k].name}</b></button>`, v.storm && h`<button type="button" class="ev panel" data-a="info:storm">${svg('wetter')}<b>Unwetter</b></button>`]);
  const cards = P[me].cards, can = cards.some(c => !cardWhy(c)), seen = v.seen || {};
  const chip = (a, icon, label, n, cls = '') => h`<button type="button" class="chip ${cls}" data-a="${a}" data-chip="${icon}">${svg(icon)}<small>${label}</small>${n != null && n !== '' ? h`<span class="cnt">${n}</span>` : ''}</button>`;
  put($('#chips'), [chip('open:menu', 'menue', 'Menü'), chip('open:karten', 'karten', 'Karten', cards.length || null, can && mine() ? 'an' : ''), v.goal && chip('open:auftrag', 'brief', 'Auftrag', P[me].done ? svg('ja') : `${v.goal[0]}/${v.goal[1]}`, P[me].done ? 'fertig' : ''), v.ext.goods && chip('open:fische', 'fisch', 'Fische', P[me].fish), seen.bottle && chip('open:flasche', 'flasche', 'Flasche', null, 'an'), seen.letter && chip('open:post', 'post', 'Post')]);
  const free = v.free && mine();
  put($('#build'), [...BASE.map(k => { const why = buildWhy(k), poor = why && mine() && v.phase === 'main'; return h`<button type="button" class="panel bau ${why ? 'off' : ''} ${S.mode?.kind === k && !S.mode.how ? 'an' : ''}" data-a="build:${k}"${why ? h` data-why="${why}" aria-disabled="true"` : ''}>${kindPic(k)}<b>${T.BUILD[k].name}</b>${costRow([...R.cost(k)], poor || !why ? withGold(R.cost(k)) : null)}</button>`; }), h`<button type="button" class="panel bau mehr" data-a="open:mehr">${svg('plus')}<b>Mehr</b></button>`]);
  const was = S.prev || res();
  if (put($('#hand'), wares().map(w => h`<button type="button" class="slot ${res()[w] ? '' : 'none'}" data-a="hand:${w}" data-w="${w}"><span class="cnt">${res()[w]}</span>${goodCard(w)}</button>`)) && !still()) for (const w of wares()) if (res()[w] > was[w]) $(`#hand [data-w="${w}"] .cnt`)?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.6)' }, { transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
  S.prev = [...res()]; if (v.dice) S.lastDice = v.dice; const d = v.dice || S.lastDice;
  put($('#dice'), d ? h`${die(d[0])}${die(d[1])}<span class="sum">${d[0] + d[1]}</span>` : h`${die(3)}${die(4)}<span class="sum">?</span>`); $('#dice').classList.toggle('alt', !v.dice);
  put($('#act'), actions()); $('#blick').hidden = !S.moved;
}
/** What I own for a price when gold fills the gaps, so only really missing goods look pale. */
function withGold(c) { const r = [...res()]; let g = r[5]; for (const w of five) { const k = Math.min(g, Math.max(0, c[w] - r[w])); r[w] += k; g -= k; } return r; }
const goodCard = w => h`<span class="card"><span class="pic">${pic(T.WARE_ICON[w], T.WARE_ICON[w])}</span><span class="ic">${ware(w)}</span><span class="h3">${T.WARE[w]}</span></span>`;
function actions() {
  const v = S.v, m = S.mode, wait = S.lock || S.wait ? 'warte' : '';
  if (m) return [!m.force && btn('cancel', v.free && m.kind === 'road' ? 'Später' : 'Abbrechen'), btn('confirm', m.how === 'bear' ? 'Bär hierher' : m.how === 'play' ? 'Dieses Feld' : 'Hier bauen', { cls: 'main ' + wait, why: m.at == null && 'Tippe zuerst auf einen leuchtenden Platz.' })];
  if (v.phase === 'over') return btn('open:ende', 'Ergebnis', { cls: 'main' });
  if (S.away) return btn('zurueck', 'Weiter', { cls: 'main puls' });
  if (!mine()) return btn('x', 'Warten', { cls: 'main', why: `Gerade ist ${name(v.active)} dran.` });
  const main = v.phase === 'main';
  return [v.offer && v.offer.from === v.you ? btn('act:cancel', 'Zurückziehen') : btn('open:handel', 'Handeln', { icon: 'tausch', why: !main && 'Erst würfeln, dann handeln.' }), v.phase === 'roll' ? btn('act:roll', 'Würfeln', { cls: 'main puls ' + wait, icon: 'wuerfel' }) : btn('act:end', 'Zug beenden', { cls: 'main ' + wait, why: !main && 'Erst den angefangenen Schritt beenden.' })];
}
function cardWhy(c) {
  const v = S.v; if (c.k === 'wabe') return 'Zählt von selbst.'; if (v.phase === 'over') return 'Die Partie ist zu Ende.'; if (c.turn >= v.turn) return mine() ? 'Neu gekauft. Ab deinem nächsten Zug.' : 'Ab deinem nächsten Zug.'; if (!mine()) return 'Wenn du dran bist.'; if (v.played) return 'Nur eine Karte pro Zug.';
  if (v.phase !== 'roll' && v.phase !== 'main') return 'Erst den angefangenen Schritt beenden.'; const r = S.rules;
  if (c.k === 'haende' && !r.spots('road').length) return 'Gerade ist kein Platz für einen Weg.'; if (c.k === 'brief' && v.players[v.you].shield) return 'Du hast schon einen liegen.'; if (c.k === 'spion' && !others().some(p => v.hands[p])) return group() ? 'Niemand hat gerade Karten.' : `${name(foe())} hat keine Karten.`; return '';
}

// ---------- placing things on the island ----------
const TYPE = { road: 'e', pave: 'e', bridge: 'e', shop: 't' };
export function markType(m = S.mode) { return m.how ? 't' : TYPE[m.kind] || 'v'; }
export function setMode(m) {
  S.mode = m; const w = api.world(); if (w) { w.unghost(); w.unmark(); }
  if (m) {
    const v = S.v; m.ids = m.how === 'bear' ? S.rules.bear() : m.how === 'play' ? v.tiles.flatMap((t, i) => !t.hid && t.num && (m.k !== 'ernte' || i !== v.bear) ? [i] : []) : S.rules.spots(m.kind);
    m.ids = Uint32Array.from(m.ids); m.at = null; w?.mark(markType(), m.ids, v.you); if (m.ids.length === 1) choose(m.ids[0]);
  }
  hud(); pin();
}
export function choose(id) {
  const m = S.mode; if (!m || S.lock || S.wait || !m.ids.includes(id)) return; m.at = id; api.play('tap');
  const w = api.world();
  if (w && !m.how) w.mark(markType(), m.ids.filter(i => i !== id), S.v.you); // the glow of the chosen place would hide the preview
  if (m.how !== 'play') w?.ghost(m.how || m.kind, id, S.v.you); hud(); pin();
}
/** Bouncing marker over a chosen field; follows the camera. */
export function pin() {
  const m = S.mode, el = $('#pin'), on = m?.how && m.at != null; el.hidden = !on; if (!on) return;
  const [x, y] = api.world().at_tile(m.at); el.style.transform = `translate(${x}px,${y}px)`; put(el, h`<span>${svg(m.how === 'bear' ? 'tatze' : T.CARD[m.k].icon)}</span>`);
}
export function confirmMode() {
  const m = S.mode; if (!m || m.at == null || S.lock || S.wait) return; const at = m.at;
  S.mode = null; $('#pin').hidden = true; const w = api.world(); w?.unmark(); if (m.how !== 'play') w?.ghost(m.how || m.kind, at, S.v.you); // the preview stays until the new state is there
  api.act(m.how === 'bear' ? { t: 'bear', tile: at } : m.how === 'play' ? { t: 'play', id: m.id, tile: at } : { t: 'build', kind: m.kind, at });
}

// ---------- after every new state: what does the game want from me now? ----------
function must(v) {
  if (v.phase === 'over') return 'ende'; if (v.drop[v.you] && v.phase === 'drop') return 'abgeben'; if (v.phase === 'spy' && v.active === v.you) return 'spion'; if (v.phase === 'rob' && v.active === v.you) return 'beute';
  if (v.phase === 'wish' && v.seen?.wish && v.seen.wish.mine == null) return 'wunsch'; if (forMe(v.offer) && v.phase === 'main') return 'angebot'; return null;
}
const FORCED = ['abgeben', 'beute', 'spion', 'wunsch', 'angebot'];
export function settle() {
  const v = S.v; if (!v || S.scr) return; const need = must(v), d = S.d;
  if (d && ((FORCED.includes(d.n) && d.n !== need) || (d.n === 'handel' && (d.s.counter ? need !== 'angebot' : !mine() || v.phase !== 'main')) || (d.n === 'fragen' && (!mine() || v.phase !== 'main')) || (['mehr', 'fische', 'waehlen', 'wen'].includes(d.n) && !mine()) || (d.n === 'flasche' && !v.seen?.bottle))) close();
  const key = need && need + v.turn + JSON.stringify(v.offer ? { ...v.offer, to: 0 } : ''); if (need !== S.needNow || key !== S.needKey) { S.away = false; S.needNow = need; S.needKey = key; if (need && !(S.d?.n === 'handel' && S.d.s.counter)) open(need, { r: Array(6).fill(0) }); }
  else if (need && !S.d && !S.away) open(need, { r: Array(6).fill(0) });
  if (S.d) paint();
  if (v.phase === 'over') { if (S.mode) setMode(null); return; }
  if (!mine()) { if (S.mode) setMode(null); return; }
  const forced = v.phase === 'hut0' ? { kind: 'hut', force: true } : v.phase === 'road0' ? { kind: 'road', force: true } : v.phase === 'bear' ? { how: 'bear', force: true } : null, m = S.mode;
  if (forced) { if (m?.force && m.kind === forced.kind && m.how === forced.how && m.step === v.step && m.turn === v.turn) return; setMode({ ...forced, step: v.step, turn: v.turn }); return; }
  if (v.free && !m && S.freeAt !== v.turn * 10 + v.free) { S.freeAt = v.turn * 10 + v.free; setMode({ kind: 'road' }); return; }
  if (m) { const ok = m.force ? false : m.how === 'play' ? v.players[v.you].cards.some(c => c.id === m.id && !cardWhy(c)) : !buildWhy(m.kind); if (!ok) setMode(null); else { const at = m.at; setMode({ ...m }); if (at != null && S.mode.ids.includes(at) && S.mode.at !== at) choose(at); } }
}

// ---------- dialogs ----------
export function open(n, s = {}) { S.away = false; if (S.d) S.back = null; S.d = { n, s }; paint(true); if (S.v) hud(); }
export function close() { S.d = null; paint(); if (S.v) hud(); }
const box = (o, body, foot) => h`<div class="shade ${o.shade || ''}" ${o.close === false ? '' : h`data-a="schliessen"`}></div><section class="box ${o.cls || ''}" role="dialog" aria-label="${o.title}">${o.icon ? h`<span class="wappen">${svg(o.icon)}</span>` : ''}<h2>${o.title}</h2>${o.sub ? h`<p class="sub">${o.sub}</p>` : ''}${o.close === false ? (o.look && S.v ? h`<button type="button" class="rund" data-a="ansehen" aria-label="Insel ansehen">${svg('auge')}</button>` : '') : h`<button type="button" class="rund" data-a="${o.back ? 'open:' + o.back : 'schliessen'}" aria-label="Schließen">${svg(o.back ? 'zurueck' : 'zu')}</button>`}${body}${foot ? h`<div class="fuss">${foot}</div>` : ''}</section>`;
export function paint(fresh) {
  const el = $('#dlg'), d = S.d; el.hidden = !d; if (!d) { put(el, ''); return; }
  const changed = put(el, DLG[d.n](d.s)); if (changed) { fill(el, d.s); el.querySelector('.seiten .an')?.scrollIntoView({ block: 'nearest' }); }
  if (fresh) { el.classList.remove('neu'); void el.offsetWidth; el.classList.add('neu'); }
}
/** Text fields keep their value outside of the html, so typing never redraws them. */
function fill(el, s) { for (const i of el.querySelectorAll('[data-v]')) { i.value = s[i.dataset.v] ?? ''; count(i); } }
function count(i) { const c = i.parentNode.querySelector('.zahl'); if (c) c.textContent = `${[...i.value].length} / ${i.maxLength}`; }
/** One tappable good. o: n (big number), sel, a (tap), minus (tap to take back), why, note */
const gut = (w, o) => h`<span class="gut ${o.sel ? 'an' : ''} ${o.why ? 'off' : ''}"><button type="button" data-a="${o.a}"${o.why ? h` data-why="${o.why}" aria-disabled="true"` : ''}><i>${ware(w)}</i><b>${T.WARE[w]}</b>${o.note ? h`<small>${o.note}</small>` : ''}</button>${o.sel ? h`<span class="cnt">${o.sel}</span>` : ''}${o.minus ? h`<button type="button" class="weniger" data-a="${o.minus}" aria-label="${T.WARE[w]} weniger" ${o.sel ? '' : 'hidden'}>${svg('minus')}</button>` : ''}</span>`;
const pick1 = (sel, why = () => '') => h`<div class="guts">${five.map(w => gut(w, { a: 'nimm:' + w, sel: sel === w ? svg('ja') : '', why: why(w) }))}</div>`;
const bankWhy = w => S.v && !S.v.bank[w] ? 'Davon ist in der Bank nichts mehr da.' : '';
const bigCard = (k, foot) => h`<article class="card big"><span class="pic">${pic('c_' + k, T.CARD[k].icon)}</span><span class="ic">${svg(T.CARD[k].icon)}</span><h3>${T.CARD[k].name}</h3><p>${T.CARD[k].text}</p>${foot || ''}</article>`;
const list = r => h`<div class="guts klein">${r.map((n, w) => n ? h`<span class="gut fest"><i>${ware(w)}</i><b>${T.WARE[w]}</b><span class="cnt">${n}</span></span>` : '')}</div>`;
/** Why the bank is cheaper than usual for everything; harbours explain themselves. */
const cheap = () => { const v = S.v, k = [0, 1, 2, 3, 4].map(w => S.rules.rate(w)); return k[0] === 1 ? 'Deine Honigküche: einmal in diesem Zug 1 zu 1.' : v.event?.k === 'markt' ? 'Heute ist Markttag, deshalb alles 2 zu 1. Das gilt nur diese Runde.' : S.rules.trader() ? 'Der Wanderhändler steht neben deinem Haus, deshalb alles 2 zu 1. Das gilt, bis er weiterzieht.' : v.wind?.[v.you] && Math.max(...k) === 3 ? 'Du hast Rückenwind, deshalb höchstens 3 zu 1.' : ''; };
const bloomAt = v => Math.ceil(v.target * .6);
const table = (v, more) => { const ps = [v.you, ...others(v)], row = (icon, label, f) => h`<tr><th>${svg(icon)}<span>${label}</span></th>${ps.map(p => h`<td>${f(p)}</td>`)}</tr>`; return h`<table class="punkte ${ps.length > 3 ? 'eng' : ''}"><tr><td></td>${ps.map(p => h`<td><span class="tuer" style="--c:var(--p${p})">${p === v.you ? 'Du' : v.players[p].name}</span></td>`)}</tr>${T.POINTS.map(([k, l, i]) => k === 'auftrag' && !v.ext.missions ? '' : row(i, l, p => v.points[p][k]))}<tr class="summe"><th>${svg('pokal')}Zusammen</th>${ps.map(p => h`<td>${v.points[p].sum}</td>`)}</tr>${more ? [row('weg', 'Längster Weg', p => v.len[p]), row('schild', 'Wächter', p => v.players[p].guards)] : ''}</table>`; };
const wide = (v = S.v) => v.players.length > 3 ? 'breit' : 'mittel';
/** People to choose from; `note` says something about each. */
const people = (ps, a, note = () => '', why = () => '') => h`<div class="liste leuteliste">${ps.map(p => { const w = why(p); return h`<button type="button" class="zeile ${w ? 'off' : ''}" data-a="${a}:${p}"${w ? h` data-why="${w}" aria-disabled="true"` : ''}><span class="hex" style="--c:var(--p${p})">${svg(S.v.players[p].bot ? 'bot' : 'haus')}</span><span><b>${name(p)}</b><small>${note(p)}</small></span></button>`; })}</div>`;
const cardsOf = p => `${S.v.hands[p]} ${S.v.hands[p] === 1 ? 'Karte' : 'Karten'} auf der Hand`;
const toggle = (a, on, icon, title, text) => h`<button type="button" class="schalter ${on ? 'an' : ''}" role="switch" aria-checked="${on ? 'true' : 'false'}" data-a="${a}">${svg(icon)}<span><b>${title}</b>${text ? h`<small>${text}</small>` : ''}</span><i></i></button>`;
const quality = () => h`<div class="wahl" role="radiogroup" aria-label="Grafik">${Object.entries(T.QUALITY).sort((a, b) => (a[0] !== 'auto') - (b[0] !== 'auto')).map(([k, n]) => h`<button type="button" role="radio" aria-checked="${String(S.set.quality) === k ? 'true' : 'false'}" data-a="quality:${k}">${n}</button>`)}</div>`;
const sounds = () => h`<div class="zwei">${toggle('set:sfx', S.set.sfx, 'ton', 'Geräusche')}${toggle('set:music', S.set.music, 'musik', 'Musik')}</div><p class="feld">Grafik</p>${quality()}`;
export const hexes = code => h`<div class="code" aria-label="Code ${code}">${[...String(code || '')].slice(0, 8).map(c => h`<span>${c}</span>`)}</div>`;

const DLG = {
  menu: () => box({ icon: 'zahnrad', title: 'Pause', cls: 'mittel' }, [sounds(), h`<div class="zwei">${btn('open:anleitung', 'Anleitung', { icon: 'buch' })}${btn('open:verlauf', 'Was bisher geschah', { icon: 'uhr' })}${S.role === 'host' && humans().length ? btn('open:tablet', 'Anderes Tablet', { icon: 'tablet' }) : ''}${btn('open:gehen', 'Speichern und beenden', { icon: 'tuer' })}</div>`]),
  einst: () => box({ icon: 'zahnrad', title: 'Einstellungen', cls: 'mittel' }, sounds()),
  gehen: () => box({ icon: 'tuer', title: 'Speichern und beenden?', cls: 'klein', back: 'menu' }, h`<p class="text">Euer Spiel wird gespeichert. Später tippt ihr auf allen Tablets auf „Gespeicherte Spiele“ und wählt es aus, dann geht es genau hier weiter.</p>`, [btn('open:menu', 'Hierbleiben'), btn('verlassen', 'Speichern und beenden', { cls: 'main' })]),
  loeschen: s => box({ icon: 'uhr', title: 'Spiel löschen?', cls: 'klein' }, h`<p class="text">Dieses gespeicherte Spiel ist dann auf diesem Tablet weg.</p>`, [btn('schliessen', 'Behalten'), btn('weg:' + s.g, 'Löschen', { cls: 'main' })]),
  tablet: s => { const many = humans().length > 1, p = s.p ?? (many ? null : humans()[0]), free = S.freed?.includes(p); return box({ icon: 'tablet', title: 'Anderes Tablet', cls: many && p == null ? 'mittel' : 'klein', back: many && p != null ? 'tablet' : 'menu' }, p == null ? [h`<p class="text">Wessen Tablet ist leer oder kaputt? Dann kann ein neues weiterspielen.</p>`, people(humans(), 'wessen', p => S.freed?.includes(p) ? 'Platz ist frei' : S.gone.includes(p) ? 'nicht verbunden' : 'verbunden')] : [h`<p class="text">${free ? `Der Platz von ${name(p)} ist frei. Auf dem neuen Tablet „Mitspielen“ antippen und diesen Code eingeben:` : `Ist das Tablet von ${name(p)} leer oder kaputt? Dann kann ein neues weiterspielen. Das bisherige wird dabei abgemeldet.`}</p>`, free ? hexes(S.code) : ''], free || p == null ? null : btn('platz:' + p, 'Platz frei machen', { cls: 'main' })); },
  verlauf: () => box({ icon: 'uhr', title: 'Was bisher geschah', cls: 'mittel', back: 'menu' }, h`<ol class="verlauf scroll">${S.log.length ? [...S.log].reverse().map(l => h`<li class="${l.r ? 'runde' : ''}">${l.x}</li>`) : h`<li>Noch ist nichts passiert.</li>`}</ol>`),
  info: s => { const v = S.v; if (s.k === 'storm') return box({ icon: 'wetter', title: 'Unwetter', cls: 'klein' }, h`<p class="text">Über dem Feld „${T.LAND[v.storm ? v.tiles[v.storm.t].land : 'wald']}“ regnet es. Es bringt eine Runde lang keinen Ertrag.</p>`); const e = v.event; return e ? box({ icon: T.EVENT[e.k].icon, title: T.EVENT[e.k].name, cls: 'klein' }, h`<p class="text">${T.EVENT[e.k].text(e.ware)}</p>`) : box({ title: 'Vorbei', cls: 'klein' }, h`<p class="text">Das Ereignis ist schon vorbei.</p>`); },
  punkte: () => box({ icon: 'pokal', title: `Ziel: ${S.v.target} Punkte`, cls: wide() }, [table(S.v, true), h`<p class="fein">Geheime Punkte der anderen siehst du erst am Ende.${S.v.wind?.[S.v.you] ? ' Du hast gerade Rückenwind: Geschenk zu Beginn deines Zuges, Bank 3 zu 1, und der Bär lässt dich in Ruhe.' : ''}${S.v.ext.bloom && !S.v.bloom ? ` Ab ${bloomAt(S.v)} Punkten beginnt die Blütezeit.` : ''}</p>`]),
  mehr: () => { const v = S.v, part = (title, list) => list.length ? h`<h3>${title}</h3><div class="bauten">${list.map(k => { const why = buildWhy(k), left = k === 'card' ? v.left : S.rules.left(k); return h`<button type="button" class="bauteil ${why ? 'off' : ''}" data-a="build:${k}"${why ? h` data-why="${why}" aria-disabled="true"` : ''}>${kindPic(k)}<span><b>${T.BUILD[k].name}</b><small>${T.BUILD[k].text}</small><span class="unten">${costRow([...S.rules.cost(k)], mine() ? withGold(S.rules.cost(k)) : null)}<em>${!left ? (k === 'card' ? 'Stapel leer' : (S.rules.max(k) > 1 ? `alle ${S.rules.max(k)} gebaut` : 'schon gebaut')) : k === 'card' ? `noch ${left}` : `noch ${left} von ${S.rules.max(k)}`}</em></span></span></button>`; })}</div>` : '';
    return box({ icon: 'hammer', title: 'Alles zum Bauen', cls: 'breit' }, h`<div class="scroll alles">${v.bloom ? part('Neu in der Blütezeit', NEW) : ''}${part('Grundlagen', BASE)}${part('Erweiterungen', more(v))}${v.ext.bloom && !v.bloom ? h`<p class="fein">Hat jemand ${bloomAt(v)} Punkte, beginnt die Blütezeit. Dann kommen hier neue Gebäude dazu.</p>` : ''}</div>`); },
  bluete() { return box({ icon: 'bluete', title: 'Die Blütezeit beginnt!', sub: 'Die Insel verändert sich. Ab jetzt gibt es für alle neue Gebäude und Regeln.', cls: 'breit' }, h`<div class="scroll lehren">${NEW.map(k => h`<div class="lehr">${kindPic(k)}<span><b>${T.BUILD[k].name}</b><small>${T.BUILD[k].text}</small></span></div>`)}${T.BLOOM.map(b => h`<div class="lehr kurz">${svg(b.icon)}<span><b>${b.name}</b><small>${b.text}</small></span></div>`)}</div>`, btn('schliessen', 'Los geht’s!', { cls: 'main' })); },
  handel(s) {
    const v = S.v, r = res(), most = Math.max(...others().map(p => v.hands[p])), g = s.give, w = s.want, gn = sum(g), wn = sum(w), gi = g.findIndex(Boolean), wi = w.findIndex(Boolean), only = g.filter(Boolean).length === 1 && w.filter(Boolean).length === 1 && gi < 5 && wi < 5, rate = only ? S.rules.rate(gi) : 0, bank = only && gn === rate * wn && (rate > 1 || wn === 1) && v.bank[wi] >= wn;
    const row = (k, a, title) => h`<div class="reihe"><p>${title}</p><div class="guts">${wares().map(x => gut(x, { a: `plus:${k}:${x}`, minus: `minus:${k}:${x}`, sel: a[x], note: k === 'give' ? `du hast ${r[x]}` : '', why: k === 'give' ? (a[x] >= r[x] ? (r[x] ? 'Mehr hast du davon nicht.' : 'Davon hast du gerade nichts.') : w[x] ? 'Das möchtest du schon bekommen.' : '') : g[x] ? 'Das gibst du schon ab.' : '' }))}</div></div>`;
    const why = !gn || !wn ? 'Wähle aus, was du gibst und was du bekommst.' : '', bw = why || (bank ? '' : gi === 5 || wi === 5 ? 'Die Bank tauscht kein Gold.' : !only ? 'Die Bank tauscht nur eine Sorte gegen eine andere.' : v.bank[wi] < wn ? 'Davon hat die Bank nicht genug.' : `Die Bank will für ${wn} ${T.WARE[wi]} genau ${rate * wn} ${T.WARE[gi]}.`);
    return box({ icon: 'tausch', title: s.counter ? 'Dein Gegenvorschlag' : 'Handeln', cls: 'breit handel', back: s.counter ? 'angebot' : null }, [row('give', g, 'Du gibst'), row('want', w, 'Du bekommst'), s.counter ? '' : h`<div class="kurse"><span>${svg('bank')}Bank:</span>${five.map(x => h`<button type="button" class="kurs ${S.rules.rate(x) < 4 ? 'gut1' : ''}" data-a="kurs:${x}" ${r[x] < S.rules.rate(x) ? h`data-why="${`Dafür brauchst du ${S.rules.rate(x)} ${T.WARE[x]}.`}" aria-disabled="true"` : ''}>${ware(x)}<b>${S.rules.rate(x)}:1</b></button>`)}</div>${cheap() ? h`<p class="fein">${cheap()}</p>` : ''}`],
      [!s.counter && btn('bank', bank ? `Bank: ${gn} ${T.WARE[gi]} für ${wn} ${T.WARE[wi]}` : 'Bank tauscht', { why: bw, icon: 'bank', cls: bank ? 'main' : '' }), btn(s.counter ? 'counter' : 'offer', s.counter ? 'Vorschlagen' : group() ? 'Mitspieler fragen' : `${name(foe())} fragen`, { cls: bank ? '' : 'main', why: why || (wn > (s.counter ? v.hands[v.offer?.from ?? foe()] : most) ? group() ? 'So viele Karten hat gerade niemand.' : `${name(foe())} hat nur ${most} Karten.` : '') })]);
  },
  fragen(s) { const n = sum(s.want); return box({ icon: 'tausch', title: 'Wen möchtest du fragen?', sub: 'Wer zuerst annimmt, bekommt den Tausch.', cls: 'mittel', back: 'handel' }, people(others(), 'frage', cardsOf, p => S.v.hands[p] < n ? `${name(p)} hat nur ${S.v.hands[p]} Karten.` : ''), btn('frage', 'Alle fragen', { cls: 'main' })); },
  wen: s => box({ icon: 'fernrohr', title: 'Wen möchtest du ausspionieren?', cls: 'mittel', back: 'karten' }, people(others(), 'spioniere', cardsOf, p => S.v.hands[p] ? '' : `${name(p)} hat keine Karten.`)),
  beute: () => box({ icon: 'tatze', title: 'Wen soll der Bär bestehlen?', sub: 'Du bekommst eine zufällige Karte.', cls: 'mittel', close: false, look: true }, people(S.v.rob || [], 'beute', p => S.v.players[p].shield ? `${cardsOf(p)}, mit Schutzbrief` : cardsOf(p))),
  angebot() { const v = S.v, o = v.offer || { give: [], want: [] }, r = res(), can = o.want.every((n, w) => r[w] >= n); return box({ icon: 'tausch', title: `${name(o.from ?? foe())} möchte tauschen`, cls: 'mittel', close: false, look: true }, h`<div class="angebot"><div><p>Du bekommst</p>${list(o.give)}</div><span class="pfeil">${svg('tausch')}</span><div><p>Du gibst</p>${list(o.want)}</div></div>`, [btn('act:decline', 'Ablehnen'), btn('gegen', 'Anderer Vorschlag'), btn('act:accept', 'Annehmen', { cls: 'main', why: can ? '' : `Dir fehlt etwas davon. Du hast: ${T.goods(r)}.` })]); },
  abgeben(s) { const r = res(), n = S.v.drop[S.v.you], left = n - sum(s.r); return box({ icon: 'tatze', title: 'Der Honigbär ist hungrig', sub: `Du hast mehr als ${S.v.houses.some(q => q?.p === S.v.you && q.k === 4) ? 10 : 7} Karten. Gib ${n} davon ab.`, cls: 'breit', close: false, look: true }, h`<div class="guts">${wares().map(w => gut(w, { a: 'plus:r:' + w, minus: 'minus:r:' + w, sel: s.r[w], note: `du hast ${r[w]}`, why: s.r[w] >= r[w] ? 'Mehr hast du davon nicht.' : !left ? 'Das sind schon genug.' : '' }))}</div>`, btn('abgeben', left ? `Noch ${left} auswählen` : 'Abgeben', { cls: 'main', why: left ? `Wähle noch ${left} aus.` : '' })); },
  karten() {
    const v = S.v, by = new Map(); for (const c of [...v.players[v.you].cards].sort((a, b) => a.turn - b.turn)) by.set(c.k, [...(by.get(c.k) || []), c]);
    return box({ icon: 'karten', title: 'Deine Karten', sub: by.size ? 'Nur du siehst sie. Eine Karte pro Zug darfst du spielen.' : '', cls: by.size ? 'voll' : 'klein' }, by.size ? h`<div class="faecher scroll-x">${[...by].map(([k, cs]) => { const c = cs.find(c => !cardWhy(c)) || cs[0], why = cardWhy(c); return h`<div class="platz">${cs.length > 1 ? h`<span class="cnt">${cs.length}</span>` : ''}${bigCard(k)}${why ? h`<p class="grund">${why}</p>` : btn('spiel:' + c.id, 'Spielen', { cls: 'main' })}</div>`; })}</div>` : h`<div class="leer">${kindPic('card')}<p class="text">Du hast noch keine Karten. Kaufen kannst du sie rechts bei „Karte“ für 1 Wolle, 1 Korn und 1 Erz.</p></div>`);
  },
  waehlen(s) { const two = s.k === 'koerbe', n = sum(s.r), max = Math.min(2, sum(S.v.bank.slice(0, 5))); return box({ icon: T.CARD[s.k].icon, title: T.CARD[s.k].name, sub: two ? 'Such dir 2 Rohstoffe aus.' : 'Welchen Rohstoff möchtest du? Du bekommst alle davon, die die anderen haben.', cls: 'breit', back: 'karten' }, two ? h`<div class="guts">${five.map(w => gut(w, { a: 'plus:r:' + w, minus: 'minus:r:' + w, sel: s.r[w], why: S.v.bank[w] <= s.r[w] ? 'Davon ist in der Bank nichts mehr da.' : n >= max ? 'Zwei sind schon gewählt.' : '' }))}</div>` : pick1(s.w), btn('spielwahl', two ? 'Nehmen' : 'Rufen', { cls: 'main', why: two ? (n < max ? `Wähle noch ${max - n} aus.` : '') : s.w == null ? 'Wähle zuerst einen Rohstoff.' : '' })); },
  spion(s) { const q = S.v.spy ?? foe(), r = S.v.players[q].res; return box({ icon: 'fernrohr', title: `Die Karten von ${name(q)}`, sub: 'Such dir eine davon aus.', cls: 'breit', close: false, look: true }, h`<div class="guts">${wares().map(w => gut(w, { a: 'nimm:' + w, note: `${r[w]} da`, sel: s.w === w ? svg('ja') : '', why: r[w] ? '' : 'Davon ist nichts da.' }))}</div>`, btn('spion', 'Karte nehmen', { cls: 'main', why: s.w == null ? 'Wähle zuerst eine Karte.' : '' })); },
  fische(s) {
    const v = S.v, n = v.players[v.you].fish, base = !mine() ? `Gerade ist ${name(v.active)} dran.` : v.phase !== 'main' ? 'Erst würfeln, dann eintauschen.' : '';
    if (s.wahl) return box({ icon: 'fisch', title: 'Welcher Rohstoff?', sub: 'Du bekommst 1 Karte für 2 Fische.', cls: 'breit', back: 'fische' }, pick1(s.w, bankWhy), btn('fisch:any', 'Eintauschen', { cls: 'main', why: s.w == null ? 'Wähle zuerst einen Rohstoff.' : '' }));
    return box({ icon: 'fisch', title: n === 1 ? 'Du hast 1 Fisch' : `Du hast ${n || 'keine'} ${n ? '' : ''}Fische`, cls: 'mittel' }, h`<div class="liste">${T.FISH.map(f => { const why = base || (n < f.price ? `Dafür brauchst du ${f.price} Fische.` : f.use === 'bear' && v.tiles[v.bear].land === 'heide' ? 'Der Bär ist schon in der Heide.' : f.use === 'card' && !v.left ? 'Der Kartenstapel ist leer.' : ''); return h`<button type="button" class="zeile ${why ? 'off' : ''}" data-a="${f.use === 'any' ? 'fischwahl' : 'fisch:' + f.use}"${why ? h` data-why="${why}" aria-disabled="true"` : ''}>${svg(f.icon)}<span><b>${f.name}</b><small>${f.text}</small></span><em>${f.price}${svg('fisch')}</em></button>`; })}</div><p class="fein">Fische gibt es an den Fischgründen vor der Küste. Du kannst höchstens 9 haben.</p>`);
  },
  auftrag() { const v = S.v, p = v.players[v.you], m = T.MISSION[p.mission], [n, need] = v.goal; return box({ icon: 'brief', title: 'Dein Geheimauftrag', cls: 'klein' }, h`<div class="auftrag">${svg(m.icon)}<h3>${m.name}</h3><p class="text">${m.text(need)}</p><div class="fortschritt">${Array.from({ length: Math.min(need, 20) }, (_, i) => h`<i class="${i < n || p.done ? 'an' : ''}"></i>`)}</div><p class="fein">${p.done ? 'Geschafft! Die 2 Punkte zählen schon. ' : `${Math.min(n, need)} von ${need}. Belohnung: 2 Punkte. `}Nur du weißt davon.</p></div>`); },
  wunsch(s) { return box({ icon: 'stern', title: 'Eine Sternschnuppe!', sub: group() ? 'Wünsch dir einen Rohstoff. Die anderen wünschen sich auch etwas, und keiner sieht die Wünsche der anderen. Wer dasselbe wünscht wie jemand anders, bekommt 2 davon.' : `Wünsch dir einen Rohstoff. ${name(foe())} wünscht sich auch etwas, und keiner sieht den Wunsch vom anderen. Wünscht ihr euch dasselbe, bekommt jeder 2 davon.`, cls: 'breit nacht', shade: 'nacht', close: false }, pick1(s.w), btn('wunsch', 'Wünschen', { cls: 'main', why: s.w == null ? 'Wähle zuerst einen Rohstoff.' : '' })); },
  flasche(s) { return box({ icon: 'flasche', title: 'Eine leere Flasche!', sub: `Schreib ${name(foe())} etwas Nettes und leg ein Geschenk dazu. Es kostet dich nichts und kommt drei Runden später an.`, cls: 'breit oben' }, h`<div class="brief-neu"><label><textarea data-v="text" maxlength="200" rows="4" placeholder="Liebe Grüße vom anderen Strand …" aria-label="Nachricht"></textarea><span class="zahl"></span></label><div><p class="feld">Geschenk</p>${pick1(s.w)}</div></div>`, [btn('schliessen', 'Später'), btn('flasche', 'Ins Meer werfen', { cls: 'main' })]); },
  post() { const l = S.v.seen?.letter; return box({ title: 'Flaschenpost', cls: 'klein papier' }, l ? h`<div class="blatt"><p class="gruss">${l.text}</p><p class="von">${name(l.from ?? foe())}</p></div>${l.n ? h`<div class="beilage"><i>${ware(l.ware)}</i><span>Dabei war ein Geschenk: <b>${l.n} ${T.WARE[l.ware]}</b></span></div>` : ''}` : '', btn('schliessen', 'Schön!', { cls: 'main' })); },
  ende() { const v = S.v, won = v.winner === v.you; return box({ icon: won ? 'krone' : 'pokal', title: won ? 'Du hast gewonnen!' : `${name(v.winner)} hat gewonnen!`, sub: won ? 'Die ganze Insel feiert mit dir.' : 'Gut gespielt! Beim nächsten Mal klappt es bestimmt.', cls: wide() + ' ende', close: false }, table(v), [btn('zum:start', 'Zum Anfang'), btn('ansehen', 'Insel ansehen'), S.role === 'host' ? btn('nochmal', 'Neue Partie', { cls: 'main' }) : btn('x', 'Neue Partie', { cls: 'main', why: `${name(0)} kann auf dem eigenen Tablet eine neue Partie starten.` })]); },
  anleitung(s) {
    const g = T.guide(k => api.info.left(k)), i = Math.min(Math.max(0, g.findIndex(p => p.id === (s.p || 'ziel'))), g.length - 1), p = g[i];
    const kinds = p.kinds?.map(k => h`<div class="lehr">${kindPic(k, 0)}<span><b>${T.BUILD[k].name}</b><small>${T.BUILD[k].text}</small>${costRow(api.info.cost(k))}</span></div>`);
    return box({ icon: 'buch', title: 'Anleitung', cls: 'voll anleitung', back: s.von || (S.v && !S.scr ? 'menu' : null) }, h`<nav class="scroll seiten">${g.map((q, j) => h`<button type="button" class="${j === i ? 'an' : ''} ${q.ext ? 'ext' : ''}" data-a="seite:${q.id}">${svg(q.icon)}${q.name}</button>`)}</nav><div class="inhalt scroll" data-top="1"><h3>${p.name}${p.ext ? h`<em>Erweiterung</em>` : ''}</h3>${p.pics ? h`<div class="bilder">${p.pics.map(k => pic(k, { gold: 'gold', fisch: 'fisch', bear: 'tatze', snail: 'schnecke' }[k] || (k.startsWith('road') ? 'weg' : 'haus')))}</div>` : ''}${p.text.map(t => h`<p>${md(t)}</p>`)}${p.goods ? h`<div class="waren">${five.map(w => h`<div>${goodCard(w)}<small>${T.GOODS_INFO[w]}</small></div>`)}</div>` : ''}${kinds ? h`<div class="lehren">${kinds}</div>` : ''}${p.cards ? h`<div class="lehren">${p.cards.map(k => h`<div class="lehr">${pic('c_' + k, T.CARD[k].icon)}<span><b>${T.CARD[k].name}</b><small>${T.CARD[k].text}</small></span></div>`)}</div>` : ''}${p.events ? h`<div class="lehren">${Object.entries(T.EVENT).map(([k, e]) => h`<div class="lehr kurz">${svg(e.icon)}<span><b>${e.name}</b><small>${{ ernte: 'Alle Felder mit einem bestimmten Rohstoff bringen 1 Karte mehr.', geschenk: 'Alle bekommen 1 Karte.' }[k] || e.text(0)}</small></span></div>`)}</div>` : ''}<div class="blaettern">${i ? btn('seite:' + g[i - 1].id, 'Zurück') : h`<span></span>`}${i < g.length - 1 ? btn('seite:' + g[i + 1].id, 'Weiter', { cls: 'main' }) : ''}</div></div>`);
  },
};

// ---------- screens ----------
export const logo = () => new Raw(`<svg class="logo" viewBox="0 0 560 178" role="img" aria-label="Wabenland"><g stroke="#c77b12" stroke-width="5" stroke-linejoin="round"><path d="m66 8 34 19.600v39.200L66 86.400 32 66.800V27.600z" fill="#ffc83a"/><path d="m134 8 34 19.600v39.200l-34 19.600-34-19.600V27.600z" fill="#ffdc75"/><path d="m100 66.800 34 19.600v39.200l-34 19.600-34-19.600V86.400z" fill="#ffb21f"/></g><g transform="translate(470 26) rotate(-12)"><path d="M-150 34c30 30 58-30 34-34s-14 44 44 30 48-20 62-18" fill="none" stroke="#fff8e6" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/><g stroke="#4c2c17" stroke-width="3.500" stroke-linejoin="round"><ellipse cx="8" cy="-13" rx="10" ry="15" fill="#e9fbff" transform="rotate(-24 8 -13)"/><ellipse cx="25" cy="-13" rx="10" ry="15" fill="#e9fbff" transform="rotate(18 25 -13)"/><ellipse cx="16" cy="12" rx="25" ry="17" fill="#ffc21f"/><path d="M8-3.500v31M19-4.500v33" stroke-width="7"/><circle cx="34" cy="8" r="2.500" fill="#4c2c17" stroke="none"/></g></g><g font-family="'Baloo 2'" font-weight="800" font-size="118" text-anchor="middle" stroke-linejoin="round"><text x="280" y="149" dy="0 -3 2 -2 3 -4 3 -2 3" rotate="-3 2 -2 2 -1 3 -2 2 -2" stroke="#6b3a12" stroke-width="26" fill="#6b3a12">Wabenland</text><text x="280" y="143" dy="0 -3 2 -2 3 -4 3 -2 3" rotate="-3 2 -2 2 -1 3 -2 2 -2" stroke="#f2a21e" stroke-width="13" fill="#f2a21e">Wabenland</text><text x="280" y="141" dy="0 -3 2 -2 3 -4 3 -2 3" rotate="-3 2 -2 2 -1 3 -2 2 -2" fill="#fffaf0">Wabenland</text></g></svg>`);
const field = (v, label, o) => h`<label class="eingabe"><span class="feld">${label}</span><input data-v="${v}" type="text" maxlength="${o.max}" autocomplete="off" autocorrect="off" autocapitalize="${o.cap || 'words'}" spellcheck="false" enterkeyhint="done" class="${o.cls || ''}" placeholder="${o.hint}"></label>`;
const SCR = {
  start: () => h`<div class="start">${logo()}<p class="motto">Das Inselspiel für 1 bis 6 Personen</p><div class="liste">${S.saves.length ? btn('weiter:' + S.saves[0].g, 'Weiterspielen', { cls: 'main gross', icon: 'fahne' }) : ''}${btn('neu', 'Neues Spiel', { cls: S.saves.length ? '' : 'main gross', icon: 'haus' })}${btn('screen:join', 'Mitspielen', { icon: 'tablet' })}${S.saves.length ? btn('screen:spiele', `Gespeicherte Spiele (${S.saves.length})`, { icon: 'uhr' }) : ''}<div class="zwei">${btn('open:anleitung', 'Anleitung', { icon: 'buch' })}${btn('open:einst', 'Einstellungen', { icon: 'zahnrad' })}</div></div></div>`,
  spiele: () => h`<section class="blatt-s mittel panel">${kopf('Gespeicherte Spiele', 'Tippt auf allen Tablets auf dasselbe Spiel, dann geht es weiter.')}<div class="liste scroll spiele">${S.saves.length ? S.saves.map(q => h`<div class="spiel"><button type="button" class="zeile" data-a="weiter:${q.g}"><span><b>${T.und(q.names)}</b><small>Ziel ${q.target} · ${q.round ? 'Runde ' + q.round : 'Aufstellen'} · Punkte ${q.points.join(' : ')}</small><small>${when(q.at)}</small></span></button><button type="button" class="rund" data-a="loeschen:${q.g}" aria-label="Löschen">${svg('zu')}</button></div>`) : h`<p class="text">Hier ist noch nichts gespeichert.</p>`}</div><p class="fein">Das iPad löscht Gespeichertes, wenn man eine Webseite eine Woche nicht benutzt. Legt Wabenland auf den Home-Bildschirm und startet es von dort, dann bleibt alles da.</p></section>`,
  neu: () => { const s = S.set, t = api.target(), go = api.ready(); return h`<section class="blatt-s breit panel">${kopf('Neues Spiel', s.count === 1 ? 'Du spielst allein gegen Bots, ein Tablet reicht.' : 'Du richtest das Spiel ein, die anderen Tablets kommen gleich dazu.')}<div class="teile"><div>${field('name', 'Dein Name', { max: 16, hint: 'Wie heißt du?' })}<p class="feld">Wie viele Menschen?</p>${zahlen('anzahl', 'Wie viele Menschen?', [1, 2, 3, 4, 5, 6], s.count)}<p class="feld">Wie viele Bots dazu?</p>${zahlen('bots', 'Wie viele Bots dazu?', [0, 1, 2, 3, 4, 5], s.bots, n => s.count + n > 6 ? 'Zusammen können höchstens 6 mitspielen.' : s.count + n < 2 ? 'Allein brauchst du mindestens einen Bot.' : '')}<p class="feld">Punkte zum Gewinnen</p><div class="stufe">${btn('ziel:-1', svg('minus'), { why: t <= 8 && 'Weniger als 8 geht nicht.' })}<b>${t}</b>${btn('ziel:1', svg('plus'), { why: t >= 50 && 'Mehr als 50 geht nicht.' })}</div><p class="fein">Die Insel hat ${api.fields(s.count + s.bots, t)} Felder. ${t <= 10 ? 'Das dauert etwa eine Stunde.' : t <= 15 ? 'Das dauert etwa anderthalb Stunden.' : t <= 20 ? 'Das dauert etwa zwei bis drei Stunden.' : 'Das dauert mehrere Stunden. Speichern geht jederzeit.'}</p><div class="unten">${btn(go ? 'los' : 'lobby', go ? 'Spiel starten' : 'Weiter', { cls: 'main gross' })}</div></div><div><p class="feld">Erweiterungen<button type="button" class="link" data-a="ext:alle">${Object.keys(T.EXT).every(k => s.ext[k]) ? 'alle aus' : 'alle an'}</button></p><div class="schalterfeld scroll">${Object.entries(T.EXT).map(([k, e]) => toggle('ext:' + k, s.ext[k], e.icon, e.name, e.text))}</div></div></div></section>`; },
  lobby: () => { const l = S.lobby, host = S.role === 'host', list = (host ? api.names() : l.names) || [], open = list.filter(n => !n).length; return h`<section class="blatt-s panel">${kopf(host ? 'Euer Code' : 'Gleich geht es los')}${host ? h`<p class="text">Auf ${S.set.count > 2 ? 'den anderen Tablets' : 'dem anderen Tablet'} „Mitspielen“ antippen und diesen Code eingeben:</p>${hexes(S.code)}` : ''}<div class="leute">${list.map((n, p) => h`<div class="${n ? '' : 'leer'}" style="--c:var(--p${p})"><span class="hex">${svg(p >= list.length - (host ? S.set.bots : l.bots || 0) ? 'bot' : 'haus')}</span><b>${n || 'Wartet …'}</b></div>`)}</div>${l.trouble ? h`<p class="warn">${svg('funk')}${l.trouble}</p>` : ''}${host ? h`<div class="unten">${btn('los', 'Spiel starten', { cls: 'main gross', why: api.ready() ? '' : open > 1 ? `Es fehlen noch ${open} Tablets.` : 'Ein Tablet ist noch nicht da.' })}</div>` : h`<p class="text">${list[0] ? open ? 'Verbunden. Es fehlt noch jemand.' : `Verbunden. ${list[0]} startet gleich das Spiel.` : 'Verbindung wird aufgebaut …'}</p>`}</section>`; },
  join: () => h`<section class="blatt-s panel">${kopf('Mitspielen')}${field('name', 'Dein Name', { max: 16, hint: 'Wie heißt du?' })}${field('code', 'Code vom anderen Tablet', { max: 5, hint: 'ABCDE', cls: 'gross', cap: 'characters' })}<p class="hinweis ${S.join.bad ? 'warn' : ''}">${S.join.msg || 'Der Code steht auf dem anderen Tablet.'}</p><div class="unten">${btn('join', S.join.busy ? 'Suche …' : 'Mitspielen', { cls: 'main gross ' + (S.join.busy ? 'warte' : '') })}</div></section>`,
  laden: () => h`<div class="laden">${logo()}<p class="motto">${S.loadText || 'Die Insel wird gebaut …'}</p></div>`,
};
const when = t => { const d = new Date(t), days = Math.round((new Date().setHours(0, 0, 0, 0) - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return `${days === 0 ? 'Heute' : days === 1 ? 'Gestern' : d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' })}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr`; };
const zahlen = (a, label, list, now, why = () => '') => h`<div class="wahl" role="radiogroup" aria-label="${label}">${list.map(n => { const w = why(n); return h`<button type="button" role="radio" aria-checked="${now === n ? 'true' : 'false'}" data-a="${a}:${n}"${w ? h` class="off" data-why="${w}" aria-disabled="true"` : ''}>${n}</button>`; })}</div>`;
const kopf = (t, sub) => h`<header><button type="button" class="rund links" data-a="screen:start" aria-label="Zurück">${svg('zurueck')}</button><h2>${t}</h2>${sub ? h`<p class="sub">${sub}</p>` : ''}</header>`;
export function screen(n = S.scr) {
  const el = $('#bild'), fresh = n !== S.scr; S.scr = n; el.hidden = !n; $('#hud').hidden = !!n || !S.v; document.body.dataset.scr = n || 'spiel';
  if (!n) { put(el, ''); return; } if (put(el, SCR[n]())) fill(el, { name: S.set.name, code: S.join.code });
  if (fresh) { el.classList.remove('neu'); void el.offsetWidth; el.classList.add('neu'); }
}

// ---------- taps ----------
const act = a => { if (!S.lock && !S.wait) api.act(a); };
const ON = {
  x() {}, blick() { S.moved = false; api.world().frame_island(); hud(); }, schliessen: () => { if (S.d && !FORCED.includes(S.d.n)) { close(); if (S.v?.phase !== 'over') settle(); } }, ansehen() { S.d = null; S.away = S.v.phase !== 'over'; paint(); hud(); },
  zurueck() { S.away = false; settle(); }, screen: n => { if (n === 'start') return api.home(); screen(n); },
  open(n) { if (n === 'anleitung') return open(n, { von: S.d?.n === 'menu' ? 'menu' : null }); if (n === 'handel') { const back = S.d?.n === 'fragen' && S.d.s; return open(n, { give: back ? back.give : Array(6).fill(0), want: back ? back.want : Array(6).fill(0) }); } open(n, { r: Array(6).fill(0) }); },
  info: k => open('info', { k }), seite: p => { S.d.s.p = p; paint(); },
  build(k) { if (S.lock || S.wait) return; if (k === 'card') return act({ t: 'buy' }); if (S.mode?.kind === k && !S.mode.force) return setMode(null); if (S.d) close(); setMode({ kind: k }); },
  cancel: () => setMode(null), confirm: () => confirmMode(), act: t => { if (S.d) { if (S.lock || S.wait) return; S.d = null; paint(); } act({ t }); },
  hand(w) { w = +w; const v = S.v; if (S.mode) return; if (!mine() || v.phase !== 'main') return toast(!mine() ? `Gerade ist ${name(v.active)} dran.` : 'Erst würfeln, dann handeln.'); if (v.offer) return toast('Erst muss der laufende Vorschlag beantwortet werden.'); const give = Array(6).fill(0); if (res()[w]) give[w] = w < 5 ? Math.min(res()[w], S.rules.rate(w)) : 1; open('handel', { give, want: Array(6).fill(0) }); },
  plus(k, w) { S.d.s[k][+w]++; paint(); }, minus(k, w) { const a = S.d.s[k]; a[+w] = Math.max(0, a[+w] - 1); paint(); }, nimm(w) { S.d.s.w = +w; paint(); },
  kurs(w) { const s = S.d.s; s.give = Array(6).fill(0); s.give[+w] = S.rules.rate(+w); s.want[+w] = 0; if (sum(s.want) > 1) s.want = Array(6).fill(0); paint(); },
  bank() { const { give, want } = S.d.s, g = give.findIndex(Boolean), w = want.findIndex(Boolean); if (S.lock || S.wait) return; close(); for (let i = 0; i < want[w]; i++) api.act({ t: 'bank', give: g, get: w }); },
  offer() { const { give, want } = S.d.s; if (S.lock || S.wait) return; if (group()) return open('fragen', { give, want }); close(); api.act({ t: 'offer', give, want }); }, frage(p) { const { give, want } = S.d.s; if (S.lock || S.wait) return; close(); api.act({ t: 'offer', give, want, ...(p != null && { to: +p }) }); },
  spioniere(p) { const { id } = S.d.s; if (S.lock || S.wait) return; close(); if (S.mode) setMode(null); api.act({ t: 'play', id, who: +p }); }, beute(p) { if (S.lock || S.wait) return; close(); api.act({ t: 'rob', who: +p }); }, wessen(p) { open('tablet', { p: +p }); },
  counter() { const { give, want } = S.d.s; if (S.lock || S.wait) return; close(); api.act({ t: 'counter', give, want }); },
  gegen() { const o = S.v.offer, r = res(); open('handel', { counter: true, give: o.want.map((n, w) => Math.min(n, r[w])), want: [...o.give] }); },
  abgeben() { const r = S.d.s.r; if (S.lock || S.wait) return; close(); api.act({ t: 'drop', res: r }); }, spion() { const w = S.d.s.w; if (S.lock || S.wait) return; close(); api.act({ t: 'spy', ware: w }); }, wunsch() { const w = S.d.s.w; if (S.lock || S.wait) return; close(); api.act({ t: 'wish', ware: w }); },
  spiel(id) { id = +id; const c = S.v.players[S.v.you].cards.find(c => c.id === id); if (!c || S.lock || S.wait) return; if (c.k === 'ernte' || c.k === 'wetter') { close(); return setMode({ how: 'play', k: c.k, id }); } if (c.k === 'koerbe' || c.k === 'ruf') return open('waehlen', { k: c.k, id, r: Array(6).fill(0) }); if (c.k === 'spion' && group()) return open('wen', { id }); close(); if (S.mode) setMode(null); api.act({ t: 'play', id }); },
  spielwahl() { const { k, id, r, w } = S.d.s; if (S.lock || S.wait) return; close(); api.act(k === 'ruf' ? { t: 'play', id, ware: w } : { t: 'play', id, res: r }); },
  fischwahl() { S.d.s.wahl = true; paint(); }, fisch(use) { const w = S.d.s.w; if (S.lock || S.wait) return; close(); api.act(use === 'any' ? { t: 'fish', use, ware: w } : { t: 'fish', use }); },
  flasche() { const s = S.d.s; if (!s.text?.trim()) return toast('Schreib zuerst eine kleine Nachricht.'); if (s.w == null) return toast('Wähle noch ein Geschenk aus.'); if (S.lock || S.wait) return; close(); api.act({ t: 'bottle', text: [...s.text.trim()].slice(0, 200).join(''), ware: s.w }); },
  set(k) { S.set[k] = !S.set[k]; api.saveSet(); paint(); }, quality(k) { S.set.quality = k; api.saveSet(); paint(); },
  ext(k) { const e = S.set.ext; if (k === 'alle') { const on = !Object.keys(T.EXT).every(x => e[x]); for (const x in T.EXT) e[x] = on; } else e[k] = !e[k]; api.saveSet(); screen(); }, ziel(n) { const t = api.target(); S.set.target = Math.max(8, Math.min(50, t + n * (t > 20 || (t === 20 && n > 0) ? 5 : 1))); api.saveSet(); screen(); }, anzahl(n) { const s = S.set; s.count = +n; s.bots = Math.min(s.bots, 6 - s.count); if (s.count + s.bots < 2) s.bots = 3; api.saveSet(); screen(); }, bots(n) { S.set.bots = +n; api.saveSet(); screen(); },
  neu() { api.fresh(); screen('neu'); }, lobby: () => named(api.host), los: () => named(api.begin), weiter: g => api.resume(g), loeschen: g => open('loeschen', { g }), weg(g) { close(); api.forget(g); }, join: () => named(api.join),
  platz(p) { api.freeSeat(+p); paint(); }, verlassen() { S.d = null; paint(); api.home(); }, zum() { S.d = null; paint(); api.home(); }, nochmal() { S.d = null; paint(); screen('neu'); },
};
function named(go) { S.set.name = (S.set.name || '').trim().slice(0, 16); if (!S.set.name) { toast('Bitte gib zuerst deinen Namen ein.'); $('#bild input[data-v=name]')?.focus(); return; } api.saveSet(); go(); }
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return; if (b.dataset.why) { api.play('no'); toast(b.dataset.why); if (!still()) b.animate([{ translate: '0' }, { translate: '-.25em' }, { translate: '.25em' }, { translate: '0' }], 180); return; }
  const [n, ...r] = b.dataset.a.split(':'); if (n !== 'x' && b.classList[0] !== 'shade') api.play('tap'); ON[n]?.(...r);
});
document.addEventListener('input', e => {
  const i = e.target, k = i.dataset.v; if (!k) return; count(i);
  if (S.d) S.d.s[k] = i.value; else if (k === 'name') S.set.name = i.value; else if (k === 'code') { const c = i.value.toUpperCase().replace(/[^A-Z]/g, ''); if (c !== i.value) i.value = c; S.join.code = c; }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); });
// the on-screen keyboard covers the lower half, so panels move up while somebody types
let typeT; document.addEventListener('focusin', e => { if (e.target.dataset?.v) { clearTimeout(typeT); document.body.classList.add('tippt'); } });
// they wait a moment before moving back, otherwise the tap that ended the typing would miss its button
document.addEventListener('focusout', () => { clearTimeout(typeT); typeT = setTimeout(() => { document.body.classList.remove('tippt'); scrollTo(0, 0); }, 450); });

// ---------- small effects ----------
let toastT; export function toast(text) { const t = $('#toast'); t.textContent = text; t.hidden = false; t.classList.remove('neu'); void t.offsetWidth; t.classList.add('neu'); clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 1800 + text.length * 32); }
const newsQ = []; let newsOn = false;
/** Announcement under the banner; never blocks anything. */
export function news(o) { newsQ.push(o); if (!newsOn) nextNews(); }
export function quiet() { newsQ.length = 0; }
function nextNews() {
  const o = newsQ.shift(); newsOn = !!o; const el = $('#news'); if (!o) { el.hidden = true; return; } el.hidden = false; put(el, ''); put(el, h`<div class="nachricht panel ${o.cls || ''}">${o.card ? pic('c_' + o.card, T.CARD[o.card].icon) : h`<span class="hex2">${svg(o.icon)}</span>`}<div><b>${o.title}</b>${o.text ? h`<p>${o.text}</p>` : ''}</div></div>`);
  setTimeout(() => { el.firstChild?.classList.add('weg'); setTimeout(nextNews, still() ? 0 : 200); }, newsQ.length > 1 ? 900 : o.ms || 2200);
}
const mid = el => { const r = el?.getBoundingClientRect(); return r && r.width ? [r.left + r.width / 2, r.top + r.height / 2] : null; };
export const place = (p, w) => p === S.v.you ? mid(w === 6 ? $('[data-chip=fisch]') : $(`#hand [data-w="${w}"] .ic`)) : mid($(`#foe [data-p="${p}"] .hex`));
/** One good flies from a to b; the promise resolves when it lands. */
export function fly(w, a, b, n = 1, delay = 0, icon) {
  if (!a || !b || still()) return Promise.resolve(); const el = document.createElement('div'); el.className = 'flug'; put(el, h`<span>${icon ? svg(icon) : ware(w)}</span>${n > 1 ? h`<b>${n}</b>` : ''}`); $('#fx').append(el);
  const up = Math.min(a[1], b[1]) - 30, m = [(a[0] * .7 + b[0] * .3), (a[1] + up) / 2], t = (p, s) => `translate(${p[0]}px,${p[1]}px) scale(${s})`;
  const an = el.animate([{ transform: t(a, .2), opacity: 0 }, { transform: t([a[0], a[1] - 26], 1.15), opacity: 1, offset: .28, easing: 'cubic-bezier(.5,0,.8,.5)' }, { transform: t(m, 1.05), opacity: 1, offset: .55 }, { transform: t(b, .62), opacity: 1 }], { duration: 760, delay, easing: 'ease-out', fill: 'both' });
  return an.finished.catch(() => {}).then(() => el.remove());
}
const FACE = { 1: [0, 0], 2: [0, -90], 3: [90, 0], 4: [-90, 0], 5: [0, 90], 6: [0, 180] };
/** Two dice tumble over the island, about 1.1 s. */
export function dice(d) {
  const el = $('#wurf'); if (still()) return Promise.resolve(); const faces = h`${[1, 2, 3, 4, 5, 6].map(n => h`<div class="f f${n}">${die(n)}</div>`)}`; el.hidden = false; put(el, ''); put(el, h`${[0, 1].map(() => h`<div class="bahn"><div class="schatten"></div><div class="huepf"><div class="kipp"><div class="cube">${faces}</div></div></div></div>`)}<b class="erg">${d[0] + d[1]}</b>`);
  const [bx, by] = [el.querySelectorAll('.bahn'), el.querySelectorAll('.huepf')];
  el.querySelectorAll('.cube').forEach((c, i) => {
    const [x, y] = FACE[d[i]] || [0, 0], dir = i ? -1 : 1; c.animate([{ transform: `rotateX(${x + 760}deg) rotateY(${y - dir * 620}deg)` }, { transform: `rotateX(${x + 200}deg) rotateY(${y - dir * 150}deg)`, offset: .55 }, { transform: `rotateX(${x}deg) rotateY(${y}deg)` }], { duration: 1020, easing: 'cubic-bezier(.2,.6,.3,1)', fill: 'both' });
    bx[i].animate([{ transform: `translateX(${-dir * 17 - 6}em)` }, { transform: `translateX(${-dir * 2.4}em)` }], { duration: 1020, easing: 'cubic-bezier(.15,.7,.3,1)', fill: 'both' });
    by[i].animate([{ transform: 'translateY(-11em)' }, { transform: 'translateY(0)', offset: .34, easing: 'ease-out' }, { transform: 'translateY(-4.200em)', offset: .52, easing: 'ease-in' }, { transform: 'translateY(0)', offset: .7, easing: 'ease-out' }, { transform: 'translateY(-1.200em)', offset: .82, easing: 'ease-in' }, { transform: 'translateY(0)' }], { duration: 1020, easing: 'ease-in', fill: 'both' });
  });
  el.querySelector('.erg').animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, delay: 940, fill: 'both' });
  setTimeout(() => { const a = el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }); a.finished.then(() => { el.hidden = true; put(el, ''); a.cancel(); }).catch(() => {}); }, 1480);
  return new Promise(r => setTimeout(r, 1250));
}
export function confetti() {
  if (still()) return; const c = ['#d02c63', '#2e55c9', '#f2a21e', '#ffdc75', '#7cc75a', '#fff8e6'], fx = $('#fx'), W = innerWidth, H = innerHeight;
  for (let i = 0; i < 90; i++) { const e = document.createElement('i'), x = Math.random() * W, s = 8 + Math.random() * 12; e.className = 'konfetti'; e.style.cssText = `width:${s}px;height:${s * 1.12}px;background:${c[i % 6]}`; fx.append(e); e.animate([{ transform: `translate(${x}px,-30px) rotate(0)` }, { transform: `translate(${x + (Math.random() - .5) * 260}px,${H + 30}px) rotate(${(Math.random() - .5) * 1400}deg)` }], { duration: 2600 + Math.random() * 2600, delay: Math.random() * 1600, easing: 'cubic-bezier(.3,.2,.7,1)', fill: 'backwards' }).finished.then(() => e.remove()).catch(() => e.remove()); }
}
/** Real panel edges, so the island is fitted into the free space between them. */
export function margins() {
  const r = s => $(s).getBoundingClientRect(), W = innerWidth, H = innerHeight;
  if (S.scr === 'start' || S.scr === 'laden') return [($('.start')?.getBoundingClientRect().right || W * .42) + W * .06, H * .06, W * .1, H * .04]; if (S.scr || !S.v) return [W * .1, H * .1, W * .1, H * .1];
  return [r('#chips').right + 6, r(group() ? '#top' : '#foe').bottom + 2, W - r('#build').left + 6, H - r('#hand').top + H * .02];
}
