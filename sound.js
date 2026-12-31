// Wabenland audio: everything is synthesised and composed here, no files, no libraries.
// Recipes take a "rig" built on any BaseAudioContext, so they can be rendered offline (see _lab).

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
const rnd = (a, b) => a + Math.random() * (b - a);

// ---------- graph ----------

function createRig(ctx) {
  const gain = (value, to) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const limit = ctx.createDynamicsCompressor(); // safety limiter for stacked sounds
  limit.threshold.value = -10;
  limit.knee.value = 6;
  limit.ratio.value = 16;
  limit.attack.value = 0.002;
  limit.release.value = 0.2;
  limit.connect(ctx.destination);
  const master = gain(0.8, limit);
  const sfx = gain(1, master);
  const music = gain(1, master); // on/off switch for music and ambience
  const duck = gain(1, music); // tunes step back while a fanfare plays
  const amb = gain(1, music);

  const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

  return { ctx, sfx, music, duck, amb, noise, step: 0, next: 0, night: false, mode: false, bird: 3, cricket: 1, on: { sfx: true, music: true }, sea: null };
}

// Start/stop a source and free its whole chain afterwards.
function run(src, chain, t0, t1, offset) {
  src.onended = () => { src.disconnect(); chain.forEach((n) => n.disconnect()); };
  if (offset === undefined) src.start(t0); else src.start(t0, offset);
  src.stop(t1);
}

function envelope(ctx, t, a, d, g, to) {
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.linearRampToValueAtTime(g, t + a);
  env.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  env.connect(to);
  return env;
}

// Oscillator note. o: f, d(ecay), g(ain), a(ttack), type, to (glide target), lp (lowpass), vib [rate, depth Hz]
function tone(r, bus, t, o) {
  const { ctx } = r, { f, d, g, a = 0.005, type = 'sine' } = o;
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(f, t);
  if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + a + d);
  const env = envelope(ctx, t, a, d, g, bus);
  const chain = [env];
  if (o.lp) {
    const filter = ctx.createBiquadFilter();
    filter.frequency.value = o.lp;
    filter.connect(env);
    osc.connect(filter);
    chain.push(filter);
  } else osc.connect(env);
  if (o.vib) {
    const lfo = ctx.createOscillator(), depth = ctx.createGain();
    lfo.frequency.value = o.vib[0];
    depth.gain.value = o.vib[1];
    lfo.connect(depth).connect(osc.frequency);
    run(lfo, [depth], t, t + a + d + 0.02);
  }
  run(osc, chain, t, t + a + d + 0.02);
}

// Filtered noise burst. o: f, q, d, g, a, type, to
function hiss(r, bus, t, o) {
  const { ctx } = r, { f, d, g, a = 0.003, q = 1, type = 'bandpass' } = o;
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter();
  src.buffer = r.noise;
  src.loop = true;
  filter.type = type;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(f, t);
  if (o.to) filter.frequency.exponentialRampToValueAtTime(o.to, t + a + d);
  const env = envelope(ctx, t, a, d, g, bus);
  src.connect(filter).connect(env);
  run(src, [filter, env], t, t + a + d + 0.02, rnd(0, 1.5));
}

// ---------- instruments ----------

const marimba = (r, bus, t, midi, g, d = 0.5) => {
  tone(r, bus, t, { f: hz(midi), d, g });
  tone(r, bus, t, { f: hz(midi) * 3.93, d: d * 0.18, g: g * 0.25 });
};
const kalimba = (r, bus, t, midi, g, d = 0.9) => {
  tone(r, bus, t, { f: hz(midi), d, g, type: 'triangle', lp: 2600 });
  tone(r, bus, t, { f: hz(midi) * 5.4, d: 0.07, g: g * 0.18 });
};
const knock = (r, bus, t, f, g) => {
  tone(r, bus, t, { f, to: f * 0.7, d: 0.09, g, a: 0.002 });
  tone(r, bus, t, { f: f * 2.57, d: 0.035, g: g * 0.4, a: 0.001 });
  hiss(r, bus, t, { f: f * 4, q: 2, d: 0.02, g: g * 0.7, a: 0.001 });
};
const chime = (r, bus, t, midi, g, d = 0.8) => {
  tone(r, bus, t, { f: hz(midi), d, g });
  tone(r, bus, t, { f: hz(midi) * 2.01, d: d * 0.6, g: g * 0.3 });
};
const notes = (play, r, t, list, step, g, d) => list.forEach((m, i) => play(r, r.sfx, t + i * step, m, g, d));

function duckMusic(r, t, secs) {
  const p = r.duck.gain;
  p.cancelScheduledValues(t);
  p.setTargetAtTime(0.25, t, 0.08);
  p.setTargetAtTime(1, t + secs, 0.6);
}

// ---------- effects: (rig, start time) ----------

const SFX = {
  tap: (r, t) => knock(r, r.sfx, t, 620, 0.32),
  dice(r, t) { // rattle that slows down and settles just before 1.1 s
    [0, 0.07, 0.13, 0.21, 0.28, 0.37, 0.47, 0.58, 0.71].forEach((at, i) => {
      knock(r, r.sfx, t + at, rnd(380, 720), 0.34 - i * 0.012);
      knock(r, r.sfx, t + at + rnd(0.02, 0.035), rnd(500, 900), 0.18);
    });
    knock(r, r.sfx, t + 0.9, 330, 0.5);
    knock(r, r.sfx, t + 0.99, 290, 0.4);
  },
  gain: (r, t) => notes(marimba, r, t, [72, 76, 81], 0.075, 0.34, 0.35),
  road(r, t) { knock(r, r.sfx, t, 260, 0.55); knock(r, r.sfx, t + 0.11, 310, 0.45); },
  build(r, t) { // two hammer taps and a small "done"
    knock(r, r.sfx, t, 420, 0.5);
    knock(r, r.sfx, t + 0.14, 420, 0.4);
    marimba(r, r.sfx, t + 0.3, 67, 0.35);
    marimba(r, r.sfx, t + 0.3, 74, 0.25);
  },
  town(r, t) {
    knock(r, r.sfx, t, 200, 0.55);
    notes(marimba, r, t + 0.12, [60, 67, 72, 76], 0.1, 0.32, 0.6);
  },
  castle(r, t) {
    knock(r, r.sfx, t, 130, 0.6);
    hiss(r, r.sfx, t, { f: 220, type: 'lowpass', d: 0.4, g: 0.35 });
    [[53, 60], [58, 65], [60, 67, 72, 77]].forEach((chord, i) => chord.forEach((m) =>
      tone(r, r.sfx, t + 0.15 + i * 0.22, { f: hz(m), type: 'sawtooth', lp: 1100, a: 0.04, d: i === 2 ? 0.9 : 0.25, g: 0.11 })));
  },
  card(r, t) { // paper flip
    hiss(r, r.sfx, t, { f: 900, to: 4200, q: 1.2, a: 0.04, d: 0.09, g: 0.45 });
    hiss(r, r.sfx, t + 0.15, { f: 2600, q: 0.8, d: 0.05, g: 0.5 });
  },
  coins(r, t) {
    [0, 0.06, 0.15, 0.2, 0.29].forEach((at, i) => {
      const f = [2093, 2637, 2349, 3136, 2793][i];
      tone(r, r.sfx, t + at, { f, d: 0.16, g: 0.17, a: 0.001 });
      tone(r, r.sfx, t + at, { f: f * 1.47, d: 0.07, g: 0.07, a: 0.001 });
    });
  },
  bear(r, t) { // friendly grumble in two breaths
    [[0, 0.45, 105, 82], [0.5, 0.65, 92, 68]].forEach(([at, d, f, to]) => {
      tone(r, r.sfx, t + at, { f, to, type: 'sawtooth', lp: 520, a: 0.08, d, g: 0.5, vib: [23, 14] });
      hiss(r, r.sfx, t + at, { f: 380, q: 2, a: 0.08, d, g: 0.2 });
    });
  },
  steal(r, t) { // swish and a sneaky slide down
    hiss(r, r.sfx, t, { f: 3000, to: 500, q: 2.5, a: 0.08, d: 0.2, g: 0.5 });
    tone(r, r.sfx, t + 0.18, { f: 660, to: 330, type: 'triangle', d: 0.28, g: 0.28 });
  },
  turn: (r, t) => { chime(r, r.sfx, t, 74, 0.25, 0.5); chime(r, r.sfx, t + 0.18, 81, 0.25, 0.9); },
  alarm: (r, t) => [0, 0.42].forEach((at) => notes(chime, r, t + at, [84, 79], 0.14, 0.27, 0.3)),
  offer: (r, t) => notes(kalimba, r, t, [69, 74, 73, 78], 0.09, 0.32, 0.4),
  deal(r, t) {
    knock(r, r.sfx, t, 500, 0.4);
    [65, 69, 72].forEach((m) => marimba(r, r.sfx, t + 0.1, m, 0.22, 0.3));
    [67, 72, 76].forEach((m) => marimba(r, r.sfx, t + 0.26, m, 0.24, 0.6));
  },
  no: (r, t) => [220, 185].forEach((f, i) => tone(r, r.sfx, t + i * 0.13, { f, to: f * 0.94, type: 'triangle', lp: 900, d: 0.16, g: 0.45 })),
  event(r, t) { // soft gong: something happens on the island
    [1, 1.5, 2.4, 3.1].forEach((k, i) => tone(r, r.sfx, t, { f: 196 * k, a: 0.02, d: 1.4 - i * 0.25, g: 0.3 / (i + 1) }));
    notes(chime, r, t + 0.25, [70, 75, 70], 0.2, 0.14, 0.5);
  },
  reveal(r, t) { // clouds lift
    hiss(r, r.sfx, t, { f: 500, to: 3500, q: 0.7, a: 0.45, d: 0.35, g: 0.25 });
    notes(chime, r, t + 0.3, [72, 74, 79, 84, 86], 0.08, 0.16, 0.6);
  },
  award(r, t) {
    duckMusic(r, t, 1.2);
    notes(marimba, r, t, [67, 67, 72], 0.13, 0.35, 0.3);
    [72, 76, 79].forEach((m) => chime(r, r.sfx, t + 0.45, m, 0.15, 0.9));
  },
  win(r, t) {
    duckMusic(r, t, 3);
    [[0, 67], [0.18, 72], [0.36, 76], [0.54, 79], [0.9, 77], [1.08, 81], [1.26, 84]].forEach(([at, m]) => {
      marimba(r, r.sfx, t + at, m, 0.3, 0.35);
      tone(r, r.sfx, t + at, { f: hz(m), type: 'sawtooth', lp: 1500, a: 0.03, d: 0.2, g: 0.08 });
    });
    [60, 67, 72, 76, 79, 84].forEach((m) => tone(r, r.sfx, t + 1.55, { f: hz(m), type: 'triangle', a: 0.05, d: 1.4, g: 0.09 }));
    notes(chime, r, t + 1.6, [88, 91, 96], 0.15, 0.1, 0.7);
  },
  lose(r, t) { // gentle consolation: sinks, then ends warm and major
    duckMusic(r, t, 2.6);
    notes(kalimba, r, t, [76, 74, 71], 0.34, 0.32, 0.7);
    kalimba(r, r.sfx, t + 1.15, 72, 0.32, 1.4);
    [53, 57, 60, 64].forEach((m) => tone(r, r.sfx, t + 1.15, { f: hz(m), type: 'triangle', a: 0.2, d: 1.4, g: 0.1 }));
  },
  magic(r, t) {
    [76, 79, 83, 86, 88, 91, 95].forEach((m, i) => chime(r, r.sfx, t + i * 0.055, m, 0.12, 0.45));
    tone(r, r.sfx, t, { f: 440, to: 1760, a: 0.3, d: 0.3, g: 0.07, vib: [9, 25] });
  },
  sheep(r, t) {
    tone(r, r.sfx, t, { f: 370, to: 330, type: 'sawtooth', lp: 1500, a: 0.05, d: 0.6, g: 0.3, vib: [11, 28] });
    tone(r, r.sfx, t, { f: 740, to: 660, type: 'square', lp: 1100, a: 0.08, d: 0.45, g: 0.06, vib: [11, 56] });
  },
  bottle(r, t) { // cork pop and two glugs
    tone(r, r.sfx, t, { f: 300, to: 1100, d: 0.07, g: 0.5, a: 0.002 });
    [[0.2, 260], [0.38, 330]].forEach(([at, f]) => tone(r, r.sfx, t + at, { f, to: f * 1.9, a: 0.02, d: 0.11, g: 0.4 }));
    hiss(r, r.sfx, t + 0.55, { f: 1200, to: 500, q: 1, a: 0.15, d: 0.35, g: 0.15 });
  },
  rain(r, t) {
    hiss(r, r.sfx, t, { f: 2500, type: 'highpass', q: 0.5, a: 0.4, d: 1.4, g: 0.16 });
    for (let i = 0; i < 26; i++) {
      const f = rnd(900, 2400);
      tone(r, r.sfx, t + rnd(0.05, 1.5), { f, to: f * 1.5, d: 0.035, g: rnd(0.05, 0.14), a: 0.002 });
    }
  },
};

// ---------- music: own tune, 8 eighths per bar, 8 bars per section ----------

// [bass note, three pad notes]
const F = [41, [57, 60, 65]], Dm = [38, [57, 62, 65]], Bb = [46, [58, 62, 65]], C = [36, [55, 60, 64]],
  Am = [45, [57, 60, 64]], Gm = [43, [55, 58, 62]];
const PART = {
  day: { a: [F, Dm, Bb, C, F, Am, Bb, C], b: [Dm, Am, Bb, F, Gm, Dm, Bb, C] },
  night: { a: [Dm, Bb, F, C, Dm, Gm, Bb, Am], b: [Bb, C, Am, Dm, Gm, Am, Bb, C] },
};
const FORM = ['a', 'a', 'rest', 'b', 'a', 'rest', 'b', 'rest'];
const SCALE = [65, 67, 69, 72, 74, 77, 79, 81, 84]; // F pentatonic: fits every chord above
// recurring motifs: [eighth, scale index]
const MOTIF = {
  hop: [[0, 2], [2, 3], [3, 4], [6, 3]],
  sway: [[0, 5], [3, 4], [4, 3], [6, 2]],
  climb: [[1, 0], [2, 2], [4, 3], [5, 5]],
  rest: [[0, 3], [4, 1]],
  ask: [[2, 4], [4, 6], [6, 5]],
};
const PHRASE = {
  a: ['hop', null, 'sway', 'rest', 'hop', null, 'climb', 'rest'],
  b: ['climb', 'ask', null, 'sway', 'climb', 'ask', 'sway', null],
};

function musicStep(r, t, eighth) {
  const step = r.step, pos = step % 8, bar = Math.floor(step / 8);
  if (pos === 0) r.mode = r.night; // day/night changes on the bar line
  const night = r.mode, out = r.duck;
  const section = FORM[Math.floor(bar / 8) % FORM.length];
  const chords = PART[night ? 'night' : 'day'][section === 'rest' ? 'a' : section];
  const [root, pad] = chords[bar % 8];
  const long = eighth * 8;

  if (pos === 0) pad.forEach((m) => tone(r, out, t, { f: hz(m), type: 'triangle', lp: night ? 800 : 1300, a: long * 0.3, d: long * 0.8, g: 0.022 }));
  if (pos === 0 || (pos === 4 && section !== 'rest' && !night))
    tone(r, out, t, { f: hz(pos ? root + 7 : root), type: 'triangle', lp: 500, a: 0.02, d: night ? long * 0.7 : long * 0.4, g: 0.085 });
  if (section === 'rest') { // only a few drops of melody
    if (pos === 4 && bar % 2) kalimba(r, out, t, pad[bar % 3] + 12, 0.04, 1.6);
    return;
  }
  const name = PHRASE[section][bar % 8];
  if (name) for (const [at, i] of MOTIF[name]) {
    if (at !== pos || (night && at % 2)) continue;
    // slight variation on later passes so it does not feel looped
    const k = bar >= 8 && at === 6 && bar % 4 === 0 ? i + 1 : i;
    kalimba(r, out, t + rnd(0, 0.012), SCALE[k] - (night ? 12 : 0), rnd(0.065, 0.085), night ? 1.6 : 0.9);
  }
  if (!night && pos % 2 === 1 && Math.random() < 0.18) marimba(r, out, t, pad[Math.floor(rnd(0, 3))] + 12, 0.028, 0.3);
  if (night && pos === 6 && Math.random() < 0.25) chime(r, out, t, SCALE[Math.floor(rnd(3, 8))] + 12, 0.022, 2); // star
}

// ---------- ambience ----------

function startSea(r, t) {
  const { ctx } = r;
  const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), swell = ctx.createGain(), lfo = ctx.createOscillator(), depth = ctx.createGain();
  src.buffer = r.noise;
  src.loop = true;
  filter.frequency.value = 420;
  swell.gain.value = 0.04;
  lfo.frequency.value = 0.11; // one wave every 9 s
  depth.gain.value = 0.028;
  src.connect(filter).connect(swell).connect(r.amb);
  lfo.connect(depth).connect(swell.gain);
  run(src, [filter, swell], t, 1e9);
  run(lfo, [depth], t, 1e9);
  r.sea = [src, lfo];
}

function critters(r, until) {
  const now = r.ctx.currentTime;
  if (r.night) {
    while (r.cricket < until) {
      const t = Math.max(r.cricket, now), f = rnd(4100, 4300);
      for (let i = 0; i < 3; i++) tone(r, r.amb, t + i * 0.055, { f, d: 0.03, g: 0.012, a: 0.008 });
      r.cricket = t + (Math.random() < 0.15 ? rnd(2, 4) : rnd(0.7, 1));
    }
  } else {
    while (r.bird < until) {
      const t = Math.max(r.bird, now), f = rnd(2200, 3400), n = Math.floor(rnd(2, 5));
      for (let i = 0; i < n; i++) tone(r, r.amb, t + i * 0.13, { f: f * rnd(0.95, 1.05), to: f * rnd(1.15, 1.45), d: 0.07, g: 0.018, a: 0.02 });
      r.bird = t + rnd(5, 14);
    }
  }
}

// Lookahead scheduler: call regularly; creates only what starts within the next `ahead` seconds.
function tick(r, ahead = 0.6) {
  const now = r.ctx.currentTime;
  if (!r.on.music) { r.next = 0; return; }
  if (!r.sea) startSea(r, now);
  if (r.next < now) { r.next = now + 0.05; r.step -= r.step % 8; } // (re)start on a bar line
  while (r.next < now + ahead) {
    const eighth = 60 / ((r.step % 8 ? r.mode : r.night) ? 58 : 74) / 2;
    musicStep(r, r.next, eighth);
    r.next += eighth;
    r.step++;
  }
  critters(r, now + ahead);
}

function setRig(r, opts) {
  const t = r.ctx.currentTime;
  for (const key of ['sfx', 'music']) {
    if (opts[key] === undefined) continue;
    r.on[key] = !!opts[key];
    const p = r[key].gain;
    p.cancelScheduledValues(t);
    p.setValueAtTime(p.value, t);
    p.linearRampToValueAtTime(r.on[key] ? 1 : 0, t + 0.6);
  }
  if (!r.on.music && r.sea) { r.sea.forEach((n) => n.stop(t + 0.65)); r.sea = null; }
}

// ---------- live player ----------

let rig = null, timer = 0, unlockedAt = 0;
const wanted = { sfx: true, music: true }, last = {};
let isNight = false;

const hidden = () => typeof document !== 'undefined' && document.hidden;
const resume = () => {
  if (rig && !hidden() && rig.ctx.state !== 'running') rig.ctx.resume()?.catch(() => {});
};

function wake() {
  if (!rig || hidden()) return;
  resume();
  if (!timer) timer = setInterval(() => { if (rig.ctx.state === 'running') tick(rig); }, 150);
}

function sleep() {
  clearInterval(timer);
  timer = 0;
  rig?.ctx.suspend()?.catch(() => {});
}

export const sound = {
  unlock() {
    try {
      if (!rig) {
        const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!AC) return;
        rig = createRig(new AC({ latencyHint: 'interactive' }));
        rig.night = rig.mode = isNight;
        setRig(rig, wanted);
        const blip = rig.ctx.createBufferSource(); // older iOS needs a sound inside the gesture
        blip.buffer = rig.ctx.createBuffer(1, 1, 22050);
        blip.connect(rig.ctx.destination);
        blip.start(0);
        document.addEventListener('visibilitychange', () => (hidden() ? sleep() : wake()));
        document.addEventListener('touchend', resume, { passive: true }); // after an iOS interruption
        document.addEventListener('pointerup', resume, { passive: true });
        rig.ctx.addEventListener('statechange', () => { if (rig.ctx.state === 'interrupted') resume(); });
      }
      unlockedAt = Date.now();
      wake();
    } catch { /* no sound on this device: the game goes on */ }
  },
  play(name) {
    try {
      if (!rig || !rig.on.sfx || hidden() || !Object.hasOwn(SFX, name)) return;
      if (rig.ctx.state !== 'running' && Date.now() - unlockedAt > 500) return; // never queue up old sounds
      const t = rig.ctx.currentTime;
      if (t - last[name] < 0.07) return;
      last[name] = t;
      SFX[name](rig, t + 0.01);
    } catch { /* ignore */ }
  },
  set(opts = {}) {
    try {
      for (const key of ['sfx', 'music']) if (opts[key] !== undefined) wanted[key] = !!opts[key];
      if (rig) setRig(rig, opts);
    } catch { /* ignore */ }
  },
  night(on) {
    isNight = !!on;
    if (rig) rig.night = isNight;
  },
};

export const _lab = { createRig, tick, setRig, SFX };
