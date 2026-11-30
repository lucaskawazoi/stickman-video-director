// R1 · grace-remains ep20 "The Card": in this world you only get seven forgivenesses, and each one punches a hole in the card you wear on a string.
// Sam (nine) is down to one; Uncle Ray ran out in 1998; the baker has a drawer full of fresh cards (the cards carry the bakery's stamp from frame 0).
// New: SETS gcBakery {broken} (the bakery front: the SAME loaf roundel on the sign and on every card), gcWall (plain plaster, backdrop of the card close-up),
// gcDrawer (the open drawer seen from above, full of fresh cards). PROPS cardG / cardNeckG (the card: seven circles, holes = 7 − the plate), punchG /
// punchHandG (the hole punch), clickG (the chad), plateScG (the series' plate drawn in SCREEN space for close-ups with no head in frame), closeBodyG
// (shoulders, arms and thumbs of the kid who holds the card to the camera), standG (the baker's street till with ONE drawer), bakerKitG (toque, apron,
// flour), foldChairG / chairFoldedG, lampPostG, backHeadG (a head seen from behind), hairWreckG + tuftsG + scissorsG, frogG, watchGhostG, hatHeldG,
// shardsG, pieDropG, verseCardG (the verse parchment in screen space WITH its reference and tag on it, and a fade OUT). Registered into SETS/PROPS on import. NOTHING existing in the engine is edited.
import {Path2D, createCanvas} from '@napi-rs/canvas';
import {INK, mix, dark, light, PLANS} from './r1-rig.mjs';
import {SETS, PROPS} from './r1-world.mjs';
import {fs, rr, el, poly, hashN, glow, olive, sky, cobbles, WARM} from './r1-world-grace.mjs';
import './r1-world-grace-bakery.mjs';   // gYard
import './r1-world-grace-screen.mjs';   // verseScG (and, through it, hatG and verseG)

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const easeBack = k => { k = clamp(k); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2); };
const line = (ctx, pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.stroke(); };
// a fat outlined stroke (limbs, handles)
const limb = (ctx, pts, w, color, ow = 5) => { ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = w + ow * 2; line(ctx, pts); ctx.strokeStyle = color; ctx.lineWidth = w; line(ctx, pts); };
// draw in SCREEN coordinates from inside the world transform (the camera is passed in by the episode)
const toScr = (ctx, cam) => { ctx.translate(cam.x, cam.y); ctx.scale(1 / cam.z, 1 / cam.z); ctx.translate(-540, -960); };

// actor-local units -> world, following sit, bob, lean and stoop: the same map the rig used for the last drawn frame
export function bodyPt(A, ux, uy, upper = true) {
  const st = A._st || {}, Pl = PLANS[A._spec.plan || 'adult'], s = A._s, fl = A.flip ? -1 : 1; let px = ux, py = uy;
  if (upper && (st.lean || st.stoop)) { const hip = -Pl.leg, dy = (py - hip) * (1 - 0.2 * Math.max(0, Math.min(1.2, st.stoop || 0))), th = (st.lean || 0) * Math.PI / 180; px = ux * Math.cos(th) - dy * Math.sin(th); py = hip + ux * Math.sin(th) + dy * Math.cos(th); }
  py += (st.sit || 0) * Pl.leg * 0.45 + (st.bob || 0);
  return A._rt(fl * px * s, py * s);
}

// ------------------------------------------------------------------ the bakery's roundel: a loaf in a double ring. Filled on the shop sign, ink-only as the stamp on every card
function emblem(ctx, r, {ink = '#c4643a', fill = null} = {}) {
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (fill) { ctx.fillStyle = fill; ctx.fill(el(0, 0, r, r)); }
  ctx.strokeStyle = ink; ctx.lineWidth = Math.max(1.1, r * 0.11); ctx.stroke(el(0, 0, r, r)); ctx.lineWidth = Math.max(0.7, r * 0.045); ctx.stroke(el(0, 0, r * 0.78, r * 0.78));
  const lf = el(0, r * 0.08, r * 0.5, r * 0.29); if (fill) { ctx.fillStyle = '#d9a066'; ctx.fill(lf); }
  ctx.lineWidth = Math.max(0.9, r * 0.085); ctx.stroke(lf);
  for (const k of [-0.24, 0, 0.24]) { ctx.beginPath(); ctx.moveTo(r * (k - 0.07), r * 0.22); ctx.lineTo(r * (k + 0.07), -r * 0.07); ctx.stroke(); }
  ctx.fillStyle = ink; for (const k of [-0.24, 0, 0.24]) ctx.fill(el(r * k, -r * 0.46, r * 0.055, r * 0.055));
  ctx.restore();
}

// ------------------------------------------------------------------ the card. Origin = its centre; w = width (height = 1.42 w). Seven circles in a 2-3-2 honeycomb,
// punched in reading order: holes drawn = the first `holes` circles. old 0..1 = a yellowed 1998 card with a cobweb.
export const CARD = {H: 1.42, R: 0.105, DY: 0.05, spots: [[-0.19, -0.26], [0.19, -0.26], [-0.3, 0], [0, 0], [0.3, 0], [-0.19, 0.26], [0.19, 0.26]]};
export const cardSpot = (i, w) => [CARD.spots[i][0] * w, (CARD.spots[i][1] + CARD.DY) * w];
function drawCard(ctx, w, {holes = 0, old = 0, hole = '#3a2a20', glowK = 0, text = true, stamp = null} = {}) {
  const h = w * CARD.H, lw = Math.max(1.5, w * 0.022), paper = old ? mix('#fff6e2', '#dcc48c', old) : '#fff6e2', red = old ? mix('#c4643a', '#9a7a5a', old) : '#c4643a';
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (glowK > 0) glow(ctx, 0, 0, w * 1.5, 0.6 * glowK, '255,236,160');
  const body = rr(-w / 2, -h / 2, w, h, w * 0.09);
  ctx.fillStyle = 'rgba(40,20,0,.22)'; ctx.save(); ctx.translate(w * 0.02, w * 0.035); ctx.fill(body); ctx.restore();
  fs(ctx, body, paper, lw);
  if (old) { ctx.save(); ctx.clip(body); ctx.fillStyle = `rgba(150,110,60,${0.22 * old})`; for (const [x, y, r] of [[-0.3, -0.5, 0.2], [0.34, 0.2, 0.16], [-0.2, 0.55, 0.22]]) ctx.fill(el(x * w, y * w, r * w, r * w * 0.8)); ctx.restore(); }
  ctx.strokeStyle = red; ctx.lineWidth = Math.max(0.9, w * 0.013); ctx.stroke(rr(-w / 2 + w * 0.05, -h / 2 + w * 0.05, w * 0.9, h - w * 0.1, w * 0.055));
  // header
  if (text) { ctx.fillStyle = old ? '#7a5a3a' : '#3a2412'; ctx.font = `${w * 0.118}px GraceCaption`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('FORGIVENESS', 0, -h / 2 + w * 0.245); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; }
  // eyelet for the string
  fs(ctx, el(0, -h / 2 + w * 0.1, w * 0.032, w * 0.032), '#8a6a4a', Math.max(0.8, lw * 0.5));
  // the seven circles
  const n = Math.floor(holes + 1e-6), r = CARD.R * w;
  CARD.spots.forEach((_, i) => { const [x, y] = cardSpot(i, w);
    if (i < n) { ctx.fillStyle = hole; ctx.fill(el(x, y, r, r)); ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.stroke(el(x, y, r, r));
      ctx.strokeStyle = 'rgba(255,246,226,.5)'; ctx.lineWidth = Math.max(0.7, lw * 0.5); ctx.beginPath(); ctx.arc(x, y, r * 0.72, 0.5, 2.2); ctx.stroke(); }   // the paper's cut edge
    else { ctx.fillStyle = '#fffdf8'; ctx.fill(el(x, y, r, r)); ctx.strokeStyle = red; ctx.lineWidth = Math.max(1, lw * 0.8); ctx.stroke(el(x, y, r, r));
      if (w >= 150 && text) { ctx.fillStyle = 'rgba(196,100,58,.42)'; ctx.font = `${r * 1.15}px GraceCaption`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(i + 1), x, y + r * 0.06); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; } } });
  // the bakery's stamp (bottom right) and two lines of small print (bottom left)
  ctx.save(); ctx.translate(w * 0.02, h / 2 - w * 0.17); ctx.rotate(-0.2); emblem(ctx, w * 0.1, {ink: old ? 'rgba(150,96,64,.75)' : 'rgba(196,100,58,.95)'}); ctx.restore();
  if (stamp) { // a date stamp instead of the small print: «1998», faded ink, slightly crooked
    ctx.save(); ctx.translate(-w * 0.255, h / 2 - w * 0.185); ctx.rotate(-0.09); const ink = 'rgba(70,52,110,.82)';
    ctx.strokeStyle = ink; ctx.lineWidth = Math.max(0.9, w * 0.014); ctx.stroke(rr(-w * 0.135, -w * 0.07, w * 0.27, w * 0.14, w * 0.02));
    ctx.fillStyle = ink; ctx.font = `${w * 0.118}px GraceCaption`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(stamp, 0, w * 0.008); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; ctx.restore(); }
  else { ctx.strokeStyle = old ? 'rgba(120,90,60,.5)' : 'rgba(58,36,18,.45)'; ctx.lineWidth = Math.max(0.8, w * 0.016); for (const [k, len] of [[0, 0.2], [1, 0.13]]) { ctx.beginPath(); ctx.moveTo(-w * 0.36, h / 2 - w * (0.27 - k * 0.075)); ctx.lineTo(-w * (0.36 - len), h / 2 - w * (0.27 - k * 0.075)); ctx.stroke(); } }
  if (old > 0.3) { // a cobweb in the top-left corner
    ctx.save(); ctx.clip(body); ctx.translate(-w / 2, -h / 2); ctx.strokeStyle = 'rgba(90,80,70,.7)'; ctx.lineWidth = Math.max(0.7, w * 0.01);
    for (let i = 0; i <= 4; i++) { const a = i * Math.PI / 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * w * 0.42, Math.sin(a) * w * 0.42); ctx.stroke(); }
    for (const q of [0.14, 0.26, 0.38]) { ctx.beginPath(); for (let i = 0; i <= 4; i++) { const a = i * Math.PI / 8, x = Math.cos(a) * w * q, y = Math.sin(a) * w * q; i ? ctx.quadraticCurveTo(Math.cos(a - Math.PI / 16) * w * q * 0.86, Math.sin(a - Math.PI / 16) * w * q * 0.86, x, y) : ctx.moveTo(x, y); } ctx.stroke(); }
    ctx.restore(); }
  ctx.restore();
}
function cardG(ctx, {w = 100, rot = 0, dx = 0, dy = 0, ...o} = {}) { ctx.save(); ctx.translate(dx, dy); ctx.rotate(rot); drawCard(ctx, w, o); ctx.restore(); }

// the card on its string round A's neck. holes = 7 − the plate (the episode passes both from the same number). held 0..1 = A holds it out with both hands
// (the card sits between the two drawn hands, the string goes slack); pin = [ux, uy] actor-local spot instead of the chest; swing = extra swing in radians.
// Leaves A._card = {x, y, w, rot} (world) for the punch and the chad.
function cardNeckG(ctx, {A = null, t = 0, holes = 0, w = null, old = 0, held = 0, off = [0, 0], pin = null, swing = 0, hole = null, glowK = 0, k = 1, stamp = null} = {}) {
  if (!A || !A._rt || !A._spec || (A._alpha ?? 1) <= 0.02 || k <= 0) return;
  const Pl = PLANS[A._spec.plan || 'adult'], s = A._s, kid = A._spec.plan === 'kid';
  const W = (w ?? (kid ? 11.5 : 12.5)) * s, H = W * CARD.H, ny = -(Pl.leg + Pl.torso) + 1.2;
  const nL = bodyPt(A, -3.4, ny), nR = bodyPt(A, 3.4, ny), nk = [(nL[0] + nR[0]) / 2, (nL[1] + nR[1]) / 2];
  const chest = bodyPt(A, 0, -(Pl.leg + Pl.torso * (kid ? 0.4 : 0.47)));
  let th = Math.sin(t * 2.1 + (A.id?.length || 0) * 1.3) * 0.03 + swing;
  const dx = chest[0] - nk[0], dy = chest[1] - nk[1], c = Math.cos(th), sn = Math.sin(th);
  let cx = nk[0] + dx * c - dy * sn, cy = nk[1] + dx * sn + dy * c;
  if (held > 0 && (pin || A._hands)) { const e = ease(held), hx = pin ? pin[0] : (A._hands.L[0] + A._hands.R[0]) / 2 + off[0] * s, hy = pin ? pin[1] : (A._hands.L[1] + A._hands.R[1]) / 2 + off[1] * s; cx = lerp(cx, hx, e); cy = lerp(cy, hy, e); th *= 1 - e; }
  const ex = cx + Math.sin(th) * (H / 2 - W * 0.1), ey = cy - Math.cos(th) * (H / 2 - W * 0.1);
  ctx.save(); ctx.globalAlpha = (A._alpha ?? 1) * clamp(k); ctx.lineCap = 'round';
  for (const n of [nL, nR]) { for (const [col, lw] of [[INK, Math.max(2.4, s * 0.62)], ['#c98f5a', Math.max(1.2, s * 0.3)]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(n[0], n[1]);
    if (held > 0.05) ctx.quadraticCurveTo((n[0] + ex) / 2 - s * 1.5, Math.max(n[1], ey) + s * 5 * ease(held), ex, ey); else ctx.lineTo(ex, ey); ctx.stroke(); } }
  ctx.translate(cx, cy); ctx.rotate(th); drawCard(ctx, W, {holes, old, hole: hole || '#3a2a20', glowK, stamp}); ctx.restore();
  A._card = {x: cx, y: cy, w: W, rot: th};
}

// ------------------------------------------------------------------ the hole punch (plier type). Origin = the hand; the die is at x = 50 s along `ang`. k 0..1 = squeezed
function punchG(ctx, {s = 1, ang = 0, k = 0, dir = 1} = {}) {
  ctx.save(); ctx.scale(dir * s, s); ctx.rotate(ang); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const op = (1 - clamp(k)) * 0.2, lw = 2.2;
  for (const sg of [-1, 1]) { ctx.save(); ctx.translate(26, 0); ctx.rotate(sg * op);
    fs(ctx, rr(-36, sg > 0 ? 1.5 : -8.5, 36, 7, 3.5), '#c4643a', lw);
    fs(ctx, rr(-2, sg > 0 ? 0.5 : -6.5, 26, 6, 2.5), '#aeb3ba', lw); ctx.restore(); }
  fs(ctx, el(26, 0, 4.6, 4.6), '#6e7278', lw);
  fs(ctx, el(50, 0, 7, 7), '#d4d7dc', lw); ctx.fillStyle = INK; ctx.fill(el(50, 0, 2.8, 2.8));
  ctx.restore();
}
// the punch in a grown-up's fist coming in from off-frame (close-ups). Origin = the die. ang = the tool's direction (it points along +x before rotation)
function punchHandG(ctx, {s = 6, ang = 0, k = 0, skin = '#e3b38e', sleeve = '#fbf1dc', len = 900} = {}) {
  ctx.save(); ctx.rotate(ang); ctx.translate(-50 * s, 0);
  limb(ctx, [[-len, 0], [-8 * s, 0]], 15 * s, sleeve, s * 0.9); limb(ctx, [[-9 * s, 0], [-4 * s, 0]], 12.5 * s, skin, s * 0.9);
  punchG(ctx, {s, k});
  fs(ctx, rr(-13 * s, -11 * s, 22 * s, 22 * s, 9 * s), skin, s * 0.9);
  ctx.strokeStyle = 'rgba(42,33,30,.55)'; ctx.lineWidth = s * 0.55; ctx.lineCap = 'round'; for (const y of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(-1 * s, y * s); ctx.lineTo(7 * s, y * s); ctx.stroke(); }
  ctx.restore();
}
// the click: short rays and the chad dropping out. Origin = the hole. r = hole radius
function clickG(ctx, {t = 0, t0 = 0, r = 10, color = '#fff6e2'} = {}) {
  const q = (t - t0) / 0.55; if (q < 0 || q > 1) return; ctx.save(); ctx.lineCap = 'round';
  if (q < 0.4) { const a = 1 - q / 0.4; ctx.strokeStyle = `rgba(255,201,74,${a})`; ctx.lineWidth = Math.max(2, r * 0.3); for (let i = 0; i < 8; i++) { const an = i * Math.PI / 4 + 0.3, r0 = r * (1.5 + 2 * q), r1 = r * (2.2 + 4.2 * q); ctx.beginPath(); ctx.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); ctx.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); ctx.stroke(); } }
  ctx.globalAlpha = 1 - q * q; ctx.translate(r * 1.4 * q, r * (-1.2 * q + 9 * q * q)); ctx.rotate(q * 9); fs(ctx, el(0, 0, r * 0.92, r * 0.92 * Math.abs(Math.cos(q * 8)) + r * 0.15), color, Math.max(1.5, r * 0.16));
  ctx.restore();
}

// ------------------------------------------------------------------ the series' plate in SCREEN space (close-ups where the owner's head is off frame). Same drawing as the renderer's counter.
function plateScG(ctx, {cam = {z: 1, x: 540, y: 960}, x = 800, y = 470, v = 7, label = 'LEFT', color = '#ffae5c', sc = 1.25, t = 0, changeT = -9, delta = 0} = {}) {
  ctx.save(); toScr(ctx, cam); const pw = 236, ph = 84, pop = t - changeT >= 0 && t - changeT < 0.28 ? 1 + 0.28 * Math.sin(clamp((t - changeT) / 0.28) * Math.PI) : 1;
  ctx.save(); ctx.translate(x, y); ctx.scale(sc * pop, sc * pop);
  const plate = rr(-pw / 2, -ph / 2, pw, ph, 18);
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.translate(0, 6); ctx.fill(plate); ctx.translate(0, -6);
  ctx.fillStyle = '#2a1810'; ctx.fill(plate); ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.stroke(plate);
  ctx.lineWidth = 3; ctx.strokeStyle = '#d9a441'; ctx.stroke(rr(-pw / 2 + 6, -ph / 2 + 6, pw - 12, ph - 12, 13));
  ctx.fillStyle = '#f3dfb8'; ctx.font = '30px GraceCaption'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillText(label, -pw / 2 + 26, 1);
  ctx.font = '64px R1Digits'; ctx.textAlign = 'right'; ctx.fillStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.fillText(String(v), pw / 2 - 18, 3); ctx.shadowBlur = 0; ctx.textAlign = 'left';
  ctx.restore();
  const q = (t - changeT) / 0.95;
  if (delta && q >= 0 && q < 1) { ctx.globalAlpha = 1 - q * q; ctx.translate(x + pw / 2 * sc * 0.55, y - ph / 2 * sc - 18 * sc - q * 70 * sc); ctx.scale(sc, sc);
    ctx.font = '60px GraceCaption'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.lineJoin = 'round';
    const txt = (delta > 0 ? '+' : '') + delta; ctx.strokeText(txt, 0, 0); ctx.fillStyle = delta > 0 ? '#ffc94a' : '#ff6a4d'; ctx.fillText(txt, 0, 0); }
  ctx.restore();
}

// ------------------------------------------------------------------ the kid who holds the card up to the camera (close-up): shoulders and chest, forearms and fists ('under'), thumbs ('over').
// (cx, cy, w) = the card's centre and width; top = y of the shoulder line. The rig's own head sits above; this covers the rig's body.
function closeBodyG(ctx, {color = '#2f8a7e', skin = '#e0a982', top = 700, part = 'under', cx = 540, cy = 1190, w = 400, wob = 0, head = null} = {}) {
  const h = w * CARD.H, bx = w / 2, by = cy + h / 2 + wob; ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (part === 'under') {
    ctx.save(); if (head) { const cp = new Path2D(); cp.rect(-200, -200, 1480, 2400); cp.arc(head[0], head[1], head[2], 0, Math.PI * 2); ctx.clip(cp, 'evenodd'); }
    fs(ctx, rr(cx - 44, top - 150, 88, 200, 16), skin, 8); ctx.restore();   // the neck, BEHIND the head
    const p = new Path2D(); p.moveTo(cx - 104, top - 34); p.quadraticCurveTo(cx - 300, top - 8, cx - 426, top + 104); p.quadraticCurveTo(cx - 474, top + 160, cx - 474, top + 270); p.lineTo(cx - 474, 1990); p.lineTo(cx + 474, 1990);
    p.lineTo(cx + 474, top + 270); p.quadraticCurveTo(cx + 474, top + 160, cx + 426, top + 104); p.quadraticCurveTo(cx + 300, top - 8, cx + 104, top - 34); p.quadraticCurveTo(cx, top + 40, cx - 104, top - 34); p.closePath();
    fs(ctx, p, color, 9);
    const nk = new Path2D(); nk.moveTo(cx - 104, top - 34); nk.quadraticCurveTo(cx, top + 40, cx + 104, top - 34); nk.quadraticCurveTo(cx, top + 70, cx - 104, top - 34); fs(ctx, nk, dark(color, 0.14), 6);
    ctx.strokeStyle = dark(color, 0.13); ctx.lineWidth = 9; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(cx + sg * 300, top + 190); ctx.quadraticCurveTo(cx + sg * 318, top + 460, cx + sg * 292, top + 760); ctx.stroke(); }
    for (const sg of [-1, 1]) { const hx = cx + sg * (bx + 6), hy = by - 46;
      limb(ctx, [[cx + sg * 452, 1990], [hx + sg * 58, hy + 96]], 92, skin, 8);                          // the forearm, up from below
      fs(ctx, el(hx + sg * 30, hy + 30, 64, 78, sg * 0.22), skin, 8); }                                  // the fist (fingers behind the card)
  } else {
    for (const sg of [-1, 1]) { const hx = cx + sg * (bx + 6), hy = by - 46;
      ctx.save(); ctx.translate(hx - sg * 34, hy + 2); ctx.rotate(-sg * 0.62); fs(ctx, rr(-27, -66, 54, 112, 27), skin, 8); fs(ctx, rr(-15, -57, 30, 30, 12), light(skin, 0.32), 3.5); ctx.restore(); }
  }
  ctx.restore();
}

// ------------------------------------------------------------------ the baker's street till: a wooden stand with ONE wide drawer, a bread basket on top. Origin = centre of its top edge.
// open 0..1 slides the drawer out toward us (the inside stays out of sight from the front: it is seen only in gcDrawer).
export const STAND = {w: 220, h: 270, dy: 44, dh: 92, slide: 34, pull: 18};   // body width, height, drawer top (below the slab) and drawer height
function standG(ctx, {open = 0, basket = true} = {}) {
  const {w, h, dy, dh} = STAND, wood = '#a56a3c', woodD = '#8a5a36', lt = '#c48a52', k = ease(open);
  ctx.save(); ctx.lineJoin = 'round';
  for (const sx of [-1, 1]) fs(ctx, rr(sx * (w / 2 - 30) - 13, h - 10, 26, 34, 6), '#6e4426', 5);          // feet
  fs(ctx, rr(-w / 2, 22, w, h - 22, 8), wood, 6);
  ctx.strokeStyle = dark(wood, 0.2); ctx.lineWidth = 4; ctx.strokeRect(-w / 2 + 26, dy + dh + 26, w - 52, h - dy - dh - 52);   // the panel under the drawer
  ctx.beginPath(); ctx.moveTo(0, dy + dh + 26); ctx.lineTo(0, h - 26); ctx.stroke();
  fs(ctx, rr(-w / 2 - 14, 0, w + 28, 26, 9), woodD, 6); ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.fillRect(-w / 2, 5, w, 5);   // the slab
  // the drawer: its dark slot, the box's top face when it is out, and the front
  const dw = w - 44, off = STAND.slide * k, gw = 10 * k;
  fs(ctx, rr(-dw / 2, dy, dw, dh, 6), '#4a3020', 5);
  if (k > 0.02) { fs(ctx, poly([[-dw / 2, dy + 2], [dw / 2, dy + 2], [dw / 2 + gw, dy + off], [-dw / 2 - gw, dy + off]]), mix('#6b4426', '#ffdf8a', 0.75 * k), 5); glow(ctx, 0, dy + off * 0.5, 170, 0.42 * k, '255,226,140'); }
  fs(ctx, rr(-dw / 2 - gw, dy + off, dw + 2 * gw, dh + 6 * k, 7), lt, 6);
  ctx.strokeStyle = dark(lt, 0.22); ctx.lineWidth = 4; ctx.strokeRect(-dw / 2 - gw + 14, dy + off + 36, dw + 2 * gw - 28, dh + 6 * k - 50);
  fs(ctx, rr(-52, dy + off + STAND.pull - 8, 104, 16, 8), '#f4b942', 5); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fillRect(-44, dy + off + STAND.pull - 5, 88, 4);
  if (basket) { ctx.save(); ctx.translate(-w * 0.14, -4); ctx.scale(0.8, 0.8); const b = new Path2D(); b.moveTo(-62, -30); b.lineTo(62, -30); b.lineTo(50, 4); b.lineTo(-50, 4); b.closePath();
    for (const [x, y, r] of [[-30, -40, 0.25], [8, -48, -0.12], [36, -38, 0.2]]) { ctx.save(); ctx.translate(x, y); ctx.rotate(r); fs(ctx, el(0, 0, 34, 18), '#d9a066', 4); ctx.strokeStyle = '#a9733a'; ctx.lineWidth = 3; for (const q of [-12, 2, 16]) { ctx.beginPath(); ctx.moveTo(q - 4, -10); ctx.lineTo(q + 4, 6); ctx.stroke(); } ctx.restore(); }
    fs(ctx, b, '#c48a4a', 4.5); ctx.strokeStyle = 'rgba(90,50,20,.4)'; ctx.lineWidth = 3; for (const x of [-34, -12, 10, 32]) { ctx.beginPath(); ctx.moveTo(x, -28); ctx.lineTo(x * 0.85, 2); ctx.stroke(); } ctx.restore(); }
  ctx.restore();
}
// where the knob is (relative to the stand's origin) for a given `open`: the baker's hand goes there
export const standKnob = open => [0, STAND.dy + STAND.slide * ease(open) + STAND.pull];

// ------------------------------------------------------------------ the baker: a tall white toque and a terracotta apron with a belly, flour on it, the roundel on the bib
function bakerKitG(ctx, {A = null, part = 'apron'} = {}) {
  if (!A || !A._rt || !A._head || (A._alpha ?? 1) <= 0.02) return; const s = A._s; ctx.save(); ctx.globalAlpha = A._alpha ?? 1; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (part === 'apron') {
    const L = (x, y) => bodyPt(A, x, y), lw = Math.max(3, s * 0.8);
    ctx.strokeStyle = INK; ctx.lineWidth = lw * 2.2; for (const sg of [-1, 1]) line(ctx, [L(sg * 8.5, -61), L(sg * 5.5, -68.5)]); ctx.strokeStyle = '#c4643a'; ctx.lineWidth = lw; for (const sg of [-1, 1]) line(ctx, [L(sg * 8.5, -61), L(sg * 5.5, -68.5)]);
    const pts = [[-8.5, -62], [8.5, -62], [13.5, -52], [17, -40], [17.5, -30], [15, -19], [-15, -19], [-17.5, -30], [-17, -40], [-13.5, -52]].map(p => L(p[0], p[1]));
    const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); p.lineTo(pts[1][0], pts[1][1]); p.quadraticCurveTo(pts[2][0], pts[2][1], pts[3][0], pts[3][1]); p.quadraticCurveTo(pts[4][0], pts[4][1], pts[5][0], pts[5][1]); p.lineTo(pts[6][0], pts[6][1]); p.quadraticCurveTo(pts[7][0], pts[7][1], pts[8][0], pts[8][1]); p.quadraticCurveTo(pts[9][0], pts[9][1], pts[0][0], pts[0][1]); p.closePath();
    fs(ctx, p, '#c4643a', lw);
    ctx.save(); ctx.clip(p); ctx.fillStyle = 'rgba(255,253,246,.82)';
    for (const [x, y, rx, ry, r] of [[-9, -33, 4.6, 3, 0.4], [8, -26, 5.2, 3.2, -0.3], [11, -45, 3, 2, 0.2], [-3, -22.5, 4, 2, 0]]) { const c = L(x, y); ctx.fill(el(c[0], c[1], rx * s, ry * s, r)); }
    ctx.fillStyle = 'rgba(255,253,246,.6)'; for (let i = 0; i < 9; i++) { const c = L(-13 + hashN(i * 3.1) * 26, -50 + hashN(i * 5.3) * 28); ctx.fill(el(c[0], c[1], s * 0.7, s * 0.7)); }
    ctx.restore(); ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(p);
    const e = L(0, -50.5); ctx.save(); ctx.translate(e[0], e[1]); emblem(ctx, 5.6 * s, {ink: '#8a3f22', fill: '#fbf1dc'}); ctx.restore();
    const a = L(-16.8, -36), b = L(16.8, -36); ctx.strokeStyle = dark('#c4643a', 0.22); ctx.lineWidth = Math.max(2, s * 0.5); line(ctx, [a, b]);
  } else { // the toque, on the head
    const R = A._headR * A._s, lw = Math.max(3, R * 0.075); ctx.translate(A._head[0], A._head[1]); ctx.rotate(((A._st?.tilt) || 0) * Math.PI / 180);
    const puff = new Path2D(); for (const [x, y, r] of [[-0.52, -1.5, 0.5], [0, -1.72, 0.6], [0.52, -1.5, 0.5], [0, -1.3, 0.7]]) puff.ellipse(x * R, y * R, r * R, r * R * 0.92, 0, 0, 7);
    ctx.strokeStyle = INK; ctx.lineWidth = lw * 2; ctx.stroke(puff); ctx.fillStyle = '#fffdf6'; ctx.fill(puff);
    fs(ctx, rr(-R * 0.8, -R * 1.2, R * 1.6, R * 0.52, R * 0.1), '#fffdf6', lw);
    ctx.strokeStyle = 'rgba(120,100,80,.35)'; ctx.lineWidth = lw * 0.6; for (const x of [-0.4, 0, 0.4]) line(ctx, [[x * R, -R * 1.12], [x * R, -R * 0.78]]);
  }
  ctx.restore();
}

// ------------------------------------------------------------------ small things
// a fedora at the origin (for a hand): R = head radius in px
function hatHeldG(ctx, {R = 60, color = '#55606e', band = '#d9a441', rot = 0} = {}) {
  ctx.save(); ctx.rotate(rot); ctx.lineJoin = 'round'; fs(ctx, el(0, 0, R * 1.42, R * 0.3), color, Math.max(3, R * 0.07));
  const c = new Path2D(); c.moveTo(-R * 0.82, 0); c.bezierCurveTo(-R * 0.86, -R * 0.55, -R * 0.6, -R * 0.92, 0, -R * 0.9); c.bezierCurveTo(R * 0.6, -R * 0.92, R * 0.86, -R * 0.55, R * 0.82, 0); c.closePath(); fs(ctx, c, color, Math.max(3, R * 0.07));
  ctx.fillStyle = band; ctx.fillRect(-R * 0.83, -R * 0.3, R * 1.66, R * 0.2); ctx.restore();
}
// a street lamp standing on the pavement. Origin = its foot
function lampPostG(ctx, {h = 620} = {}) {
  ctx.save(); ctx.lineJoin = 'round'; fs(ctx, el(0, 0, 40, 11), '#3c2c24', 5); fs(ctx, rr(-16, -46, 32, 46, 6), '#3c2c24', 5); fs(ctx, rr(-8, -h, 16, h - 40, 5), '#4a3a30', 5);
  fs(ctx, rr(-44, -h - 6, 88, 12, 5), '#3c2c24', 4);
  fs(ctx, poly([[-36, -h - 96], [36, -h - 96], [26, -h - 6], [-26, -h - 6]]), '#f4e2b0', 5); fs(ctx, poly([[-44, -h - 96], [44, -h - 96], [0, -h - 136]]), '#3c2c24', 5);
  ctx.restore();
}
// a head seen from behind: hair over the whole face, a bun on top. Drawn right after the actor
function backHeadG(ctx, {A = null, color = '#d8d3ca', k = 1} = {}) {
  if (!A || !A._head || k <= 0 || (A._alpha ?? 1) <= 0.02) return; const R = A._headR * A._s; ctx.save(); ctx.globalAlpha = (A._alpha ?? 1) * clamp(k); ctx.translate(A._head[0], A._head[1]); ctx.rotate(((A._st?.tilt) || 0) * Math.PI / 180); ctx.lineJoin = 'round';
  const lw = Math.max(3, R * 0.075); fs(ctx, el(0, -R * 1.12, R * 0.42, R * 0.42), color, lw); fs(ctx, el(0, 0, R * 0.96, R * 1.02), color, lw);
  ctx.strokeStyle = dark(color, 0.2); ctx.lineWidth = lw * 0.7; ctx.lineCap = 'round'; for (const x of [-0.5, -0.17, 0.17, 0.5]) { ctx.beginPath(); ctx.moveTo(x * R * 0.5, -R * 0.82); ctx.quadraticCurveTo(x * R * 1.5, 0, x * R, R * 0.8); ctx.stroke(); }
  ctx.restore();
}
// the sister after the haircut: on the screen-left one long lock still hangs to the shoulder; on the right the hair is hacked to stubs and a bite is gone from the fringe
function hairWreckG(ctx, {A = null, color = '#3a2218', skin = '#f0c7a4', mir = 1} = {}) {
  if (!A || !A._head || (A._alpha ?? 1) <= 0.02) return; const R = A._headR * A._s, lw = Math.max(3, R * 0.07); ctx.save(); ctx.globalAlpha = A._alpha ?? 1; ctx.translate(A._head[0], A._head[1]); ctx.rotate(((A._st?.tilt) || 0) * Math.PI / 180); ctx.scale(mir, 1); ctx.lineJoin = 'round';
  const lock = new Path2D(); lock.moveTo(-R * 0.72, -R * 0.62); lock.bezierCurveTo(-R * 1.2, -R * 0.5, -R * 1.26, R * 0.7, -R * 1.08, R * 1.62); lock.lineTo(-R * 0.6, R * 1.56); lock.quadraticCurveTo(-R * 0.72, R * 0.6, -R * 0.62, R * 0.02); lock.quadraticCurveTo(-R * 0.6, -R * 0.4, -R * 0.72, -R * 0.62); lock.closePath(); fs(ctx, lock, color, lw);
  const stub = new Path2D(); stub.moveTo(R * 0.5, -R * 0.82); for (const [x, y] of [[1.34, -1.04], [0.9, -0.62], [1.46, -0.44], [0.96, -0.24], [1.36, 0.1], [0.94, 0.16], [1.12, 0.46], [0.8, 0.2], [0.84, -0.4]]) stub.lineTo(x * R, y * R); stub.closePath(); fs(ctx, stub, color, lw);
  const bite = new Path2D(); bite.moveTo(R * 0.04, -R * 0.36); for (const [x, y] of [[0.2, -0.86], [0.38, -0.52], [0.54, -0.96], [0.74, -0.46], [0.62, -0.28]]) bite.lineTo(x * R, y * R); bite.closePath(); ctx.fillStyle = skin; ctx.fill(bite); ctx.strokeStyle = INK; ctx.lineWidth = lw * 0.8; ctx.stroke(bite);
  ctx.restore();
}
// clumps of cut hair: flying out of (0,0) from t0 and landing on the floor `drop` px lower. n clumps, spread px
function tuftsG(ctx, {t = 0, t0 = 0, n = 9, color = '#3a2218', spread = 260, drop = 300, dur = 0.7, rest = true, seed = 0} = {}) {
  for (let i = 0; i < n; i++) { const d = hashN(i * 3.3 + seed) * 0.35, q = clamp((t - t0 - d) / dur); if (q <= 0 || (q >= 1 && !rest)) continue;
    const dir = hashN(i * 7.1 + seed) - 0.5, x = dir * spread * (0.3 + 0.7 * easeOut(q)), y = -Math.sin(q * Math.PI) * (70 + hashN(i * 2.2 + seed) * 90) + drop * q * q + hashN(i * 9.1 + seed) * 26, r = 12 + hashN(i * 5.5 + seed) * 12;
    ctx.save(); ctx.translate(x, y); ctx.rotate(q * (4 + i) + i); const p = new Path2D(); p.moveTo(-r, 0); p.quadraticCurveTo(-r * 0.2, -r * 0.9, r, -r * 0.3); p.quadraticCurveTo(r * 0.3, r * 0.5, -r, 0); p.closePath(); fs(ctx, p, color, 3.5); ctx.restore(); }
}
// scissors in a hand (origin = the hand): blades along +x. open 0..1
function scissorsG(ctx, {open = 0.5, s = 1, ang = 0, dir = 1} = {}) {
  ctx.save(); ctx.scale(dir * s, s); ctx.rotate(ang); ctx.lineJoin = 'round'; const a = 0.08 + 0.34 * clamp(open);
  for (const sg of [-1, 1]) { ctx.save(); ctx.translate(18, 0); ctx.rotate(sg * a); fs(ctx, poly([[-4, -3.5], [58, -1], [58, 1], [-4, 3.5]]), '#d4d7dc', 2.4);
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(-17, sg * 8, 9, 0, 7); ctx.stroke(); ctx.strokeStyle = '#c4643a'; ctx.lineWidth = 4.6; ctx.stroke(); ctx.restore(); }
  fs(ctx, el(18, 0, 3.4, 3.4), '#6e7278', 2); ctx.restore();
}
// a frog sitting in a hand (origin = under its belly). croak 0..1 swells the throat
function frogG(ctx, {t = 0, croak = 0, s = 1} = {}) {
  ctx.save(); ctx.scale(s, s); ctx.lineJoin = 'round'; const g = '#7cab3e', gd = '#5f8a2c', c = clamp(croak);
  for (const sg of [-1, 1]) { fs(ctx, el(sg * 30, -6, 20, 11, sg * 0.5), gd, 3.5); fs(ctx, el(sg * 40, 3, 13, 6), g, 3); }
  if (c > 0.03) fs(ctx, el(0, -14, 20 + 12 * c, 13 + 12 * c), '#e9e2a8', 3.5);
  fs(ctx, el(0, -26, 34, 24 - 2 * c), g, 4); fs(ctx, el(0, -14, 22, 9), light(g, 0.35), 0);
  for (const sg of [-1, 1]) { fs(ctx, el(sg * 17, -50, 12, 12), g, 3.5); fs(ctx, el(sg * 17, -51, 7.5, 7.5), '#fffdf6', 2.4); ctx.fillStyle = INK; ctx.fill(el(sg * 17 + Math.sin(t * 1.7) * 1.5, -51, 3.6, 4.2)); }
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-16, -30); ctx.quadraticCurveTo(0, -22 + 4 * c, 16, -30); ctx.stroke();
  ctx.restore();
}
// where a watch used to be: a pale band on the wrist and the dashed ghost of the watch. Origin = the wrist. w = arm width in px
function watchGhostG(ctx, {w = 22, ang = 0, t = 0} = {}) {
  ctx.save(); ctx.rotate(ang); ctx.lineJoin = 'round'; const pale = '#fff1dc', lw = Math.max(2.2, w * 0.1);
  fs(ctx, rr(-w * 0.26, -w * 0.52, w * 0.52, w * 1.04, w * 0.08), pale, lw * 0.8); fs(ctx, el(0, 0, w * 0.5, w * 0.5), pale, lw * 0.8);   // the strap's mark across the arm, the dial's mark on it
  ctx.setLineDash([w * 0.3, w * 0.24]); ctx.lineDashOffset = -t * w * 0.9; ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(0, 0, w * 1.0, 0, 7); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = '#ff6a4d'; ctx.lineWidth = Math.max(2.4, w * 0.13); ctx.lineCap = 'round'; for (let i = 0; i < 3; i++) { const a = -2.2 + i * 0.5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * w * 1.5, Math.sin(a) * w * 1.5); ctx.lineTo(Math.cos(a) * w * 2.1, Math.sin(a) * w * 2.1); ctx.stroke(); }
  ctx.restore();
}
// a folding chair. Origin = centre of the seat's top edge. part 'back' (posts + backrest, drawn before the sitter) | 'front' (seat + front legs, drawn over the thighs) | 'all'.
// k 0..1 pops it open; tip 0..1 throws the whole chair over (dir 1 = to the left, -1 = to the right; use part 'all' behind the actor)
function foldChairG(ctx, {part = 'all', k = 1, tip = 0, dir = 1, w = 230, legH = 150, backH = 190, color = '#7c8f4a'} = {}) {
  if (k <= 0) return; const e = Math.max(0.01, easeBack(k)), cd = dark(color, 0.22), q = ease(tip);
  ctx.save(); ctx.lineJoin = 'round'; if (q > 0) { ctx.translate(-dir * w * 0.2 * q, legH * (1 - 0.86 * q)); ctx.rotate(-dir * 1.45 * q); ctx.translate(0, -legH * (1 - q)); } ctx.scale(1, e);
  if (part !== 'front') { for (const sx of [-1, 1]) fs(ctx, rr(sx * (w / 2 - 14) - 9, -backH, 18, backH + legH, 6), cd, 5);
    fs(ctx, rr(-w / 2 + 6, -backH + 8, w - 12, 52, 12), color, 5); fs(ctx, rr(-w / 2 + 6, -backH + 76, w - 12, 30, 10), color, 5); }
  if (part !== 'back') { for (const sx of [-1, 1]) fs(ctx, rr(sx * (w / 2 - 24) - 10, 30, 20, legH - 30, 6), cd, 5);
    fs(ctx, rr(-w / 2, 0, w, 40, 12), color, 6); fs(ctx, rr(-w / 2 + 12, 5, w - 24, 9, 4), light(color, 0.25), 0); fs(ctx, rr(-w / 2 + 16, legH * 0.62, w - 32, 14, 5), cd, 4); }
  ctx.restore();
}
// the same chair folded flat, carried in a hand (origin = the hand, hanging down)
function chairFoldedG(ctx, {w = 60, h = 300, color = '#7c8f4a', rot = 0} = {}) {
  ctx.save(); ctx.rotate(rot); ctx.lineJoin = 'round'; const cd = dark(color, 0.22); fs(ctx, rr(-w / 2, -h * 0.35, w * 0.36, h, 7), cd, 5); fs(ctx, rr(w * 0.14, -h * 0.35, w * 0.36, h, 7), cd, 5);
  fs(ctx, rr(-w / 2 - 6, -h * 0.3, w + 12, 46, 9), color, 5); fs(ctx, rr(-w / 2 - 6, h * 0.02, w + 12, 30, 8), color, 5); fs(ctx, rr(-w / 2 - 4, h * 0.3, w + 8, 34, 8), color, 5); ctx.restore();
}
// glass on the pavement (origin = centre of the heap) and a pie that hit the ground
function shardsG(ctx, {n = 11, w = 300, seed = 1} = {}) {
  for (let i = 0; i < n; i++) { const x = (hashN(i * 3.7 + seed) - 0.5) * w, y = (hashN(i * 5.9 + seed) - 0.5) * 46, r = 12 + hashN(i * 2.3 + seed) * 16, a = hashN(i * 8.1 + seed) * 6.28;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(1, 0.55); const p = poly([[-r, -r * 0.5], [r, -r * 0.2], [r * 0.1, r * 0.8]]); fs(ctx, p, '#d9eef0', 3.5); ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(poly([[-r * 0.5, -r * 0.3], [r * 0.2, -r * 0.2], [-r * 0.1, r * 0.2]])); ctx.restore(); }
}
function pieDropG(ctx, {s = 1} = {}) {
  ctx.save(); ctx.scale(s, s); ctx.lineJoin = 'round'; const sp = new Path2D(); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, r = (i % 2 ? 78 : 54) + hashN(i * 3.1) * 14; i ? sp.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.36) : sp.moveTo(Math.cos(a) * r, Math.sin(a) * r * 0.36); } sp.closePath(); fs(ctx, sp, '#b5462f', 4);
  ctx.save(); ctx.rotate(-0.16); fs(ctx, poly([[-50, -8], [50, -8], [38, -38], [-38, -38]]), '#c9ccd2', 4.5); fs(ctx, el(0, -8, 52, 12), '#e0a24a', 4.5); ctx.restore();
  ctx.restore();
}

// the bakery door standing open (drawn over the plate's closed door): the dark inside and the leaf seen edge-on
function bakDoorG(ctx) { const {base} = BAKERY, [dx, dtop, dw] = BAKERY.door, door = new Path2D(); door.moveTo(dx, base - 22); door.lineTo(dx, dtop + dw / 2); door.arc(dx + dw / 2, dtop + dw / 2, dw / 2, Math.PI, 0); door.lineTo(dx + dw, base - 22); door.closePath();
  fs(ctx, door, '#6b4a34', 6); ctx.save(); ctx.clip(door); glow(ctx, dx + dw / 2, base - 160, 220, 0.5, '255,200,120'); ctx.restore(); fs(ctx, rr(dx + dw - 30, dtop + 70, 34, base - 22 - dtop - 70, 5), WARM.wood, 5); }

// ------------------------------------------------------------------ sets
const loafRow = (ctx, x, y, w, n = 4) => { for (let i = 0; i < n; i++) { ctx.save(); ctx.translate(x + w * ((i + 0.5) / n), y - 21 + (i % 2) * 4); ctx.rotate(i % 2 ? 0.12 : -0.1); fs(ctx, el(0, 0, w / n * 0.42, 19), i % 2 ? '#d9a066' : '#c98a4a', 4); ctx.restore(); } };
export const BAKERY = {base: 1290, win: [150, 850, 410, 330], door: [800, 890, 200], hit: [372, 1010]};   // ground line, the window pane [x, y, w, h], the door [x, top of the arch, w], where the ball goes in
Object.assign(SETS, {
  gcKitchen() {
    return ctx => { SETS.gKitchen({time: 'day'})(ctx);
      fs(ctx, rr(80, 760, 360, 300, 20), '#b5552f', 6); for (let i = 0; i < 4; i++) fs(ctx, el(130 + i * 80, 786, 17, 17), '#fbf1dc', 4);
      fs(ctx, rr(112, 820, 296, 224, 22), '#f1dfc0', 6); fs(ctx, rr(144, 856, 232, 128, 16), '#c98a4e', 5); fs(ctx, rr(150, 862, 70, 30, 8), 'rgba(255,255,255,.35)', 0);
      fs(ctx, rr(172, 930, 176, 14, 5), '#8a5a36', 4); fs(ctx, el(260, 918, 46, 18), '#e2b074', 4);   // a tray with a loaf behind the glass
      fs(ctx, rr(140, 1004, 240, 16, 8), '#c9c0ae', 5); };
  },
  // the bakery front in daylight: sign with the roundel, a shop window with an awning (broken = a star hole, cracks, glass on the sill), an arched door; the lane out of town on the far left
  gcBakery({broken = false} = {}) {
    return ctx => {
      const {base} = BAKERY, wall = '#f4dfba', [wx, wy, ww, wh] = BAKERY.win;
      sky(ctx, 'gold');
      fs(ctx, poly([[0, 1010], [180, 930], [420, 990], [700, 900], [1080, 980], [1080, 1300], [0, 1300]]), '#d9b27a', 4);
      // the lane out, far left: a pale road climbing away between two olives
      fs(ctx, poly([[0, base], [0, 1150], [44, 1068], [72, 1068], [104, base]]), '#ecd9ab', 4); olive(ctx, 30, 1090, 0.34);
      fs(ctx, rr(96, 560, 1000, base - 560, 4), wall, 6);
      ctx.fillStyle = dark(wall, 0.055); for (let i = 0; i < 10; i++) ctx.fill(el(140 + hashN(i * 1.7) * 880, 600 + hashN(i * 3.3 + 1) * 640, 42, 14));
      fs(ctx, poly([[66, 584], [590, 372], [1114, 584], [1114, 616], [66, 616]]), WARM.roof, 6);
      ctx.strokeStyle = dark(WARM.roof, 0.22); ctx.lineWidth = 4; for (let i = 1; i < 5; i++) { ctx.beginPath(); ctx.moveTo(78 + i * 42, 594 - i * 34); ctx.lineTo(1102 - i * 42, 594 - i * 34); ctx.stroke(); }
      // the sign: roundel + BAKERY
      fs(ctx, rr(316, 626, 560, 124, 12), '#6e4426', 6);
      ctx.save(); ctx.translate(392, 688); emblem(ctx, 47, {ink: '#c4643a', fill: '#fff6e2'}); ctx.restore();
      ctx.fillStyle = '#fbf1dc'; ctx.font = '108px GraceCaption'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillText('BAKERY', 650, 727); ctx.textAlign = 'left';
      // window: frame, pane, two shelves of loaves, awning
      fs(ctx, rr(wx - 18, wy - 18, ww + 36, wh + 36, 10), WARM.cream, 6); fs(ctx, rr(wx, wy, ww, wh, 6), '#fbe9c0', 4);
      for (const sy of [wy + 150, wy + 276]) { fs(ctx, rr(wx, sy, ww, 16, 3), '#8a5a36', 4); loafRow(ctx, wx, sy, ww); }
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(wx + ww / 2, wy); ctx.lineTo(wx + ww / 2, wy + wh); ctx.stroke();
      if (!broken) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill(poly([[wx + 40, wy + 20], [wx + 96, wy + 20], [wx + 30, wy + 150], [wx + 10, wy + 120]])); ctx.fill(poly([[wx + ww / 2 + 50, wy + 20], [wx + ww / 2 + 86, wy + 20], [wx + ww / 2 + 30, wy + 130]])); }
      else { // the star hole in the right pane, cracks, splinters on the sill
        const [hx, hy] = BAKERY.hit, star = new Path2D(); for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, r = (i % 2 ? 46 : 96) + hashN(i * 2.7) * 22; i ? star.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.9) : star.moveTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r * 0.9); } star.closePath();
        ctx.save(); ctx.clip(rr(wx, wy, ww, wh, 6)); fs(ctx, star, '#6b5240', 4.5);
        ctx.strokeStyle = 'rgba(42,33,30,.75)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = i * 0.9 + 0.3, r0 = 96, r1 = 150 + hashN(i * 4.4) * 90; ctx.beginPath(); ctx.moveTo(hx + Math.cos(a) * r0, hy + Math.sin(a) * r0 * 0.9); ctx.lineTo(hx + Math.cos(a + 0.12) * (r0 + r1) / 2, hy + Math.sin(a + 0.12) * (r0 + r1) / 2 * 0.9); ctx.lineTo(hx + Math.cos(a) * r1, hy + Math.sin(a) * r1 * 0.9); ctx.stroke(); }
        ctx.restore(); }
      const stripes = 9, sw = (ww + 36) / stripes; for (let i = 0; i < stripes; i++) fs(ctx, poly([[wx - 18 + i * sw, wy - 106], [wx - 18 + (i + 1) * sw, wy - 106], [wx - 30 + (i + 1) * sw * 1.03, wy - 18], [wx - 30 + i * sw * 1.03, wy - 18]]), i % 2 ? '#fbf1dc' : '#c4643a', 4);
      // the door
      const [dx, dtop, dw] = BAKERY.door, door = new Path2D(); door.moveTo(dx, base); door.lineTo(dx, dtop + dw / 2); door.arc(dx + dw / 2, dtop + dw / 2, dw / 2, Math.PI, 0); door.lineTo(dx + dw, base); door.closePath(); fs(ctx, door, WARM.wood, 6);
      fs(ctx, el(dx + dw / 2, dtop + dw / 2 + 6, 50, 60), '#f6e0b0', 4); ctx.fillStyle = WARM.gold; ctx.fill(el(dx + dw - 26, base - 140, 8, 8));
      cobbles(ctx, base, '#dcc29a'); fs(ctx, rr(dx - 40, base - 22, dw + 80, 36, 6), '#cfc3ae', 5);
      // no glass on the ground: the pale shards sat at head height behind whoever stood in front of the window (they read as horns on Sam). The star hole and the burst say «broken».
    };
  },
  // plain plaster in daylight: the backdrop behind the kid who holds the card to the camera
  gcWall() {
    return ctx => { const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#f8e6c0'); g.addColorStop(1, '#efd3a2'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = 'rgba(190,140,80,.10)'; for (let i = 0; i < 16; i++) ctx.fill(el(hashN(i * 2.9) * 1080, hashN(i * 4.7 + 2) * 1920, 70, 22)); };
  },
  // the open drawer from above: rows and rows of fresh cards standing on edge (no number anywhere), the knob at the bottom
  gcDrawer() {
    return ctx => {
      ctx.fillStyle = '#8a5a36'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.strokeStyle = 'rgba(60,30,10,.25)'; ctx.lineWidth = 6; for (let y = 60; y < 460; y += 96) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y + 14); ctx.stroke(); }
      fs(ctx, poly([[90, 330], [990, 330], [1066, 1560], [14, 1560]]), '#5a3a22', 9);                       // the inside of the box
      const rows = 9; for (let r = 0; r < rows; r++) { const q = r / (rows - 1), y = 500 + q * q * 560 + q * 380, sc = 0.5 + 0.62 * q, w = 190 * sc, x0 = lerp(120, 44, q), x1 = lerp(960, 1036, q), n = Math.ceil((x1 - x0) / (w * 0.6));
        for (let i = 0; i < n; i++) { const x = x0 + w * 0.5 + i * ((x1 - x0 - w) / Math.max(1, n - 1)); ctx.save(); ctx.translate(x, y + (hashN(r * 7.3 + i * 3.1) - 0.5) * 30 * sc); ctx.rotate((hashN(r * 2.1 + i * 5.7) - 0.5) * 0.09); drawCard(ctx, w, {holes: 0, hole: '#3a2a20'}); ctx.restore(); } }
      fs(ctx, poly([[14, 1560], [1066, 1560], [1080, 1640], [0, 1640]]), '#6b4426', 9);                      // the front board's top edge
      fs(ctx, rr(-20, 1640, 1120, 300, 0), '#c48a52', 9); ctx.strokeStyle = dark('#c48a52', 0.22); ctx.lineWidth = 7; ctx.strokeRect(60, 1690, 960, 300);
      fs(ctx, rr(350, 1764, 380, 52, 26), '#f4b942', 9); ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.fill(rr(384, 1774, 190, 12, 6));
      for (const sx of [0, 1]) { const g = ctx.createLinearGradient(sx ? 1080 : 0, 0, sx ? 900 : 180, 0); g.addColorStop(0, 'rgba(40,20,8,.35)'); g.addColorStop(1, 'rgba(40,20,8,0)'); ctx.fillStyle = g; ctx.fillRect(sx ? 900 : 0, 330, 180, 1230); }
    };
  },
});
// the verse parchment in SCREEN space (as verseScG), carrying its reference ON the card, OPAQUE (nothing ghosts through), with a speech TAIL toward the
// speaker (tail = {x, len}: on the bottom edge at screen x, pointing down) and able to arrive and LEAVE: `in`/`out` 0..1 fade the whole card.
// labels: [{text, y, size, color, stroke, t0}] pop in like the renderer's titles (scale 1.4 → 1 in 0.2 s). Drawn off-screen first because verseG owns globalAlpha.
let _vc = null;
function verseCardG(ctx, {cam = {z: 1, x: 540, y: 960}, out = 0, in: kin = 1, labels = [], font = 'GraceCaption', tail = null, t = 0, ...rest} = {}) {
  const a = ease(kin) * (1 - ease(out)); if (a <= 0.004) return;
  _vc ||= createCanvas(1080, 1920); const o = _vc.getContext('2d'); o.clearRect(0, 0, 1080, 1920);
  const {lines = [], y = 570, size = 66, lh = 1.32} = rest, bottom = y + (lines.length * size * lh + 90) / 2;
  if (tail) { const tp = new Path2D(); tp.moveTo(tail.x - 34, bottom - 8); tp.lineTo(tail.x + 34, bottom - 8); tp.lineTo(tail.x + (tail.dx || 0), bottom + (tail.len || 60)); tp.closePath();
    o.lineJoin = 'round'; o.fillStyle = 'rgba(60,30,10,.25)'; o.save(); o.translate(0, 10); o.fill(tp); o.restore(); o.fillStyle = '#fff6e2'; o.fill(tp); o.lineWidth = 6; o.strokeStyle = '#2a211e'; o.stroke(tp); }
  PROPS.verseG(o, {...rest, t: -99}); PROPS.verseG(o, {...rest, t});   // twice: the first pass (no words yet) makes the card opaque
  if (tail) { o.fillStyle = '#fff6e2'; o.fillRect(tail.x - 29, bottom - 12, 58, 15); }   // open the card's bottom line where the tail joins
  for (const L of labels) { if (t < L.t0) continue; const k = easeOut((t - L.t0) / 0.2);
    o.save(); o.translate(540, L.y); o.scale(lerp(1.4, 1, k), lerp(1.4, 1, k)); o.globalAlpha = k; o.font = `${L.size}px ${font}`; o.textAlign = 'center'; o.textBaseline = 'middle'; o.lineJoin = 'round';
    o.lineWidth = L.stroke || 12; o.strokeStyle = '#141414'; o.strokeText(L.text, 0, 0); o.fillStyle = L.color; o.fillText(L.text, 0, 0); o.restore(); }
  ctx.save(); ctx.translate(cam.x, cam.y); ctx.scale(1 / cam.z, 1 / cam.z); ctx.translate(-540, -960); ctx.globalAlpha = a; ctx.drawImage(_vc, 0, 0); ctx.restore();
}
// the wall calendar of the kitchen with a page that TEARS OFF: `from` until t0, then `to` underneath while the torn page flutters down. Origin = calendarG's.
function calendarTearG(ctx, {t = 0, t0 = 0, from = 'MON', to = 'TUE'} = {}) {
  PROPS.calendarG(ctx, {day: t < t0 ? from : to}); if (t < t0) return;
  const p = t - t0; if (p > 1.5) return;
  ctx.save(); ctx.translate(-26 * p + Math.sin(p * 7.5) * 46 * Math.min(1, p * 2), -30 + 26 * p + 330 * p * p); ctx.rotate(-0.25 * Math.sin(p * 6.3) - 0.5 * p); ctx.globalAlpha = 1 - clamp((p - 1.15) / 0.35);
  const pg = new Path2D(); pg.moveTo(-88, -52); for (let i = 1; i <= 8; i++) pg.lineTo(-88 + i * 22, -52 + (i % 2 ? 9 : 0)); pg.lineTo(88, 108); pg.lineTo(-88, 108); pg.closePath();   // ragged top edge
  fs(ctx, pg, '#fbf1dc', 5); ctx.fillStyle = INK; ctx.font = '64px GraceCaption'; ctx.textAlign = 'center'; ctx.fillText(from, 0, 62); ctx.textAlign = 'left';
  ctx.restore();
}
// a puff of flour: n pale blobs bursting out and up from the origin and fading (dur seconds). For hands being dusted off.
function flourG(ctx, {t = 0, t0 = 0, n = 6, dur = 0.5, r = 60} = {}) {
  const p = (t - t0) / dur; if (p <= 0 || p >= 1) return; ctx.save(); ctx.globalAlpha = 0.85 * (1 - p) * Math.min(1, p * 8);
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.62 + hashN(i * 7.3) * 0.3, d = r * easeOut(p) * (0.6 + 0.6 * hashN(i * 3.1 + 1)), q = 9 + 13 * hashN(i * 5.7 + 2) + 10 * p;
    ctx.fillStyle = '#fffaf0'; ctx.fill(el(Math.cos(a) * d, Math.sin(a) * d - 14 * p, q, q)); ctx.strokeStyle = 'rgba(120,96,70,.35)'; ctx.lineWidth = 2; ctx.stroke(el(Math.cos(a) * d, Math.sin(a) * d - 14 * p, q, q)); }
  ctx.restore();
}
// a bead of sweat sliding down beside a face. Origin = where it starts; k 0..1 = how far it has run (h px)
function sweatG(ctx, {k = 0, s = 1, h = 70} = {}) {
  if (k <= 0 || k >= 1) return; ctx.save(); ctx.translate(0, h * ease(k)); ctx.scale(s, s); ctx.globalAlpha = Math.min(1, k * 6, (1 - k) * 4);
  const d = new Path2D(); d.moveTo(0, -15); d.quadraticCurveTo(11, 2, 0, 9); d.quadraticCurveTo(-11, 2, 0, -15); d.closePath(); fs(ctx, d, '#bfe6f5', 3); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill(el(-3, 1, 2.2, 3.2)); ctx.restore();
}
Object.assign(PROPS, {verseCardG, calendarTearG, sweatG, flourG, bakDoorG, cardG, cardNeckG, punchG, punchHandG, clickG, plateScG, closeBodyG, standG, bakerKitG, hatHeldG, lampPostG, backHeadG, hairWreckG, tuftsG, scissorsG, frogG, watchGhostG, foldChairG, chairFoldedG, shardsG, pieDropG,
  emblemG(ctx, {r = 40, ink = '#c4643a', fill = null} = {}) { emblem(ctx, r, {ink, fill}); }});
