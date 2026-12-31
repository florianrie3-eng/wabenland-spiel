// Glue: rules core, 3D island, link between the tablets, sound, saving and the queue of animations.
import * as K from './kern/wabenland.js';
import { makeAtlas } from './atlas.js';
import { Host, Guest, newCode } from './net.js';
import { sound } from './sound.js';
import * as T from './texts.js';
import { $, S, api, svg, hud, settle, setMode, choose, pin, screen, open, close, paint, toast, news, quiet, fly, place, dice, confetti, margins, addPicture, status, still } from './ui.js';

// ---------- storage ----------
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode or full: play on without saving */ } };
const SAVE = 'wabenland.spiel', SET = 'wabenland.wahl', random = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
const all = Object.fromEntries(Object.keys(T.EXT).map(k => [k, true])), old = load(SET) || {};
Object.assign(S.set, { name: '', target: null, sfx: true, music: true, quality: 'auto', level: 1 }, old, { ext: { ...all, ...old.ext } }); S.set.name = String(S.set.name || '').slice(0, 16);
api.suggest = () => Object.keys(T.EXT).some(k => k !== 'extras' && S.set.ext[k]) ? 13 : 10;
api.target = () => S.set.target || api.suggest();
api.saveSet = () => { store(SET, S.set); sound.set({ sfx: S.set.sfx, music: S.set.music }); if (world && wanted() !== level) makeWorld(wanted()); };
api.play = n => sound.play(n);
let save = load(SAVE); // the running game: {role, code, token, g, n, game | view, ids, log, at, left}
const keep = () => { if (!save) return; save.at = Date.now(); save.log = S.log.slice(-120); store(SAVE, save); };

// ---------- 3D island ----------
let world, canvas, atlas, level = 1, retry = 0, shownRaw, box = '';
const wanted = () => S.set.quality === 'auto' ? S.set.level : +S.set.quality;
api.world = () => world;
/** Rebuilds a lost island, but never while the app is in the background. */
const again = c => setTimeout(() => { if (c === canvas) document.hidden ? again(c) : makeWorld(level); }, 400);
function makeWorld(l = level) {
  level = l; const last = canvas; try { world?.free(); } catch { /* already gone */ } world = null;
  const c = canvas = document.createElement('canvas'); last ? last.replaceWith(c) : $('#welt').append(c); if (last) { last.gone = true; last.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); }
  c.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!c.gone && retry++ < 6) again(c); }); touch(c);
  try { world = new K.World(c, atlas ||= makeAtlas(), l); } catch (e) { console.error(e); if (S.v && retry++ < 6) return void setTimeout(() => c === canvas && makeWorld(level), 1000); S.loadText = 'Dieses Gerät kann die 3D-Insel gerade nicht zeichnen. Bitte die Seite neu laden.'; screen('laden'); return; }
  box = ''; resize(); if (shownRaw) world.show(shownRaw, false); world.spin(!!S.scr); if (S.v) { world.night(S.v.phase === 'wish'); if (S.mode) { const at = S.mode.at; setMode({ ...S.mode }); if (at != null) choose(at); } } frames.length = fullN = 0;
}
function show(raw, animate) { shownRaw = raw; world?.show(raw, animate); }
function resize() {
  const w = innerWidth, H = innerHeight; document.documentElement.style.setProperty('--u', Math.min(w / 1080, H / 740));
  world?.resize(w, H, Math.min(devicePixelRatio || 1, [2, 1.6, 1.3, 1][level])); fit();
}
/** Tells the camera which part of the picture is free, only when that really changed (it resets the view). */
function fit() { if (!world) return; const m = margins().map(Math.round), k = [innerWidth, innerHeight, ...m.map(x => x >> 2)].join(); if (k === box) return; box = k; world.margins(...m); }
addEventListener('resize', () => { resize(); setTimeout(resize, 350); });
function touch(c) {
  const at = f => e => { if (!world) return; const r = c.getBoundingClientRect(); return f(e.pointerId, e.clientX - r.left, e.clientY - r.top); };
  c.addEventListener('pointerdown', e => { try { c.setPointerCapture(e.pointerId); } catch { /* synthetic */ } at((i, x, y) => world.down(i, x, y))(e); }); c.addEventListener('pointermove', at((i, x, y) => world.move(i, x, y)));
  c.addEventListener('pointerup', e => tapped(at((i, x, y) => world.up(i, x, y))(e))); c.addEventListener('pointercancel', e => world?.cancel(e.pointerId)); c.addEventListener('wheel', e => world?.wheel(e.deltaY), { passive: true });
}
function tapped(r) {
  if (r == null || S.scr) return; if (r === '') { if (!S.moved) { S.moved = true; hud(); } return; }
  if (r.startsWith('mark:')) choose(+r.slice(5)); else if (r === 'lamb') { if (!S.wait && !S.lock) api.act({ t: 'lamb' }); } else if (S.mode) toast(status()[1] + '.');
}
const frames = []; let lastT = 0, calm = 0, fullN = 0;
function frame(t) {
  requestAnimationFrame(frame); if (!world) return; if (level === 3 && t - lastT < 30) return; // 30 pictures per second are enough for weak tablets
  const full = world.frame(t / 1000); if (retry && ++calm > 900) retry = calm = 0; if (S.mode?.how) pin(); const d = t - lastT; lastT = t; if (d > 0 && d < 1000) measure(d, full);
}
let bad = 0, good = 0, raised = false;
/** Auto quality: two slow stretches in a row step down, ten calm ones step up once. */
function measure(d, full) { // resting pictures are drawn at half rate, so only moving ones may prove that there is power to spare
  if (S.set.quality !== 'auto' || document.hidden) return; fullN += full; frames.push(d); if (frames.length < 90) return; const moving = fullN > 80; fullN = 0; const a = frames.splice(0).sort((x, y) => x - y), slow = a[67];
  if (level < 3 && slow > 27) { good = 0; if (++bad >= 2) { bad = 0; raised = true; S.set.level = level + 1; store(SET, S.set); makeWorld(level + 1); } }
  else { bad = 0; if (level > 0 && level < 3 && !raised && moving && slow < 17.5 && ++good >= 10) { good = 0; raised = true; S.set.level = level - 1; store(SET, S.set); makeWorld(level - 1); } }
}
// small pictures of goods, cards and buildings, one per frame so that nothing stutters
async function pictures() {
  const c = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, 2) > 1 ? 1 : .8, jobs = [];
  for (const n of ['holz', 'lehm', 'wolle', 'korn', 'erz', 'gold', ...Object.keys(T.CARD).map(x => 'c_' + x)]) jobs.push([n, 288, 304]);
  const me = S.v?.you || 0; for (const p of [me, 1 - me]) for (const n of ['road', 'hut', 'town', 'castle', 'post', 'tower', 'shop', 'pave', 'bridge']) jobs.push([n + p, 230, 175]); for (const n of ['bear', 'snail', 'fisch']) jobs.push([n, 230, 200]);
  jobs.splice(6, 0, ...jobs.splice(16, 3)); let photo;
  try { photo = new K.Photo(c, atlas); for (const [n, w, h] of jobs) { photo.shot(n, Math.round(w * k), Math.round(h * k)); addPicture(n, c.toDataURL('image/webp', .9)); await new Promise(r => setTimeout(r, 30)); } } catch (e) { console.warn('pictures', e); }
  try { photo?.free(); c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* nothing left to free */ }
}
/** A little settled island for the start screen. */
function demo() {
  const ext = { goods: true, trader: true }, g = new K.Game(JSON.stringify({ names: ['', ''], ext, target: 10, seed: crypto.getRandomValues(new Uint32Array(1))[0] }));
  for (let i = 0; i < 8; i++) { const v = JSON.parse(g.view(0)), raw = g.view(v.active), r = new K.Rules(raw), kind = v.phase === 'hut0' ? 'hut' : 'road', s = r.spots(kind); g.act(v.active, JSON.stringify({ t: 'build', kind, at: s[Math.random() * s.length | 0] })); r.free(); }
  const raw = g.view(0); g.free(); return raw;
}

// ---------- queue: play what happened, then show the result ----------
const queue = []; let running = false, wake = () => {};
/** A pause that gets short as soon as the next update waits. */
const sleep = ms => new Promise(r => { const t = setTimeout(r, still() ? Math.min(ms, 300) : queue.length ? ms * .3 : ms); wake = () => { clearTimeout(t); setTimeout(r, 100); }; });
function push(raw, events) { queue.push({ raw, view: JSON.parse(raw), events }); if (running) wake(); else run(); }
async function run() {
  running = true;
  while (queue.length) { const u = queue.shift(); try { await play(u); } catch (e) { console.error(e); try { commit(u, u.events.length); } catch (e) { console.error(e); } } }
  running = false;
}
/** Makes an update visible. Things that are still to be animated keep their old look on the island. */
function commit(u, i) {
  const v = u.view, rest = u.events.slice(i + 1), hid = new Set(rest.filter(e => e.t === 'uncover').map(e => e.tile)), bear = rest.find(e => e.t === 'bear'), snail = rest.find(e => e.t === 'trader');
  const first = !S.v; S.v = v; S.rules?.free(); S.rules = new K.Rules(u.raw); S.lock = false;
  show(hid.size || bear || snail ? JSON.stringify({ ...v, tiles: v.tiles.map((t, j) => hid.has(j) ? { land: 'wolken', num: 0, hid: true } : t), bear: bear ? bear.from : v.bear, trader: snail ? snail.from : v.trader }) : u.raw, !first);
  world?.unghost(); const night = v.phase === 'wish'; if (night !== S.night) { S.night = night; world?.night(night); sound.night(night); }
  if (!S.scr) $('#hud').hidden = false; hud(); settle(); if (first) fit(); u.done = !rest.length;
}
const cap = (list, n) => list.slice(0, n);
async function play(u) {
  const { view: v, events: ev } = u, me = v.you, foe = 1 - me, P = v.players, name = P[foe].name; let i = 0; const go = () => commit(u, i);
  S.lock = !!S.v; if (S.lock) hud(); // short: most updates are shown at once
  for (; i < ev.length; i++) {
    const e = ev[i], mine = e.p === me, line = T.story(e, v); if (e.t === 'turn' && v.turn % 2) S.log.push({ r: 1, x: `Runde ${v.round}` }); if (line) S.log.push({ x: line });
    switch (e.t) {
      case 'roll': sound.play('dice'); await dice(e.d); if (e.d[0] + e.d[1] === 7) { sound.play('bear'); await sleep(420); news({ icon: 'tatze', title: 'Eine 7! Der Honigbär ist los.', ms: 1700 }); go(); } break;
      case 'gain': {
        const items = e.items; if (!items.length) { go(); if (e.n) toast(e.short?.length ? 'Die Bank hat zu wenig davon für euch beide.' : 'Diesmal bekommt niemand etwas.'); break; }
        new Set(items.map(q => q.tile).filter(t => t != null)).forEach(t => world?.pulse(t)); sound.play('gain'); let d = 0;
        const fl = cap(items, 14).map(q => { const a = q.tile != null ? world?.at_tile(q.tile) : q.edge != null ? world?.at_edge(q.edge) : [innerWidth / 2, innerHeight * .3]; return fly(q.ware, a, place(q.p, q.ware), q.n, d++ * 55); });
        await Promise.race([Promise.all(fl), sleep(1500)]); go(); if (e.short?.length) toast(`Zu wenig ${e.short.map(w => T.WARE[w]).join(' und ')} in der Bank für euch beide.`); break;
      }
      case 'build': go(); sound.play({ road: 'road', pave: 'road', bridge: 'road', town: 'town', castle: 'castle' }[e.kind] || 'build'); if (!mine) await sleep(450); break;
      case 'card': go(); sound.play('card'); if (mine && e.k) news({ card: e.k, title: `Neue Karte: ${T.CARD[e.k].name}`, text: T.CARD[e.k].text, ms: 2600 }); else fly(0, [innerWidth / 2, innerHeight * .4], place(foe), 1, 0, 'karten'); break;
      case 'play': sound.play(e.k === 'wetter' ? 'rain' : 'card'); if (!mine) { news({ card: e.k, title: `${name} spielt ${T.CARD[e.k].name}`, text: T.CARD[e.k].foe, ms: 2600 }); await sleep(700); } if (!ev.slice(i + 1).some(q => q.t === 'gain' || q.t === 'call')) go(); break;
      case 'call': sound.play('steal'); if (e.n) { await Promise.all(Array.from({ length: Math.min(e.n, 6) }, (_, j) => fly(e.ware, place(1 - e.p, e.ware), place(e.p, e.ware), 1, j * 70))); } go(); toast(e.n ? T.story(e, v) : `${T.WARE[e.ware]} war leider nicht dabei.`); break;
      case 'bear': sound.play('bear'); world?.unghost(); world?.move_bear(e.tile); await sleep(1000); if (!ev.slice(i + 1).some(q => q.t === 'steal')) go(); break;
      case 'steal': sound.play('steal'); await fly(e.ware, place(1 - e.p, e.ware), place(e.p, e.ware)); go(); toast(mine ? `Du nimmst ${name} 1 ${T.WARE[e.ware]} weg.` : `${name} nimmt dir 1 ${T.WARE[e.ware]} weg.`); break;
      case 'shield': news({ icon: 'brief', title: mine ? 'Dein Schutzbrief wirkt!' : `${name} hat einen Schutzbrief!`, text: 'Der Bär stiehlt nichts und geht nach Hause.' }); break;
      case 'drop': go(); sound.play('steal'); if (!mine) toast(`${name} gibt ${e.n} Karten ab.`); break;
      case 'bank': go(); sound.play('coins'); fly(e.get, mine ? [innerWidth / 2, innerHeight * .45] : [innerWidth / 2, innerHeight * .3], place(e.p, e.get)); break;
      case 'offer': go(); sound.play('offer'); break;
      case 'cancel': go(); if (!mine) toast(`${name} zieht den Vorschlag zurück.`); break;
      case 'decline': go(); sound.play('no'); if (!mine) toast(`${name} möchte nicht tauschen.`); break;
      case 'deal': go(); sound.play('deal'); { const to = 1 - e.from; e.give.forEach((n, w) => n && fly(w, place(e.from, w), place(to, w), n)); e.want.forEach((n, w) => n && fly(w, place(to, w), place(e.from, w), n, 120)); } news({ icon: 'tausch', title: 'Getauscht!', ms: 1300 }); break;
      case 'fish': go(); sound.play('coins'); if (!mine) toast(`${name} tauscht Fische ein.`); break;
      case 'uncover': sound.play('reveal'); world?.uncover(e.tile, e.land, e.num); await sleep(950); if (e.ware != null) await fly(e.ware, world?.at_tile(e.tile), place(e.p, e.ware)); go(); break;
      case 'turn': go(); if (v.turn === 1) { sound.play('reveal'); v.tiles.forEach((t, j) => t.num && world?.pulse(j)); news({ icon: 'wuerfel', title: 'Die Zahlen sind da!', text: 'Jetzt seht ihr, welche Felder oft Ertrag bringen.', cls: 'gross', ms: 2600 }); } if (mine) { sound.play('turn'); news({ icon: 'fahne', title: 'Du bist dran!', ms: 1200, cls: 'kurz' }); } break;
      case 'trader': world?.move_snail(e.tile); await sleep(1650); go(); break;
      case 'event': { const q = T.EVENT[e.k]; go(); sound.play('event'); news({ icon: q.icon, title: q.name, text: q.text(e.ware), cls: 'gross', ms: 3200 }); await sleep(600); break; }
      case 'award': go(); sound.play('award'); news({ icon: 'krone', title: e.p == null ? 'Kein Wegmeister mehr' : `${mine ? 'Du bist' : name + ' ist'} jetzt ${e.k === 'weg' ? 'Wegmeister' : 'Wachmeister'}!`, text: e.p == null ? 'Der Titel ist wieder frei.' : e.k === 'weg' ? `Der längste Weg: ${v.len[e.p]}. Das sind 2 Punkte.` : 'Die meisten Wächter. Das sind 2 Punkte.', cls: 'gross', ms: 2800 }); break;
      case 'mission': go(); sound.play('award'); news({ icon: 'brief', title: 'Geheimauftrag geschafft!', text: 'Du bekommst 2 Punkte. Psst, das weißt nur du.', cls: 'gross', ms: 3000 }); break;
      case 'over': quiet(); go(); sound.play(mine ? 'win' : 'lose'); confetti(); break;
      case 'star': S.night = true; world?.night(true); sound.night(true); sound.play('magic'); world?.shooting_star(); await sleep(1900); go(); break;
      case 'wishes': close(); sound.play('magic'); news({ icon: 'stern', title: e.same ? `Derselbe Wunsch: ${T.WARE[e.w[me]]}!` : 'Eure Wünsche gehen in Erfüllung', text: e.same ? 'Jeder bekommt gleich 2 davon.' : `Du: ${T.WARE[e.w[me]]}. ${name}: ${T.WARE[e.w[foe]]}.`, cls: 'gross', ms: 3000 }); await sleep(900); break;
      case 'lamb': go(); sound.play('sheep'); news({ icon: 'schaf', title: 'Ein Schaf hat sich verlaufen!', text: 'Wer es auf der Insel zuerst antippt, bekommt 2 Karten, der andere 1.', cls: 'gross', ms: 4200 }); break;
      case 'found': sound.play('sheep'); news({ icon: 'schaf', title: mine ? 'Du hast das Schaf gefunden!' : `${name} hat das Schaf gefunden!`, text: mine ? `2 Karten für dich, 1 für ${name}.` : `1 Karte für dich, 2 für ${name}.` }); break;
      case 'bottle': go(); sound.play('bottle'); news({ icon: 'flasche', title: 'Zwei leere Flaschen am Strand', text: 'Eine für jeden. Tippe links auf „Flasche“ und schreib etwas.', cls: 'gross', ms: 4200 }); break;
      case 'sent': go(); sound.play('bottle'); toast(mine ? 'Deine Flaschenpost ist unterwegs.' : `${name} wirft eine Flasche ins Meer.`); break;
      case 'letter': go(); sound.play('bottle'); if (mine) S.letter = true; else toast(`Deine Flaschenpost ist bei ${name} angekommen.`); break;
    }
  }
  if (!u.done) commit(u, ev.length);
  if (S.letter && !S.d) { S.letter = false; open('post'); }
}

// ---------- the running game ----------
let game, net, pending = [], count = 0;
function begin(v) { quiet(); queue.length = 0; Object.assign(S, { v: null, mode: null, d: null, scr: null, away: false, needNow: null, needKey: null, prev: null, lastDice: null, freeAt: null, moved: false, letter: false, wait: false, night: false, lock: false }); paint(); world?.unmark(); world?.unghost(); world?.spin(false); push(v, []); screen(null); fit(); banner(); awake(); }
/** Host: tell everybody what happened. */
function publish(ack) { save.n++; save.game = game.save(); keep(); net?.send({ k: 'state', g: save.g, n: save.n, view: game.view(1), events: game.events(1), ack }); push(game.view(0), JSON.parse(game.events(0))); }
const full = ack => net?.send({ k: 'state', g: save.g, n: save.n, view: game.view(1), full: true, ack });
function refused(msg) { world?.unghost(); sound.play('no'); toast(msg); S.wait = false; if (S.v) { hud(); settle(); } }
api.act = a => {
  if (!save) return;
  if (S.role === 'host') { try { game.act(0, JSON.stringify(a)); } catch (e) { return refused(String(e.message || e)); } return publish(); }
  if (!S.online) return refused('Gerade keine Verbindung. Einen Moment …');
  const m = { k: 'act', id: me + '-' + ++count, a }; pending.push(m); S.wait = true; hud(); net.send(m);
};
const me = random();
const hostCb = () => ({
  ready() { if (S.lobby.trouble) { S.lobby.trouble = null; if (S.scr === 'lobby') screen(); } }, trouble(msg) { S.lobby.trouble = String(msg); if (S.scr === 'lobby') screen(); },
  join({ name, token }) { S.lobby.guest = clean(name) || 'Gast'; S.token = token; S.seatFree = false; if (save && game) { save.token = token; keep(); full(); } else net.send({ k: 'lobby', name: S.set.name }); if (S.d?.n === 'tablet') close(); link(true); },
  online: link,
  message(m) {
    if (m?.k !== 'act' || !game || typeof m.id !== 'string' || m.id.length > 60 || !m.a || typeof m.a !== 'object') return; if (save.ids.includes(m.id)) return full(m.id);
    try { const a = JSON.stringify(m.a); if (a.length > 3000) return; game.act(1, a); } catch (e) { return net.send({ k: 'no', id: m.id, msg: String(e.message || e) }); }
    save.ids = [...save.ids, m.id].slice(-40); publish(m.id);
  },
});
const clean = s => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, 16) : '';
const guestCb = () => ({
  status(s) {
    S.link = s; link(s === 'verbunden'); if (s === 'verbunden') for (const m of pending) net.send(m);
    if (S.scr === 'join' && s === 'voll' && !S.join.again) { S.join.again = true; S.token = S.set.seat = random(); store(SET, S.set); net.close(); net = new Guest(S.code, S.token, S.set.name, guestCb()); return; } // a freed seat refuses the old key, whoever taps "Mitspielen" gets a new one
    if (S.scr === 'join') { S.join.msg = { suchen: 'Ich suche das andere Tablet …', voll: 'In diesem Spiel sitzt schon jemand. Auf dem anderen Tablet hilft: Menü, Anderes Tablet.', fehler: 'Das klappt gerade nicht. Ist das WLAN an?', getrennt: 'Verbindung verloren, ich versuche es weiter …', verbunden: 'Gefunden!' }[s]; S.join.bad = s === 'voll' || s === 'fehler'; if (s === 'voll') { S.join.busy = false; net.close(); net = null; } screen(); }
  },
  message(m) {
    if (m?.k === 'lobby') { S.lobby.host = clean(m.name) || 'Das andere Tablet'; if (S.scr === 'join' || S.scr === 'lobby') screen('lobby'); return; }
    if (m?.k === 'no') { pending = pending.filter(p => p.id !== m.id); if (!pending.length) S.wait = false; refused(String(m.msg || 'Das geht gerade nicht.').slice(0, 200)); return; }
    if (m?.k !== 'state' || typeof m.view !== 'string' || typeof m.g !== 'string') return; if (m.ack) { const i = pending.findIndex(p => p.id === m.ack); if (i >= 0) pending.splice(0, i + 1); } if (!pending.length) S.wait = false;
    let events = []; if (!m.full && save && m.n === save.n + 1) try { events = JSON.parse(m.events); } catch { /* the full view is enough */ } else if (!m.full && save && m.g === save.g && m.n <= save.n) return;
    try { new K.Rules(m.view).free(); } catch { return; } // never show a broken view
    if (!save || save.g !== m.g || !S.v) { const log = save?.g === m.g ? save.log || [] : []; save = { role: 'guest', code: S.code, token: S.token, g: m.g }; S.log = log; pending = []; Object.assign(save, { n: m.n, view: m.view }); keep(); return begin(m.view); }
    save.n = m.n; save.view = m.view; push(m.view, Array.isArray(events) ? events : []); keep();
  },
});
function link(on) { S.online = S.linked = !!on; banner(); if (S.scr === 'lobby') { if (!on) S.lobby[S.role === 'host' ? 'guest' : 'host'] = null; screen(); } if (S.scr === 'neu') screen(); }
let bannerT; /** Only shown when the link is really away for a moment. */
function banner() { clearTimeout(bannerT); const off = !S.online && S.v && !S.scr, el = $('#netz'); if (!off) { el.hidden = true; return; } bannerT = setTimeout(() => { if (!S.v) return; el.hidden = false; el.innerHTML = ''; const b = document.createElement('span'), i = document.createElement('i'); i.innerHTML = svg('funk').s; b.textContent = `${S.role === 'guest' && S.link === 'voll' ? 'Dieses Tablet wurde abgemeldet.' : S.role === 'guest' && S.link === 'fehler' ? 'Kein Internet. Ich versuche es weiter …' : `Verbindung zu ${S.v.players[1 - S.v.you].name} wird gesucht …`}`; el.append(i, b); }, 1200); }

api.fresh = () => { leave(); S.role = 'host'; };
api.host = () => { leave(); S.role = 'host'; S.code = newCode(); S.lobby = {}; S.token = null; save = null; net = new Host(S.code, null, hostCb()); screen('lobby'); fit(); };
api.begin = () => {
  if (!S.linked) return toast('Das andere Tablet ist noch nicht da.'); game?.free(); game = new K.Game(JSON.stringify({ names: [S.set.name, S.lobby.guest || save?.guest || 'Gast'], ext: S.set.ext, target: api.target(), seed: crypto.getRandomValues(new Uint32Array(1))[0] }));
  save = { role: 'host', code: S.code, token: S.token, guest: S.lobby.guest || save?.guest, g: random(), n: 0, ids: [], game: game.save() }; S.log = []; keep(); full(); begin(game.view(0));
};
api.join = () => { const code = S.join.code || ''; if (code.length !== 5) return toast('Der Code hat 5 Buchstaben.'); if (S.join.busy && net) return; leave(); S.role = 'guest'; S.code = code; const known = load(SAVE); S.token = known?.role === 'guest' && known.token || (S.set.seat ||= random()); store(SET, S.set); save = null; S.join = { code, busy: true }; S.lobby = {}; net = new Guest(code, S.token, S.set.name, guestCb()); screen('join'); };
api.resume = () => {
  save = load(SAVE); if (!save) return home(); leave(); save.left = false; S.role = save.role; S.code = save.code; S.token = save.token; S.log = save.log || []; pending = []; S.lobby = {};
  try { if (S.role === 'host') { game = K.Game.load(save.game); begin(game.view(0)); net = new Host(S.code, S.token || null, hostCb()); S.lobby.guest = save.guest; } else { begin(save.view); net = new Guest(S.code, S.token, S.set.name || 'Gast', guestCb()); } keep(); } catch (e) { console.error(e); store(SAVE, null); save = null; home(); toast('Das gespeicherte Spiel lässt sich leider nicht öffnen.'); }
};
api.freeSeat = () => { net?.freeSeat(); if (save) { save.token = null; keep(); } S.token = null; };
function leave() { net?.close(); net = null; S.online = S.linked = false; pending = []; S.wait = false; game?.free(); game = null; }
function home() {
  if (save && !S.scr) { save.left = true; keep(); } leave(); quiet(); queue.length = 0; save = load(SAVE); let over = false; try { over = save && JSON.parse(save.game || save.view).phase === 'over'; } catch { /* treated as no game */ } S.saved = !over && save?.code;
  Object.assign(S, { v: null, mode: null, d: null, night: false, join: { code: S.join.code } }); S.rules?.free(); S.rules = null; paint(); $('#pin').hidden = true; banner(); sound.night(false); if (world) { world.unmark(); world.unghost(); world.night(false); world.spin(true); show(demo(), false); } screen('start'); fit();
}
api.home = home;

// ---------- screen stays on, page never zooms ----------
let lock; async function awake() { try { if (S.v && !document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch { /* not supported or refused */ } }
document.addEventListener('visibilitychange', () => { if (document.hidden) { if (save && S.v) keep(); } else { awake(); retry = 0; if (canvas && !world) { makeWorld(level); if (world && S.v) screen(null); } } }); addEventListener('pagehide', () => { if (save && S.v) keep(); });
for (const n of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu']) document.addEventListener(n, e => { if (!e.target.closest?.('input,textarea')) e.preventDefault(); }, { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1 || !e.target.closest?.('.scroll,.scroll-x,input,textarea')) e.preventDefault(); }, { passive: false });
document.addEventListener('touchstart', () => {}, { passive: true }); // makes :active work on iPads
addEventListener('pointerdown', () => sound.unlock(), { capture: true });

// the same game opened in a second tab: the newer tab goes on, this one steps back without saving
addEventListener('storage', e => { if (e.key !== SAVE || !save || !S.v) return; let o; try { o = JSON.parse(e.newValue); } catch { return; } if (o?.role === save.role) { save = null; home(); toast('Euer Spiel läuft in einem anderen Fenster weiter.'); } });

// ---------- start ----------
window.__spiel = { S, world: () => world, busy: () => running || S.lock || S.wait, marks: () => S.mode ? [...S.mode.ids].map(id => { const k = S.mode.how || S.mode.kind === 'shop' ? 'at_tile' : ['road', 'pave', 'bridge'].includes(S.mode.kind) ? 'at_edge' : 'at_corner', [x, y] = world[k](id); return { id, x, y }; }) : [], lamb: () => S.v?.seen?.lamb == null ? null : [...world.at_tile(S.v.seen.lamb)], lose: () => canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(), level: () => level };
async function start() {
  screen('laden'); sound.set({ sfx: S.set.sfx, music: S.set.music });
  await Promise.all([K.default(), ...[600, 700, 800].map(w => document.fonts.load(`${w} 20px "Baloo 2"`).catch(() => {}))]);
  const g = new K.Game(JSON.stringify({ ext: all, seed: 7 })), r = new K.Rules(g.view(0)), info = {}; for (const k in T.BUILD) info[k] = { left: r.left(k), cost: [...r.cost(k)] }; api.info = { left: k => info[k].left, cost: k => info[k].cost }; r.free(); g.free();
  makeWorld(wanted()); if (!world) return; requestAnimationFrame(frame);
  const reload = performance.getEntriesByType?.('navigation')[0]?.type === 'reload', ago = Date.now() - (save?.at || 0); if (save && !save.left && (reload || ago < 6e5) && ago < 36e5) api.resume(); else home();
  document.body.classList.add('da'); setTimeout(pictures, 500);
}
start().catch(e => { console.error(e); S.loadText = 'Das Spiel konnte nicht starten. Bitte die Seite neu laden.'; screen('laden'); });
