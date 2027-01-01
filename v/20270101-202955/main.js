// Glue: rules core, 3D island, link between the tablets, sound, saving and the queue of animations.
import * as K from './kern/wabenland.js';
import { makeAtlas } from './atlas.js';
import { Host, Guest, newCode } from './net.js';
import { sound } from './sound.js';
import * as T from './texts.js';
import { $, S, api, h, svg, hud, settle, setMode, choose, pin, screen, open, close, paint, toast, news, quiet, fly, place, dice, confetti, margins, addPicture, status, still } from './ui.js';

// ---------- storage ----------
const load = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const store = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; /* private mode or full: play on without saving */ } };
const SAVE = 'wabenland.spiel', SET = 'wabenland.wahl', random = () => Array.from(crypto.getRandomValues(new Uint32Array(3)), n => n.toString(36)).join('');
const all = Object.fromEntries(Object.keys(T.EXT).map(k => [k, true])), old = load(SET) || {};
Object.assign(S.set, { name: '', count: 2, bots: 0, target: null, sfx: true, music: true, quality: 'auto', level: 1, skill: 1, team: false, mates: [], form: 'wabe' }, old, { ext: { ...all, ...old.ext } }); S.set.name = String(S.set.name || '').slice(0, 16);
const BOTS = ['Frida Fuchs', 'Ingo Igel', 'Berta Biber', 'Dieter Dachs', 'Hilde Hase'], botNames = () => BOTS.slice(0, S.set.bots), total = () => S.set.count + S.set.bots;
api.suggest = () => { const big = Object.keys(T.EXT).some(k => !['extras', 'wind', 'rise', 'bloom'].includes(k) && S.set.ext[k]); return !api.teams() ? big ? 13 : 10 : total() > 4 ? big ? 30 : 25 : big ? 20 : 16; };
api.teams = () => S.set.team && [4, 6].includes(total());
/** The side of every seat, 0 is mine. `mates` holds the seats picked last. */
api.sides = () => { if (!api.teams()) return []; const n = total(), k = n / 2 - 1, m = S.set.mates.filter(p => p < n).slice(-k); for (const p of [2, 4, 1, 3]) if (m.length < k && p < n && !m.includes(p)) m.unshift(p); return Array.from({ length: n }, (_, p) => p && !m.includes(p) ? 1 : 0); };
api.mate = p => { const now = api.sides().flatMap((s, q) => q && !s ? [q] : []); if (!p || now.includes(p)) return; S.set.mates = [...now.sort((a, b) => S.set.mates.indexOf(a) - S.set.mates.indexOf(b)).slice(1), p]; api.saveSet(); links(); screen(); };
api.target = () => S.set.target || api.suggest();
api.saveSet = () => { store(SET, S.set); sound.set({ sfx: S.set.sfx, music: S.set.music }); if (world && wanted() !== level) makeWorld(wanted()); };
api.play = n => sound.play(n);
// Every game has its own entry: {role, code, token | tokens, g, n, game | view, ids, log, at, left}
let save = null, warned = false; const keyOf = s => SAVE + '.' + s.g;
/** All saved games, newest first. */
const saves = () => { let k = []; try { k = Object.keys(localStorage).filter(k => k.startsWith(SAVE + '.')); } catch { /* no storage */ } return k.map(load).filter(s => s?.g && s.code).sort((a, b) => b.at - a.at); };
{ const one = load(SAVE); if (one?.g && store(keyOf(one), one)) store(SAVE, null); } // earlier versions kept only one game
const seatTokens = s => s.tokens || [s.token || null];
const isOver = s => { try { return JSON.parse(s.game || s.view).phase === 'over'; } catch { return false; } };
function keep() {
  if (!save) return; save.at = Date.now(); save.log = S.log.slice(-120);
  if (!store(keyOf(save), save) && !warned) { warned = true; toast('Dieses Tablet kann das Spiel gerade nicht speichern. Ist der Speicher voll?'); }
}
/** Every finished game once, for the hall of fame of this tablet. */
const LIST = 'wabenland.liste';
function record(v) {
  const l = load(LIST) || []; if (!save || l.some(q => q.g === save.g)) return; const P = v.players, side = p => v.team?.length ? v.team[p] === v.team[v.winner] : p === v.winner;
  store(LIST, [...l, { g: save.g, at: Date.now(), round: v.round, target: v.target, team: !!v.team?.length, all: P.map((p, i) => ({ name: p.name, bot: p.bot && !p.sub, won: side(i), points: v.points[i].sum, deals: p.deals || 0, way: v.len[i] })) }].slice(-500));
}
api.fame = () => load(LIST) || [];
/** What the list of saved games shows; games that cannot be read are left out. */
function summary(s) { try { let raw = s.view; if (s.role === 'host') { const g = K.Game.load(s.game); raw = g.view(0); g.free(); } const v = JSON.parse(raw); return { g: s.g, at: s.at, names: v.players.map(p => p.name), points: v.points.map(p => p.sum), round: v.round, target: v.target }; } catch { return null; } }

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
const drawn = new Set(); let painting = Promise.resolve();
const pictures = (...who) => painting = painting.then(() => photos(who.filter(p => !drawn.has(p))));
async function photos(who) {
  if (!who.length) return; const first = !drawn.size; who.forEach(p => drawn.add(p));
  const c = document.createElement('canvas'), k = Math.min(devicePixelRatio || 1, 2) > 1 ? 1 : .8, jobs = [];
  if (first) for (const n of ['holz', 'lehm', 'wolle', 'korn', 'erz', 'gold', ...Object.keys(T.CARD).map(x => 'c_' + x)]) jobs.push([n, 288, 304]);
  for (const p of who) for (const n of ['road', 'hut', 'town', 'castle', 'post', 'tower', 'shop', 'pave', 'bridge', 'palace', 'balloon', 'kitchen']) jobs.push([n + p, 230, 175]); if (first) for (const n of ['bear', 'snail', 'fisch']) jobs.push([n, 230, 200]);
  if (first) jobs.splice(6, 0, ...jobs.splice(16, 3)); let photo;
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
  const first = !S.v, old = S.v; S.v = v; old?.players.forEach((p, i) => { if (!!p.sub === !!v.players[i].sub) return; const n = v.players[i], x = i === v.you ? n.sub ? 'Ein Bot spielt jetzt für dich.' : 'Du spielst wieder selbst.' : n.sub ? `Ein Bot spielt jetzt für ${n.name}.` : `${n.name} spielt wieder selbst.`; toast(x); S.log.push({ x }); }); if (v.phase === 'over') record(v); S.rules?.free(); S.rules = new K.Rules(u.raw); S.lock = false;
  show(hid.size || bear || snail ? JSON.stringify({ ...v, tiles: v.tiles.map((t, j) => hid.has(j) ? { land: 'wolken', num: 0, hid: true } : t), bear: bear ? bear.from : v.bear, trader: snail ? snail.from : v.trader }) : u.raw, !first);
  world?.unghost(); const night = v.phase === 'wish'; if (night !== S.night) { S.night = night; world?.night(night); sound.night(night); }
  if (!S.scr) $('#hud').hidden = false; hud(); settle(); if (first) fit(); u.done = !rest.length;
}
const cap = (list, n) => list.slice(0, n);
async function play(u) {
  const { view: v, events: ev } = u, me = v.you, P = v.players, n = P.length, us = p => p === me || (v.team?.length && v.team[p] === v.team[me]), who = p => P[p].name, was = S.v?.offer; let i = 0; const go = () => commit(u, i);
  S.lock = !!S.v; if (S.lock) hud(); // short: most updates are shown at once
  for (; i < ev.length; i++) {
    const e = ev[i], mine = e.p === me, name = e.p == null || mine ? '' : who(e.p), line = T.story(e, v); if (e.t === 'turn' && (v.turn - 1) % n === 0) S.log.push({ r: 1, x: `Runde ${v.round}` }); if (line) S.log.push({ x: line });
    switch (e.t) {
      case 'roll': sound.play('dice'); await dice(e.d); if (e.d[0] + e.d[1] === 7) { sound.play('bear'); await sleep(420); news({ icon: 'tatze', title: 'Eine 7! Der Honigbär ist los.', ms: 1700 }); go(); } break;
      case 'gain': {
        const items = e.items; if (!items.length) { go(); if (e.n) toast(e.short?.length ? 'Die Bank hat zu wenig davon für alle.' : 'Diesmal bekommt niemand etwas.'); break; }
        new Set(items.map(q => q.tile).filter(t => t != null)).forEach(t => world?.pulse(t)); sound.play('gain'); let d = 0;
        const fl = cap(items, 14).map(q => { const a = q.tile != null ? world?.at_tile(q.tile) : q.edge != null ? world?.at_edge(q.edge) : [innerWidth / 2, innerHeight * .3]; return fly(q.ware, a, place(q.p, q.ware), q.n, d++ * 55); });
        await Promise.race([Promise.all(fl), sleep(1500)]); go(); if (e.short?.length) toast(`Zu wenig ${e.short.map(w => T.WARE[w]).join(' und ')} in der Bank für alle.`); break;
      }
      case 'build': go(); sound.play({ road: 'road', pave: 'road', bridge: 'road', town: 'town', castle: 'castle', palace: 'castle' }[e.kind] || 'build'); if (!mine) await sleep(450); break;
      case 'card': go(); sound.play('card'); if (mine && e.k) news({ card: e.k, title: `Neue Karte: ${T.CARD[e.k].name}`, text: T.CARD[e.k].text, ms: 2600 }); else fly(0, [innerWidth / 2, innerHeight * .4], place(e.p), 1, 0, 'karten'); break;
      case 'play': sound.play(e.k === 'wetter' ? 'rain' : 'card'); if (!mine) { news({ card: e.k, title: `${name} spielt ${T.CARD[e.k].name}`, text: T.CARD[e.k].foe, ms: 2600 }); await sleep(700); } if (!ev.slice(i + 1).some(q => q.t === 'gain' || q.t === 'call')) go(); break;
      case 'call': sound.play('steal'); if (e.n) { await Promise.all(e.from.map((k, q) => k ? fly(e.ware, place(q, e.ware), place(e.p, e.ware), k, q * 70) : null)); } go(); toast(e.n ? T.story(e, v) : `${T.WARE[e.ware]} war leider nicht dabei.`); break;
      case 'bear': sound.play('bear'); world?.unghost(); world?.move_bear(e.tile); await sleep(1000); if (!ev.slice(i + 1).some(q => q.t === 'steal')) go(); break;
      case 'steal': sound.play('steal'); await fly(e.ware, place(e.from, e.ware ?? 0), place(e.p, e.ware ?? 0), 1, 0, e.ware == null && 'hand'); go(); toast(line); break;
      case 'shield': news({ icon: 'brief', title: mine ? 'Dein Schutzbrief wirkt!' : `${name} hat einen Schutzbrief!`, text: 'Der Bär stiehlt nichts und geht nach Hause.' }); break;
      case 'drop': go(); sound.play('steal'); if (!mine) toast(`${name} gibt ${e.n} Karten ab.`); break;
      case 'bank': go(); sound.play('coins'); fly(e.get, mine ? [innerWidth / 2, innerHeight * .45] : [innerWidth / 2, innerHeight * .3], place(e.p, e.get)); break;
      case 'offer': go(); sound.play('offer'); break;
      case 'cancel': go(); if (!mine && n === 2) toast(`${name} zieht den Vorschlag zurück.`); break;
      case 'decline': go(); if (!mine && (was?.from === me || e.p === was?.from)) { sound.play('no'); toast(`${name} möchte nicht tauschen.`); } break;
      case 'deal': go(); sound.play('deal'); { const to = e.to; e.give.forEach((n, w) => n && fly(w, place(e.from, w), place(to, w), n)); e.want.forEach((n, w) => n && fly(w, place(to, w), place(e.from, w), n, 120)); } news({ icon: 'tausch', title: e.from === me || e.to === me ? 'Getauscht!' : `${who(e.from)} und ${who(e.to)} haben getauscht`, ms: 1300 }); break;
      case 'wind': sound.play('gain'); if (mine) news({ icon: 'wind', title: 'Rückenwind!', text: `Du liegst zurück, also bekommst du ${T.goods(e.items.reduce((a, q) => (a[q.ware] += q.n, a), Array(7).fill(0)))}.`, ms: 2400 }); await Promise.all(e.items.map((q, j) => fly(q.ware, [innerWidth / 2, innerHeight * .3], place(e.p, q.ware), 1, j * 120))); go(); break;
      case 'bloom': go(); quiet(); sound.play('win'); confetti(); v.tiles.forEach((t, j) => t.land === 'heide' && world?.pulse(j)); S.bloom = true; await sleep(900); break;
      case 'luck': if (e.items.length) { sound.play('magic'); news({ icon: 'wuerfel', title: 'Glückspasch!', text: 'Alle bekommen 1 Karte extra.', ms: 1800 }); await Promise.race([Promise.all(e.items.map((q, j) => fly(q.ware, [innerWidth / 2, innerHeight * .3], place(q.p, q.ware), 1, j * 90))), sleep(1500)]); } go(); break;
      case 'fish': go(); sound.play('coins'); if (!mine) toast(`${name} tauscht Fische ein.`); break;
      case 'uncover': sound.play('reveal'); world?.uncover(e.tile, e.land, e.num); await sleep(950); if (e.ware != null) await fly(e.ware, world?.at_tile(e.tile), place(e.p, e.ware)); go(); break;
      case 'turn': go(); if (v.turn === 1) { sound.play('reveal'); v.tiles.forEach((t, j) => t.num && world?.pulse(j)); news({ icon: 'wuerfel', title: 'Die Zahlen sind da!', text: 'Jetzt seht ihr, welche Felder oft Ertrag bringen.', cls: 'gross', ms: 2600 }); } if (mine) { sound.play('turn'); news({ icon: 'fahne', title: 'Du bist dran!', ms: 1200, cls: 'kurz' }); } break;
      case 'trader': world?.move_snail(e.tile); await sleep(1650); go(); break;
      case 'event': { const q = T.EVENT[e.k]; go(); sound.play('event'); news({ icon: q.icon, title: q.name, text: q.text(e.ware), cls: 'gross', ms: 3200 }); await sleep(600); break; }
      case 'award': go(); sound.play('award'); news({ icon: 'krone', title: e.p == null ? 'Kein Wegmeister mehr' : `${mine ? 'Du bist' : name + ' ist'} jetzt ${e.k === 'weg' ? 'Wegmeister' : 'Wachmeister'}!`, text: e.p == null ? 'Der Titel ist wieder frei.' : e.k === 'weg' ? `Der längste Weg: ${v.len[e.p]}. Das sind 2 Punkte.` : 'Die meisten Wächter. Das sind 2 Punkte.', cls: 'gross', ms: 2800 }); break;
      case 'mission': go(); sound.play('award'); news({ icon: 'brief', title: 'Geheimauftrag geschafft!', text: 'Du bekommst 2 Punkte. Psst, das weißt nur du.', cls: 'gross', ms: 3000 }); break;
      case 'over': quiet(); go(); sound.play(us(e.p) ? 'win' : 'lose'); confetti(); break;
      case 'star': S.night = true; world?.night(true); sound.night(true); sound.play('magic'); world?.shooting_star(); await sleep(1900); go(); break;
      case 'wishes': close(); sound.play('magic'); news({ icon: 'stern', title: e.same && n === 2 ? `Derselbe Wunsch: ${T.WARE[e.w[me]]}!` : 'Eure Wünsche gehen in Erfüllung', text: e.same && n === 2 ? 'Jeder bekommt gleich 2 davon.' : e.w.map((w, p) => `${p === me ? 'Du' : who(p)}: ${T.WARE[w]}.`).join(' '), cls: 'gross', ms: 3000 }); await sleep(900); break;
      case 'lamb': go(); sound.play('sheep'); news({ icon: 'schaf', title: 'Ein Schaf hat sich verlaufen!', text: 'Wer es auf der Insel zuerst antippt, bekommt 2 Karten, alle anderen 1.', cls: 'gross', ms: 4200 }); break;
      case 'found': sound.play('sheep'); news({ icon: 'schaf', title: mine ? 'Du hast das Schaf gefunden!' : `${name} hat das Schaf gefunden!`, text: mine ? '2 Karten für dich, 1 für alle anderen.' : `1 Karte für dich, 2 für ${name}.` }); break;
      case 'bottle': go(); sound.play('bottle'); news({ icon: 'flasche', title: 'Leere Flaschen am Strand', text: 'Eine für jeden. Tippe links auf „Flasche“ und schreib etwas.', cls: 'gross', ms: 4200 }); break;
      case 'sent': go(); sound.play('bottle'); toast(mine ? 'Deine Flaschenpost ist unterwegs.' : `${name} wirft eine Flasche ins Meer.`); break;
      case 'letter': go(); sound.play('bottle'); if (mine) S.letter = true; else if (e.from === me) toast(`Deine Flaschenpost ist bei ${name} angekommen.`); break;
    }
  }
  if (!u.done) commit(u, ev.length);
  if (S.bloom && !S.d && v.phase !== 'over') { S.bloom = false; open('bluete'); }
  if (S.letter && !S.d) { S.letter = false; open('post'); }
}

// ---------- the running game ----------
let game, net, pending = [], count = 0;
function begin(v) { quiet(); queue.length = 0; Object.assign(S, { v: null, mode: null, d: null, scr: null, away: false, needNow: null, needKey: null, prev: null, lastDice: null, freeAt: null, moved: false, letter: false, bloom: false, wait: false, night: false, lock: false }); paint(); world?.unmark(); world?.unghost(); world?.spin(false); push(v, []); screen(null); fit(); banner(); awake(); pictures(S.v.you); navigator.storage?.persist?.().catch(() => {}); }
const size = () => save.tokens.length + 1, guests = () => save.tokens.map((_, i) => i + 1);
/** Host: tell everybody what happened. */
function publish(ack, from) {
  save.n++; save.game = game.save(); keep();
  for (const p of guests()) net?.send(p, { k: 'state', g: save.g, n: save.n, view: game.view(p), events: game.events(p), ack: p === from ? ack : undefined }); push(game.view(0), JSON.parse(game.events(0))); bots();
}
let botT; /** Host: lets the computer players act one step at a time, once everybody has seen the last one. People who are asked as well get a little longer to answer first. */
function bots() {
  clearTimeout(botT); if (!game) return; const raw = game.bot(), v = JSON.parse(game.view(0)), o = v.phase === 'main' && v.offer, alone = v.players.every((p, i) => !i || p.bot);
  if (!raw && !(o && v.players[o.from].bot)) return; const { p, a } = raw ? JSON.parse(raw) : { p: o.from, a: { t: 'cancel' } }; // nobody answers: the bot takes its offer back
  const step = () => {
    if (!game || !save) return; if (running || queue.length || document.hidden || S.gone.length || (alone && S.d && !v.players[0].sub)) return void (botT = setTimeout(step, 250)); // alone: an open window is a pause
    try { game.act(p, JSON.stringify(a)); } catch (e) { return console.error(e); } publish();
  };
  botT = setTimeout(step, !raw ? 4e4 : a.t === 'decline' && v.players[o.from].bot ? 350 : a.t === 'accept' ? v.offer?.to.some(q => !v.players[q].bot) ? 5000 : 1300 : a.t === 'end' ? 500 : 800);
}
const full = (p, ack) => net?.send(p, { k: 'state', g: save.g, n: save.n, view: game.view(p), full: true, ack });
function refused(msg) { world?.unghost(); sound.play('no'); toast(msg); S.wait = false; if (S.v) { hud(); settle(); } }
api.act = a => {
  if (!save) return;
  if (S.role === 'host') { try { game.act(0, JSON.stringify(a)); } catch (e) { return refused(String(e.message || e)); } return publish(); }
  if (!S.online) return refused('Gerade keine Verbindung. Einen Moment …');
  const m = { k: 'act', id: me + '-' + ++count, a }; pending.push(m); S.wait = true; hud(); net.send(m);
};
/** A bot sits in for somebody, or gives the seat back. Guests ask for their own seat only. */
api.sub = (on, p = S.v.you) => { if (!save) return; if (S.role === 'host') { if (game.sub(p, on)) { publish(); links(); } } else if (!S.online) refused('Gerade keine Verbindung. Einen Moment …'); else net.send({ k: 'sub', on }); };
const sits = p => !!(game && JSON.parse(game.view(0)).players[p]?.sub);
const me = random();
const playing = p => save && game && !S.scr && p < size();
const hostCb = () => ({
  ready() { if (S.lobby.trouble) { S.lobby.trouble = null; if (S.scr === 'lobby') screen(); } }, trouble(msg) { S.lobby.trouble = String(msg); if (S.scr === 'lobby') screen(); },
  join({ seat, name, token }) { S.seats[seat - 1] = { name: clean(name) || 'Gast', token, on: true }; S.freed = S.freed?.filter(p => p !== seat); if (playing(seat)) { save.tokens[seat - 1] = token; keep(); full(seat); } if (S.d?.n === 'tablet' && S.d.s.p === seat) close(); links(); },
  online(seat, on) { const q = S.seats[seat - 1]; if (q) q.on = on; if (!on && S.scr === 'lobby') { S.seats[seat - 1] = null; net?.freeSeat(seat, false); } links(); }, // before the game nobody has to wait for somebody who left
  message(seat, m) {
    if (m?.k === 'sub' && playing(seat)) return api.sub(!!m.on, seat);
    if (m?.k !== 'act' || !playing(seat) || typeof m.id !== 'string' || m.id.length > 60 || !m.a || typeof m.a !== 'object') return; if (save.ids.includes(m.id)) return full(seat, m.id);
    try { const a = JSON.stringify(m.a); if (a.length > 3000) return; game.act(seat, a); } catch (e) { return net.send(seat, { k: 'no', id: m.id, msg: String(e.message || e) }); }
    save.ids = [...save.ids, m.id].slice(-100); publish(m.id, seat);
  },
});
/** Host: who is here? Everybody hears about it. */
function links() {
  const n = S.v && save && !S.scr ? size() : S.set.count, seats = Array.from({ length: n - 1 }, (_, i) => S.seats[i]); S.gone = seats.flatMap((q, i) => q?.on || (S.v && !S.scr && sits(i + 1)) ? [] : [i + 1]); S.online = !S.gone.length;
  seats.forEach((q, i) => q?.on && net?.send(i + 1, S.scr ? { k: 'lobby', name: S.set.name, names: api.names(), bots: S.set.bots, team: api.sides() } : { k: 'weg', p: S.gone })); banner(); if (S.scr === 'lobby' || S.scr === 'neu') screen(); if (S.d?.n === 'tablet') paint();
}
api.names = () => [S.set.name || 'Du', ...Array.from({ length: S.set.count - 1 }, (_, i) => S.seats[i]?.on ? S.seats[i].name : null), ...botNames()];
api.ready = () => S.role === 'host' && (!!net || S.set.count === 1) && api.names().every(Boolean); api.share = t => api.teams() ? Math.ceil(t / (total() / 2)) : t; api.fields = t => K.fields(total(), api.share(t), S.set.form);
const clean = s => typeof s === 'string' ? s.replace(/\s+/g, ' ').trim().slice(0, 16) : '';
const guestCb = () => ({
  status(s) {
    S.link = s; link(s === 'verbunden'); if (s === 'verbunden') for (const m of pending) net.send(m);
    if (S.scr === 'join' && s === 'voll' && !S.join.again) { S.join.again = true; S.token = S.set.seat = random(); store(SET, S.set); net.close(); net = new Guest(S.code, S.token, S.set.name, guestCb()); return; } // a freed seat refuses the old key, whoever taps "Mitspielen" gets a new one
    if (S.scr === 'join') { S.join.msg = { suchen: 'Ich suche das Spiel …', voll: 'In diesem Spiel ist kein Platz frei. Auf dem ersten Tablet hilft: Menü, Anderes Tablet.', fehler: 'Das klappt gerade nicht. Ist das WLAN an?', getrennt: 'Verbindung verloren, ich versuche es weiter …', verbunden: 'Gefunden!' }[s]; S.join.bad = s === 'voll' || s === 'fehler'; if (s === 'voll') { S.join.busy = false; net.close(); net = null; } screen(); }
  },
  message(m) {
    if (m?.k === 'lobby') { S.lobby.names = (Array.isArray(m.names) ? m.names.slice(0, 6) : [m.name, S.set.name]).map(n => clean(n) || null); S.lobby.bots = +m.bots || 0; S.lobby.team = Array.isArray(m.team) ? m.team.slice(0, 6).map(Number) : []; if (S.scr === 'join' || S.scr === 'lobby') screen('lobby'); return; }
    if (m?.k === 'weg') { S.gone = Array.isArray(m.p) ? m.p.filter(p => S.v?.players[p] && p !== S.v.you) : []; banner(); return; }
    if (m?.k === 'no') { pending = pending.filter(p => p.id !== m.id); if (!pending.length) S.wait = false; refused(String(m.msg || 'Das geht gerade nicht.').slice(0, 200)); return; }
    if (m?.k !== 'state' || typeof m.view !== 'string' || typeof m.g !== 'string') return; if (m.ack) { const i = pending.findIndex(p => p.id === m.ack); if (i >= 0) pending.splice(0, i + 1); } if (!pending.length) S.wait = false;
    let events = []; if (!m.full && save && m.n === save.n + 1) try { events = JSON.parse(m.events); } catch { /* the full view is enough */ } else if (!m.full && save && m.g === save.g && m.n <= save.n) return;
    try { new K.Rules(m.view).free(); } catch { return; } // never show a broken view
    if (!save || save.g !== m.g || !S.v) { if (save && save.g !== m.g && isOver(save)) store(keyOf(save), null); const log = save?.g === m.g ? save.log || [] : []; save = { role: 'guest', code: S.code, token: S.token, g: m.g }; S.log = log; pending = []; Object.assign(save, { n: m.n, view: m.view }); keep(); return begin(m.view); }
    save.n = m.n; save.view = m.view; push(m.view, Array.isArray(events) ? events : []); keep();
  },
});
function link(on) { S.online = !!on; if (!on && S.scr === 'lobby') S.lobby.names = null; if (S.scr === 'lobby') screen(); banner(); }
let bannerT; /** Only shown when the link is really away for a moment. */
function banner() {
  clearTimeout(bannerT); const off = S.v && !S.scr && (!S.online || S.gone.length), el = $('#netz'); if (!off) { el.hidden = true; return; }
  bannerT = setTimeout(() => {
    if (!S.v) return; const host = S.role === 'host', gone = S.gone.filter(p => S.v.players[p]).map(p => S.v.players[p].name); el.hidden = false;
    const text = host ? `Verbindung zu ${T.und(gone)} wird gesucht … Code: ${S.code}` : S.online ? `${T.und(gone)} ${gone.length > 1 ? 'sind' : 'ist'} gerade nicht verbunden.` : S.link === 'voll' ? 'Dieses Tablet wurde abgemeldet.' : S.link === 'fehler' ? 'Kein Internet. Ich versuche es weiter …' : `Verbindung zu ${S.v.players[0].name} wird gesucht …`;
    el.innerHTML = h`<i>${svg('funk')}</i><span>${text}</span>${host && gone.length ? h`<button type="button" class="b" data-a="ersatz">Bot springt ein</button>` : ''}`.s;
  }, 1200);
}

api.fresh = () => { leave(); S.role = 'host'; };
/** Opens the room, or keeps it when the same people play again. */
api.host = () => {
  if (S.set.count === 1) return screen('lobby');
  if (net) S.seats.forEach((q, i) => { if (q && !q.on) { S.seats[i] = null; net.freeSeat(i + 1, false); } }); else { S.code = newCode(); S.seats = []; save = null; net = new Host(S.code, Array(S.set.count - 1).fill(null), hostCb()); }
  S.lobby = {}; screen('lobby'); net.seats(S.set.count - 1); S.seats.length = Math.min(S.seats.length, S.set.count - 1); links(); fit();
};
api.begin = () => {
  if (!api.ready()) return toast('Es fehlt noch ein Tablet.'); const used = new Set(), names = api.names().map(n => { let k = n; for (let i = 2; used.has(k); i++) k = `${n.slice(0, 14)} ${i}`; used.add(k); return k; });
  if (S.set.count === 1) { net?.close(); net = null; S.code = newCode(); } net?.seats(S.set.count - 1); S.seats.length = S.set.count - 1; if (save && isOver(save)) store(keyOf(save), null); game?.free(); game = new K.Game(JSON.stringify({ names, ext: S.set.ext, target: api.target(), bots: S.set.bots, level: S.set.skill, team: api.sides(), form: S.set.form, seed: crypto.getRandomValues(new Uint32Array(1))[0] }));
  save = { role: 'host', code: S.code, tokens: S.seats.map(q => q.token), g: random(), n: 0, ids: [], game: game.save() }; S.log = []; keep(); guests().forEach(p => full(p)); begin(game.view(0)); links(); bots();
};
api.join = () => { const code = S.join.code || ''; if (code.length !== 5) return toast('Der Code hat 5 Buchstaben.'); if (S.join.busy && net) return; leave(); S.role = 'guest'; S.code = code; S.set.seat ||= random(); S.token = saves().find(q => q.role === 'guest' && q.code === code)?.token || S.set.seat; store(SET, S.set); save = null; S.join = { code, busy: true }; S.lobby = {}; net = new Guest(code, S.token, S.set.name, guestCb()); screen('join'); };
api.resume = g => {
  save = saves().find(q => q.g === g); if (!save) return home(); leave(); save.left = false; S.role = save.role; S.code = save.code; S.token = save.token; S.log = save.log || []; pending = []; S.lobby = {};
  try {
    if (S.role === 'host') { save.tokens = seatTokens(save); game = K.Game.load(save.game); S.seats = save.tokens.map(token => ({ token, on: false })); S.gone = guests().filter(p => !sits(p)); begin(game.view(0)); if (guests().length) net = new Host(S.code, save.tokens, hostCb()); links(); bots(); }
    else { begin(save.view); net = new Guest(S.code, S.token, S.set.name || 'Gast', guestCb()); } keep();
  } catch (e) { console.error(e); save = null; home(); toast('Das gespeicherte Spiel lässt sich leider nicht öffnen.'); }
};
api.forget = g => { store(SAVE + '.' + g, null); S.saves = S.saves.filter(q => q.g !== g); screen(); };
api.freeSeat = p => { net?.freeSeat(p); if (save) { save.tokens[p - 1] = null; keep(); } S.seats[p - 1] = null; S.freed = [...S.freed || [], p]; links(); };
function leave() { net?.close(); net = null; S.online = false; S.gone = []; S.seats = []; S.freed = []; pending = []; S.wait = false; game?.free(); game = null; }
function home() {
  if (save && !S.scr) { save.left = true; keep(); } leave(); quiet(); queue.length = 0; save = null; const old = saves(); for (const q of old) if (isOver(q)) store(keyOf(q), null); S.saves = old.filter(q => !isOver(q)).map(summary).filter(Boolean);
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
addEventListener('storage', e => { if (!save || !S.v || e.key !== keyOf(save) || !e.newValue) return; save = null; home(); toast('Euer Spiel läuft in einem anderen Fenster weiter.'); });

// ---------- start ----------
window.__spiel = { S, world: () => world, busy: () => running || S.lock || S.wait, marks: () => S.mode ? [...S.mode.ids].map(id => { const k = S.mode.how || S.mode.kind === 'shop' ? 'at_tile' : ['road', 'pave', 'bridge'].includes(S.mode.kind) ? 'at_edge' : 'at_corner', [x, y] = world[k](id); return { id, x, y }; }) : [], lamb: () => S.v?.seen?.lamb == null ? null : [...world.at_tile(S.v.seen.lamb)], lose: () => canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(), level: () => level };
async function start() {
  screen('laden'); sound.set({ sfx: S.set.sfx, music: S.set.music });
  await Promise.all([K.default(), ...[600, 700, 800].map(w => document.fonts.load(`${w} 20px "Baloo 2"`).catch(() => {}))]);
  const g = new K.Game(JSON.stringify({ ext: all, seed: 7 })), r = new K.Rules(g.view(0)), info = {}; for (const k in T.BUILD) info[k] = { left: r.left(k), cost: [...r.cost(k)] }; api.info = { left: k => info[k].left, cost: k => info[k].cost }; r.free(); g.free();
  makeWorld(wanted()); if (!world) return; requestAnimationFrame(frame);
  const reload = performance.getEntriesByType?.('navigation')[0]?.type === 'reload', last = saves()[0], ago = Date.now() - (last?.at || 0); if (last && !last.left && (reload || ago < 6e5) && ago < 36e5) api.resume(last.g); else home();
  document.body.classList.add('da'); setTimeout(() => pictures(0, 1), 500);
}
start().catch(e => { console.error(e); S.loadText = 'Das Spiel konnte nicht starten. Bitte die Seite neu laden.'; screen('laden'); });
