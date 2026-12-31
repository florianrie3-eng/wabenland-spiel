// Links between a host (seat 0) and up to five guests (seats 1..n), star shaped: WebRTC data channels,
// PeerJS only for finding each other.
// Frames on the channel (strings): 'p' ping, 'h' hello (guest), 'y' welcome, 'v' seat taken (host),
// '+' message part, '.' last message part.
const PREFIX = 'wabenland-v1-';
const PING = 2500, DEAD = 8000, DIAL = 10000, PART = 12000, MAX = 200000;
const BACKOFF = [1000, 2000, 3000, 5000];
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ'; // no I, L, O

const random = n => Array.from(crypto.getRandomValues(new Uint32Array(n)), x => LETTERS[x % LETTERS.length]).join('');
export const newCode = () => random(5);

let lib;
const load = () => lib ||= import('./vendor/peer.js').catch(e => { lib = null; throw e; });

function options() {
  const broker = new URLSearchParams(location.search).get('broker');
  if (!broker) return { debug: 0 };
  const [host, port] = broker.split(':');
  return { debug: 0, host, port: +port, path: '/', secure: false, config: { iceServers: [] } };
}

// Same random value after a reload, so the broker hands the host its id back at once.
function deviceToken() {
  try {
    let t = localStorage.getItem('wl-broker-token');
    if (!t) localStorage.setItem('wl-broker-token', t = random(16));
    return t;
  } catch { return random(16); }
}

function troubleText(type) {
  if (!navigator.onLine) return 'Kein Internet. Bitte prüft das WLAN.';
  if (type === 'unavailable-id') return 'Dieser Code ist gerade noch belegt. Ich versuche es weiter.';
  if (type === 'browser-incompatible') return 'Dieser Browser kann leider keine Verbindung aufbauen.';
  return 'Der Verbindungsserver ist gerade nicht erreichbar. Ich versuche es weiter.';
}

// One data connection. After drop() it never delivers anything again.
class Link {
  constructor(conn, onFrame, onDead) {
    Object.assign(this, { conn, onDead, seen: Date.now(), pinged: 0, parts: '', dead: false });
    conn.on('data', d => {
      if (this.dead) return;
      if (typeof d !== 'string' || d.length > PART + 1) return this.fail();
      this.seen = Date.now();
      onFrame(this, d[0], d.slice(1));
    });
    conn.on('close', () => this.fail());
    conn.on('error', () => this.fail());
  }
  frame(s) { if (!this.dead && this.conn.open) this.conn.send(s); }
  message(obj) {
    const s = JSON.stringify(obj);
    if (s.length > MAX) return console.warn('net: message too large', s.length);
    for (let i = 0; i < s.length; i += PART) this.frame((i + PART < s.length ? '+' : '.') + s.slice(i, i + PART));
  }
  // Returns the finished object, or undefined while incomplete or if invalid.
  collect(type, body) {
    this.parts += body;
    if (this.parts.length > MAX) return void this.fail();
    if (type !== '.') return;
    const s = this.parts;
    this.parts = '';
    try { const o = JSON.parse(s); if (o && typeof o === 'object') return o; } catch { /* ignore garbage */ }
  }
  drop(delay = 0) {
    if (this.dead) return;
    this.dead = true;
    setTimeout(() => this.conn.close(), delay);
  }
  fail() { if (!this.dead) { this.drop(); this.onDead(this); } }
  tick(now, limit) {
    if (now - this.seen > limit) return this.fail();
    if (now - this.pinged >= PING) { this.pinged = now; this.frame('p'); }
  }
}

class End {
  constructor() {
    this.closed = false;
    this.attempt = 0;
    this.timer = null;
    this.clock = setInterval(() => this.tick(Date.now()), 500);
    this.wake = () => { if (!this.closed && document.visibilityState !== 'hidden') this.resume(); };
    this.listen('addEventListener');
  }
  listen(fn) {
    document[fn]('visibilitychange', this.wake);
    window[fn]('online', this.wake);
    window[fn]('pageshow', this.wake);
  }
  later(run, delay = BACKOFF[Math.min(this.attempt++, BACKOFF.length - 1)]) {
    if (this.closed || this.timer) return;
    this.timer = setTimeout(() => { this.timer = null; run(); }, delay);
  }
  now(run) {
    clearTimeout(this.timer);
    this.timer = null;
    this.attempt = 0;
    run();
  }
  close() {
    this.closed = true;
    clearInterval(this.clock);
    clearTimeout(this.timer);
    this.listen('removeEventListener');
    this.link?.drop(); // guest only, the host drops its own
    this.pending?.forEach(l => l.drop()); // no join() after close()
    const peer = this.peer;
    setTimeout(() => peer?.destroy(), 100);
  }
}

export class Host extends End {
  // tokens: one entry per guest seat (index 0 = seat 1), null = free seat
  constructor(code, tokens, cb) {
    super();
    Object.assign(this, { id: PREFIX + code.toUpperCase(), tokens: [...tokens], links: tokens.map(() => null), banned: tokens.map(() => null), cb, peer: null, since: 0, said: '', pending: new Set() });
    this.register();
  }
  async register() {
    let Peer;
    try { ({ Peer } = await load()); } catch { this.say('network'); return this.later(() => this.register()); }
    if (this.closed) return;
    this.since = Date.now();
    const old = this.peer;
    if (old && !old.destroyed) { if (old.disconnected) old.reconnect(); return; }
    let peer;
    try { peer = this.peer = new Peer(this.id, { ...options(), token: deviceToken() }); }
    catch { this.say('browser-incompatible'); return; }
    const lost = () => { if (peer === this.peer) this.later(() => this.register()); };
    peer.on('open', () => { this.attempt = 0; this.said = ''; this.cb.ready?.(); });
    peer.on('disconnected', lost); // open data connections stay alive
    peer.on('close', lost);
    peer.on('error', e => { if (e.type !== 'webrtc' && e.type !== 'peer-unavailable') this.say(e.type); });
    peer.on('connection', conn => this.incoming(conn));
  }
  say(type) {
    const text = troubleText(type);
    if (this.closed || this.links.some(Boolean) || text === this.said) return;
    this.said = text;
    this.cb.trouble?.(text);
  }
  incoming(conn) {
    if (this.closed || conn.serialization !== 'raw' || this.pending.size >= 12) return conn.close();
    this.pending.add(new Link(conn, (l, t, body) => this.frame(l, t, body), l => this.dead(l)));
  }
  frame(link, type, body) {
    if (this.pending.has(link)) { if (type === 'h') this.hello(link, body); return; }
    if (type !== '+' && type !== '.') return;
    const obj = link.collect(type, body);
    if (obj) this.cb.message?.(link.seat, obj);
  }
  hello(link, body) {
    let h;
    try { h = JSON.parse(body); } catch { return link.fail(); }
    const { token, name } = h || {};
    if (typeof token !== 'string' || !token || token.length > 64 || typeof name !== 'string') return link.fail();
    this.pending.delete(link);
    let i = this.tokens.indexOf(token); // own seat first, else the lowest free one
    if (i < 0) i = this.tokens.indexOf(null);
    if (i < 0 || this.banned.includes(token)) { link.frame('v'); return link.drop(1000); }
    this.links[i]?.drop();
    this.links[i] = link;
    this.tokens[i] = link.token = token;
    this.banned[i] = null;
    link.seat = i + 1;
    link.frame('y');
    this.cb.join?.({ seat: i + 1, name: name.slice(0, 16), token });
    this.cb.online?.(i + 1, true);
  }
  dead(link) {
    this.pending.delete(link);
    const i = this.links.indexOf(link);
    if (i < 0) return;
    this.links[i] = null;
    this.cb.online?.(i + 1, false);
  }
  tick(now) {
    for (const l of this.pending) l.tick(now, DEAD);
    for (const l of this.links) l?.tick(now, DEAD);
    const p = this.peer;
    // registration that hangs: give up on this socket, 'disconnected' schedules the next try
    if (p && !p.destroyed && !p.disconnected && !p.open && now - this.since > DEAD) p.disconnect();
  }
  resume() {
    this.tick(Date.now()); // drops links that died while we slept
    for (const l of this.links) l?.frame('p');
    if (this.peer?.open && this.links.every(Boolean)) return;
    // somebody may want to come in and the broker socket may be silently dead after sleep:
    // register afresh (open data channels do not care)
    if (this.peer?.open) this.peer.disconnect();
    this.now(() => this.register());
  }
  send(seat, obj) { this.links[seat - 1]?.message(obj); }
  // Sends the tablet on this seat away; the caller decides what happens to the seat.
  turnAway(i) {
    const link = this.links[i];
    if (!link) return;
    link.frame('v');
    link.drop(1000);
    this.links[i] = null;
    this.cb.online?.(i + 1, false);
  }
  freeSeat(seat, ban = true) {
    const i = seat - 1;
    if (!(i >= 0 && i < this.tokens.length)) return;
    if (ban && this.tokens[i]) this.banned[i] = this.tokens[i]; // otherwise the old tablet would grab a seat again at once
    this.tokens[i] = null;
    this.turnAway(i);
  }
  seats(n) {
    while (this.tokens.length > n) {
      this.turnAway(this.tokens.length - 1);
      for (const a of [this.tokens, this.links, this.banned]) a.pop();
    }
    while (this.tokens.length < n) for (const a of [this.tokens, this.links, this.banned]) a.push(null);
  }
  close() {
    this.links.forEach(l => l?.drop());
    super.close();
  }
}

export class Guest extends End {
  constructor(code, token, name, cb) {
    super();
    Object.assign(this, { host: PREFIX + code.toUpperCase(), token, name: String(name).slice(0, 16), cb, link: null, peer: null, joined: false, was: false, state: '', since: 0 });
    this.status('suchen');
    this.dial();
  }
  status(s) {
    if (this.closed || s === this.state) return;
    this.state = s;
    this.cb.status?.(s);
  }
  // every attempt uses a fresh Peer: the guest has nothing worth keeping in the old one
  async dial() {
    this.hangUp();
    const run = this.run = {};
    this.since = Date.now();
    let Peer, peer;
    try {
      ({ Peer } = await load());
      if (this.closed || run !== this.run) return;
      peer = this.peer = new Peer('wabenland-g-' + random(16), options());
    } catch { this.status('fehler'); return this.retry(); }
    peer.on('open', () => {
      if (peer !== this.peer || this.link) return;
      if (this.state === 'fehler') this.status(this.was ? 'getrennt' : 'suchen');
      const conn = peer.connect(this.host, { serialization: 'raw', reliable: true });
      this.link = new Link(conn, (l, t, body) => this.frame(l, t, body), () => this.lost());
      conn.on('open', () => this.link?.conn === conn && this.link.frame('h' + JSON.stringify({ token: this.token, name: this.name })));
    });
    peer.on('error', e => {
      if (peer !== this.peer || this.joined) return; // an open link survives broker trouble
      if (e.type === 'peer-unavailable') this.status(this.was ? 'getrennt' : 'suchen');
      else if (e.type !== 'webrtc') this.status('fehler');
      this.retry();
    });
  }
  hangUp() {
    this.link?.drop();
    this.peer?.destroy();
    Object.assign(this, { link: null, peer: null, joined: false });
  }
  retry(delay) {
    this.run = null;
    this.hangUp();
    this.later(() => this.dial(), delay);
  }
  lost() {
    if (this.joined) { this.attempt = 0; this.status('getrennt'); }
    this.retry();
  }
  frame(link, type, body) {
    if (type === 'y') {
      this.joined = this.was = true;
      this.attempt = 0;
      this.status('verbunden');
    } else if (type === 'v') {
      this.status('voll');
      this.retry(5000);
    } else if (this.joined && (type === '+' || type === '.')) {
      const obj = link.collect(type, body);
      if (obj) this.cb.message?.(obj);
    }
  }
  tick(now) {
    if (this.joined) this.link.tick(now, DEAD);
    else if (this.run && !this.timer && now - this.since > DIAL) this.retry();
  }
  resume() {
    if (this.joined) {
      this.tick(Date.now());
      if (this.joined) return this.link.frame('p');
    }
    if (this.timer || Date.now() - this.since > 2000) this.now(() => this.dial());
  }
  send(obj) { if (this.joined) this.link.message(obj); }
  close() {
    this.run = null;
    super.close();
  }
}
