// R1 · rule-world 2D renderer: vertical 1080×1920 episodes with cutout characters, a rule counter above each
// character, top captions that build word by word, speech bubbles, the reference's shot-entrance move, and audio mix.
//   node r1-render.mjs EPISODE.mjs --out DIR [--workers 10] [--stills 1.5,20,33] [--seconds 20]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {spawn, spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createCanvas, GlobalFonts, Path2D} from '@napi-rs/canvas';
import {drawCharacter, drawBaby, bodyMetrics, POSES, EXPR, INK} from './r1-rig.mjs';
import {SETS, PROPS} from './r1-world.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
GlobalFonts.registerFromPath(path.join(ROOT, 'assets/r1/fonts/Anton-Regular.ttf'), 'R1Caption');
GlobalFonts.registerFromPath(path.join(ROOT, 'assets/r1/fonts/ShareTechMono-Regular.ttf'), 'R1Digits');

const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ease = x => { x = clamp(x); return x * x * (3 - 2 * x); };
const easeOut = x => 1 - Math.pow(1 - clamp(x), 3);
const lerp = (a, b, k) => a + (b - a) * k;
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return (h >>> 0) / 4294967296; };

// ---------- timeline helpers ----------
function stepAt(list, t, def) { let v = def; for (const [k, val] of list || []) if (t >= k) v = val; return v; }
function keyAt(keys, t, prop, def) {
  const ks = (keys || []).filter(k => k[prop] !== undefined); if (!ks.length) return def;
  if (t <= ks[0].t) return ks[0][prop]; if (t >= ks.at(-1).t) return ks.at(-1)[prop];
  const i = ks.findIndex(k => k.t > t), a = ks[i - 1], b = ks[i];
  return lerp(a[prop], b[prop], (b.ease === 'linear' ? clamp : ease)((t - a.t) / (b.t - a.t)));
}
export function ledgerAt(ledger, t) { // -> {v (shown integer), changeT, delta}
  let v = ledger?.[0]?.v ?? 0, changeT = -9, delta = 0, shown = v;
  for (let i = 0; i < (ledger || []).length; i++) {
    const k = ledger[i]; if (t < k.t) break;
    const prev = v; v = k.v;
    if (i === 0) { shown = v; continue; }
    const d = k.roll || 0;
    if (d && t < k.t + d) { shown = Math.round(lerp(prev, v, easeOut((t - k.t) / d))); }
    else shown = v;
    changeT = k.t + (k.roll || 0); delta = k.v - (ledger[i - 1]?.v ?? k.v);
  }
  return {v: shown, target: v, changeT, delta};
}
const satFor = v => v <= 0 ? 0 : clamp(v / 100);

// ---------- poses with smooth transitions and idle overlays ----------
function poseAt(a, t) {
  const list = a.pose || [[0, 'rest']];
  let cur = list[0], prev = list[0];
  for (let i = 0; i < list.length; i++) if (t >= list[i][0]) { prev = list[i - 1] || list[i]; cur = list[i]; }
  const k = ease((t - cur[0]) / 0.22);
  const P = x => typeof x === 'object' ? x : POSES[x] || POSES.rest, A = P(prev[1]), B = P(cur[1]);
  const mixArm = s => [lerp(A[s][0], B[s][0], k), lerp(A[s][1], B[s][1], k)];
  const p = {L: mixArm('L'), R: mixArm('R')};
  const ph = hash(a.id) * 6.28;
  if (cur[1] === 'wave') p.R[1] += Math.sin(t * 9 + ph) * 20;
  if (cur[1] === 'waveL') p.L[1] += Math.sin(t * 9 + ph) * 20;
  if (cur[1] === 'knock') p.R[1] += Math.max(0, Math.sin(t * 13)) * 35;
  if (cur[1] === 'cheer') { p.L[0] += Math.sin(t * 8 + ph) * 8; p.R[0] += Math.sin(t * 8 + ph + 1) * 8; }
  if (cur[1] === 'water') p.R[0] += Math.sin(t * 2) * 6;
  if (cur[1] === 'rock') { p.L[0] += Math.sin(t * 5) * 9; p.R[0] -= Math.sin(t * 5) * 9; }
  if (cur[1] === 'rest' || cur[1] === 'sad') { p.L[0] += Math.sin(t * 1.3 + ph) * 2; p.R[0] += Math.sin(t * 1.3 + ph + 2) * 2; }
  return p;
}
function talkAt(a, t) {
  for (const [t0, t1] of a.talk || []) if (t >= t0 && t < t1) { const x = Math.sin((t - t0) * 2 * Math.PI * 4.2) * 0.5 + 0.5; return 0.25 + 0.75 * x * (0.7 + 0.3 * Math.sin(t * 23)); }
  return 0;
}
function blinkAt(a, t) {
  const period = 2.6 + hash(a.id + 'b') * 1.6, off = hash(a.id) * period, q = ((t + off) % period);
  return q < 0.13 ? Math.sin(q / 0.13 * Math.PI) : 0;
}

// ep4 · crachá (name badge) and cape states for an actor at time t
function badgeAt(a, t) {
  if (!a.badge) return null;
  const b = Array.isArray(a.badge) ? stepAt(a.badge, t, null) : a.badge; if (!b) return null;
  if (b.flipAt != null) { // a virada: o verso gira no cordão e mostra a frente
    const q = (t - b.flipAt) / 0.16;
    if (q < -1) return {back: true, s: b.s};
    if (q < 0) return {back: true, s: b.s, sx: -q};
    return {...b, sx: q < 1 ? q : undefined, pop: q >= 1 && q < 3 ? 1 + 0.22 * Math.sin((q - 1) / 2 * Math.PI) : 1};
  }
  if (b.stampAt == null) return b;
  const q = (t - b.stampAt) / 0.32, ink = (t - b.stampAt) / 1.1;
  if (q < 0) return {...b, name: null, blank: true};
  return {...b, pop: q < 1 ? 1 + 0.38 * Math.sin(q * Math.PI) : 1, ink: ink < 1 ? 1 - ink : 0};
}
function capeAt(a, t) {
  if (!a.cape) return null;
  const c = typeof a.cape === 'function' ? a.cape(t) : Array.isArray(a.cape) ? stepAt(a.cape, t, null) : a.cape; if (!c) return null;
  const o = c === true ? {} : c;
  return {...o, wave: t * (o.speed || 2.2) + hash(a.id) * 6};
}

// ---------- painter ----------
export function painter(tl) {
  const W = tl.W, H = tl.H, SS = 1.5;
  const out = createCanvas(W, H), o = out.getContext('2d');
  const world = createCanvas(W, H), w = world.getContext('2d');
  const plates = new Map();
  function plate(set, args) {
    const key = set + JSON.stringify(args || {});
    if (!plates.has(key)) {
      const c = createCanvas(W * SS, H * SS), x = c.getContext('2d'); x.scale(SS, SS); SETS[set](args || {})(x);
      plates.set(key, c);
      if (plates.size > 24) plates.delete(plates.keys().next().value);
    }
    return plates.get(key);
  }
  const shots = tl.shots;
  function cameraAt(shot, t) {
    const dt = t - shot.start, span = shot.end - shot.start, k = clamp(dt / span);
    const c0 = shot.cam?.from || {z: 1, x: 540, y: 960}, c1 = shot.cam?.to || c0;
    let z = lerp(c0.z, c1.z, k), x = lerp(c0.x, c1.x, k), y = lerp(c0.y, c1.y, k);
    if (shot.cam?.keys) { z = keyAt(shot.cam.keys, t, 'z', 1); x = keyAt(shot.cam.keys, t, 'x', 540); y = keyAt(shot.cam.keys, t, 'y', 960); }
    const enter = shot.enter ?? 'pull', e = easeOut(dt / 0.3);
    if (enter === 'pull') z *= lerp(1.32, 1, e);
    if (enter === 'whipL') x += lerp(-320, 0, e) / z;
    if (enter === 'whipR') x += lerp(320, 0, e) / z;
    if (enter === 'drop') y += lerp(-260, 0, e) / z;
    for (const p of shot.punch || []) { const q = (t - p.t) / (p.d || 0.35); if (q >= 0 && q < 1) z *= 1 + (p.z || 0.08) * Math.sin(q * Math.PI) * (1 - q * 0.3); }
    if (shot.shake) { const s = shot.shake; if (t >= s.t && t < s.t + s.d) { x += Math.sin(t * 61) * 9; y += Math.cos(t * 47) * 7; } }
    z = Math.max(1, z); // never show past the 1080×1920 set
    x = clamp(x, 540 / z, 1080 - 540 / z); y = clamp(y, 960 / z, 1920 - 960 / z);
    return {z, x, y};
  }
  function drawActor(a, t, shot) {
    const spec = tl.cast[a.char || a.id];
    if (!spec) throw new Error(`No cast entry for actor ${a.id} (char ${a.char})`);
    const x = keyAt(a.keys, t, 'x', a.x), y = keyAt(a.keys, t, 'y', a.y), s = keyAt(a.keys, t, 's', a.s || 7);
    const L = a.ledger !== false ? tl.ledgers[a.ledger || a.id] : null;
    const led = L ? ledgerAt(L, t) : null;
    const sat = a.sat ?? (led ? satFor(led.v) : 1);
    const walkSeg = (a.walk || []).find(([t0, t1]) => t >= t0 && t < t1);
    const walk = walkSeg ? (t - walkSeg[0]) * (walkSeg[2] || 9) : null;
    const st = {
      pose: poseAt(a, t), expr: stepAt(a.expr, t, a.exprDefault || 'neutral'), talk: talkAt(a, t), blink: stepAt(a.expr, t, a.exprDefault || 'neutral') === 'shock' || stepAt(a.expr, t, a.exprDefault || 'neutral') === 'protest' ? 0 : blinkAt(a, t), // quem está de susto não pisca: olho fechado com boca em «o» parecia bocejo (ep6)
      gaze: stepAt(a.gaze, t, [0, 0]), tilt: stepAt(a.tilt, t, 0) + Math.sin(t * 1.1 + hash(a.id) * 9) * 1.2 + (a.sway ? Math.sin(t * a.sway[0]) * a.sway[1] : 0),
      walk, bob: walk != null ? -Math.abs(Math.sin(walk)) * 1.4 : a.tremor ? Math.sin(t * 38) * a.tremor : a.hop ? -Math.abs(Math.sin(t * a.hop)) * 3 : Math.sin(t * 2.4 + hash(a.id) * 9) * 0.35,
    };
    const alpha = keyAt(a.keys, t, 'alpha', a.alpha ?? 1); if (alpha <= 0.001) { a._xy = null; return; }
    w.save(); w.globalAlpha = alpha; w.translate(x, y); w.rotate(keyAt(a.keys, t, 'r', a.r || 0)); w.scale(s * (a.flip ? -1 : 1), s); // r: o boneco gira em torno dos pés (tombo, mergulho); ponytail: os braços da frente (armsFront) não giram junto
    if (sat < 0.995) w.filter = `saturate(${sat.toFixed(3)}) brightness(${(0.9 + 0.1 * sat).toFixed(3)})`;
    let top;
    if (spec.kind === 'baby') { top = drawBaby(w, spec, {...st, arms: stepAt(a.arms, t, false)}).headTop; } // ep2: tiny arms for the baby's hug back
    else {
      const r = drawCharacter(w, spec, {...st, armsFront: !!a.armsFront, flip: !!a.flip, badge: badgeAt(a, t), badgeFront: !!a.badgeFront, cape: capeAt(a, t)});
      top = r.headTop;
      a._arms = r; // arms drawn later when armsFront (over a hug partner)
    }
    w.filter = 'none'; w.restore();
    a._alpha = alpha; a._top = [x, y + top * s]; a._headR = spec.kind === 'baby' ? 11 : bodyMetrics(spec).head; a._head = [x, y + (spec.kind === 'baby' ? -4 : bodyMetrics(spec).headY) * s]; a._s = s; a._sat = sat; a._led = led; a._xy = [x, y]; a._st = st; a._spec = spec;
  }
  function drawFrontArms(a) {
    if (!a.armsFront || !a._arms) return;
    w.save(); w.translate(...a._xy); w.scale(a._s * (a.flip ? -1 : 1), a._s);
    if (a._sat < 0.995) w.filter = `saturate(${a._sat.toFixed(3)}) brightness(${(0.9 + 0.1 * a._sat).toFixed(3)})`;
    w.translate(0, a._st.bob || 0);
    a._arms.arms.forEach(a._arms.drawArm);
    w.filter = 'none'; w.restore();
  }
  // Overlays are placed in SCREEN space (after the camera), so they never cover the top caption band or leave the frame.
  const SAFE_TOP = 400, SAFE_X = 24;
  const toScreen = (cam, [x, y]) => [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2];
  function counter(a, t, cam, placed) {
    if (!a._led || a.counter === false || t < (a.counterT0 ?? -1)) return;
    const {v, changeT, delta} = a._led;
    const cs = clamp((a.counterScale || 1) * Math.max(0.8, Math.min(1.25, a._s / 7)) * Math.sqrt(cam.z), 0.75, 1.6);
    const pw = 236, ph = 84, hw = pw / 2 * cs, hh = ph / 2 * cs;
    const [hx, hy] = toScreen(cam, a._top), [, hc] = toScreen(cam, a._head);
    if (hx < -60 || hx > W + 60 || hc < -100 || hc > H + 60) return; // only characters in frame carry a counter
    const r = (a._headR || 15) * a._s * cam.z;
    let cx = hx + (a.counterDx || 0) * cam.z, cy = hy - (a.counterGap ?? 0) * cam.z - hh - 14;
    if (a.counterSide) { // ep2: forced side (shoulder hugs: the adult's number on the left, the baby's on the right)
      cx = a.counterSide === 'left' ? hx - r - 18 - hw : hx + r + 18 + hw; cy = Math.max(SAFE_TOP + hh, hc - r * 0.5);
    } else if (cy - hh < SAFE_TOP) { // no room above the head
      const right = hx + r + 24 + 2 * hw < W - SAFE_X, left = hx - r - 24 - 2 * hw > SAFE_X;
      if (right || left) { cx = hx + (right ? r + 24 + hw : -(r + 24 + hw)); cy = Math.max(SAFE_TOP + hh, hc - r * 0.2); }
      else { cx = hx; cy = hc + r * 1.25 + hh; } // under the chin
    }
    cx = clamp(cx, SAFE_X + hw, W - SAFE_X - hw); cy = clamp(cy, SAFE_TOP + hh, H - 120 - hh);
    for (let pass = 0; pass < 3; pass++) for (const q of placed) {
      if (Math.abs(q[0] - cx) < q[2] + hw + 8 && Math.abs(q[1] - cy) < q[3] + hh + 8) {
        const dx = q[2] + hw + 12, toRight = cx >= q[0] ? q[0] + dx : q[0] - dx;
        if (toRight - hw >= SAFE_X && toRight + hw <= W - SAFE_X) cx = toRight; else cy = q[1] - q[3] - hh - 12 < SAFE_TOP + hh ? q[1] + q[3] + hh + 12 : q[1] - q[3] - hh - 12;
      }
    }
    placed.push([cx, cy, hw, hh]);
    const pop = t - changeT < 0.28 ? 1 + 0.28 * Math.sin(clamp((t - changeT) / 0.28) * Math.PI) : 1;
    o.save(); o.globalAlpha = a._alpha ?? 1; o.translate(cx, cy); o.scale(cs * pop, cs * pop);
    const plate = new Path2D(); plate.roundRect(-pw / 2, -ph / 2, pw, ph, 18);
    o.fillStyle = 'rgba(0,0,0,.25)'; o.translate(0, 6); o.fill(plate); o.translate(0, -6);
    o.fillStyle = '#1b1d24'; o.fill(plate); o.lineWidth = 5; o.strokeStyle = INK; o.stroke(plate);
    o.save(); o.clip(plate);
    const rb = ['#e84a5f', '#ff8c2f', '#f5c518', '#3db37a', '#3f7fd6', '#8e5bd6'], sat = clamp(v / 100);
    rb.forEach((c, i) => { o.fillStyle = c; o.globalAlpha = 0.2 + 0.8 * sat; o.fillRect(-pw / 2 + i * 7, -ph / 2, 7, ph); });
    o.globalAlpha = 1; o.restore();
    o.fillStyle = '#9aa3b2'; o.font = '22px R1Caption'; o.textBaseline = 'middle'; if (String(v).length < 4) o.fillText('CORES', -pw / 2 + 52, 0); // ep3: 4 dígitos (1000) ocupam o lugar do rótulo
    const col = a.posColor && v > 0 ? a.posColor : v < 0 ? '#ff2e4d' : v < 20 ? '#ff4d4d' : v < 50 ? '#ffd23f' : '#47f08a'; // ep2: posColor = the first positive number reads as a win
    o.font = '64px R1Digits'; o.textAlign = 'right';
    if (a.glitch && t >= a.glitch[0] && t < a.glitch[1]) {
      const j = Math.sin(t * 90) * 7; o.globalAlpha = 0.75; o.fillStyle = '#33ffff'; o.fillText(String(v), pw / 2 - 18 + j, 2); o.fillStyle = '#ff33ff'; o.fillText(String(v), pw / 2 - 18 - j, 2); o.globalAlpha = 1;
    }
    o.fillStyle = col; o.shadowColor = col; o.shadowBlur = 14; o.fillText(String(v), pw / 2 - 18, 3); o.shadowBlur = 0; o.textAlign = 'left';
    o.restore();
    const q = (t - changeT) / 0.95;
    if (delta && q >= 0 && q < 1 && !a.noDelta) {
      o.save(); o.globalAlpha = 1 - q * q; o.translate(cx + hw * 0.55, Math.max(SAFE_TOP - 20, cy - hh - 18 * cs - q * 70 * cs)); o.scale(cs, cs);
      o.font = '60px R1Caption'; o.textAlign = 'center'; o.lineWidth = 10; o.strokeStyle = INK; o.lineJoin = 'round';
      const txt = (delta > 0 ? '+' : '') + delta; o.strokeText(txt, 0, 0); o.fillStyle = delta > 0 ? '#ffd23f' : '#ff4d4d'; o.fillText(txt, 0, 0);
      o.restore();
    }
  }
  function bubble(b, t, actors, cam, placed) {
    if (t < b.t0 || t >= b.t1) return;
    const a = actors.find(x => x.id === b.actor); if (!a || !a._head) return;
    const k = easeOut((t - b.t0) / 0.16);
    const size = b.size || 50;
    o.font = `${size}px R1Caption`;
    const lines = b.text.split('\n'), tw = Math.max(...lines.map(l => o.measureText(l).width)), lh = size * 1.12;
    const bw = tw + 60, bh = lines.length * lh + 34;
    const [mx, my] = toScreen(cam, [a._head[0], a._head[1] + (a._headR || 15) * a._s * 0.45]);
    const r = (a._headR || 15) * a._s * cam.z;
    let side = b.side || 'right';
    if (side === 'right' && mx + r + 40 + bw > W - SAFE_X) side = 'left';
    if (side === 'left' && mx - r - 40 - bw < SAFE_X) side = 'right';
    let bx = side === 'above' ? mx - bw / 2 : side === 'right' ? mx + r * 0.9 + 30 : mx - r * 0.9 - 30 - bw, by = side === 'above' ? my - r * 2.3 - bh : my - r * 1.3 - bh;
    const mg = b.burst ? 40 : 0; // as pontas do balão passam da caixa: folga da borda
    bx = clamp(bx + (b.dx || 0), SAFE_X + mg, W - SAFE_X - bw - mg); by = clamp(by + (b.dy || 0), SAFE_TOP - 10 + mg * 0.6, H - 200 - bh);
    for (const rc of placed) if (bx < rc[0] + rc[2] && bx + bw > rc[0] - rc[2] && by < rc[1] + rc[3] && by + bh > rc[1] - rc[3]) by = Math.min(H - 200 - bh, rc[1] + rc[3] + 12);
    o.save(); o.translate(mx, my); o.scale(k, k); o.translate(-mx, -my);
    const p = new Path2D();
    if (b.burst) { // ep6: pensamento vazado — balão de pontas, que treme; a frase em letra grande é a legenda
      { const q = Math.exp(-(t - b.t0) * 5) * 5; o.translate(Math.sin(t * 47) * q, Math.cos(t * 53) * q); } // treme ao estourar e assenta (parado, o balão se lê; tremendo o tempo todo, cansa)
      const x0 = bx - 8, y0 = by - 8, x1 = bx + bw + 8, y1 = by + bh + 8, st = 40, pts = [];
      for (let x = x0; x < x1; x += st) pts.push([x, y0, 0, -1]);
      for (let y = y0; y < y1; y += st) pts.push([x1, y, 1, 0]);
      for (let x = x1; x > x0; x -= st) pts.push([x, y1, 0, 1]);
      for (let y = y1; y > y0; y -= st) pts.push([x0, y, -1, 0]);
      pts.forEach(([x, y, nx, ny], i) => { const d = i % 2 ? 0 : 24 + 8 * Math.sin(i * 3.1), px = x + nx * d, py = y + ny * d; if (i) p.lineTo(px, py); else p.moveTo(px, py); });
      p.closePath();
    } else p.roundRect(bx, by, bw, bh, 26);
    const tail = new Path2D(); const tx = clamp(mx, bx + 40, bx + bw - 40); tail.moveTo(tx - 22, by + bh - 4); tail.lineTo(tx + 22, by + bh - 4); tail.lineTo(side === 'above' ? mx : mx + (side === 'right' ? r * 0.5 : -r * 0.5), side === 'above' ? my - r * 1.5 : my - r * 0.25); tail.closePath();
    o.lineWidth = 10; o.strokeStyle = INK; o.lineJoin = 'round'; o.stroke(p); o.stroke(tail);
    o.fillStyle = b.fill || (b.burst ? '#ffe45c' : '#ffffff'); o.fill(p); o.fill(tail);
    o.fillStyle = INK; o.textAlign = 'center'; o.textBaseline = 'middle';
    lines.forEach((l, i) => o.fillText(l, bx + bw / 2, by + 17 + lh * (i + 0.5)));
    o.textAlign = 'left'; o.restore();
  }
  function particles(f, t, actors) {
    if (t < f.t0 || t >= f.t1 + 1.2) return;
    const find = id => actors.find(x => x.id === id);
    if (f.type === 'flow') { // rainbow color dots travel from one actor's chest to another's
      const A = find(f.from), B = find(f.to); if (!A?._xy || !B?._xy) return;
      const anchor = (X, k) => tl.cast[X.char || X.id]?.kind === 'baby' ? [X._xy[0], X._xy[1] + 8 * X._s] : [X._xy[0], X._xy[1] - k * X._s]; // ep2: babies flow from their own body
      const pa = anchor(A, 55), pb = anchor(B, 60);
      const cols = ['#ff4d6d', '#ff9f1c', '#ffd23f', '#3ddc84', '#3fa7ff', '#a66cff'];
      for (let i = 0; i < (f.n || 26); i++) {
        const t0 = f.t0 + (i / (f.n || 26)) * (f.t1 - f.t0), q = (t - t0) / 0.9; if (q < 0 || q > 1) continue;
        const arc = Math.sin(q * Math.PI) * (f.arc ?? 160), x = lerp(pa[0], pb[0], easeOut(q)) + Math.sin(i * 7) * 20, y = lerp(pa[1], pb[1], easeOut(q)) - arc;
        w.fillStyle = cols[i % 6]; w.globalAlpha = 1 - q * 0.4; w.beginPath(); w.arc(x, y, 13 * (1 - q * 0.5), 0, 7); w.fill();
        w.lineWidth = 3; w.strokeStyle = INK; w.stroke();
      }
      w.globalAlpha = 1;
    }
    if (f.type === 'hearts' || f.type === 'notes' || f.type === 'sparkle' || f.type === 'drain') {
      const A = f.actor ? find(f.actor) : null, base = A?._xy ? [A._xy[0], A._xy[1] - (f.h || 110) * A._s] : [f.x, f.y];
      const n = f.n || 7;
      for (let i = 0; i < n; i++) {
        const t0 = f.t0 + i * (f.t1 - f.t0) / n, q = (t - t0) / 1.2; if (q < 0 || q > 1) continue;
        const dx = (hash(i + f.type) - 0.5) * 260, x = base[0] + dx + Math.sin(q * 6 + i) * 18;
        const y = f.type === 'drain' ? base[1] + 40 + q * 220 : base[1] - q * 220;
        w.save(); w.translate(x, y); w.globalAlpha = 1 - q; const sc = 1.2 + hash(i) * 0.6; w.scale(sc, sc);
        if (f.type === 'hearts') PROPS.heart(w);
        else if (f.type === 'notes') PROPS.note(w);
        else if (f.type === 'drain') { w.fillStyle = '#8d9097'; w.beginPath(); w.arc(0, 0, 10, 0, 7); w.fill(); }
        else { w.fillStyle = ['#ffd23f', '#ffffff', '#ff9f1c'][i % 3]; const st = new Path2D(); for (let k = 0; k < 8; k++) { const r = k % 2 ? 6 : 18, a = k * Math.PI / 4; st.lineTo(Math.cos(a) * r, Math.sin(a) * r); } st.closePath(); w.fill(st); }
        w.restore();
      }
    }
    if (f.type === 'rain' && t < f.t1) {
      w.strokeStyle = 'rgba(190,210,255,.55)'; w.lineWidth = 4;
      for (let i = 0; i < 90; i++) { const x = (hash(i) * 1300 + t * 160) % 1200 - 60, y = (hash(i + 'y') * 2100 + t * 1500) % 2100 - 100; w.beginPath(); w.moveTo(x, y); w.lineTo(x - 14, y + 60); w.stroke(); }
    }
  }
  function captions(t) {
    const G = tl.captionGroups; const g = G.find(g => t >= g.start && t < g.end); if (!g || g.hidden) return;
    const shown = g.words.filter(x => t >= x.s - 0.02);
    if (!shown.length) return;
    o.font = '112px R1Caption'; o.textBaseline = 'alphabetic';
    const space = 26, widths = shown.map(x => o.measureText(x.text).width), total = widths.reduce((a, b) => a + b, 0) + space * (shown.length - 1);
    const sc = Math.min(1, 1000 / total); o.save(); o.translate(W / 2, tl.captionY || 268); o.scale(sc, sc);
    let x = -total / 2;
    shown.forEach((wd, i) => {
      const age = t - wd.s;
      o.save(); o.globalAlpha = clamp(0.35 + age / 0.08); o.translate(x + widths[i] / 2, 0);
      o.lineJoin = 'round'; o.textAlign = 'center';
      o.fillStyle = 'rgba(0,0,0,.35)'; o.fillText(wd.text, 4, 8);
      o.lineWidth = 16; o.strokeStyle = '#141414'; o.strokeText(wd.text, 0, 0);
      o.fillStyle = wd.color || '#ffffff'; o.fillText(wd.text, 0, 0);
      o.restore(); x += widths[i] + space;
    });
    o.restore();
  }
  function titles(shot, t) {
    for (const ti of shot.titles || []) {
      if (t < ti.t0 || t >= ti.t1) continue;
      const k = easeOut((t - ti.t0) / (ti.inDur || 0.2)), sc = lerp(ti.from ?? 1.4, 1, k), text = typeof ti.text === 'function' ? ti.text(t) : ti.text;
      o.save(); o.translate(ti.x ?? W / 2, ti.y ?? 1500); o.rotate((ti.rot || 0) * Math.PI / 180); o.scale(sc, sc); o.globalAlpha = Math.min(1, k * 1.6);
      o.font = `${ti.size || 92}px R1Caption`; o.textAlign = 'center'; o.lineJoin = 'round';
      if (ti.box) { // carimbo: caixa cheia com borda, o texto por cima
        const m = o.measureText(text), bw = m.width + (ti.size || 92) * 0.7, bh = (ti.size || 92) * 1.34;
        o.fillStyle = ti.box; o.strokeStyle = '#141414'; o.lineWidth = 12; o.beginPath(); o.roundRect(-bw / 2, -bh * 0.74, bw, bh, 22); o.fill(); o.stroke();
      }
      o.lineWidth = ti.stroke ?? 14; o.strokeStyle = '#141414'; if (o.lineWidth) o.strokeText(text, 0, 0); o.fillStyle = (typeof ti.color === 'function' ? ti.color(t) : ti.color) || '#ffd23f'; o.fillText(text, 0, 0);
      o.restore();
    }
  }
  return function frame(t) {
    const i = shots.findIndex(s => t >= s.start && t < s.end), shot = shots[i >= 0 ? i : shots.length - 1];
    const cam = cameraAt(shot, t);
    const fz = (shot.freeze || []).find(([f0, f1]) => t >= f0 && t < f1), tw = fz ? fz[0] : t; // tempo do mundo
    w.resetTransform(); w.filter = 'none'; w.fillStyle = '#000'; w.fillRect(0, 0, W, H);
    w.save(); w.translate(W / 2, H / 2); w.scale(cam.z, cam.z); w.translate(-cam.x, -cam.y);
    w.drawImage(plate(shot.set, typeof shot.setArgs === 'function' ? shot.setArgs(t) : shot.setArgs), 0, 0, W, H);
    const actors = shot.actors || [];
    const drawProps = layer => { for (const p of shot.props || []) {
      if ((p.after ? 'after:' + p.after : p.layer || 'back') !== layer || tw < (p.t0 ?? -1) || tw >= (p.t1 ?? 1e9)) continue;
      w.save(); w.translate(keyAt(p.keys, tw, 'x', p.x), keyAt(p.keys, tw, 'y', p.y)); const sc = keyAt(p.keys, tw, 's', p.s || 1); w.scale(sc, sc);
      w.rotate(keyAt(p.keys, tw, 'r', p.r || 0)); PROPS[p.type](w, typeof p.args === 'function' ? p.args(tw) : p.args || {}); w.restore();
    } };
    drawProps('back');
    for (const a of actors) {
      if (tw >= (a.t0 ?? -1) && tw < (a.t1 ?? 1e9)) drawActor(a, tw, shot); else a._xy = null;
      drawProps('after:' + a.id);
    }
    for (const a of actors) if (a._xy) drawFrontArms(a);
    drawProps('front');
    for (const fg of shot.fg || []) w.drawImage(plate(fg.set, fg.args), 0, 0, W, H);
    for (const f of shot.fx || []) particles(f, tw, actors);
    w.restore();
    // compose with the shot-entrance blur and grade
    const fr = Math.round((t - shot.start) * tl.fps);
    o.resetTransform(); o.filter = 'none';
    const blur = shot.enter === 'none' ? 0 : [18, 9, 3][fr] || 0;
    const grade = (typeof shot.grade === 'function' ? shot.grade(t) : shot.grade) || '';
    o.filter = (blur ? `blur(${blur}px) ` : '') + grade || 'none';
    o.drawImage(world, 0, 0);
    o.filter = 'none';
    if (shot.vignette) { const g = o.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(20,10,0,${shot.vignette})`); o.fillStyle = g; o.fillRect(0, 0, W, H); }
    const tint = typeof shot.tint === 'function' ? shot.tint(t) : shot.tint; // ep2: a tint can be a function of t (night falling inside one shot)
    if (tint) { o.fillStyle = tint; o.fillRect(0, 0, W, H); }
    for (const fl of [].concat(shot.flash || [])) { const q = (t - fl) / 0.25; if (q >= 0 && q < 1) { o.fillStyle = `rgba(255,255,255,${(1 - q) * 0.85})`; o.fillRect(0, 0, W, H); } }
    const placed = [];
    const hidden = (shot.hideCounters || []).some(([a, b]) => t >= a && t < b);
    if (!hidden) for (const a of actors) if (a._xy) counter(a, t, cam, placed);
    for (const pc of shot.plates || []) if (t >= pc.t0 && t < (pc.t1 ?? 1e9)) counter({_led: {v: pc.v, changeT: -9, delta: 0}, _top: [pc.x, pc.y], _head: [pc.x, pc.y + 40], _s: 7, counterScale: pc.scale || 1}, t, cam, placed);
    for (const b of shot.bubbles || []) bubble(b, t, actors, cam, placed);
    titles(shot, t);
    captions(t);
    return out;
  };
}

// ---------- captions: accumulate up to 3 words, break on punctuation/pauses ----------
export function captionGroups(words, keywords = {}, {max = 3, gap = 0.32, hold = Infinity, punct = false, minShow = 0} = {}) { // minShow: a última palavra de um grupo fica pelo menos N s na tela antes de o grupo seguinte entrar // hold: a legenda some N s depois da última palavra; punct: mantém «?» e «…»
  const groups = []; let cur = null;
  // punct: ficam «?», «…» e os dois-pontos do fim (a fala que emenda no replay)
  const clean = s => { const x = s.replace(/["“”«»]/g, '').replace(/^[.,:;!?…]+/g, ''), fim = punct ? (/[?]$/.test(x.replace(/[.,:;!…]+$/g, '')) || /\?[.,:;!…]*$/.test(x) ? '?' : /…[.,:;!]*$/.test(x) ? '…' : /:$/.test(x) ? ':' : '') : ''; return x.replace(/[.,:;!?…]+$/g, '').toUpperCase() + fim; };
  words.forEach((wd, i) => {
    if (wd.hide) { groups.push({words: [{text: '', s: wd.s, e: wd.e}], hidden: true}); cur = null; return; } // palavra dita mas mostrada de outro jeito (letra grande): encerra a legenda anterior
    const text = clean(wd.w); if (!text) return;
    const prev = words[i - 1];
    if (!cur || wd.nova || (!wd.cola && (cur.words.length >= max || (prev && (/[.,:;!?…"]$/.test(prev.w) || wd.s - prev.e > gap))))) { cur = {words: []}; groups.push(cur); } // nova: a palavra abre um grupo; cola: a palavra fica no grupo mesmo passando do máximo (o «não» fica junto do verbo)
    const key = text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[?…]/g, '');
    cur.words.push({text, s: wd.s, e: wd.e, color: keywords[key]});
  });
  groups.forEach((g, i) => { g.start = g.words[0].s - 0.04; g.end = Math.min(i + 1 < groups.length ? groups[i + 1].words[0].s - 0.04 : g.words.at(-1).e + 0.6, g.words.at(-1).e + hold); });
  if (minShow) { let fim = -1; for (const g of groups) { if (g.hidden) { fim = -1; continue; } g.start = Math.max(g.start, fim); g.end = Math.max(g.end, Math.max(g.words.at(-1).s, g.start) + minShow); fim = g.end; } } // em cascata: o grupo seguinte só entra quando este sai, e também fica o mínimo
  return groups;
}

// ---------- encode ----------
async function encode(tl, frame, a, b, target) {
  const child = spawn('ffmpeg', ['-v', 'error', '-y', '-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', `${tl.W}x${tl.H}`, '-framerate', String(tl.fps), '-i', 'pipe:0',
    '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-g', String(tl.fps * 2), target], {stdio: ['pipe', 'ignore', 'inherit']});
  const done = new Promise((res, rej) => child.on('close', c => c === 0 ? res() : rej(new Error('ffmpeg ' + c))));
  for (let f = a; f < b; f++) { const buf = frame(f / tl.fps).data(); if (!child.stdin.write(buf)) await once(child.stdin, 'drain'); }
  child.stdin.end(); await done;
}

function mixAudio(tl, video, target) {
  const A = tl.audio, args = ['-v', 'error', '-y', '-i', video, '-i', A.voice];
  // voice-first mix: music, beds and effects form one bus that ducks under the narration (sidechain), then join the voice
  const filters = [`[1:a]aresample=48000,aformat=channel_layouts=stereo,volume=${A.voiceGain ?? 1},asplit=2[v][vkey]`], buses = [];
  let n = 2;
  if (A.music) {
    args.push('-stream_loop', '-1', '-i', A.music.path);
    filters.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${tl.duration},volume=${A.music.gain},afade=t=in:d=${A.music.fadeIn ?? 0.4}${(A.music.fadeOut ?? 2.5) > 0 ? `,afade=t=out:st=${tl.duration - (A.music.fadeOut ?? 2.5)}:d=${A.music.fadeOut ?? 2.5}` : ''}[m]`); // ep4: fadeOut 0 = the bed reaches the last frame (loop)
    buses.push('[m]'); n++;
  }
  for (const b of A.beds || []) {
    args.push('-stream_loop', '-1', '-i', b.path);
    filters.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:${b.end - b.start},asetpts=PTS-STARTPTS,volume=${b.gain},afade=t=in:d=${b.fade ?? 0.5},afade=t=out:st=${Math.max(0, b.end - b.start - (b.fade ?? 0.5))}:d=${b.fade ?? 0.5},adelay=${Math.round(b.start * 1000)}:all=1[b${n}]`);
    buses.push(`[b${n}]`); n++;
  }
  for (const s of A.sfx || []) {
    args.push('-i', s.path);
    const trim = s.dur ? `atrim=0:${s.dur},afade=t=out:st=${Math.max(0, s.dur - 0.15)}:d=0.15,` : '';
    filters.push(`[${n}:a]aresample=48000,aformat=channel_layouts=stereo,${trim}volume=${s.gain ?? 0.6},adelay=${Math.round(Math.max(0, s.t) * 1000)}:all=1[s${n}]`);
    buses.push(`[s${n}]`); n++;
  }
  const duck = A.duck ?? {threshold: 0.025, ratio: 5, attack: 12, release: 280};
  filters.push(`${buses.join('')}amix=inputs=${buses.length}:normalize=0[bg]`);
  filters.push(`[bg][vkey]sidechaincompress=threshold=${duck.threshold}:ratio=${duck.ratio}:attack=${duck.attack}:release=${duck.release}:makeup=1[bgd]`);
  filters.push(`[v][bgd]amix=inputs=2:normalize=0:duration=first,atrim=0:${tl.duration},loudnorm=I=${A.lufs ?? -14}:TP=-2.2:LRA=9,alimiter=limit=${A.teto ?? 0.76}:level=false[a]`);
  args.push('-filter_complex', filters.join(';'), '-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-movflags', '+faststart', '-t', String(tl.duration), target);
  const r = spawnSync('ffmpeg', args, {encoding: 'utf8', maxBuffer: 64 << 20});
  if (r.status !== 0) throw new Error(r.stderr.slice(-3000));
}

// ---------- CLI ----------
async function loadTimeline(file) {
  const mod = await import(pathToFileURL(path.resolve(file)).href);
  const tl = await mod.default();
  tl.captionGroups = captionGroups(tl.captions.words, tl.captions.keywords, tl.captions.opts);
  return tl;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const argv = process.argv.slice(2), opt = k => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined; };
  const ep = argv[0], out = path.resolve(opt('--out') || 'render');
  fs.mkdirSync(out, {recursive: true});
  const tl = await loadTimeline(ep);
  const seconds = Number(opt('--seconds') || tl.duration), total = Math.ceil(Math.min(seconds, tl.duration) * tl.fps);
  if (opt('--stills')) {
    const frame = painter(tl);
    for (const s of opt('--stills').split(',').map(Number)) fs.writeFileSync(path.join(out, `still-${s.toFixed(2)}.png`), frame(s).toBuffer('image/png'));
    console.log('stills ok');
  } else if (opt('--worker')) {
    const [a, b] = opt('--worker').split(':').map(Number);
    await encode(tl, painter(tl), a, b, path.join(out, `seg-${String(a).padStart(6, '0')}.mp4`));
  } else {
    const workers = Number(opt('--workers') || Math.max(2, os.cpus().length - 4)), per = Math.ceil(total / workers);
    for (const f of fs.readdirSync(out)) if (f.startsWith('seg-')) fs.unlinkSync(path.join(out, f));
    const t0 = Date.now();
    await Promise.all(Array.from({length: workers}, (_, k) => [k * per, Math.min(total, (k + 1) * per)]).filter(([a, b]) => b > a).map(([a, b]) => new Promise((res, rej) => {
      const c = spawn(process.execPath, [fileURLToPath(import.meta.url), ep, '--out', out, '--worker', `${a}:${b}`], {stdio: 'inherit'});
      c.on('close', code => code === 0 ? res() : rej(new Error('worker ' + code)));
    })));
    const segs = fs.readdirSync(out).filter(f => f.startsWith('seg-')).sort();
    fs.writeFileSync(path.join(out, 'segs.txt'), segs.map(f => `file '${f}'`).join('\n'));
    const silent = path.join(out, 'video-silent.mp4');
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', path.join(out, 'segs.txt'), '-c', 'copy', silent]);
    if (r.status !== 0) throw new Error(String(r.stderr));
    const final = path.join(out, opt('--name') || 'episodio.mp4');
    mixAudio({...tl, duration: total / tl.fps}, silent, final);
    for (const f of segs) fs.unlinkSync(path.join(out, f));
    console.log(JSON.stringify({final, seconds: total / tl.fps, render_s: Math.round((Date.now() - t0) / 1000)}));
  }
}
