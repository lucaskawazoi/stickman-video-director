// R1 · rule-world 2D: full-body flat-vector characters as cutout rigs (head, eyes, lids, brows, mouth, arms, legs).
// Units: adult ≈ 100u tall, origin at the feet, y grows downward (negative = up). The renderer scales u→px.
import {Path2D as P2D} from '@napi-rs/canvas';
export const INK = '#2a211e';
const LW = 0.8; // outline in units

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export function mix(hexA, hexB, k) {
  const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
  const ch = (v, s) => (v >> s) & 255;
  const m = s => Math.round(ch(a, s) + (ch(b, s) - ch(a, s)) * k);
  return '#' + ((1 << 24) + (m(16) << 16) + (m(8) << 8) + m(0)).toString(16).slice(1);
}
export const dark = (hex, k = 0.18) => mix(hex, '#000000', k);
export const light = (hex, k = 0.25) => mix(hex, '#ffffff', k);

// ---------- body plans ----------
export const PLANS = {
  adult: {leg: 40, torso: 28, neck: 3, head: 15, sw: 23, hw: 20, upper: 14.5, fore: 13.5, armW: 4.2, legW: 8.6},
  elder: {leg: 42, torso: 28, neck: 3, head: 15, sw: 22, hw: 19, upper: 15, fore: 14, armW: 4, legW: 8},
  kid: {leg: 25, torso: 20, neck: 2, head: 14.5, sw: 18, hw: 17, upper: 10.5, fore: 10, armW: 3.6, legW: 7},
};

// ---------- poses: [shoulder, elbow] per arm in degrees; 0 = hanging, + = outward/up, − = across the body ----------
export const POSES = {
  rest: {L: [10, 4], R: [10, 4]},
  wave: {L: [10, 4], R: [150, -30]},
  waveL: {L: [150, -30], R: [10, 4]},
  cheer: {L: [155, 10], R: [155, 10]},
  up: {L: [155, 10], R: [155, 10]},      // cheer without the shake (calm beats)
  rock: {L: [-25, -70], R: [-25, -70]},  // carry + rocking (renderer adds the sway)
  hips: {L: [40, -115], R: [40, -115]},
  shrug: {L: [55, 70], R: [55, 70]},
  point: {L: [10, 4], R: [95, 0]},
  pointL: {L: [95, 0], R: [10, 4]},
  cheeks: {L: [30, -150], R: [30, -150]},
  face: {L: [20, -160], R: [20, -160]},
  hold: {L: [25, -95], R: [25, -95]},
  knock: {L: [10, 4], R: [70, 60]},
  reach: {L: [10, 4], R: [70, 15]},
  hugR: {L: [55, -40], R: [80, 20]},      // hugging someone on the screen-right
  hugL: {L: [80, 20], R: [55, -40]},      // hugging someone on the screen-left
  hugBoth: {L: [-60, -60], R: [-60, -60]},
  water: {L: [10, 4], R: [60, 30]},
  heart: {L: [-20, -130], R: [-20, -130]},
  fists: {L: [30, -120], R: [30, -120]},
  sad: {L: [4, 2], R: [4, 2]},
  carry: {L: [-25, -70], R: [-25, -70]},
};

// ---------- expressions ----------
export const EXPR = {
  neutral: {brow: 0, browY: 0, mouth: 'smile', curve: 0.25, lid: 0.12},
  happy: {brow: -6, browY: -1, mouth: 'grin', curve: 0.8, lid: 0},
  joy: {brow: -8, browY: -2, mouth: 'open', curve: 1, lid: 0, closed: 'happy'},
  sad: {brow: 22, browY: 0, mouth: 'sad', curve: 0.6, lid: 0.35},
  cry: {brow: 26, browY: 0, mouth: 'wail', curve: 0.8, lid: 0.2, tears: true},
  worried: {brow: 18, browY: -1, mouth: 'flat', curve: 0.1, lid: 0.15},
  shock: {brow: -12, browY: -3, mouth: 'o', curve: 1, lid: 0, pupil: 0.7},
  angry: {brow: -20, browY: 1, mouth: 'frown', curve: 0.5, lid: 0.25},
  tired: {brow: 10, browY: 1, mouth: 'flat', curve: 0, lid: 0.5},
  love: {brow: -4, browY: -1, mouth: 'smile', curve: 1, lid: 0, closed: 'happy'},
  sleep: {brow: 0, browY: 1, mouth: 'smile', curve: 0.1, lid: 0, closed: 'sleep'},
  grey: {brow: 6, browY: 1, mouth: 'flat', curve: 0, lid: 0.45},
  firm: {brow: 8, browY: 1, mouth: 'flat', curve: 0, lid: 0.3},
  // ep6 (o bocejo): bocejo de verdade (olhos fechados, boca enorme), bocejo fingido (um olho aberto, conferindo) e o bocejo segurado (bochecha cheia, olho marejado)
  yawn: {brow: 16, browY: -3, mouth: 'yawn', curve: 1, lid: 0, closed: 'sleep'},
  fakeyawn: {brow: -10, browY: -3, mouth: 'yawn', curve: 1, lid: 0, wink: true},
  hold: {brow: 22, browY: 0, mouth: 'flat', curve: 0, lid: 0.3, tears: true, puff: true},
  protest: {brow: 20, browY: -1, mouth: 'wail', curve: 0.5, lid: 0.05, talkMouth: 'wail'}, // ep6: quem se defende falando: boca aberta virada para baixo, não o sorriso da fala comum
};

// ---------- drawing primitives ----------
function fillStroke(ctx, path, fill, w = LW, ink = INK) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
  if (w) { ctx.lineWidth = w; ctx.strokeStyle = ink; ctx.lineJoin = 'round'; ctx.stroke(path); }
}
function circle(x, y, r) { const p = new P2D(); p.arc(x, y, r, 0, Math.PI * 2); return p; }
function ellipse(x, y, rx, ry, rot = 0) { const p = new P2D(); p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return p; }
function rrect(x, y, w, h, r) { const p = new P2D(); p.roundRect(x, y, w, h, r); return p; }
function segment(ctx, a, b, width, color) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = INK; ctx.lineWidth = width + LW * 2; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
}
function polyline(ctx, pts, width, color) {
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const [w, c] of [[width + LW * 2, INK], [width, color]]) {
    ctx.strokeStyle = c; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(...pts[0]); for (const p of pts.slice(1)) ctx.lineTo(...p); ctx.stroke();
  }
}
const rad = d => d * Math.PI / 180;

// ---------- the character ----------
// spec: {plan, skin, hair:{style,color}, outfit:{type,color,color2}, pants, shoes, glasses, mustache, blush, browColor}
// st: {pose:{L,R}, expr, talk(0..1), blink(0..1), gaze:[dx,dy], walk(phase or null), tilt(deg), bob(u), arms over: 'front'}
export function drawCharacter(ctx, spec, st = {}) {
  const P = PLANS[spec.plan || 'adult'];
  const hipY = -P.leg, shY = -(P.leg + P.torso) + 2, neckY = -(P.leg + P.torso), headY = neckY - P.neck - P.head * 0.92;
  const pose = st.pose || POSES.rest;
  const bob = st.bob || 0;
  // shadow
  ctx.fillStyle = 'rgba(30,20,20,.16)'; ctx.fill(ellipse(0, 0.5, P.hw * 0.9, 2.6));
  ctx.save(); ctx.translate(0, bob);
  if (st.cape) drawCape(ctx, P, st.cape, shY, hipY);
  // legs
  const walk = st.walk;
  const legA = walk == null ? [0, 0] : [Math.sin(walk) * 16, -Math.sin(walk) * 16];
  const legX = P.hw * 0.26;
  [-1, 1].forEach((sg, i) => {
    ctx.save(); ctx.translate(sg * legX, hipY); ctx.rotate(rad(legA[i] + (st.legSpread || 0) * sg));
    const L = P.leg - 3;
    if (spec.outfit?.type === 'dress' || spec.legsBare) fillStroke(ctx, rrect(-P.legW * 0.28, 0, P.legW * 0.56, L, 2), spec.skin);
    else fillStroke(ctx, rrect(-P.legW / 2, -2, P.legW, L + 1, 2.5), spec.pants || '#3b4a6b');
    // shoe
    ctx.save(); ctx.translate(0, L + 0.5);
    fillStroke(ctx, (() => { const p = new P2D(); p.ellipse(sg * 1.6, 0.6, P.legW * 0.62, 2.6, 0, 0, Math.PI * 2); return p; })(), spec.shoes || '#2c2c34');
    ctx.restore(); ctx.restore();
  });
  // torso
  const o = spec.outfit || {type: 'shirt', color: '#3d5a99'};
  const torsoTop = shY - 2, torsoH = hipY - torsoTop + 2;
  const torso = new P2D();
  torso.moveTo(-P.sw / 2, torsoTop + 5); torso.quadraticCurveTo(-P.sw / 2, torsoTop, -P.sw / 2 + 5, torsoTop);
  torso.lineTo(P.sw / 2 - 5, torsoTop); torso.quadraticCurveTo(P.sw / 2, torsoTop, P.sw / 2, torsoTop + 5);
  torso.lineTo(P.hw / 2, torsoTop + torsoH); torso.lineTo(-P.hw / 2, torsoTop + torsoH); torso.closePath();
  if (o.type === 'dress') {
    fillStroke(ctx, torso, o.color);
    const skirt = new P2D(); const w0 = P.hw * 0.5, y0 = hipY - 6, w1 = P.hw * 0.86, y1 = hipY + P.leg * 0.42;
    skirt.moveTo(-w0, y0); skirt.lineTo(w0, y0); skirt.quadraticCurveTo(w1 * 0.9, (y0 + y1) / 2, w1, y1);
    skirt.quadraticCurveTo(0, y1 + 2.5, -w1, y1); skirt.quadraticCurveTo(-w1 * 0.9, (y0 + y1) / 2, -w0, y0); skirt.closePath();
    fillStroke(ctx, skirt, o.color);
    ctx.strokeStyle = dark(o.color, 0.15); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-w0 + 1, y0 + 1); ctx.lineTo(w0 - 1, y0 + 1); ctx.stroke();
    // white collar
    const col = new P2D(); col.moveTo(-5.5, torsoTop + 0.5); col.quadraticCurveTo(-3, torsoTop + 5, 0, torsoTop + 2.5); col.quadraticCurveTo(3, torsoTop + 5, 5.5, torsoTop + 0.5); col.closePath();
    fillStroke(ctx, col, o.color2 || '#ffffff', 0.6);
  } else if (o.type === 'cardigan') {
    fillStroke(ctx, torso, o.color2 || '#f1ece2');
    for (const sg of [-1, 1]) {
      const pnl = new P2D(); pnl.moveTo(sg * 1.2, torsoTop); pnl.lineTo(sg * (P.sw / 2 - 5), torsoTop); pnl.quadraticCurveTo(sg * P.sw / 2, torsoTop, sg * P.sw / 2, torsoTop + 5);
      pnl.lineTo(sg * P.hw / 2, torsoTop + torsoH); pnl.lineTo(sg * 2.2, torsoTop + torsoH); pnl.closePath();
      fillStroke(ctx, pnl, o.color);
    }
    for (let i = 0; i < 3; i++) { ctx.fillStyle = dark(o.color, 0.35); ctx.fill(ellipse(2.4, torsoTop + 7 + i * 6, 0.9, 0.9)); }
  } else {
    fillStroke(ctx, torso, o.color);
    if (o.type === 'stripes') {
      ctx.save(); ctx.clip(torso); ctx.fillStyle = o.color2 || '#ffffff';
      for (let y = torsoTop + 3; y < hipY; y += 5) ctx.fillRect(-P.sw, y, P.sw * 2, 2.2);
      ctx.restore(); ctx.lineWidth = LW; ctx.strokeStyle = INK; ctx.stroke(torso);
    }
    if (o.type === 'blouse') { ctx.strokeStyle = dark(o.color, 0.3); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-P.hw / 2 + 0.6, hipY - 3); ctx.lineTo(P.hw / 2 - 0.6, hipY - 3); ctx.stroke(); }
    if (o.type === 'pajama') { ctx.fillStyle = light(o.color, 0.45); for (const [x, y] of [[-5, 8], [4, 13], [-3, 19], [6, 4]]) ctx.fill(ellipse(x, torsoTop + y, 1.1, 1.1)); }
    // round neck
    const nk = new P2D(); nk.ellipse(0, torsoTop + 0.4, 4.2, 2.2, 0, 0, Math.PI); fillStroke(ctx, nk, dark(o.color, 0.12), 0.6);
  }
  // neck
  fillStroke(ctx, rrect(-2.4, neckY - 1.5, 4.8, P.neck + 3.5, 1.5), spec.skin, 0.6);
  if (spec.apron) { // ep4: bib apron over any outfit
    const ap = new P2D(); ap.roundRect(-P.hw * 0.42, torsoTop + 7, P.hw * 0.84, torsoH + 6, 1.5); fillStroke(ctx, ap, spec.apron);
    ctx.strokeStyle = INK; ctx.lineWidth = LW; ctx.beginPath(); ctx.moveTo(-P.hw * 0.3, torsoTop + 7); ctx.lineTo(-3, torsoTop + 0.5); ctx.moveTo(P.hw * 0.3, torsoTop + 7); ctx.lineTo(3, torsoTop + 0.5); ctx.stroke();
  }
  if (spec.tie) { // ep6: gravata; r (graus) entorta
    ctx.save(); ctx.translate(0, torsoTop + 1.2); ctx.rotate(rad(spec.tie.r || 0));
    const tp = new P2D(); tp.moveTo(-1.9, 0); tp.lineTo(1.9, 0); tp.lineTo(1.3, 2.6); tp.lineTo(2.7, 13); tp.lineTo(0, 16.5); tp.lineTo(-2.7, 13); tp.lineTo(-1.3, 2.6); tp.closePath();
    fillStroke(ctx, tp, spec.tie.color || '#e84a5f', 0.7); ctx.restore();
  }
  if (spec.collar) fillStroke(ctx, rrect(-3, torsoTop - 0.8, 6, 2.8, 0.8), spec.collar, 0.6); // ep6: colarinho de padre
  if (st.cape) { // knot of the towel at the neck
    const c = st.cape.color || '#e23b3b';
    fillStroke(ctx, ellipse(-2.6, torsoTop + 2.2, 2.6, 1.7, -0.5), c, 0.6); fillStroke(ctx, ellipse(2.6, torsoTop + 2.2, 2.6, 1.7, 0.5), c, 0.6); fillStroke(ctx, circle(0, torsoTop + 1.6, 1.5), dark(c, 0.12), 0.6);
  }
  if (st.badge && !st.badgeFront) drawBadge(ctx, P, st.badge, torsoTop, neckY, st.flip);
  // arms (behind-head order is fine for front view)
  const armColor = spec.armSkin === false ? o.color : spec.skin;
  const sleeve = o.type === 'dress' ? o.color : o.color;
  const arms = [];
  [['L', -1], ['R', 1]].forEach(([k, sg]) => {
    const [a1, a2] = pose[k];
    const S = [sg * (P.sw / 2 - 1.8), shY + 1.2];
    const E = [S[0] + sg * Math.sin(rad(a1)) * P.upper, S[1] + Math.cos(rad(a1)) * P.upper];
    const W = [E[0] + sg * Math.sin(rad(a1 + a2)) * P.fore, E[1] + Math.cos(rad(a1 + a2)) * P.fore];
    arms.push({S, E, W, sg});
  });
  const drawArm = ({S, E, W}) => {
    polyline(ctx, [S, E, W], P.armW, armColor);
    const k = spec.longSleeves ? 1 : 0.6, M = [S[0] + (E[0] - S[0]) * k, S[1] + (E[1] - S[1]) * k];
    segment(ctx, S, M, P.armW + 2.2, sleeve);
    if (spec.longSleeves) segment(ctx, E, [E[0] + (W[0] - E[0]) * 0.75, E[1] + (W[1] - E[1]) * 0.75], P.armW + 1.6, sleeve);
    fillStroke(ctx, circle(W[0], W[1], P.armW * 0.82), spec.skin);
  };
  if (!st.armsFront) arms.forEach(drawArm);
  if (st.badge && st.badgeFront) drawBadge(ctx, P, st.badge, torsoTop, neckY, st.flip);
  // head
  ctx.save(); ctx.translate(0, headY); ctx.rotate(rad(st.tilt || 0));
  drawHead(ctx, spec, P.head, st);
  ctx.restore();
  ctx.restore();
  return {arms, drawArm, headTop: headY - P.head * 1.15 + bob, headY: headY + bob, height: -headY + P.head};
}

// ep4 · cape: a towel tied at the neck, drawn behind the body. flow −1..1 trails it to one side (running), wave = phase.
function drawCape(ctx, P, cape, shY, hipY) {
  const c = cape.color || '#e23b3b', f = cape.flow || 0, wv = Math.sin(cape.wave || 0) * (1 + Math.abs(f) * 2.5);
  const top = shY - 1, bot = hipY + P.leg * (0.5 - Math.abs(f) * 0.18), dx = -f * 26;
  const p = new P2D();
  p.moveTo(-P.sw / 2 + 1, top); p.lineTo(P.sw / 2 - 1, top);
  p.quadraticCurveTo(P.sw * 0.72 + dx * 0.35, (top + bot) / 2, P.hw * 0.86 + dx + wv, bot);
  p.quadraticCurveTo(dx * 0.9, bot + 4 + wv, -P.hw * 0.86 + dx - wv, bot - 1.5);
  p.quadraticCurveTo(-P.sw * 0.72 + dx * 0.35, (top + bot) / 2, -P.sw / 2 + 1, top); p.closePath();
  fillStroke(ctx, p, c);
  ctx.strokeStyle = dark(c, 0.2); ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(-3 + dx * 0.4, top + 10); ctx.quadraticCurveTo(-4 + dx * 0.7, (top + bot) / 2, -5 + dx, bot - 4); ctx.moveTo(4 + dx * 0.4, top + 10); ctx.quadraticCurveTo(5 + dx * 0.7, (top + bot) / 2, 7 + dx, bot - 4); ctx.stroke();
}

// ep4 · crachá: an oversized name badge on a lanyard. badge = {title, name, blank, back, pop (scale), ink (0..1 stamp ring), s (size)}
function drawBadge(ctx, P, b, torsoTop, neckY, flip) {
  const linhas = String(b.name || '').split('\n'), multi = linhas.length > 1;
  const k = (b.s || 1) * (b.pop || 1), bw = 27 * k, bh = (multi ? (b.title ? 4.6 : 0) + linhas.length * 7.4 + 2.2 : b.title ? 16.5 : 13.5) * k, cy = torsoTop + 5.5 + bh / 2;
  ctx.strokeStyle = b.cord || '#3f7fd6'; ctx.lineWidth = 1.1; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-3.6, neckY + 1.5); ctx.lineTo(-bw * 0.22, cy - bh / 2 + 0.5); ctx.moveTo(3.6, neckY + 1.5); ctx.lineTo(bw * 0.22, cy - bh / 2 + 0.5); ctx.stroke();
  ctx.save(); ctx.translate(0, cy); ctx.rotate(rad(b.tilt || 0)); if (b.sx != null) ctx.scale(Math.max(0.04, b.sx), 1); // sx: o crachá girando no cordão
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill(rrect(-bw / 2 + 0.6, -bh / 2 + 1, bw, bh, 2));
  fillStroke(ctx, rrect(-bw / 2, -bh / 2, bw, bh, 2), b.back ? '#cdbf9f' : '#ffffff');
  fillStroke(ctx, rrect(-2.6 * k, -bh / 2 - 1.6 * k, 5.2 * k, 3 * k, 0.8), '#9aa3b2', 0.6); // clip
  if (b.back) { ctx.strokeStyle = '#b3a37f'; ctx.lineWidth = 0.6; for (const y of [-bh * 0.18, bh * 0.05, bh * 0.28]) { ctx.beginPath(); ctx.moveTo(-bw * 0.36, y); ctx.lineTo(bw * 0.36, y); ctx.stroke(); } ctx.restore(); return; }
  if (flip) ctx.scale(-1, 1); // text never mirrors
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const fit = (text, size, maxW) => { ctx.font = `${size}px R1Caption`; const w = ctx.measureText(text).width; return w > maxW ? size * maxW / w : size; };
  if (b.title) { ctx.fillStyle = '#e8414b'; ctx.fillRect(-bw / 2 + 0.4, -bh / 2 + 0.4, bw - 0.8, 4.6 * k); ctx.font = `${fit(b.title, 3.3 * k, bw - 3)}px R1Caption`; ctx.fillStyle = '#ffffff'; ctx.fillText(b.title, 0, -bh / 2 + 2.55 * k); } // título menor que a faixa (o crítico viu «DONA» vazando no branco)
  const top = b.title ? -bh / 2 + 4.6 * k : -bh / 2, mid = (top + bh / 2) / 2 + 0.3;
  if (b.blank || !b.name) { ctx.strokeStyle = '#b9bec9'; ctx.lineWidth = 0.9; ctx.setLineDash([2.2, 1.6]); ctx.beginPath(); ctx.moveTo(-bw * 0.36, mid + 2.2 * k); ctx.lineTo(bw * 0.36, mid + 2.2 * k); ctx.stroke(); ctx.setLineDash([]); }
  else if (multi) {
    const lh = (bh / 2 - top - 1.6 * k) / linhas.length; ctx.fillStyle = b.color || INK;
    linhas.forEach((l, i) => { ctx.font = `${Math.min(lh * 0.92, fit(l, lh * 0.92, bw - 3.4))}px R1Caption`; ctx.fillText(l, 0, top + 1.1 * k + lh * (i + 0.5)); });
  } else {
    const maxH = (bh / 2 - top) * 0.86; ctx.font = `${Math.min(maxH, fit(b.name, maxH, bw - 3.4))}px R1Caption`;
    ctx.fillStyle = b.color || INK; ctx.fillText(b.name, 0, mid + 0.5);
    if (b.ink) { ctx.globalAlpha = b.ink; ctx.strokeStyle = '#3558c9'; ctx.lineWidth = 1.4; ctx.stroke(ellipse(0, mid, bw * 0.62, bh * 0.62)); ctx.globalAlpha = 1; }
  }
  ctx.restore();
}

export function bodyMetrics(spec) {
  const P = PLANS[spec.plan || 'adult'];
  const neckY = -(P.leg + P.torso), headY = neckY - P.neck - P.head * 0.92;
  return {headY, top: headY - P.head * 1.2, head: P.head};
}

function drawHead(ctx, spec, R, st) {
  const hair = spec.hair || {style: 'short', color: '#3b2a20'};
  const ex = EXPR[st.expr || 'neutral'] || EXPR.neutral;
  // back hair
  if (hair.style === 'puffs') for (const sg of [-1, 1]) {
    fillStroke(ctx, circle(sg * R * 0.92, -R * 0.82, R * 0.58), hair.color);
    ctx.fillStyle = light(hair.color, 0.12); ctx.fill(circle(sg * R * 0.85, -R * 0.95, R * 0.2));
  }
  if (hair.style === 'bun') fillStroke(ctx, circle(0, -R * 1.12, R * 0.42), hair.color);
  if (hair.style === 'long') { const h = new P2D(); h.moveTo(-R * 0.9, -R * 0.2); h.bezierCurveTo(-R * 1.15, R * 0.6, -R * 1.1, R * 1.2, -R * 0.95, R * 1.45); h.lineTo(-R * 0.45, R * 1.4); h.quadraticCurveTo(-R * 0.6, R * 0.6, -R * 0.5, R * 0.2); h.lineTo(R * 0.5, R * 0.2); h.quadraticCurveTo(R * 0.6, R * 0.6, R * 0.45, R * 1.4); h.lineTo(R * 0.95, R * 1.45); h.bezierCurveTo(R * 1.1, R * 1.2, R * 1.15, R * 0.6, R * 0.9, -R * 0.2); h.closePath(); fillStroke(ctx, h, hair.color); }
  if (hair.style === 'bald') for (const sg of [-1, 1]) {
    const t = new P2D(); const x = sg * R * 0.9;
    t.arc(x, -R * 0.05, R * 0.3, 0, Math.PI * 2); t.arc(x + sg * R * 0.1, R * 0.28, R * 0.26, 0, Math.PI * 2);
    fillStroke(ctx, t, hair.color, 0.7);
  }
  // ears
  for (const sg of [-1, 1]) fillStroke(ctx, ellipse(sg * R * 0.93, R * 0.08, R * 0.2, R * 0.26), spec.skin, 0.7);
  // head
  const head = new P2D(); head.ellipse(0, 0, R * 0.93, R, 0, 0, Math.PI * 2);
  fillStroke(ctx, head, spec.skin);
  // jaw shade
  ctx.save(); ctx.clip(head); ctx.fillStyle = 'rgba(80,30,20,.07)'; ctx.fill(ellipse(R * 0.35, R * 0.55, R * 0.9, R * 0.6)); ctx.restore();
  if (hair.style === 'bald') { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.fill(ellipse(-R * 0.35, -R * 0.7, R * 0.25, R * 0.12, -0.4)); }
  // front hair
  const cap = new P2D();
  if (['puffs', 'bun', 'short', 'long', 'young', 'curly'].includes(hair.style)) {
    const low = hair.style === 'short' || hair.style === 'young' ? -0.42 : -0.38;
    cap.moveTo(-R * 0.95, R * 0.05);
    cap.bezierCurveTo(-R * 1.05, -R * 1.25, R * 1.05, -R * 1.25, R * 0.95, R * 0.05);
    if (hair.style === 'young' || hair.style === 'short') {
      cap.quadraticCurveTo(R * 0.85, low * R, R * 0.35, low * R - R * 0.05); cap.quadraticCurveTo(-R * 0.1, low * R + R * 0.12, -R * 0.55, low * R);
      cap.quadraticCurveTo(-R * 0.85, low * R + R * 0.1, -R * 0.95, R * 0.05);
    } else if (hair.style === 'curly') {
      for (let i = 0; i <= 6; i++) { const x = R * 0.95 - i * R * 0.32; cap.quadraticCurveTo(x - R * 0.16, low * R + R * 0.22, x - R * 0.32, low * R); }
    } else {
      cap.quadraticCurveTo(R * 0.7, low * R, R * 0.1, low * R - R * 0.08); cap.quadraticCurveTo(-R * 0.5, low * R + R * 0.05, -R * 0.95, R * 0.05);
    }
    cap.closePath();
    fillStroke(ctx, cap, hair.color);
    ctx.save(); ctx.clip(cap); ctx.fillStyle = 'rgba(255,255,255,.12)'; ctx.fill(ellipse(-R * 0.3, -R * 0.85, R * 0.4, R * 0.15, -0.3)); ctx.restore();
    if (hair.style === 'puffs') for (const sg of [-1, 1]) fillStroke(ctx, rrect(sg * R * 0.72 - R * 0.12, -R * 0.78, R * 0.24, R * 0.3, 1), hair.band || '#f5c518', 0.6);
  }
  // face
  const eyeX = R * 0.37, eyeY = -R * 0.04, erx = R * 0.25, ery = R * 0.31;
  const blink = clamp(st.blink || 0);
  const gaze = st.gaze || [0, 0];
  for (const sg of [-1, 1]) {
    const x = sg * eyeX;
    if (ex.closed || blink > 0.85 || (ex.wink && sg === -1)) {
      ctx.strokeStyle = INK; ctx.lineWidth = R * 0.075; ctx.lineCap = 'round'; ctx.beginPath();
      if (ex.closed === 'happy') { ctx.moveTo(x - erx, eyeY + ery * 0.2); ctx.quadraticCurveTo(x, eyeY - ery * 0.9, x + erx, eyeY + ery * 0.2); }
      else { ctx.moveTo(x - erx, eyeY); ctx.quadraticCurveTo(x, eyeY + ery * 0.6, x + erx, eyeY); }
      ctx.stroke(); continue;
    }
    const eye = new P2D(); eye.ellipse(x, eyeY, erx, ery, 0, 0, Math.PI * 2);
    fillStroke(ctx, eye, '#ffffff', R * 0.06);
    ctx.save(); ctx.clip(eye);
    const pr = R * 0.14 * (ex.pupil || 1), px = x + gaze[0] * erx * 0.45, py = eyeY + R * 0.03 + gaze[1] * ery * 0.4;
    ctx.fillStyle = spec.eye || '#3a2418'; ctx.fill(circle(px, py, pr));
    ctx.fillStyle = '#ffffff'; ctx.fill(circle(px - pr * 0.35, py - pr * 0.4, pr * 0.32));
    const lid = clamp(Math.max(ex.lid || 0, blink));
    if (lid > 0.01) {
      ctx.fillStyle = spec.skin; ctx.fillRect(x - erx - 1, eyeY - ery - 1, erx * 2 + 2, (ery * 2 + 1) * lid + 0.5);
      ctx.strokeStyle = INK; ctx.lineWidth = R * 0.06; ctx.beginPath(); ctx.moveTo(x - erx, eyeY - ery + ery * 2 * lid); ctx.lineTo(x + erx, eyeY - ery + ery * 2 * lid); ctx.stroke();
    }
    ctx.restore();
    ctx.lineWidth = R * 0.06; ctx.strokeStyle = INK; ctx.stroke(eye);
    if (ex.tears) { ctx.fillStyle = '#7cc6ff'; const tp = new P2D(); tp.moveTo(x + sg * erx * 0.4, eyeY + ery); tp.quadraticCurveTo(x + sg * erx * 0.9, eyeY + ery * 2.2, x + sg * erx * 0.4, eyeY + ery * 2.4); tp.quadraticCurveTo(x - sg * erx * 0.1, eyeY + ery * 2.2, x + sg * erx * 0.4, eyeY + ery); ctx.fill(tp); }
  }
  if (spec.wrinkles) { ctx.strokeStyle = 'rgba(60,30,20,.45)'; ctx.lineWidth = R * 0.04; for (const sg of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sg * (eyeX + erx + R * 0.05), eyeY + ery * 0.1); ctx.lineTo(sg * (eyeX + erx + R * 0.16), eyeY + ery * 0.3); ctx.stroke(); } }
  // brows
  const bw = spec.bushyBrows ? R * 0.11 : R * 0.075;
  for (const sg of [-1, 1]) {
    const x = sg * eyeX, y = eyeY - ery - R * 0.16 + (ex.browY || 0) * R * 0.04, a = -rad(ex.brow || 0) * sg;
    const dx = Math.cos(a) * R * 0.2, dy = Math.sin(a) * R * 0.2;
    ctx.lineCap = 'round';
    if (spec.bushyBrows) { ctx.strokeStyle = INK; ctx.lineWidth = bw + 1.1; ctx.beginPath(); ctx.moveTo(x - dx, y + dy); ctx.lineTo(x + dx, y - dy); ctx.stroke(); }
    ctx.strokeStyle = spec.browColor || INK; ctx.lineWidth = bw; ctx.beginPath(); ctx.moveTo(x - dx, y + dy); ctx.lineTo(x + dx, y - dy); ctx.stroke();
  }
  // nose
  const nose = new P2D(); const nz = spec.bigNose ? 1.5 : 1;
  nose.ellipse(0, R * 0.2, R * 0.11 * nz, R * 0.09 * nz, 0, 0, Math.PI * 2);
  fillStroke(ctx, nose, dark(spec.skin, 0.12), R * 0.045);
  if (ex.puff) for (const sg of [-1, 1]) { fillStroke(ctx, ellipse(sg * R * 0.7, R * 0.46, R * 0.28, R * 0.25), spec.skin, R * 0.05); ctx.fillStyle = 'rgba(255,110,120,.42)'; ctx.fill(ellipse(sg * R * 0.72, R * 0.48, R * 0.16, R * 0.12)); }
  // blush
  if (spec.blush) { ctx.fillStyle = 'rgba(255,110,120,.32)'; for (const sg of [-1, 1]) ctx.fill(ellipse(sg * R * 0.6, R * 0.32, R * 0.16, R * 0.09)); }
  // mouth
  drawMouth(ctx, R, ex, clamp(st.talk || 0), spec);
  if (spec.mustache) {
    const m = new P2D(); m.moveTo(0, R * 0.32);
    m.bezierCurveTo(-R * 0.15, R * 0.24, -R * 0.42, R * 0.3, -R * 0.46, R * 0.47); m.bezierCurveTo(-R * 0.3, R * 0.44, -R * 0.14, R * 0.46, 0, R * 0.4);
    m.bezierCurveTo(R * 0.14, R * 0.46, R * 0.3, R * 0.44, R * 0.46, R * 0.47); m.bezierCurveTo(R * 0.42, R * 0.3, R * 0.15, R * 0.24, 0, R * 0.32);
    fillStroke(ctx, m, spec.mustache, R * 0.04);
  }
  if (spec.glasses) {
    ctx.strokeStyle = spec.glasses; ctx.lineWidth = R * 0.07;
    for (const sg of [-1, 1]) { ctx.beginPath(); ctx.arc(sg * eyeX, eyeY, R * 0.33, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(-eyeX + R * 0.33, eyeY - R * 0.03); ctx.quadraticCurveTo(0, eyeY - R * 0.12, eyeX - R * 0.33, eyeY - R * 0.03); ctx.stroke();
  }
}

function drawMouth(ctx, R, ex, talk, spec) {
  const y = R * 0.52;
  let kind = ex.mouth, open = 0;
  if (talk > 0.05 && kind !== 'yawn') { open = talk; kind = ex.talkMouth || 'open'; }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (kind === 'yawn') { // ep6: boca enorme e alta, dentes em cima, língua embaixo; quem fala bocejando mexe só a altura
    const w = R * 0.3, h = R * (0.3 + 0.04 * talk), cy = y + R * 0.13, m = new P2D(); m.ellipse(0, cy, w, h, 0, 0, Math.PI * 2);
    ctx.save(); fillStroke(ctx, m, '#6b1f23', R * 0.06); ctx.clip(m);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(-w, cy - h, w * 2, h * 0.34); ctx.fillStyle = '#e8737b'; ctx.fill(ellipse(0, cy + h * 0.78, w * 0.72, h * 0.5));
    ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = R * 0.06; ctx.stroke(m);
    return;
  }
  if (kind === 'open' || kind === 'wail' || kind === 'grin' || kind === 'o') {
    const w = kind === 'o' ? R * 0.14 : kind === 'grin' ? R * 0.33 : R * 0.26;
    const h = kind === 'o' ? R * 0.2 : kind === 'grin' ? R * 0.26 : R * (0.1 + 0.26 * (open || ex.curve || 0.6));
    const m = new P2D();
    if (kind === 'o') m.ellipse(0, y + h * 0.3, w, h, 0, 0, Math.PI * 2);
    else if (kind === 'wail') { m.moveTo(-w, y + h); m.quadraticCurveTo(0, y - h * 0.6, w, y + h); m.quadraticCurveTo(0, y + h * 1.3, -w, y + h); }
    else { m.moveTo(-w, y); m.quadraticCurveTo(0, y + R * 0.05, w, y); m.quadraticCurveTo(w * 0.8, y + h * 1.25, 0, y + h * 1.3); m.quadraticCurveTo(-w * 0.8, y + h * 1.25, -w, y); }
    ctx.save(); fillStroke(ctx, m, '#6b1f23', R * 0.06); ctx.clip(m);
    if (kind === 'grin') { ctx.fillStyle = '#ffffff'; ctx.fillRect(-w, y - 2, w * 2, h * 0.42 + 2); }
    ctx.fillStyle = '#e8737b'; ctx.fill(ellipse(0, y + h * 1.25, w * 0.62, h * 0.5));
    ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = R * 0.06; ctx.stroke(m);
    return;
  }
  ctx.strokeStyle = INK; ctx.lineWidth = R * 0.07; ctx.beginPath();
  const w = R * 0.24, c = (ex.curve || 0) * R * 0.22;
  if (kind === 'smile') { ctx.moveTo(-w, y); ctx.quadraticCurveTo(0, y + c * 1.4, w, y); }
  else if (kind === 'sad' || kind === 'frown') { ctx.moveTo(-w, y + c * 0.7); ctx.quadraticCurveTo(0, y - c * 0.7, w, y + c * 0.7); }
  else { ctx.moveTo(-w * 0.8, y + 1); ctx.lineTo(w * 0.8, y + 1); }
  ctx.stroke();
}

// ---------- baby (swaddled) ----------
export function drawBaby(ctx, spec, st = {}) {
  const R = 11;
  const blanket = new P2D(); blanket.ellipse(0, 10, 14, 13, 0, 0, Math.PI * 2);
  fillStroke(ctx, blanket, spec.blanket || '#f3d36b');
  ctx.strokeStyle = dark(spec.blanket || '#f3d36b', 0.2); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(-10, 6); ctx.quadraticCurveTo(0, 14, 11, 4); ctx.stroke();
  ctx.save(); ctx.translate(0, -4);
  fillStroke(ctx, circle(0, 0, R), spec.skin);
  ctx.fillStyle = spec.hairColor || '#3b2a20'; const tuft = new P2D(); tuft.moveTo(-2, -R + 0.5); tuft.quadraticCurveTo(0, -R - 4, 3, -R - 1); tuft.quadraticCurveTo(1, -R + 1, -2, -R + 0.5); fillStroke(ctx, tuft, spec.hairColor || '#3b2a20', 0.6);
  const ex = EXPR[st.expr || 'sleep'];
  for (const sg of [-1, 1]) {
    const x = sg * 4;
    ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.lineCap = 'round';
    if (ex.closed || (st.blink || 0) > 0.8) { ctx.beginPath(); ctx.moveTo(x - 2, 0); ctx.quadraticCurveTo(x, 1.6, x + 2, 0); ctx.stroke(); }
    else { fillStroke(ctx, ellipse(x, 0, 2.2, 2.6), '#ffffff', 0.7); ctx.fillStyle = INK; ctx.fill(circle(x, 0.4, 1.2)); }
  }
  ctx.fillStyle = 'rgba(255,110,120,.35)'; for (const sg of [-1, 1]) ctx.fill(ellipse(sg * 6.5, 3.5, 1.8, 1.1));
  ctx.strokeStyle = INK; ctx.lineWidth = 0.8; ctx.beginPath();
  if (ex.mouth === 'wail' || ex.mouth === 'sad') { ctx.moveTo(-1.6, 5.4); ctx.quadraticCurveTo(0, 4.2, 1.6, 5.4); } else { ctx.moveTo(-1.4, 4.6); ctx.quadraticCurveTo(0, 5.8, 1.4, 4.6); }
  ctx.stroke();
  if (ex.tears) { ctx.fillStyle = '#7fc8ff'; for (const sg of [-1, 1]) { const tp = new P2D(); tp.moveTo(sg * 4.6, 2.4); tp.quadraticCurveTo(sg * 6.4, 6.4, sg * 4.6, 7.2); tp.quadraticCurveTo(sg * 3, 6.4, sg * 4.6, 2.4); fillStroke(ctx, tp, '#7fc8ff', 0.5); } }
  ctx.restore();
  if (st.arms === 'L' || st.arms === 'R') { // ep2: baby on the shoulder, both arms around the neck of whoever is on that side
    const sg = st.arms === 'L' ? -1 : 1;
    for (const [x0, y0, x1, y1, x2, y2] of [[sg * 8, 4, sg * 22, -2, sg * 30, -10], [-sg * 6, 8, sg * 6, 12, sg * 24, 8]]) {
      ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 5.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo(x1, y1, x2, y2); ctx.stroke();
      ctx.strokeStyle = spec.skin; ctx.lineWidth = 3.4; ctx.stroke(); fillStroke(ctx, circle(x2, y2, 2.6), spec.skin, 0.8);
    }
  } else if (st.arms) { // ep2: the baby hugs back (two little arms up around the parent's neck)
    for (const sg of [-1, 1]) { ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 5.2; ctx.beginPath(); ctx.moveTo(sg * 9, 6); ctx.quadraticCurveTo(sg * 17, -4, sg * 13, -15); ctx.stroke(); ctx.strokeStyle = spec.skin; ctx.lineWidth = 3.4; ctx.stroke(); fillStroke(ctx, circle(sg * 13, -15, 2.6), spec.skin, 0.8); }
  }
  return {headTop: -4 - R};
}
