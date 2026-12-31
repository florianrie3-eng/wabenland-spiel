// Draws all number badges, harbour signs and soft dots into one picture (8 x 4 cells) for the 3D core.
const FONT = '"Baloo 2", sans-serif', EDGE = [...Array(6)].map((_, k) => (-90 + 60 * k) * Math.PI / 180);
const pt = (R, k) => [Math.cos(EDGE[k % 6]) * R, Math.sin(EDGE[k % 6]) * R];
function hexPath(g, R, r) { g.beginPath(); const p = EDGE.map((_, k) => pt(R, k)), m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.moveTo(...m(p[5], p[0])); p.forEach((q, i) => { const e = m(q, p[(i + 1) % 6]); g.arcTo(...q, ...e, r); g.lineTo(...e); }); g.closePath(); }
function number(g, n) { // the more edges are lit, the more often the number is rolled
  const hot = n === 6 || n === 8, luck = 6 - Math.abs(7 - n); g.lineJoin = g.lineCap = 'round'; g.shadowColor = 'rgba(70,35,5,.5)'; g.shadowBlur = 14; g.shadowOffsetY = 7; hexPath(g, 104, 26); g.fillStyle = '#fff6df'; g.fill(); g.shadowColor = 'transparent'; g.lineWidth = 5; g.strokeStyle = '#e2b769'; g.stroke(); g.lineWidth = 13;
  for (let k = 0; k < 6; k++) { const a = pt(87, k), b = pt(87, k + 1), l = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; g.strokeStyle = k < luck ? (hot ? '#e2413a' : '#f0a01f') : '#ecdcb8'; g.beginPath(); g.moveTo(...l(.17)); g.lineTo(...l(.83)); g.stroke(); }
  g.fillStyle = hot ? '#c9271f' : '#4c2c17'; g.font = `800 104px ${FONT}`; g.textBaseline = 'middle'; g.fillText(n, 0, 9);
}
function sign(g, a, b, sea) { g.shadowColor = 'rgba(0,40,60,.4)'; g.shadowBlur = 10; g.shadowOffsetY = 5; g.beginPath(); g.moveTo(0, -62); for (const [x, y, X, Y] of [[98, -62, 98, 0], [98, 60, 0, 60], [-98, 60, -98, 0], [-98, -62, 0, -62]]) g.arcTo(x, y, X, Y, 30); g.closePath(); g.fillStyle = sea ? '#e4f6fb' : '#fff6df'; g.fill(); g.shadowColor = 'transparent'; g.textBaseline = 'alphabetic'; g.fillStyle = '#4c2c17'; g.font = `800 64px ${FONT}`; g.fillText(a, 0, -4); g.fillStyle = sea ? '#1c6f8e' : '#9a5b22'; g.font = `700 44px ${FONT}`; g.fillText(b, 0, 41); }
function dot(g, stops) { const r = g.createRadialGradient(0, 0, 0, 0, 0, 124); for (const [t, a] of stops) r.addColorStop(t, `rgba(255,255,255,${a})`); g.fillStyle = r; g.fillRect(-128, -128, 256, 256); }
export function makeAtlas() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const g = c.getContext('2d'); g.textAlign = 'center'; const at = (i, f) => { g.save(); g.translate((i % 8) * 256 + 128, (i >> 3) * 256 + 128); f(); g.restore(); };
  for (let n = 2; n <= 12; n++) if (n !== 7) at(n - 2, () => number(g, n));
  at(11, () => sign(g, '3:1', 'alles')); ['Holz', 'Lehm', 'Wolle', 'Korn', 'Erz'].forEach((w, i) => at(12 + i, () => sign(g, '2:1', w))); [4, 5, 9, 10, 8].forEach((n, i) => at(17 + i, () => sign(g, n, 'Fisch', true)));
  at(24, () => sign(g, '?', 'Fisch', true)); at(22, () => dot(g, [[0, 1], [.6, .85], [1, 0]])); at(23, () => dot(g, [[0, 1], [.25, .45], [.6, .1], [1, 0]])); return c;
}
