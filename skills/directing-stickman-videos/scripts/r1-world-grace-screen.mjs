// R1 · grace-remains ep19 "The Screen": everything you've ever done plays on a small TV floating above your head (warm light, never cold blue).
// Mr. Pratt "jogs" (his screen: the couch), Mrs. Lowe "baked" the pie (her screen: the store), Danny has the worst screen in town; a father waits at the gate
// of the house on the hill (his own screen only ever shows a man at a gate looking down a road) and, when he sees an umbrella far down the road, runs.
// New: SETS gsrStreet {season: summer|autumn|winter|spring}; PROPS tvG (the screen above an actor's head, with ~20 pictogram scenes), coatFlyG, hatLooseG,
// paperG, pieG, sillScG, weatherG (leaves / snow / petals at the gate), verseScG (the verse card in SCREEN space, so it survives camera zooms).
// Registered into SETS/PROPS on import. NOTHING existing in the engine is edited.
import {Path2D} from '@napi-rs/canvas';
import {INK, mix, dark, light} from './r1-rig.mjs';
import {SETS, PROPS} from './r1-world.mjs';
import {fs, rr, el, poly, hashN, glow, olive, sky, cobbles, WARM} from './r1-world-grace.mjs';
import './r1-world-grace-bell.mjs';     // hatG, apronG
import './r1-world-grace-clouds.mjs';   // umbrellaG
import './r1-world-grace-sign.mjs';     // verseG

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeBack = k => { k = clamp(k); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const circ = (x, y, r) => el(x, y, r, r);

// ------------------------------------------------------------------ geometry shared by the plate, the screens and the episode
export const GY = 1330;                       // ground line of the village street
export const GATE = {x: 625, y: 1082};         // the gate of the house on the hill (ground centre): the SAME object in the plate and in the father's screen
const ROAD = [[625, 1082], [662, 1136], [588, 1190], [650, 1256], [606, 1330]];   // centreline of the road down from the gate (x, y)
export const roadAt = u => { // u 0..1 along the road (gate -> street): [x, y]
  const n = ROAD.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i, a = ROAD[i], b = ROAD[i + 1], q = ease(k) * 0.5 + k * 0.5;
  return [lerp(a[0], b[0], q), lerp(a[1], b[1], q)];
};
const SEAS = {
  summer: {hill: '#b4b565', hillD: '#98a04f', far: '#dcb67e', leaf: '#7c8f4a', leafD: '#5f7339', trunk: '#7b5a3a', flowers: false, snow: false},
  autumn: {hill: '#d2a95a', hillD: '#b98a40', far: '#dca872', leaf: '#d9772e', leafD: '#b4571f', trunk: '#7b5a3a', flowers: false, snow: false},
  winter: {hill: '#f6eedd', hillD: '#e6d8bb', far: '#f0e2c4', leaf: '#f3e9d4', leafD: '#d9c9a6', trunk: '#6b4a2e', flowers: false, snow: true},
  spring: {hill: '#bccb6c', hillD: '#9fb257', far: '#e2c185', leaf: '#8fae52', leafD: '#6f9040', trunk: '#7b5a3a', flowers: true, snow: false},
};

// ------------------------------------------------------------------ the gate (stone posts, an open plank leaf): origin = ground centre
function gateShape(ctx, x, y, s = 1, S = SEAS.summer) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.lineJoin = 'round';
  const gap = 104;
  fs(ctx, rr(-gap / 2 - 22, -92, 22, 96, 3), '#dccaa2', 4.5); fs(ctx, rr(gap / 2, -92, 22, 96, 3), '#dccaa2', 4.5);
  fs(ctx, rr(-gap / 2 - 27, -104, 32, 14, 3), '#c9b184', 4); fs(ctx, rr(gap / 2 - 5, -104, 32, 14, 3), '#c9b184', 4);
  ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 2; for (const px of [-gap / 2 - 18, gap / 2 + 4]) { ctx.beginPath(); ctx.moveTo(px, -60); ctx.lineTo(px + 14, -60); ctx.moveTo(px, -30); ctx.lineTo(px + 14, -30); ctx.stroke(); }
  const A = [-gap / 2, -14], B = [-gap / 2 - 52, 0], C = [-gap / 2 - 52, -58], D = [-gap / 2, -76];
  fs(ctx, poly([A, B, C, D]), '#9a6a3a', 4);   // the leaf, swung open toward us
  ctx.strokeStyle = INK; ctx.lineWidth = 3; for (const k of [0.34, 0.68]) { ctx.beginPath(); ctx.moveTo(lerp(D[0], C[0], k), lerp(D[1], C[1], k)); ctx.lineTo(lerp(A[0], B[0], k), lerp(A[1], B[1], k)); ctx.stroke(); }
  if (S.snow) { ctx.fillStyle = '#fffaf0'; ctx.fill(rr(-gap / 2 - 27, -108, 32, 8, 3)); ctx.fill(rr(gap / 2 - 5, -108, 32, 8, 3)); }
  ctx.restore();
}
function cottageSc(ctx, x, w, top, base, wall, {roof = WARM.roof, wins = [], door = null, snow = false} = {}) {
  fs(ctx, rr(x, top, w, base - top, 4), wall, 6);
  ctx.fillStyle = dark(wall, 0.07); for (let i = 0; i < 6; i++) ctx.fill(el(x + 30 + hashN(x + i) * (w - 60), top + 70 + hashN(i + x * 2) * (base - top - 150), 22, 10));
  const rp = poly([[x - 26, top + 6], [x + w / 2, top - 130], [x + w + 26, top + 6]]); fs(ctx, rp, roof, 6);
  ctx.strokeStyle = dark(roof, 0.2); ctx.lineWidth = 4; for (let i = 1; i < 6; i++) { const k = i / 6; ctx.beginPath(); ctx.moveTo(x - 26 + k * (w / 2 + 26), top + 6 - k * 136); ctx.lineTo(x + w + 26 - k * (w / 2 + 26), top + 6 - k * 136); ctx.stroke(); }
  if (snow) { ctx.fillStyle = 'rgba(255,250,240,.9)'; ctx.fill(poly([[x - 20, top + 2], [x + w / 2, top - 120], [x + w + 20, top + 2], [x + w + 10, top - 6], [x + w / 2, top - 108], [x - 10, top - 6]])); }
  for (const [wx, wy, ww, wh] of wins) {
    fs(ctx, rr(wx - 8, wy - 8, ww + 16, wh + 16, 8), WARM.cream, 4); fs(ctx, rr(wx, wy, ww, wh, 4), '#5a4046', 4); ctx.fillStyle = 'rgba(255,214,150,.35)'; ctx.fillRect(wx + 2, wy + 2, ww - 4, wh * 0.4);
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.moveTo(wx, wy + wh / 2); ctx.lineTo(wx + ww, wy + wh / 2); ctx.stroke();
    fs(ctx, rr(wx - 10, wy + wh + 6, ww + 20, 22, 5), '#9a5a34', 3); for (let i = 0; i < 4; i++) fs(ctx, el(wx + 8 + i * Math.max(14, ww / 4), wy + wh + 2, 10, 9), ['#e2574c', '#f4b942', '#e2574c', '#f08a5d'][i], 3);
  }
  if (door) { const [dx, dw] = door, dy = base - 190, d = new Path2D(); d.moveTo(dx, base); d.lineTo(dx, dy + dw / 2); d.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0); d.lineTo(dx + dw, base); d.closePath(); fs(ctx, d, '#8a5a36', 5); ctx.fillStyle = WARM.gold; ctx.fill(el(dx + dw - 18, dy + 112, 6, 6)); }
}
function treeSc(ctx, x, y, s, S) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  const t = new Path2D(); t.moveTo(-14, 0); t.quadraticCurveTo(-4, -120, -30, -220); t.lineTo(-10, -225); t.quadraticCurveTo(14, -130, 16, 0); t.closePath(); fs(ctx, t, S.trunk, 6);
  for (const [dx, dy, r] of [[-60, -250, 70], [20, -290, 80], [80, -230, 62], [-10, -200, 60]]) fs(ctx, el(dx, dy, r, r * 0.72), S.snow ? '#fbf5e6' : S.leaf, 6);
  ctx.fillStyle = S.leafD; if (!S.snow) for (const [dx, dy] of [[-50, -240], [30, -300], [70, -220], [0, -260]]) ctx.fill(el(dx, dy, 22, 10, 0.4));
  if (S.flowers) { ctx.fillStyle = '#f7b8c8'; for (const [dx, dy] of [[-70, -262], [-30, -236], [10, -310], [40, -270], [86, -236], [60, -206], [-12, -214]]) ctx.fill(circ(dx, dy, 8)); }
  ctx.restore();
}

// ------------------------------------------------------------------ the street plate
Object.assign(SETS, {
  // The village street, by day: left houses, Mrs. Lowe's house (window at x 860..1020), cobbles; at the end of the street a hill with the road winding up to the gate.
  gsrStreet({season = 'summer'} = {}) {
    const S = SEAS[season] || SEAS.summer;
    return ctx => {
      sky(ctx, 'gold', GY);
      ctx.fillStyle = 'rgba(255,248,226,.55)'; for (const [cx, cy, rx, ry] of [[200, 330, 150, 34], [720, 250, 190, 40], [940, 470, 120, 26]]) ctx.fill(el(cx, cy, rx, ry));
      fs(ctx, poly([[0, 1130], [150, 1080], [330, 1118], [520, 1052], [760, 1100], [920, 1046], [1080, 1100], [1080, GY], [0, GY]]), S.far, 4);
      const hill = new Path2D(); hill.moveTo(240, GY); hill.bezierCurveTo(360, 1250, 450, 1120, 540, 1076); hill.bezierCurveTo(590, 1056, 660, 1056, 720, 1078); hill.bezierCurveTo(830, 1120, 920, 1250, 1010, GY); hill.closePath(); fs(ctx, hill, S.hill, 5);
      ctx.save(); ctx.clip(hill); ctx.fillStyle = S.hillD; ctx.globalAlpha = 0.55; for (let i = 0; i < 9; i++) ctx.fill(el(300 + hashN(i * 3.7) * 700, 1130 + hashN(i * 5.1) * 200, 70 + hashN(i) * 60, 10 + hashN(i + 3) * 6)); ctx.globalAlpha = 1; ctx.restore();
      const pts = []; for (let i = 0; i <= 30; i++) { const [x, y] = roadAt(i / 30), w = 20 + (y - 1082) * 0.17; pts.push([x, y, w]); }
      const rd = new Path2D(); rd.moveTo(pts[0][0] - pts[0][2], pts[0][1]); pts.forEach(p => rd.lineTo(p[0] - p[2], p[1])); for (let i = pts.length - 1; i >= 0; i--) rd.lineTo(pts[i][0] + pts[i][2], pts[i][1]); rd.closePath();
      ctx.fillStyle = S.snow ? '#fffaf0' : '#ecd9ab'; ctx.fill(rd); ctx.strokeStyle = 'rgba(42,33,30,.8)'; ctx.lineWidth = 4; ctx.stroke(rd);
      ctx.fillStyle = S.snow ? '#efe4cc' : '#d9bf88'; for (let i = 3; i < 30; i += 4) { const p = pts[i]; ctx.fill(el(p[0] + (i % 8 ? 6 : -8), p[1], 7 + i * 0.3, 2.6)); }
      ctx.strokeStyle = INK; for (const side of [-1, 1]) { const x0 = GATE.x + side * 70; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x0, GATE.y - 34); ctx.lineTo(x0 + side * 120, GATE.y - 16); ctx.moveTo(x0, GATE.y - 14); ctx.lineTo(x0 + side * 120, GATE.y + 4); ctx.stroke();
        for (let k = 0; k < 4; k++) { const px = x0 + side * k * 38, py = GATE.y - 36 + k * 5; fs(ctx, rr(px - 4, py, 8, 50, 2), '#a9743f', 3); } }
      cottageSc(ctx, 700, 112, 1000, 1078, WARM.plaster[3], {wins: [[722, 1018, 26, 30]], snow: S.snow});
      treeSc(ctx, 500, 1116, 0.42, S);
      gateShape(ctx, GATE.x, GATE.y, 1, S);
      if (S.flowers) for (let i = 0; i < 18; i++) { const x = 330 + hashN(i * 2.3) * 600, y = 1160 + hashN(i * 4.1) * 160; if (Math.abs(x - roadAt((y - 1082) / 248)[0]) > 55) fs(ctx, circ(x, y, 5), ['#f7b8c8', '#fff2c2', '#f08a5d'][i % 3], 2); }
      cottageSc(ctx, -110, 360, 790, GY, WARM.plaster[0], {wins: [[-40, 900, 90, 120], [110, 900, 90, 120]], snow: S.snow}); fs(ctx, rr(-10, 1210, 220, 60, 4), '#d9b27a', 4);
      cottageSc(ctx, 250, 270, 900, GY, WARM.plaster[3], {wins: [[290, 960, 70, 100]], door: [400, 90], snow: S.snow});
      cottageSc(ctx, 740, 420, 800, GY, WARM.plaster[2], {wins: [], snow: S.snow});
      fs(ctx, rr(852, 932, 176, 266, 12), WARM.cream, 6); fs(ctx, rr(860, 940, 160, 250, 6), '#7a5a46', 4); ctx.fillStyle = 'rgba(255,214,150,.4)'; ctx.fillRect(862, 942, 156, 110);
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(940, 940); ctx.lineTo(940, 1190); ctx.stroke();
      treeSc(ctx, 40, GY + 20, 1.0, S); treeSc(ctx, 1040, GY + 40, 0.9, S);
      cobbles(ctx, GY, S.snow ? '#e8dcc2' : '#dcc29a', false);
      glow(ctx, 540, 1100, 760, 0.1, '255,226,170');
    };
  },
});

// FRONT prop: the wall and the sill under Mrs. Lowe's window (she stands behind it)
function sillScG(ctx) {
  ctx.save(); ctx.lineJoin = 'round';
  ctx.fillStyle = WARM.plaster[2]; ctx.fillRect(826, 1196, 228, GY - 1196);
  ctx.fillStyle = dark(WARM.plaster[2], 0.07); for (const [x, y] of [[870, 1260], [980, 1290], [910, 1220]]) ctx.fill(el(x, y, 22, 9));
  fs(ctx, rr(836, 1186, 208, 24, 6), '#cdb58a', 5); fs(ctx, rr(846, 1208, 188, 34, 6), '#9a5a34', 4);
  for (let i = 0; i < 5; i++) fs(ctx, el(868 + i * 36, 1202, 14, 13), ['#e2574c', '#f4b942', '#e2574c', '#f08a5d', '#e2574c'][i], 3);
  ctx.restore();
}

// ------------------------------------------------------------------ small people for the pictograms
const L = 2.2;
const limb = (ctx, a, b, w, col) => { ctx.lineCap = 'round'; for (const [ww, c] of [[w + L * 0.9, INK], [w, col]]) { ctx.strokeStyle = c; ctx.lineWidth = ww; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); } };
// a pictogram person, origin = feet, h = height. angles: 0 = arm hanging, + outward/up, - across/up.
function mini(ctx, x, y, h, o = {}) {
  const {coat = '#2f7f86', pants = '#5a4a3a', skin = '#e3b38e', hair = null, hat = null, aL = 10, aR = 10, lean = 0, bob = 0, rot = 0, sit = 0, mouth = 'smile', flip = 1, walk = null, legSp = 7, eye = [0, 0]} = o;
  const u = h / 100; ctx.save(); ctx.translate(x, y + bob); ctx.rotate(rot * Math.PI / 180); ctx.scale(flip, 1); ctx.lineJoin = 'round';
  if (sit) { limb(ctx, [-4 * u, -34 * u], [-16 * u, -26 * u], 8 * u, pants); limb(ctx, [4 * u, -34 * u], [16 * u, -26 * u], 8 * u, pants); limb(ctx, [-16 * u, -26 * u], [-18 * u, -2 * u], 7 * u, pants); limb(ctx, [16 * u, -26 * u], [18 * u, -2 * u], 7 * u, pants); }
  else { const w = walk == null ? 0 : Math.sin(walk) * 8 * u; limb(ctx, [-3 * u, -38 * u], [-legSp * u + w, 0], 8 * u, pants); limb(ctx, [3 * u, -38 * u], [legSp * u - w, 0], 8 * u, pants); }
  ctx.save(); ctx.translate(0, -38 * u); ctx.rotate(lean * Math.PI / 180); ctx.translate(0, 38 * u);
  fs(ctx, rr(-11 * u, -72 * u, 22 * u, 36 * u, 7 * u), coat, L * 0.9);
  const arm = (sg, deg) => { const a = deg * Math.PI / 180, S0 = [sg * 11 * u, -67 * u], E = [S0[0] + sg * Math.sin(a) * 25 * u, S0[1] + Math.cos(a) * 25 * u]; limb(ctx, S0, E, 5.4 * u, coat); fs(ctx, circ(E[0], E[1], 3.3 * u), skin, L * 0.7); };
  arm(-1, aL); arm(1, aR);
  fs(ctx, circ(0, -83 * u, 10 * u), skin, L * 0.9);
  if (hair) { ctx.fillStyle = hair; const hp = new Path2D(); hp.arc(0, -85 * u, 10.4 * u, Math.PI * 1.02, Math.PI * 1.98); hp.closePath(); ctx.fill(hp); ctx.strokeStyle = INK; ctx.lineWidth = L * 0.6; ctx.stroke(hp); }
  if (hat) { fs(ctx, el(0, -92 * u, 14 * u, 3.4 * u), hat, L * 0.8); const c = new Path2D(); c.moveTo(-8.4 * u, -92 * u); c.bezierCurveTo(-9 * u, -104 * u, 9 * u, -104 * u, 8.4 * u, -92 * u); c.closePath(); fs(ctx, c, hat, L * 0.8); }
  ctx.fillStyle = INK; ctx.fill(circ(-3.6 * u + eye[0], -84 * u + eye[1], 1.3 * u)); ctx.fill(circ(3.6 * u + eye[0], -84 * u + eye[1], 1.3 * u));
  ctx.strokeStyle = INK; ctx.lineWidth = L * 0.55; ctx.beginPath();
  if (mouth === 'smile') ctx.arc(0, -80.6 * u, 3.6 * u, 0.2, Math.PI - 0.2); else if (mouth === 'o') ctx.arc(0, -78.4 * u, 2.2 * u, 0, 7); else if (mouth === 'sad') ctx.arc(0, -77 * u, 3.4 * u, Math.PI + 0.3, -0.3); else { ctx.moveTo(-3 * u, -78.4 * u); ctx.lineTo(3 * u, -78.4 * u); }
  ctx.stroke();
  ctx.restore(); ctx.restore();
}
const handAt = (x, y, h, sg, deg, lean = 0) => { const u = h / 100, a = deg * Math.PI / 180, th = lean * Math.PI / 180, sx = sg * 11 * u, sy = -67 * u, ex = sx + sg * Math.sin(a) * 25 * u, ey = sy + Math.cos(a) * 25 * u, dy = ey + 38 * u, dx = ex;
  return [x + dx * Math.cos(th) - dy * Math.sin(th), y - 38 * u + dx * Math.sin(th) + dy * Math.cos(th)]; };
const sackShape = (ctx, x, y, s = 1, full = 1) => { ctx.save(); ctx.translate(x, y); ctx.scale(s, s); const p = new Path2D(); p.moveTo(-9, -4); p.quadraticCurveTo(-13, 8, -8, 12); p.quadraticCurveTo(0, 15, 8, 12); p.quadraticCurveTo(13, 8, 9, -4); p.quadraticCurveTo(5, -9, 6, -12); p.lineTo(-6, -12); p.quadraticCurveTo(-5, -9, -9, -4); p.closePath();
  fs(ctx, p, full ? '#b98a4e' : '#c9a574', 1.8); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(6, -9); ctx.stroke(); if (full) { ctx.fillStyle = '#ffd05a'; ctx.font = '12px GraceCaption'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 0, 3); } ctx.restore(); };
const coinDot = (ctx, x, y, r = 3) => { fs(ctx, circ(x, y, r), '#ffcf4a', 1.5); ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fill(circ(x - r * 0.3, y - r * 0.3, r * 0.3)); };
const miniGate = (ctx, x, y, s = 0.5) => gateShape(ctx, x, y, s, SEAS.summer);

// ------------------------------------------------------------------ the pictograms: a box 100 × 85 centred on the origin (x ±50, y ±42); t = seconds in the scene
const bgS = (ctx, a = '#ffe6a2', b = '#fff0c8', ground = null) => { const g = ctx.createLinearGradient(0, -43, 0, 43); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(-52, -44, 104, 88);
  if (ground) { ctx.fillStyle = ground; ctx.fillRect(-52, 22, 104, 24); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-52, 22); ctx.lineTo(52, 22); ctx.stroke(); } };
const donutAt = (ctx, x, y, r = 5, bite = 0) => { fs(ctx, circ(x, y, r), '#f4a6b8', 1.8); ctx.fillStyle = '#ffe9c4'; ctx.fill(circ(x, y, r * 0.38)); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.stroke(circ(x, y, r * 0.38)); ctx.fillStyle = '#fff'; for (let i = 0; i < 5; i++) ctx.fillRect(x + Math.cos(i * 1.3) * r * 0.7 - 0.5, y + Math.sin(i * 1.3) * r * 0.7 - 0.5, 1.8, 1); if (bite) { ctx.fillStyle = '#ffe6a2'; ctx.fill(circ(x + r * 0.9, y - r * 0.3, r * 0.45)); } };
const SCN = {
  couch(ctx, t) {
    bgS(ctx, '#ffe29a', '#ffeebb', '#e6c288');
    fs(ctx, rr(-38, -6, 76, 30, 9), '#b4552f', 2); fs(ctx, rr(-42, 8, 14, 26, 6), '#c4643a', 2); fs(ctx, rr(28, 8, 14, 26, 6), '#c4643a', 2);
    const q = (t % 2.8) / 2.8, up = q < 0.25 ? ease(q / 0.25) : q < 0.55 ? 1 : 1 - ease((q - 0.55) / 0.3), bite = q > 0.3 && q < 0.5 ? 1 : 0;
    const aR = lerp(40, -138, up), aL = 6;
    mini(ctx, 0, 30, 70, {coat: '#2f7f86', pants: '#2f7f86', sit: 1, aL, aR, mouth: bite ? 'o' : 'smile', eye: [0, 0.4], bob: Math.sin(t * 3) * 0.3});
    const [hx, hy] = handAt(0, 30, 70, 1, aR); donutAt(ctx, hx + 2, hy - 2, 5, q > 0.5 && q < 0.8 ? 1 : 0);
    fs(ctx, rr(-40, 26, 80, 6, 3), '#a0603a', 1.8);
    for (const [dx, dy] of [[30, -26], [36, -18]]) { ctx.fillStyle = 'rgba(80,60,40,.5)'; ctx.font = '9px GraceCaption'; ctx.fillText('z', dx, dy - Math.sin(t * 2 + dx) * 2); }
    fs(ctx, rr(-48, 14, 14, 10, 3), '#fff', 1.5); donutAt(ctx, -41, 11, 4);
  },
  store(ctx, t) {
    bgS(ctx, '#ffe6a2', '#fff0c8', '#e3b97a');
    for (let i = 0; i < 6; i++) fs(ctx, poly([[-50 + i * 17, -44], [-33 + i * 17, -44], [-33 + i * 17, -28], [-41.5 + i * 17, -22], [-50 + i * 17, -28]]), i % 2 ? '#fff4dc' : '#c4643a', 1.6);
    fs(ctx, rr(-48, 6, 96, 26, 3), '#a9743f', 2); ctx.fillStyle = INK; ctx.font = '11px GraceCaption'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('SHOP', 0, -36);
    const q = (t % 3.2) / 3.2, slide = ease((q - 0.55) / 0.3) * 38 * (q < 0.9 ? 1 : 0), pieX = 30 - slide, aR = lerp(14, 78, ease(q / 0.22)) * (q < 0.5 ? 1 : lerp(1, 0.25, ease((q - 0.5) / 0.2)));
    mini(ctx, -26, 36, 66, {coat: '#c98f5a', pants: '#c98f5a', hair: '#bdb8ae', aL: 8, aR, mouth: 'smile'});
    if (q > 0.12 && q < 0.5) { const [hx, hy] = handAt(-26, 36, 66, 1, aR); coinDot(ctx, hx + 2, q < 0.38 ? hy : lerp(hy, 16, ease((q - 0.38) / 0.12)), 3); }
    fs(ctx, rr(-48, 6, 96, 9, 2), '#c28650', 2);
    ctx.save(); ctx.translate(pieX, 3); fs(ctx, poly([[-13, 0], [13, 0], [10, 8], [-10, 8]]), '#c9ccd2', 1.6); fs(ctx, el(0, -2, 14, 6), '#e0a24a', 1.8); ctx.strokeStyle = '#9a6a2a'; ctx.lineWidth = 1.1; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 4 - 3, -6); ctx.lineTo(i * 4 + 3, 2); ctx.moveTo(i * 4 + 3, -6); ctx.lineTo(i * 4 - 3, 2); ctx.stroke(); } ctx.restore();
    ctx.save(); ctx.translate(30, -12); ctx.rotate(Math.sin(t * 2.2) * 0.12); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(0, -6); ctx.stroke(); fs(ctx, poly([[-9, -6], [9, -6], [9, 10], [0, 14], [-9, 10]]), '#fffaf0', 1.8); ctx.fillStyle = '#d6402c'; ctx.font = '12px GraceCaption'; ctx.fillText('$7', 0, 3); ctx.restore();
  },
  gate(ctx, t) {   // the father's screen: ALWAYS this scene, a man at a gate looking down a road
    bgS(ctx, '#ffd98c', '#fff0c8'); ctx.fillStyle = '#fff6d2'; ctx.fill(circ(30, -26, 9)); ctx.fillStyle = 'rgba(255,246,210,.5)'; ctx.fill(circ(30, -26, 14 + Math.sin(t * 2) * 1.2));
    fs(ctx, poly([[-52, 44], [-52, 8], [-30, 0], [0, -4], [30, -2], [52, 6], [52, 44]]), '#b4b565', 1.8);
    fs(ctx, poly([[-3, -3], [5, -3], [14, 10], [4, 22], [22, 34], [30, 44], [-22, 44], [-6, 30], [-14, 18], [-6, 8]]), '#ecd9ab', 1.6);
    miniGate(ctx, 1, -2, 0.2); mini(ctx, 1, -2, 20, {coat: '#7a5230', pants: '#4a3a2a', hat: '#6e4a2e', aL: 6, aR: (t % 3.4) < 1.2 ? 150 : 8, mouth: 'flat', eye: [0.4, 0.8]});
    ctx.fillStyle = 'rgba(80,60,30,.5)'; for (let i = 0; i < 6; i++) ctx.fillRect(-40 + i * 14, 24 + (i % 3) * 5, 1.6, 4);
  },
  peel(ctx, t) {
    bgS(ctx, '#ffe6a2', '#fff0c8', '#e6c288'); const q = (t % 2.6) / 2.6, fall = ease((q - 0.38) / 0.18);
    const x = q < 0.38 ? lerp(-34, -6, q / 0.38) : lerp(-6, 12, fall);
    fs(ctx, poly([[4, 26], [20, 26], [26, 22], [18, 31], [6, 31]]), '#ffd54a', 1.8);
    mini(ctx, x, 38 - fall * 4, 60, {coat: '#9a7ab0', pants: '#3a3a4a', hair: '#1b1210', aL: 10 + fall * 160, aR: 10 + fall * 160, rot: -fall * 82, mouth: fall > 0.5 ? 'o' : 'smile', walk: q < 0.38 ? t * 12 : null});
    if (q > 0.6) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; ctx.fillStyle = '#ffcf4a'; ctx.fill(circ(14 + Math.cos(a) * 12, 4 + Math.sin(a) * 4, 2.2)); }
  },
  bike(ctx, t) { bgS(ctx, '#ffe6a2', '#fff0c8', '#e6c288'); const x = -30 + ((t * 18) % 70); for (const dx of [-12, 12]) { ctx.strokeStyle = INK; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(x + dx, 14, 8, 0, 7); ctx.stroke(); for (let i = 0; i < 4; i++) { const a = t * 10 + i * 1.57; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + dx, 14); ctx.lineTo(x + dx + Math.cos(a) * 8, 14 + Math.sin(a) * 8); ctx.stroke(); } } ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x - 12, 14); ctx.lineTo(x, 2); ctx.lineTo(x + 12, 14); ctx.moveTo(x, 2); ctx.lineTo(x + 6, -8); ctx.stroke(); mini(ctx, x, 12, 34, {coat: '#3f8a7a', aL: -30, aR: 40}); },
  cake(ctx, t) { bgS(ctx, '#ffe6a2', '#fff0c8', '#e6c288'); fs(ctx, rr(-22, 4, 44, 20, 3), '#f4a6b8', 2); fs(ctx, rr(-18, -8, 36, 14, 3), '#fff4dc', 2); for (const dx of [-10, 0, 10]) { ctx.fillStyle = '#6aa0d8'; ctx.fillRect(dx - 1, -18, 2.4, 10); ctx.fillStyle = '#ffb02e'; ctx.fill(el(dx, -22 - Math.sin(t * 9 + dx) * 0.8, 2.6, 4.2)); } },
  kite(ctx, t) { bgS(ctx, '#ffe0a0', '#fff0c8', '#b4b565'); const kx = 18 + Math.sin(t * 1.6) * 6, ky = -16 + Math.cos(t * 1.3) * 4; ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-18, 22); ctx.quadraticCurveTo(0, 6, kx, ky + 12); ctx.stroke(); ctx.save(); ctx.translate(kx, ky); ctx.rotate(Math.sin(t * 1.6) * 0.25); fs(ctx, poly([[0, -14], [10, 0], [0, 14], [-10, 0]]), '#d6402c', 1.8); ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, 14); ctx.moveTo(-10, 0); ctx.lineTo(10, 0); ctx.stroke(); ctx.restore(); mini(ctx, -22, 40, 40, {coat: '#9a7ab0', aR: 120}); },
  fish(ctx, t) { bgS(ctx, '#ffe6a2', '#ffeebb'); ctx.fillStyle = '#9cc7c0'; ctx.fillRect(-52, 8, 104, 36); ctx.strokeStyle = INK; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-52, 8); ctx.lineTo(52, 8); ctx.stroke(); const q = (t % 2.2) / 2.2, fy = 8 - Math.sin(q * Math.PI) * 24; ctx.beginPath(); ctx.moveTo(-28, -26); ctx.lineTo(10, -30); ctx.lineTo(18, fy - 8); ctx.stroke(); ctx.save(); ctx.translate(18, fy); ctx.rotate(Math.sin(q * 6.28) * 0.6); fs(ctx, el(0, 0, 9, 4.6), '#f08a5d', 1.6); fs(ctx, poly([[8, 0], [14, -4], [14, 4]]), '#f08a5d', 1.4); ctx.restore(); mini(ctx, -34, 14, 46, {coat: '#7c8f4a', aR: 60, aL: 60}); },
  ball(ctx, t) { bgS(ctx, '#ffe6a2', '#fff0c8', '#c0c070'); const q = (t % 1.2) / 1.2, by = 18 - Math.sin(q * Math.PI) * 30; fs(ctx, circ(10, by, 7), '#fff4dc', 2); ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(10, by, 3, 0, 7); ctx.stroke(); ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill(el(10, 26, 7 - (18 - by) * 0.1, 1.8)); mini(ctx, -22, 36, 46, {coat: '#c4643a', aR: 60 + Math.sin(t * 5) * 20, aL: 20}); },
  book(ctx, t) { bgS(ctx, '#ffe6a2', '#fff0c8', '#e6c288'); const f = (t % 1.8) / 1.8; fs(ctx, rr(-28, -10, 56, 36, 3), '#a9743f', 2); fs(ctx, rr(-25, -7, 24, 30, 2), '#fffaf0', 1.6); fs(ctx, rr(1, -7, 24, 30, 2), '#fffaf0', 1.6); ctx.strokeStyle = '#8a8a96'; ctx.lineWidth = 1; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-22, -2 + i * 6); ctx.lineTo(-6, -2 + i * 6); ctx.moveTo(5, -2 + i * 6); ctx.lineTo(20, -2 + i * 6); ctx.stroke(); } if (f < 0.4) { ctx.save(); ctx.translate(1, 8); ctx.scale(Math.cos(f / 0.4 * Math.PI), 1); fs(ctx, rr(0, -15, 24, 30, 2), '#fffaf0', 1.6); ctx.restore(); } },
  garden(ctx, t) { bgS(ctx, '#ffe6a2', '#fff0c8', '#8f9a4a'); const k = (t % 3) / 3; for (const dx of [-18, 0, 18]) { const hgt = 6 + 16 * clamp(k * 1.3 - (dx + 18) / 100); ctx.strokeStyle = '#4a7a30'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(dx, 26); ctx.lineTo(dx, 26 - hgt); ctx.stroke(); fs(ctx, circ(dx, 26 - hgt, 4.4), ['#e2574c', '#ffcf4a', '#f7b8c8'][(dx + 18) / 18 | 0], 1.6); } mini(ctx, 36, 40, 40, {coat: '#d9a441', aL: 80, aR: 10}); ctx.fillStyle = '#7aa7d8'; for (let i = 0; i < 4; i++) ctx.fill(circ(26 - i * 5, -2 + i * 7 + ((t * 20) % 8), 1.1)); },
  dance(ctx, t) { bgS(ctx, '#ffe6a2', '#fff0c8', '#e6c288'); const sw = Math.sin(t * 7); mini(ctx, -16, 38, 52, {coat: '#e2574c', aL: 120 + sw * 30, aR: 120 - sw * 30, lean: sw * 8, bob: -Math.abs(sw) * 2}); mini(ctx, 18, 38, 52, {coat: '#3f8a7a', aL: 120 - sw * 30, aR: 120 + sw * 30, lean: -sw * 8, bob: -Math.abs(Math.cos(t * 7)) * 2}); ctx.fillStyle = INK; ctx.font = '14px GraceCaption'; ctx.fillText('♪', -2, -22 - Math.sin(t * 3) * 3); ctx.fillText('♪', 34, -12 + Math.sin(t * 4) * 3); },
  nap(ctx, t) { bgS(ctx, '#ffe6a2', '#fff0c8', '#e6c288'); fs(ctx, rr(-34, 8, 68, 18, 4), '#9a7ab0', 2); fs(ctx, rr(-34, 2, 20, 12, 4), '#fff4dc', 2); fs(ctx, circ(-24, 2, 7), '#e3b38e', 1.8); ctx.fillStyle = INK; ctx.font = '13px GraceCaption'; for (let i = 0; i < 3; i++) { const q = ((t * 0.6 + i / 3) % 1); ctx.globalAlpha = 1 - q; ctx.fillText('z', -14 + q * 16, -6 - q * 20); } ctx.globalAlpha = 1; },
  guitar(ctx, t) { bgS(ctx, '#ffe6a2', '#fff0c8', '#e6c288'); mini(ctx, 0, 38, 56, {coat: '#b4552f', aL: 70, aR: 30 + Math.sin(t * 9) * 12}); fs(ctx, el(4, 14, 11, 8), '#c4843a', 2); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(-26, 0); ctx.stroke(); ctx.fillStyle = INK; ctx.font = '12px GraceCaption'; ctx.fillText('♪', 28, -14 - Math.sin(t * 3) * 3); },
  hugG(ctx, t) {   // the father and his son hugging at the gate (what the neighbours' screens switch to)
    bgS(ctx, '#ffd98c', '#fff0c8'); fs(ctx, rr(-52, 20, 104, 24), '#b4b565', 1.8); miniGate(ctx, 30, 24, 0.34);
    const sw = Math.sin(t * 4) * 2; mini(ctx, -6, 40 + sw * 0.2, 54, {coat: '#efe3c8', pants: '#4a3a2a', aL: 62, aR: 62, mouth: 'smile'}); mini(ctx, 10, 40, 50, {coat: '#c4643a', pants: '#4a3a2a', hair: '#3a2418', aL: 62, aR: 62, mouth: 'smile'});
    const h = new Path2D(); h.moveTo(0, 6); h.bezierCurveTo(-9, -2, -5, -9, 0, -4); h.bezierCurveTo(5, -9, 9, -2, 0, 6); ctx.save(); ctx.translate(2, -26 - Math.abs(sw)); fs(ctx, h, '#ff4d6d', 1.4); ctx.restore();
  },
  // ---- Danny's screen: the worst in town (a crowded wall of regrets, flickering between two states), then the story, in a loop
  collage(ctx, t) {   // Danny's screen: the worst in town = a loose heap of regrets (sack, coins falling, party, pig), tilted, no grid, no cards
    bgS(ctx, '#ffd98a', '#ffe6a2'); const ph = Math.floor(t * 4.5) % 2;
    const items = [[-26, -17, 0, -0.12], [2, -19, 1, 0.1], [28, -14, 2, -0.08], [-28, 15, 3, 0.1], [0, 15, 4, -0.1], [28, 16, 5, 0.12]];
    items.forEach(([cx, cy, k, rot], i) => {
      ctx.save(); ctx.translate(cx, cy + (ph ? (i % 2 ? 1.2 : -1.2) : 0)); ctx.rotate(rot); ctx.scale(1.55, 1.55);
      if (k === 0) sackShape(ctx, 0, 0, 0.62, !ph);
      else if (k === 1) { fs(ctx, poly([[-6, 8], [0, -9], [6, 8]]), '#d6402c', 1.2); coinDot(ctx, 0, -10, 1.6); for (let j = 0; j < 5; j++) { ctx.fillStyle = ['#3f8a7a', '#ffcf4a', '#9a7ab0'][j % 3]; ctx.fillRect(-9 + j * 4.5, 9 + ((t * 8 + j * 3) % 3), 2, 1.4); } }
      else if (k === 2) { fs(ctx, el(0, 2, 8, 6.5), '#f4a6b8', 1.2); fs(ctx, el(0, 4, 3.4, 2.4), '#e98aa0', 1); ctx.fillStyle = INK; ctx.fill(circ(-2.6, 0, 0.9)); ctx.fill(circ(2.6, 0, 0.9)); fs(ctx, poly([[-6, -4], [-3, -9], [-1, -4]]), '#f4a6b8', 1); fs(ctx, poly([[6, -4], [3, -9], [1, -4]]), '#f4a6b8', 1); }
      else if (k === 3) { for (let j = 0; j < 3; j++) coinDot(ctx, -5 + j * 5, -7 + ((t * 14 + j * 5) % 14), 2.3); }
      else if (k === 4) { for (let j = 0; j < 3; j++) { fs(ctx, el(0, 6 - j * 4, 7, 2.4), '#ffcf4a', 1.1); } coinDot(ctx, 8 + ph, 8, 2); }
      else { fs(ctx, rr(-6, -3, 12, 11, 2), '#b98a4e', 1.2); ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-6, 1); ctx.lineTo(6, 1); ctx.stroke(); coinDot(ctx, 0, -6 + Math.sin(t * 8) * 1.2, 2.2); }
      ctx.restore();
    });
  },
  dBag(ctx, t) {   // «He took his father's money»: at the gate, the father hands Danny a bag of coins
    bgS(ctx, '#ffd98c', '#fff0c8'); fs(ctx, rr(-52, 20, 104, 24), '#b4b565', 1.8); miniGate(ctx, 10, 24, 0.34);
    const q = clamp(t / 1.2), give = ease((q - 0.2) / 0.4), fa = lerp(10, 80, ease(q / 0.25)), da = lerp(10, 70, ease((q - 0.1) / 0.3));
    mini(ctx, -18, 40, 56, {coat: '#7a5230', pants: '#4a3a2a', hat: '#6e4a2e', aL: 8, aR: fa, mouth: 'smile'});
    mini(ctx, 16, 40, 54, {coat: '#c4643a', pants: '#4a3a2a', hair: '#3a2418', aL: da, aR: 8, mouth: 'smile'});
    const [fx, fy] = handAt(-18, 40, 56, 1, fa), [dx, dy] = handAt(16, 40, 54, -1, da); sackShape(ctx, lerp(fx + 4, dx - 3, give), lerp(fy + 6, dy + 6, give) - Math.sin(give * Math.PI) * 4, 0.9);
  },
  dLeave(ctx, t) {   // «left home»: Danny walks off down the road with the bag on his shoulder; the father stays at the gate
    bgS(ctx, '#ffd98c', '#fff0c8'); fs(ctx, rr(-52, 24, 104, 20), '#ecd9ab', 1.8); fs(ctx, rr(-52, 18, 104, 7), '#b4b565', 1.2); miniGate(ctx, -36, 22, 0.3);
    mini(ctx, -30, 24, 30, {coat: '#7a5230', pants: '#4a3a2a', hat: '#6e4a2e', aL: 8, aR: 100 + Math.sin(t * 3) * 10});
    const x = lerp(-14, 40, clamp(t / 1.3)), w = t * 12; mini(ctx, x, 40, 46, {coat: '#c4643a', pants: '#4a3a2a', hair: '#3a2418', aL: 12, aR: 150, walk: w, mouth: 'flat', bob: -Math.abs(Math.sin(w)) * 1.2}); sackShape(ctx, x + 6, 6, 0.8);
    ctx.fillStyle = 'rgba(180,140,80,.6)'; for (let i = 0; i < 3; i++) ctx.fill(circ(x - 14 - i * 5, 40 - i * 1.5, 2 + i * 0.4));
  },
  dParty(ctx, t) {   // «and lost every coin»: a party; coins pour out of his open hand
    bgS(ctx, '#ffcf80', '#ffe3a0'); for (let i = 0; i < 10; i++) { const x = -46 + i * 10, y = -30 + ((t * 18 + i * 9) % 70) - 8; ctx.fillStyle = ['#e2574c', '#3f8a7a', '#ffcf4a', '#9a7ab0'][i % 4]; ctx.fillRect(x, y, 3, 2); }
    ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-50, -34); ctx.quadraticCurveTo(0, -24, 50, -34); ctx.stroke(); for (let i = 0; i < 7; i++) fs(ctx, poly([[-44 + i * 15, -31 + Math.sin(i) * 2], [-39 + i * 15, -31 + Math.sin(i) * 2], [-41.5 + i * 15, -24]]), ['#e2574c', '#3f8a7a', '#ffcf4a'][i % 3], 1);
    const sw = Math.sin(t * 7); mini(ctx, -34, 40, 38, {coat: '#3f8a7a', aL: 130 + sw * 20, aR: 130 - sw * 20}); mini(ctx, 34, 40, 38, {coat: '#9a7ab0', aL: 130 - sw * 20, aR: 130 + sw * 20});
    mini(ctx, 0, 42, 54, {coat: '#c4643a', pants: '#4a3a2a', hair: '#3a2418', aL: 12, aR: 70, mouth: 'o'}); fs(ctx, poly([[-5, -50], [5, -50], [0, -62]]), '#ffcf4a', 1.2);
    const [hx, hy] = handAt(0, 42, 54, 1, 70); for (let i = 0; i < 6; i++) { const q = ((t * 1.6 + i / 6) % 1); coinDot(ctx, hx + 2 + (i % 3 - 1) * 4, hy + 3 + q * (42 - hy + 2), 2.6); }
    sackShape(ctx, -12, 22, 0.6, 0);
  },
  dPigs(ctx, t) {   // the gag: Danny, in the mud, between two pigs
    bgS(ctx, '#ffd98c', '#ffeebb'); ctx.fillStyle = '#9a7a52'; ctx.fillRect(-52, 20, 104, 24); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.moveTo(-52, 20); ctx.lineTo(52, 20); ctx.stroke();
    for (const x of [-44, -30, 36, 48]) fs(ctx, rr(x, 2, 6, 20, 1), '#a9743f', 1.4);
    const pig = (x, y, f) => { ctx.save(); ctx.translate(x, y + Math.sin(t * 7 + x) * 0.8); ctx.scale(f, 1); fs(ctx, el(0, 0, 13, 9), '#f4a6b8', 1.8); fs(ctx, el(10, -3, 7, 6), '#f4a6b8', 1.6); fs(ctx, el(14, -2, 3.4, 2.8), '#e98aa0', 1.2); fs(ctx, poly([[6, -9], [10, -14], [11, -7]]), '#e98aa0', 1.2); ctx.fillStyle = INK; ctx.fill(circ(10, -5, 0.9)); ctx.beginPath(); ctx.strokeStyle = INK; ctx.lineWidth = 1.3; ctx.arc(-14, -2, 3, 1.2, 4.4); ctx.stroke(); for (const lx of [-7, 6]) { ctx.fillStyle = '#e98aa0'; ctx.fillRect(lx, 6, 3, 5); } ctx.restore(); };
    pig(-24, 20, -1); pig(26, 22, 1);
    mini(ctx, 0, 36, 52, {coat: '#c4643a', pants: '#4a3a2a', hair: '#3a2418', sit: 1, aL: 8, aR: 150, mouth: 'sad', eye: [0, 0.5]});
  },
};
export const SCENE_KINDS = Object.keys(SCN);
export const DANNY_SEQ = [[0, 'dBag'], [1.33, 'dLeave'], [1.97, 'dParty'], [3.0, 'dPigs']], DANNY_PERIOD = 4.0;

// ------------------------------------------------------------------ the TV that floats above a head
export function tvGeom(A, t, size = 1, gapU = 7, dx = 0, dy = 0) {
  const u = A._s, W = 58 * u * size, H = 44 * u * size, bob = Math.sin(t * 1.9 + (A.id?.length || 0) * 1.7) * 1.5 * u * Math.min(1.6, size);
  const cx = A._top[0] + dx, by = A._top[1] - gapU * u * Math.max(1, size * 0.9) + bob + dy;
  return {u, W, H, cx, cy: by - H / 2, by, bob};
}
const coatShape = (ctx, W, H, k = 1) => {   // the father's brown jacket draped over the TV: shoulders, lapels, buttons, a ragged hem, two sleeves hanging at the sides; the screen's light spills under the hem
  ctx.save(); ctx.lineJoin = 'round'; const lw = Math.max(3, W * 0.03), top = -H * 0.7, hem = H * 0.52;
  glow(ctx, 0, hem + H * 0.02, W * 0.5, 0.28, '255,214,120');
  ctx.fillStyle = 'rgba(255,226,140,.7)'; ctx.beginPath(); ctx.ellipse(0, hem + H * 0.05, W * 0.34, H * 0.03, 0, 0, 7); ctx.fill();
  for (const sg of [-1, 1]) {   // sleeves (behind the body): from the shoulder, drooping past the hem, with a cuff
    const sl = new Path2D(); sl.moveTo(sg * W * 0.5, top + H * 0.3); sl.quadraticCurveTo(sg * W * 0.78, top + H * 0.35, sg * W * 0.84, H * 0.2); sl.lineTo(sg * W * 0.92, hem + H * 0.28); sl.lineTo(sg * W * 0.66, hem + H * 0.3); sl.quadraticCurveTo(sg * W * 0.66, H * 0.1, sg * W * 0.46, top + H * 0.62); sl.closePath(); fs(ctx, sl, '#6a4526', lw);
    fs(ctx, poly([[sg * W * 0.66, hem + H * 0.22], [sg * W * 0.93, hem + H * 0.2], [sg * W * 0.92, hem + H * 0.3], [sg * W * 0.66, hem + H * 0.32]]), '#8a603a', lw * 0.8); }
  const b2 = new Path2D(); b2.moveTo(-W * 0.17, top); b2.quadraticCurveTo(-W * 0.4, top + H * 0.05, -W * 0.58, top + H * 0.3); b2.lineTo(-W * 0.58, hem - H * 0.02);
  for (let i = 0; i <= 7; i++) b2.lineTo(-W * 0.58 + W * 1.16 * (i + 1) / 8, hem + (i % 2 ? H * 0.1 : -H * 0.02) + (i === 3 ? H * 0.06 : 0));
  b2.lineTo(W * 0.58, top + H * 0.3); b2.quadraticCurveTo(W * 0.4, top + H * 0.05, W * 0.17, top); b2.quadraticCurveTo(0, top - H * 0.06, -W * 0.17, top); b2.closePath(); fs(ctx, b2, '#7a5230', lw);
  ctx.save(); ctx.clip(b2); ctx.strokeStyle = 'rgba(40,22,10,.3)'; ctx.lineWidth = Math.max(2, W * 0.016); for (const f of [-0.42, -0.24, 0.24, 0.42]) { ctx.beginPath(); ctx.moveTo(W * f * 0.7, top + H * 0.3); ctx.quadraticCurveTo(W * f * 1.05, 0, W * f * 0.95, hem); ctx.stroke(); } ctx.restore();
  fs(ctx, poly([[-W * 0.15, top + H * 0.02], [W * 0.15, top + H * 0.02], [0, top + H * 0.62]]), '#3a2412', lw * 0.7);   // the dark opening
  for (const sg of [-1, 1]) fs(ctx, poly([[sg * W * 0.16, top + H * 0.0], [sg * W * 0.36, top + H * 0.2], [sg * W * 0.2, top + H * 0.5], [sg * W * 0.02, top + H * 0.64], [sg * W * 0.02, top + H * 0.3]]), '#946a3f', lw * 0.8);   // lapels
  ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.5; ctx.beginPath(); ctx.moveTo(0, top + H * 0.64); ctx.lineTo(0, hem); ctx.stroke();
  for (let i = 0; i < 3; i++) { ctx.fillStyle = '#2a1a0e'; ctx.beginPath(); ctx.arc(W * 0.06, top + H * (0.8 + i * 0.22), W * 0.028, 0, 7); ctx.fill(); }
  ctx.restore();
};
function tvG(ctx, {A = null, t = 0, kind = 'couch', t0 = -1, t1 = 1e9, size = 1, cover = 0, gapU = 7, seq = null, period = 0, off = 0, hot = 0, shake = 0, onAt = -1, dx = 0, dy = 0, rate = 1} = {}) {
  if (!A || !A._top || !A._xy || (A._alpha ?? 1) <= 0.02 || t < t0 || t >= t1) return;
  const G = tvGeom(A, t, size, gapU, dx, dy), {W, H} = G, pop = t0 < 0 ? 1 : easeBack((t - t0) / 0.22), age = t - t0;
  let kd = kind, lt = (t - Math.max(0, t0)) * rate;
  if (seq) { const base = Math.max(0, t0), tt = period ? (((t - base) % period) + period) % period : t - base; let cur = seq[0]; for (const s of seq) if (tt >= s[0]) cur = s; kd = cur[1]; lt = tt - cur[0]; if (t < base) { kd = seq[0][1]; lt = 0; } }
  ctx.save(); ctx.translate(G.cx + (shake ? Math.sin(t * 70) * shake : 0), G.cy); const sc = clamp(pop, 0.001, 1.15); ctx.scale(sc, sc); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  glow(ctx, 0, 0, W * (0.95 + 0.1 * hot), (0.34 + 0.12 * hot) * (1 - cover), '255,196,100');
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2.4, W * 0.032); ctx.beginPath(); ctx.moveTo(-W * 0.06, -H / 2); ctx.lineTo(-W * 0.22, -H / 2 - H * 0.34); ctx.moveTo(W * 0.06, -H / 2); ctx.lineTo(W * 0.2, -H / 2 - H * 0.3); ctx.stroke();
  for (const [ax, ay] of [[-W * 0.22, -H / 2 - H * 0.34], [W * 0.2, -H / 2 - H * 0.3]]) fs(ctx, circ(ax, ay, W * 0.03), '#e8c88e', Math.max(2, W * 0.02));
  fs(ctx, rr(-W / 2, -H / 2, W, H, H * 0.16), '#b57a3f', Math.max(2.8, W * 0.036));
  fs(ctx, rr(-W * 0.47, -H * 0.45, W * 0.94, H * 0.9, H * 0.12), '#d9a15a', Math.max(1.6, W * 0.015));
  const sx0 = -W * 0.43, sx1 = W * 0.25, sy0 = -H * 0.38, sy1 = H * 0.38, scr = rr(sx0, sy0, sx1 - sx0, sy1 - sy0, H * 0.09);
  ctx.fillStyle = '#fff0c8'; ctx.fill(scr);
  ctx.save(); ctx.clip(scr); ctx.translate((sx0 + sx1) / 2, 0); const k = (sx1 - sx0) / 100; ctx.scale(k, k);
  if (off || t < onAt) { ctx.fillStyle = '#ffeab8'; ctx.fillRect(-52, -44, 104, 88); if (t < onAt) { for (let y = -42; y < 42; y += 6) { const h = hashN(Math.floor(t * 12) * 7.3 + y); ctx.fillStyle = `rgba(160,120,70,${0.1 + 0.2 * h})`; ctx.fillRect(-52 + h * 30, y, 40 + h * 60, 3); } } }
  else if (t < onAt + 0.14 || (age < 0.14 && t0 >= 0)) { ctx.fillStyle = '#fffaf0'; ctx.fillRect(-52, -44, 104, 88); }   // the blip when it switches on
  else (SCN[kd] || SCN.couch)(ctx, lt);
  ctx.fillStyle = 'rgba(120,70,20,.06)'; for (let y = -42; y < 42; y += 4) ctx.fillRect(-52, y, 104, 1.4);
  ctx.fillStyle = 'rgba(255,255,255,.2)'; ctx.fill(poly([[-52, -44], [-12, -44], [-52, 0]]));
  ctx.restore();
  ctx.lineWidth = Math.max(2.2, W * 0.028); ctx.strokeStyle = INK; ctx.stroke(scr);
  for (const ky of [-0.16, 0.14]) { fs(ctx, circ(W * 0.355, H * ky, W * 0.046), '#f4e4c0', Math.max(1.8, W * 0.02)); ctx.strokeStyle = INK; ctx.lineWidth = Math.max(1.4, W * 0.014); ctx.beginPath(); ctx.moveTo(W * 0.355 - W * 0.02, H * ky); ctx.lineTo(W * 0.355 + W * 0.02, H * ky); ctx.stroke(); }
  for (const fx of [-0.3, 0.3]) fs(ctx, rr(W * fx - W * 0.05, H / 2 - 1, W * 0.1, H * 0.1, 2), '#8a5a2a', Math.max(2, W * 0.02));
  if (cover > 0) { const e = easeOut(cover); ctx.save(); ctx.translate(0, -H * (1 - e) * 0.3); ctx.scale(1 + 0.25 * (1 - e), 1 + 0.25 * (1 - e)); ctx.globalAlpha = clamp(cover * 4); coatShape(ctx, W, H, 1); ctx.restore(); }
  ctx.restore();
}

// the coat in flight from the father's shoulders to the TV above Danny's head. args: {F: father, A: danny, t, t0, t1}
function coatFlyG(ctx, {F = null, A = null, t = 0, t0 = 0, t1 = 1, size = 1} = {}) {
  if (!F?._head || !A?._top || t < t0 || t >= t1) return;
  const G = tvGeom(A, t, size), q = clamp((t - t0) / (t1 - t0)), p0 = [F._head[0] - 10 * F._s, F._head[1] + 30 * F._s], p1 = [G.cx, G.cy], e = easeOut(q);
  const x = lerp(p0[0], p1[0], e), y = lerp(p0[1], p1[1], e) - Math.sin(q * Math.PI) * 36 * F._s;
  ctx.save(); ctx.translate(x, y); ctx.rotate((1 - q) * -0.9 + Math.sin(q * 9) * 0.1); const s = lerp(1.1, 1, q); ctx.scale(s, s); coatShape(ctx, G.W, G.H, 1); ctx.restore();
}
// the father's hat, off his head: flies up, tumbles, lands. args {x0, y0, x1, y1, t, t0, d}
function hatLooseG(ctx, {x0 = 0, y0 = 0, x1 = 0, y1 = 0, t = 0, t0 = 0, d = 0.6, s = 1.6, color = '#6e4a2e', band = '#c4643a'} = {}) {
  if (t < t0) return; const q = clamp((t - t0) / d), x = lerp(x0, x1, easeOut(q)), y = lerp(y0, y1, q * q * 0.6 + q * 0.4) - Math.sin(q * Math.PI) * 60 * s;
  ctx.save(); ctx.translate(x, y); ctx.rotate(q < 1 ? q * 7 : 0.45); ctx.scale(s, s); ctx.lineJoin = 'round'; const R = 15;
  fs(ctx, el(0, 0, R * 1.42, R * 0.3), color, 3); const c = new Path2D(); c.moveTo(-R * 0.82, 0); c.bezierCurveTo(-R * 0.86, -R * 0.55, -R * 0.6, -R * 0.92, 0, -R * 0.9); c.bezierCurveTo(R * 0.6, -R * 0.92, R * 0.86, -R * 0.55, R * 0.82, 0); c.closePath(); fs(ctx, c, color, 3);
  ctx.fillStyle = band; ctx.fillRect(-R * 0.83, -R * 0.3, R * 1.66, R * 0.2); ctx.restore();
}
// the crumpled speech. origin = centre. lines: text lines; k pop 0..1
function paperG(ctx, {lines = ['FATHER, I\'M NOT', 'WORTHY TO BE', 'YOUR SON.'], k = 1, rot = 0, size = 26, flat = 0, scribble = 0} = {}) {
  if (k <= 0) return; ctx.save(); ctx.rotate(rot); ctx.scale(k, k * (1 - 0.55 * flat)); ctx.lineJoin = 'round';
  const w = 150, h = 40 + lines.length * (size + 4), p = new Path2D(); p.moveTo(-w / 2, -h / 2 + 6); p.lineTo(-w / 6, -h / 2 - 2); p.lineTo(w / 5, -h / 2 + 4); p.lineTo(w / 2, -h / 2); p.lineTo(w / 2 - 5, -h / 6); p.lineTo(w / 2 + 2, h / 3); p.lineTo(w / 2 - 4, h / 2); p.lineTo(w / 6, h / 2 + 5); p.lineTo(-w / 4, h / 2 - 2); p.lineTo(-w / 2, h / 2 + 3); p.lineTo(-w / 2 + 5, 0); p.closePath();
  ctx.fillStyle = 'rgba(40,20,0,.2)'; ctx.save(); ctx.translate(0, 6); ctx.fill(p); ctx.restore(); fs(ctx, p, '#fff6e2', 5);
  ctx.strokeStyle = 'rgba(120,90,50,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-w / 3, -h / 2 + 4); ctx.lineTo(-w / 8, h / 6); ctx.lineTo(w / 5, h / 2 - 2); ctx.moveTo(w / 3, -h / 2 + 4); ctx.lineTo(w / 12, -h / 8); ctx.stroke();
  if (scribble) { ctx.strokeStyle = '#3a2a1c'; ctx.lineWidth = 3; ctx.lineCap = 'round'; lines.forEach((l, i) => { const y0 = (i - (lines.length - 1) / 2) * (size + 4), n = Math.max(3, Math.round(l.length * 0.7)), wd = Math.min(w * 0.72, l.length * size * 0.42); ctx.beginPath(); ctx.moveTo(-wd / 2, y0); for (let j = 1; j <= n; j++) ctx.lineTo(-wd / 2 + wd * j / n, y0 + (j % 2 ? -5 : 5)); ctx.stroke(); }); }
  else { ctx.fillStyle = '#3a2a1c'; ctx.font = `${size}px GraceCaption`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; lines.forEach((l, i) => ctx.fillText(l, 0, (i - (lines.length - 1) / 2) * (size + 4))); }
  ctx.restore();
}
// the pie in Mrs. Lowe's hands (origin = the hand): a tin, a crust with a lattice, a wisp of steam
function pieG(ctx, {t = 0, s = 1, steam = 1} = {}) {
  ctx.save(); ctx.scale(s, s); ctx.lineJoin = 'round'; fs(ctx, poly([[-46, 0], [46, 0], [36, 26], [-36, 26]]), '#c9ccd2', 5); fs(ctx, el(0, -4, 50, 20), '#e0a24a', 5);
  ctx.strokeStyle = '#9a6a2a'; ctx.lineWidth = 4; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 12 - 10, -18); ctx.lineTo(i * 12 + 10, 6); ctx.moveTo(i * 12 + 10, -18); ctx.lineTo(i * 12 - 10, 6); ctx.stroke(); }
  if (steam) { ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 5; for (const dx of [-16, 8]) { ctx.beginPath(); ctx.moveTo(dx, -30); ctx.quadraticCurveTo(dx + 8 * Math.sin(t * 3 + dx), -44, dx, -58); ctx.stroke(); } }
  ctx.restore();
}
// the seasons at the gate: falling leaves / snow / petals over a box of the plate. args {kind, t, x0, x1, y0, y1, n}
function weatherG(ctx, {kind = 'leaves', t = 0, x0 = 420, x1 = 840, y0 = 760, y1 = 1180, n = 26, sp = 0.35} = {}) {
  for (let i = 0; i < n; i++) {
    const ph = hashN(i * 3.3 + 1), q = (t * sp * (0.7 + ph * 0.6) + ph * 5) % 1, x = x0 + hashN(i * 7.1) * (x1 - x0) + Math.sin(t * 1.6 + i) * 18 * (kind === 'snow' ? 0.5 : 1), y = lerp(y0, y1, q);
    ctx.save(); ctx.translate(x, y); ctx.rotate(t * (kind === 'snow' ? 0.5 : 2.4) + i);
    if (kind === 'leaves') { ctx.fillStyle = ['#d9772e', '#e4a63a', '#b4571f'][i % 3]; ctx.beginPath(); ctx.ellipse(0, 0, 9, 4.6, 0, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke(); }
    else if (kind === 'snow') { ctx.fillStyle = '#fffdf6'; ctx.strokeStyle = 'rgba(80,60,40,.5)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 4.2 + (i % 3), 0, 7); ctx.fill(); ctx.stroke(); }
    else { ctx.fillStyle = '#f7b8c8'; ctx.beginPath(); ctx.ellipse(0, 0, 6, 3.4, 0, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 1.4; ctx.stroke(); }
    ctx.restore();
  }
}
// the verse card drawn in SCREEN space (it survives any camera zoom): args {cam: {z, x, y}, lines, y, t, size}
function verseScG(ctx, {cam = {z: 1, x: 540, y: 960}, ...rest} = {}) {
  ctx.save(); ctx.translate(cam.x, cam.y); ctx.scale(1 / cam.z, 1 / cam.z); ctx.translate(-540, -960); PROPS.verseG(ctx, rest); ctx.restore();
}
// a banana peel on the ground (origin = centre bottom)
function peelG(ctx, {s = 1} = {}) {
  ctx.save(); ctx.scale(s, s); ctx.lineJoin = 'round';
  const b = new Path2D(); b.moveTo(-40, 0); b.quadraticCurveTo(-14, -34, 42, -12); b.quadraticCurveTo(14, -8, -40, 0); b.closePath(); fs(ctx, b, '#ffd54a', 4.5);
  ctx.strokeStyle = 'rgba(120,80,10,.45)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-30, -3); ctx.quadraticCurveTo(-8, -20, 30, -10); ctx.stroke();
  fs(ctx, poly([[-6, 2], [10, 4], [24, 14], [6, 12]]), '#f2c33a', 4); fs(ctx, poly([[-18, 0], [-30, 12], [-8, 10]]), '#f2c33a', 4);
  ctx.restore();
}
// a plain black umbrella held by the hand at the origin: shaft up h, canopy radius r (shifted by lean). open 0..1; down 0..1 swings it to hang pointing down.
function umbrellaScG(ctx, {open = 1, h = 60, r = 250, lean = 0, down = 0, color = '#2a2a30'} = {}) {
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; const ang = Math.atan2(lean, h); ctx.rotate(ang + Math.PI * ease(down)); const hh = Math.hypot(h, lean), k = clamp(open);
  ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.beginPath(); ctx.moveTo(0, 30); ctx.lineTo(0, -hh); ctx.stroke(); ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 8; ctx.stroke();
  ctx.strokeStyle = INK; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(-14, 32, 14, 0, Math.PI); ctx.stroke(); ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 8; ctx.stroke();
  if (k < 0.12) { fs(ctx, poly([[-16, -hh * 0.4], [16, -hh * 0.4], [7, -hh - 150], [-7, -hh - 150]]), color, 5); }
  else { const R = r * (0.2 + 0.8 * ease(k)), D = R * (0.45 + 0.35 * k), cy = -hh, p = new Path2D(); p.moveTo(-R, cy); p.quadraticCurveTo(-R * 1.05, cy - D * 1.45, 0, cy - D * 1.2); p.quadraticCurveTo(R * 1.05, cy - D * 1.45, R, cy);
    for (let i = 3; i >= 0; i--) { const x0 = -R + 2 * R * (i + 1) / 4, x1 = -R + 2 * R * i / 4; p.quadraticCurveTo((x0 + x1) / 2, cy + R * 0.12, x1, cy); } p.closePath(); fs(ctx, p, color, 6);
    ctx.save(); ctx.clip(p); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 4; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(0, cy - D * 1.2); ctx.quadraticCurveTo(i * R * 0.34, cy - D * 0.7, i * R * 0.5, cy + 10); ctx.stroke(); } ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(el(-R * 0.38, cy - D * 0.62, R * 0.2, D * 0.1, -0.5)); ctx.restore(); fs(ctx, rr(-6, cy - D * 1.3, 12, 22, 5), '#5a3a22', 4); }
  ctx.restore();
}
function sliverG(ctx, {A = null, k = 1} = {}) {
  if (!A?._top || !A._xy) return; const u = A._s, x = A._top[0] - 16 * u, y = A._top[1] - 6 * u;
  ctx.save(); const g = ctx.createRadialGradient(x, y, 0, x, y, 26 * u * k); g.addColorStop(0, 'rgba(255,214,120,.85)'); g.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, 30 * u * k, 9 * u * k, 0, 0, 7); ctx.fill(); ctx.restore();
}
Object.assign(PROPS, {sliverG, umbrellaScG, peelG, tvG, coatFlyG, hatLooseG, paperG, pieG, sillScG, weatherG, verseScG});
