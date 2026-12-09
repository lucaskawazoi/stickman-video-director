// R1 · rule-world 2D: flat-vector sets and props on a 1080×1920 world plane (thick ink outline, flat fills).
import {Path2D} from '@napi-rs/canvas';
import {INK, mix, dark, light, drawBaby} from './r1-rig.mjs';

const OL = 5; // outline px
function fs(ctx, path, fill, w = OL) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(path); }
  if (w) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.stroke(path); }
}
const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
const el = (x, y, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); return p; };
export const grey = (hex, sat) => sat >= 1 ? hex : mix(desat(hex), hex, Math.max(0, sat));
function desat(hex) { const n = parseInt(hex.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255; const y = Math.round(0.3 * r + 0.59 * g + 0.11 * b); return '#' + ((1 << 24) + (y << 16) + (y << 8) + y).toString(16).slice(1); }

function cloud(ctx, x, y, s, color = '#ffffff') {
  const p = new Path2D();
  for (const [dx, dy, r] of [[0, 0, 42], [46, -18, 52], [98, 0, 40], [50, 14, 44]]) p.ellipse(x + dx * s, y + dy * s, r * s, r * s * 0.8, 0, 0, Math.PI * 2);
  ctx.fillStyle = color; ctx.fill(p);
}
function tree(ctx, x, y, s = 1, sat = 1) {
  fs(ctx, rr(x - 16 * s, y - 170 * s, 32 * s, 175 * s, 8), grey('#6b4a2e', sat));
  const p = new Path2D();
  for (const [dx, dy, r] of [[0, -250, 85], [-70, -190, 70], [70, -190, 72], [0, -150, 70]]) p.ellipse(x + dx * s, y + dy * s, r * s, r * s, 0, 0, Math.PI * 2);
  fs(ctx, p, grey('#5bb24a', sat)); ctx.fillStyle = grey('#77c95f', sat);
  ctx.fill(el(x - 30 * s, y - 280 * s, 30 * s, 20 * s, -0.5));
}
function archWindow(ctx, x, y, w, h, sat = 1, lit = false) {
  const p = new Path2D(); p.moveTo(x, y + h); p.lineTo(x, y + w / 2); p.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); p.lineTo(x + w, y + h); p.closePath();
  fs(ctx, p, '#ffffff', 4);
  const q = new Path2D(); const m = 9; q.moveTo(x + m, y + h - m); q.lineTo(x + m, y + w / 2); q.arc(x + w / 2, y + w / 2, w / 2 - m, Math.PI, 0); q.lineTo(x + w - m, y + h - m); q.closePath();
  ctx.fillStyle = lit ? '#ffd877' : grey('#bfe3f5', sat); ctx.fill(q);
  ctx.save(); ctx.clip(q); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.moveTo(x, y + h * 0.75); ctx.lineTo(x + w * 0.55, y); ctx.lineTo(x + w * 0.8, y); ctx.lineTo(x, y + h); ctx.fill(); ctx.restore();
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x + w / 2, y + m); ctx.lineTo(x + w / 2, y + h - m); ctx.stroke();
}
function house(ctx, x, w, top, base, color, sat = 1, opts = {}) {
  const c = grey(color, sat);
  fs(ctx, rr(x, top, w, base - top + 10, 4), c);
  fs(ctx, rr(x - 10, top - 16, w + 20, 30, 6), grey(light(color, 0.55), sat), 4);
  ctx.fillStyle = dark(c, 0.08); ctx.fillRect(x + 4, base - 40, w - 8, 36);
  const cols = w > 245 ? 3 : 2, ww = 54, gap = (w - cols * ww) / (cols + 1);
  for (let row = 0; row < opts.floors; row++) for (let i = 0; i < cols; i++) {
    const wx = x + gap + i * (ww + gap), wy = top + 40 + row * 150;
    if (wy + 100 > base - 160 && opts.door && i === Math.floor(cols / 2)) continue;
    if (wy + 100 > base - 20) continue;
    archWindow(ctx, wx, wy, ww, 100, sat, opts.lit && (i + row) % 2 === 0);
    if (opts.shutters) { fs(ctx, rr(wx + 4, wy + 26, ww - 8, 70, 3), grey('#7d7468', sat), 3); }
  }
  if (opts.door) {
    const dw = 78, dx = x + w / 2 - dw / 2, dy = base - 160;
    const d = new Path2D(); d.moveTo(dx, base); d.lineTo(dx, dy + dw / 2); d.arc(dx + dw / 2, dy + dw / 2, dw / 2, Math.PI, 0); d.lineTo(dx + dw, base); d.closePath();
    fs(ctx, d, grey(opts.doorColor || '#8a5634', sat), 4);
    ctx.fillStyle = '#f4c542'; ctx.fill(el(dx + dw - 14, base - 72, 5, 5));
  }
}
function bunting(ctx, x0, x1, y, sag, sat = 1) {
  ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x0, y); ctx.quadraticCurveTo((x0 + x1) / 2, y + sag * 2, x1, y); ctx.stroke();
  const cols = ['#e84a5f', '#f5c518', '#3db37a', '#3f7fd6', '#ff8c2f'];
  for (let i = 1; i < 14; i++) {
    const t = i / 14, px = x0 + (x1 - x0) * t, py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * (y + sag * 2) + t * t * y;
    const p = new Path2D(); p.moveTo(px - 15, py); p.lineTo(px + 15, py); p.lineTo(px, py + 34); p.closePath(); fs(ctx, p, grey(cols[i % 5], sat), 3);
  }
}
function ground(ctx, y, color = '#e9dcc5', sat = 1, wavy = true) {
  ctx.fillStyle = grey(color, sat); ctx.fillRect(0, y, 1080, 1920 - y);
  ctx.strokeStyle = INK; ctx.lineWidth = OL; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke();
  if (wavy) { ctx.strokeStyle = grey(dark(color, 0.22), sat); ctx.lineWidth = 6; ctx.beginPath(); for (let x = -20; x <= 1100; x += 10) ctx.lineTo(x, y + 150 + Math.sin(x / 55) * 14); ctx.stroke(); }
}

// ---------- sets (each returns a painter for a cached 1080×1920 plate) ----------
const SKY = {day: ['#9fd3f0', '#cfeaf7'], sunset: ['#f7a26b', '#ffd9a0'], night: ['#1d2547', '#33406e'], dawn: ['#f6b98a', '#fde3c0']};
export const SETS = {
  street({sat = 1, bentoSat = 1, time = 'day', bunt = true, lit = false} = {}) {
    return ctx => {
      const [a, b] = SKY[time]; const g = ctx.createLinearGradient(0, 0, 0, 1300); g.addColorStop(0, grey(a, sat)); g.addColorStop(1, grey(b, sat));
      ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      if (time === 'night') { ctx.fillStyle = '#fff6c9'; ctx.fill(el(840, 190, 60, 60)); ctx.fillStyle = '#ffffff'; for (const [x, y] of [[120, 120], [300, 260], [520, 90], [700, 300], [980, 420]]) ctx.fill(el(x, y, 4, 4)); }
      else { cloud(ctx, 90, 200, 1.1, grey('#ffffff', sat)); cloud(ctx, 700, 130, 0.9); }
      if (time === 'sunset') { ctx.fillStyle = '#ffe08a'; ctx.fill(el(540, 330, 110, 110)); }
      const base = 1290, H = [['#f2c14e', -70, 250, 620], ['#8fd1b0', 175, 250, 520], ['#f29bb2', 420, 240, 600], ['#8fb5e8', 655, 220, 500], ['#e8925a', 870, 270, 560]];
      H.forEach(([c, x, w, top], i) => {
        const isBento = i === 4, s = isBento ? Math.min(sat, bentoSat) : sat;
        house(ctx, x, w, top, base, c, s, {floors: 5, door: i % 2 === 0 || isBento, shutters: isBento && bentoSat < 0.3, lit: lit && time === 'night', doorColor: isBento ? '#7a4b2a' : '#8a5634'});
      });
      if (bunt) bunting(ctx, -20, 1100, 560, 40, sat);
      ground(ctx, base, '#e9dcc5', sat);
      tree(ctx, 60, base + 40, 1.0, sat); tree(ctx, 1030, base + 60, 0.9, sat);
      if (time === 'night') { ctx.fillStyle = 'rgba(20,25,60,.38)'; ctx.fillRect(0, 0, 1080, 1920); }
      if (time === 'sunset') { ctx.fillStyle = 'rgba(255,150,80,.12)'; ctx.fillRect(0, 0, 1080, 1920); }
    };
  },
  door({sat = 1, alive = 0, time = 'day', porch = false, dim = 0.55} = {}) {
    return ctx => {
      const wall = grey('#e8925a', sat);
      ctx.fillStyle = wall; ctx.fillRect(0, 0, 1080, 1920);
      ctx.strokeStyle = dark(wall, 0.1); ctx.lineWidth = 3;
      for (let y = 40; y < 1360; y += 46) for (let x = (Math.round(y / 46) % 2) ? -50 : 0; x < 1080; x += 100) ctx.strokeRect(x, y, 100, 46);
      fs(ctx, rr(352, 690, 376, 680, 14), '#f4efe6', 8);
      fs(ctx, rr(380, 720, 320, 640, 6), '#2b2330', 5);
      ctx.fillStyle = 'rgba(255,220,150,.22)'; ctx.fillRect(383, 723, 314, 634);
      fs(ctx, rr(500, 600, 80, 56, 8), '#f4efe6', 4); ctx.fillStyle = INK; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('7', 540, 642); ctx.textAlign = 'left';
      fs(ctx, rr(770, 600, 250, 330, 10), '#f4efe6', 6);
      fs(ctx, rr(792, 622, 206, 286, 4), time === 'night' ? '#ffe39a' : '#3b3242', 4);
      ctx.fillStyle = grey('#d8566b', sat); ctx.fillRect(796, 626, 40, 278); ctx.fillRect(954, 626, 40, 278);
      for (const px of [200, 880]) {
        const k = alive;
        for (let i = -2; i <= 2; i++) {
          const tip = [px + i * 34 + (1 - k) * i * 28, 1190 - 150 * k - 60 + (1 - k) * 90];
          ctx.lineCap = 'round';
          ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(px + i * 8, 1240); ctx.quadraticCurveTo(px + i * 20, 1150 - 40 * k, ...tip); ctx.stroke();
          ctx.strokeStyle = mix('#8a6a3a', '#3e9a46', k); ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(px + i * 8, 1240); ctx.quadraticCurveTo(px + i * 20, 1150 - 40 * k, ...tip); ctx.stroke();
          if (k > 0.3) { fs(ctx, el(tip[0], tip[1], 22 * k, 13 * k, i * 0.4), '#4fb85a', 3); if (i % 2 === 0) fs(ctx, el(tip[0], tip[1] - 16 * k, 15 * k, 15 * k), ['#ff5d73', '#ffcf2e', '#a66cf0'][(i + 2) / 2 | 0], 3); }
          else { ctx.fillStyle = '#9a7b4f'; ctx.fill(el(tip[0], tip[1], 10, 6, i)); }
        }
        const pot = new Path2D(); pot.moveTo(px - 70, 1230); pot.lineTo(px + 70, 1230); pot.lineTo(px + 52, 1350); pot.lineTo(px - 52, 1350); pot.closePath(); fs(ctx, pot, grey('#c8643b', Math.max(sat, 0.4)));
        fs(ctx, rr(px - 80, 1220, 160, 26, 6), grey('#d9774b', Math.max(sat, 0.4)), 4);
      }
      ground(ctx, 1360, '#d9cdb6', 1, false);
      fs(ctx, rr(400, 1366, 280, 50, 10), grey('#8b3f3f', sat), 4);
      if (time === 'night') {
        ctx.fillStyle = `rgba(15,20,55,${dim})`; ctx.fillRect(0, 0, 1080, 1920);
        if (porch) { const g = ctx.createRadialGradient(540, 560, 10, 540, 860, 560); g.addColorStop(0, 'rgba(255,214,120,.6)'); g.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920); fs(ctx, el(540, 540, 30, 22), '#ffe9a6', 4); }
      }
      if (time === 'dawn') { ctx.fillStyle = 'rgba(255,170,110,.14)'; ctx.fillRect(0, 0, 1080, 1920); }
    };
  },
  bedroom({night = true} = {}) {
    return ctx => {
      ctx.fillStyle = night ? '#6a5aa0' : '#f4e3b5'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = night ? '#5f5092' : '#ead79f'; for (let x = 0; x < 1080; x += 90) ctx.fillRect(x, 0, 45, 1300);
      fs(ctx, rr(90, 360, 380, 470, 12), '#f4efe6', 8);
      fs(ctx, rr(115, 385, 330, 420, 4), night ? '#20295a' : '#9fd3f0', 4);
      if (night) { ctx.fillStyle = '#fff6c9'; ctx.fill(el(330, 480, 46, 46)); ctx.fillStyle = '#20295a'; ctx.fill(el(352, 466, 40, 40)); ctx.fillStyle = '#fff'; for (const [x, y] of [[170, 450], [230, 620], [400, 700], [160, 740]]) ctx.fill(el(x, y, 4, 4)); }
      else { ctx.fillStyle = '#ffe08a'; ctx.fill(el(330, 500, 55, 55)); }
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(280, 385); ctx.lineTo(280, 805); ctx.moveTo(115, 595); ctx.lineTo(445, 595); ctx.stroke();
      for (const x of [60, 440]) fs(ctx, rr(x, 330, 70, 560, 20), night ? '#d06a8c' : '#e8414b', 4);
      const draws = [[560, 330], [760, 300], [900, 450], [600, 540]];
      draws.forEach(([x, y], i) => {
        ctx.save(); ctx.translate(x, y); ctx.rotate((i % 2 ? 1 : -1) * 0.07);
        fs(ctx, rr(0, 0, 150, 120, 4), '#fffdf6', 4);
        ctx.lineWidth = 7; ctx.lineCap = 'round';
        if (i === 0) { for (const [k, cc] of [[0, '#e84a5f'], [1, '#f5c518'], [2, '#3db37a'], [3, '#3f7fd6']]) { ctx.strokeStyle = cc; ctx.beginPath(); ctx.arc(75, 100, 55 - k * 9, Math.PI, 0); ctx.stroke(); } }
        else if (i === 1) { ctx.fillStyle = '#ff6b8b'; const h = new Path2D(); h.moveTo(75, 95); h.bezierCurveTo(10, 50, 40, 10, 75, 40); h.bezierCurveTo(110, 10, 140, 50, 75, 95); ctx.fill(h); }
        else if (i === 2) { ctx.fillStyle = '#ffcf2e'; ctx.fill(el(75, 60, 26, 26)); ctx.strokeStyle = '#ffcf2e'; for (let a = 0; a < 8; a++) { ctx.beginPath(); ctx.moveTo(75 + Math.cos(a) * 34, 60 + Math.sin(a) * 34); ctx.lineTo(75 + Math.cos(a) * 46, 60 + Math.sin(a) * 46); ctx.stroke(); } }
        else { ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(50, 45, 12, 0, 7); ctx.moveTo(50, 57); ctx.lineTo(50, 90); ctx.moveTo(112, 45); ctx.arc(100, 45, 12, 0, 7); ctx.moveTo(100, 57); ctx.lineTo(100, 90); ctx.moveTo(50, 70); ctx.lineTo(100, 70); ctx.stroke(); }
        ctx.fillStyle = 'rgba(255,240,180,.85)'; ctx.fillRect(60, -8, 30, 16);
        ctx.restore();
      });
      ctx.fillStyle = night ? '#6e4f42' : '#c99a6b'; ctx.fillRect(0, 1300, 1080, 620);
      ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 1300); ctx.lineTo(1080, 1300); ctx.stroke();
      ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 3; for (let y = 1360; y < 1920; y += 70) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke(); }
      fs(ctx, el(560, 1610, 330, 70), night ? '#8a5ab0' : '#e8a0c0', 5);
      fs(ctx, rr(560, 1010, 40, 420, 10), '#a0683e'); fs(ctx, rr(1040, 1110, 40, 320, 10), '#a0683e');
      fs(ctx, rr(560, 1180, 520, 120, 16), '#ffffff');
      fs(ctx, rr(40, 1080, 170, 230, 10), '#a0683e'); fs(ctx, rr(100, 980, 50, 100, 6), '#d8d0c0');
      const shade = new Path2D(); shade.moveTo(70, 990); shade.lineTo(180, 990); shade.lineTo(160, 900); shade.lineTo(90, 900); shade.closePath(); fs(ctx, shade, '#ffd36b');
      if (night) { const g = ctx.createRadialGradient(125, 950, 10, 125, 950, 460); g.addColorStop(0, 'rgba(255,214,120,.45)'); g.addColorStop(1, 'rgba(255,214,120,0)'); ctx.fillStyle = g; ctx.fillRect(0, 400, 800, 1000); }
    };
  },
  home() {
    return ctx => {
      ctx.fillStyle = '#f7d9a8'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#f2cf96'; for (let y = 0; y < 1300; y += 80) ctx.fillRect(0, y, 1080, 40);
      fs(ctx, rr(620, 380, 360, 420, 12), '#f4efe6', 8); fs(ctx, rr(645, 405, 310, 370, 4), '#9fd3f0', 4); cloud(ctx, 680, 520, 0.7);
      for (const x of [585, 960]) fs(ctx, rr(x, 350, 60, 500, 18), '#3db37a', 4);
      fs(ctx, rr(60, 520, 420, 200, 10), '#e8925a'); fs(ctx, rr(80, 540, 180, 160, 6), '#f3a776', 4); fs(ctx, rr(280, 540, 180, 160, 6), '#f3a776', 4);
      fs(ctx, rr(60, 960, 420, 340, 10), '#e8925a'); fs(ctx, rr(40, 930, 460, 40, 8), '#f4efe6');
      ctx.fillStyle = '#c99a6b'; ctx.fillRect(0, 1300, 1080, 620); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 1300); ctx.lineTo(1080, 1300); ctx.stroke();
      ctx.fillStyle = 'rgba(0,0,0,.08)'; for (let x = 0; x < 1080; x += 120) for (let y = 1320; y < 1920; y += 120) if (((x + y - 1320) / 120) % 2 === 0) ctx.fillRect(x, y, 120, 120);
    };
  },
  park({sat = 1, time = 'day'} = {}) {
    return ctx => {
      const g = ctx.createLinearGradient(0, 0, 0, 1200); g.addColorStop(0, grey('#9fd3f0', sat)); g.addColorStop(1, grey('#d8f0f8', sat)); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      cloud(ctx, 600, 230, 1.0); cloud(ctx, 60, 380, 0.8);
      const hill = new Path2D(); hill.moveTo(0, 1100); hill.quadraticCurveTo(300, 920, 620, 1050); hill.quadraticCurveTo(880, 960, 1080, 1040); hill.lineTo(1080, 1920); hill.lineTo(0, 1920); hill.closePath(); fs(ctx, hill, grey('#a7d98a', sat));
      tree(ctx, 180, 1120, 1.2, sat); tree(ctx, 900, 1100, 1.0, sat);
      ground(ctx, 1260, '#8fcf6b', sat, false);
      const path = new Path2D(); path.moveTo(380, 1260); path.lineTo(700, 1260); path.lineTo(900, 1920); path.lineTo(180, 1920); path.closePath(); fs(ctx, path, grey('#eadbb8', sat), 4);
      fs(ctx, rr(700, 1180, 300, 26, 6), grey('#b06b3c', sat), 4); fs(ctx, rr(720, 1206, 18, 70, 4), '#555555'); fs(ctx, rr(960, 1206, 18, 70, 4), '#555555');
      if (time === 'night') {
        ctx.fillStyle = 'rgba(18,22,58,.62)'; ctx.fillRect(0, 0, 1080, 1920);
        ctx.fillStyle = '#fff6c9'; ctx.fill(el(860, 220, 55, 55)); ctx.fillStyle = '#ffffff'; for (const [x, y] of [[120, 160], [330, 300], [560, 120], [980, 480]]) ctx.fill(el(x, y, 4, 4));
        fs(ctx, rr(520, 760, 18, 520, 6), '#3a3f4a'); fs(ctx, el(529, 750, 40, 26), '#ffe9a6', 4);
        const g = ctx.createRadialGradient(529, 900, 20, 529, 1500, 620); g.addColorStop(0, 'rgba(255,220,140,.42)'); g.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 600, 1080, 1320);
      }
    };
  },
  busStop({sat = 1, time = 'day'} = {}) {
    return ctx => {
      SETS.street({sat, bunt: false, time, lit: time === 'night'})(ctx);
      fs(ctx, rr(860, 860, 16, 520, 6), '#5a6b7d'); fs(ctx, el(868, 830, 62, 62), '#3f7fd6', 5);
      ctx.fillStyle = '#fff'; ctx.font = 'bold 54px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('P', 868, 850); ctx.textAlign = 'left';
    };
  },
  bedroomDay() { return SETS.bedroom({night: false}); },
  blanketFg({night = true, color = '#ffcf2e'} = {}) { // transparent foreground: blanket + bed front, so a sleeper sits "in" the bed
    return ctx => {
      const b = new Path2D(); b.moveTo(600, 1205); b.quadraticCurveTo(820, 1165, 1080, 1195); b.lineTo(1080, 1345); b.lineTo(585, 1345); b.closePath();
      fs(ctx, b, color); ctx.fillStyle = '#ffffff'; for (const [x, y] of [[680, 1262], [800, 1240], [930, 1268], [1020, 1250]]) ctx.fill(el(x, y, 9, 9));
      fs(ctx, rr(560, 1330, 520, 120, 10), '#a0683e');
      if (night) { ctx.fillStyle = 'rgba(30,20,80,.16)'; ctx.fill(b); }
    };
  },
  flash() {
    return ctx => {
      ctx.fillStyle = '#4b4270'; ctx.fillRect(0, 0, 1080, 1920);
      fs(ctx, rr(640, 420, 330, 420, 12), '#f4efe6', 8); fs(ctx, rr(662, 442, 286, 376, 4), '#1d2547', 4);
      ctx.fillStyle = '#fff6c9'; ctx.fill(el(860, 520, 36, 36));
      fs(ctx, rr(80, 560, 300, 740, 10), '#f4efe6', 8); fs(ctx, rr(104, 584, 252, 716, 4), '#7a4b2a', 4); ctx.fillStyle = '#f4c542'; ctx.fill(el(330, 960, 9, 9));
      ctx.fillStyle = '#5b4a3e'; ctx.fillRect(0, 1300, 1080, 620); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 1300); ctx.lineTo(1080, 1300); ctx.stroke();
      const g = ctx.createRadialGradient(560, 1000, 40, 560, 1000, 700); g.addColorStop(0, 'rgba(255,214,140,.35)'); g.addColorStop(1, 'rgba(255,214,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
    };
  },
  cityNight({lit = 0} = {}) { // ep2: a building across town at night; one big window that lights up (lit 0..1)
    return ctx => {
      const g = ctx.createLinearGradient(0, 0, 0, 1500); g.addColorStop(0, '#0f1638'); g.addColorStop(1, '#2a2f5e'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#ffffff'; for (const [x, y] of [[90, 140], [260, 300], [480, 120], [700, 240], [960, 160], [880, 380]]) ctx.fill(el(x, y, 4, 4));
      fs(ctx, rr(-40, 430, 1160, 1600, 10), '#8f86bd', 8);
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 3; for (let y = 470; y < 1900; y += 52) for (let x = (Math.round(y / 52) % 2) ? -60 : 0; x < 1080; x += 120) ctx.strokeRect(x, y, 120, 52);
      for (const [x, y] of [[70, 520], [800, 520], [70, 1420], [800, 1420]]) { fs(ctx, rr(x, y, 210, 260, 8), '#f4efe6', 6); fs(ctx, rr(x + 16, y + 16, 178, 228, 4), '#1c2140', 4); }
      fs(ctx, rr(300, 760, 480, 600, 12), '#f4efe6', 10);
      fs(ctx, rr(326, 786, 428, 548, 4), mix('#1c2140', '#ffd98a', lit), 5);
      if (lit > 0) { const r = ctx.createRadialGradient(540, 1060, 30, 540, 1060, 620); r.addColorStop(0, `rgba(255,210,120,${0.45 * lit})`); r.addColorStop(1, 'rgba(255,210,120,0)'); ctx.fillStyle = r; ctx.fillRect(0, 400, 1080, 1400); }
      ctx.strokeStyle = INK; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(540, 786); ctx.lineTo(540, 1334); ctx.moveTo(326, 1060); ctx.lineTo(754, 1060); ctx.stroke();
      fs(ctx, rr(280, 1340, 520, 40, 8), '#f4efe6', 6);
    };
  },
  void() {
    return ctx => { SETS.street({sat: 0.05, bunt: false})(ctx); ctx.fillStyle = 'rgba(70,72,78,.35)'; ctx.fillRect(0, 0, 1080, 1920); };
  },
};

// ---------- props (drawn at their own origin) ----------
export const PROPS = {
  iceCream(ctx, {dropped = 0} = {}) {
    ctx.save(); ctx.rotate(dropped * 2.4);
    const cone = new Path2D(); cone.moveTo(-14, 0); cone.lineTo(14, 0); cone.lineTo(0, 40); cone.closePath(); fs(ctx, cone, '#e0a55a', 3);
    fs(ctx, el(0, -8, 18, 16), '#ff8fb1', 3); fs(ctx, el(0, -24, 13, 12), '#fff2c2', 3);
    ctx.restore();
  },
  splat(ctx) { fs(ctx, el(0, 0, 40, 12), '#ff8fb1', 3); fs(ctx, el(10, -6, 16, 10), '#fff2c2', 3); const c = new Path2D(); c.moveTo(30, -4); c.lineTo(58, -14); c.lineTo(50, 6); c.closePath(); fs(ctx, c, '#e0a55a', 3); },
  flowers(ctx) {
    for (const [x, y, c] of [[-14, -30, '#ff5d73'], [0, -40, '#ffcf2e'], [14, -30, '#a66cf0'], [-6, -50, '#ff8c2f'], [10, -52, '#ff5d73']]) {
      ctx.strokeStyle = '#3e9a46'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke(); fs(ctx, el(x, y, 10, 10), c, 3);
    }
    const wrap = new Path2D(); wrap.moveTo(-16, -14); wrap.lineTo(16, -14); wrap.lineTo(4, 16); wrap.lineTo(-4, 16); wrap.closePath(); fs(ctx, wrap, '#fdf3e0', 3);
  },
  can(ctx) { fs(ctx, rr(-22, -20, 44, 40, 8), '#3f7fd6', 3); const s = new Path2D(); s.moveTo(20, -10); s.lineTo(52, -32); s.lineTo(56, -26); s.lineTo(22, 2); s.closePath(); fs(ctx, s, '#3f7fd6', 3); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, -22, 16, Math.PI, 0); ctx.stroke(); },
  clock(ctx, {ring = 0} = {}) {
    ctx.save(); if (ring) ctx.rotate(Math.sin(ring * 70) * 0.14);
    for (const sg of [-1, 1]) fs(ctx, el(sg * 30, -46, 18, 14), '#e8414b', 4);
    fs(ctx, el(0, 0, 50, 50), '#e8414b'); fs(ctx, el(0, 0, 38, 38), '#ffffff', 3);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.moveTo(0, 0); ctx.lineTo(18, 6); ctx.stroke();
    fs(ctx, rr(-34, 46, 14, 14, 3), '#e8414b', 3); fs(ctx, rr(20, 46, 14, 14, 3), '#e8414b', 3);
    ctx.restore();
  },
  bus(ctx) {
    fs(ctx, rr(-300, -260, 600, 260, 28), '#f5c518', 6);
    for (let i = 0; i < 4; i++) fs(ctx, rr(-270 + i * 135, -230, 110, 90, 10), '#bfe3f5', 4);
    fs(ctx, rr(-300, -110, 600, 30, 4), '#e8414b', 4);
    for (const x of [-180, 180]) { fs(ctx, el(x, 0, 48, 48), '#333333', 5); fs(ctx, el(x, 0, 18, 18), '#aaaaaa', 3); }
  },
  basket(ctx) {
    ctx.strokeStyle = INK; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, -30, 80, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = '#c48a4a'; ctx.lineWidth = 4; ctx.stroke();
    const b = new Path2D(); b.moveTo(-90, -30); b.lineTo(90, -30); b.lineTo(70, 40); b.lineTo(-70, 40); b.closePath(); fs(ctx, b, '#c48a4a');
    ctx.strokeStyle = dark('#c48a4a', 0.25); ctx.lineWidth = 3; for (let x = -70; x <= 70; x += 20) { ctx.beginPath(); ctx.moveTo(x, -28); ctx.lineTo(x * 0.8, 38); ctx.stroke(); }
  },
  crib(ctx) {
    fs(ctx, rr(-185, -200, 22, 300, 6), '#b08055'); fs(ctx, rr(163, -200, 22, 300, 6), '#b08055');
    fs(ctx, rr(-170, -150, 340, 26, 8), '#c9a27a'); fs(ctx, rr(-170, 40, 340, 26, 8), '#c9a27a');
  },
  cribFront(ctx) { for (let x = -150; x <= 150; x += 30) fs(ctx, rr(x - 5, -128, 10, 170, 3), '#e3c49f', 3); },
  doorLeaf(ctx, {open = 0, sat = 1} = {}) { // anchored at the hinge (left edge of the doorway at 380,720)
    const w = 320 * (1 - open * 0.85);
    fs(ctx, rr(0, 0, w, 640, 6), grey('#7a4b2a', sat), 5);
    if (w > 120) { ctx.strokeStyle = dark(grey('#7a4b2a', sat), 0.25); ctx.lineWidth = 5; ctx.strokeRect(w * 0.14, 50, w * 0.72, 230); ctx.strokeRect(w * 0.14, 340, w * 0.72, 250); ctx.fillStyle = '#f4c542'; ctx.fill(el(w - 34, 340, 12, 12)); }
  },
  cloudGrey(ctx) { cloud(ctx, -110, 0, 1.4, '#7c7f86'); ctx.strokeStyle = '#9aa3b5'; ctx.lineWidth = 5; for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-80 + i * 34, 60); ctx.lineTo(-92 + i * 34, 100); ctx.stroke(); } },
  calendar(ctx, {day = 1} = {}) { fs(ctx, rr(-70, -80, 140, 160, 10), '#ffffff'); fs(ctx, rr(-70, -80, 140, 44, 10), '#e8414b'); ctx.fillStyle = INK; ctx.font = 'bold 70px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(String(day), 0, 50); ctx.textAlign = 'left'; },
  cane(ctx) { ctx.strokeStyle = INK; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 150); ctx.arc(-14, 0, 14, 0, Math.PI, true); ctx.stroke(); ctx.strokeStyle = '#8a5a36'; ctx.lineWidth = 6; ctx.stroke(); },
  lamp(ctx, {on = 1} = {}) { // ep2: street lamp; origin at the foot of the pole
    fs(ctx, rr(-12, -760, 24, 760, 6), '#3a3f4a'); fs(ctx, rr(-40, -20, 80, 26, 6), '#3a3f4a');
    const hd = new Path2D(); hd.moveTo(-60, -760); hd.lineTo(60, -760); hd.lineTo(36, -810); hd.lineTo(-36, -810); hd.closePath(); fs(ctx, hd, '#3a3f4a');
    fs(ctx, el(0, -752, 44, 18), on ? '#ffe9a6' : '#8a8f9a', 4);
    if (on) { const g = ctx.createRadialGradient(0, -700, 20, 0, -250, 560); g.addColorStop(0, 'rgba(255,220,140,.5)'); g.addColorStop(1, 'rgba(255,220,140,0)'); ctx.fillStyle = g; ctx.fillRect(-560, -760, 1120, 900); }
  },
  glowWindow(ctx, {on = 1} = {}) { // ep2: a small window that lights up far away
    if (on > 0) { const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 240); g.addColorStop(0, `rgba(255,225,140,${0.9 * on})`); g.addColorStop(1, 'rgba(255,210,120,0)'); ctx.fillStyle = g; ctx.fillRect(-240, -240, 480, 480); }
    fs(ctx, rr(-40, -50, 80, 100, 4), mix('#1c2140', '#fff3c4', on), 4); ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(0, 50); ctx.moveTo(-40, 0); ctx.lineTo(40, 0); ctx.stroke();
    if (false) { const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 160); g.addColorStop(0, `rgba(255,210,120,${0.55 * on})`); g.addColorStop(1, 'rgba(255,210,120,0)'); ctx.fillStyle = g; ctx.fillRect(-160, -160, 320, 320); }
  },
  curtain(ctx, {open = 0, w = 206, h = 286, c = '#d8566b'} = {}) { // ep3: two panels over a window; origin = window top-left; open 0 (closed) .. 1 (pulled to the sides)
    const pw = Math.max(18, (w / 2) * (1 - 0.82 * open));
    for (const [x0, dir] of [[0, 1], [w - pw, -1]]) {
      fs(ctx, rr(x0, -6, pw, h + 6, 4), c, 4);
      ctx.strokeStyle = 'rgba(0,0,0,.18)'; ctx.lineWidth = 3;
      for (let k = 1; k < 4; k++) { const x = x0 + (pw * k) / 4; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + dir * 4, h); ctx.stroke(); }
    }
    fs(ctx, rr(-10, -16, w + 20, 14, 6), '#6b4a2e', 3);
  },
  heart(ctx) { const h = new Path2D(); h.moveTo(0, 18); h.bezierCurveTo(-30, -2, -18, -26, 0, -10); h.bezierCurveTo(18, -26, 30, -2, 0, 18); fs(ctx, h, '#ff4d6d', 3); },
  photo(ctx, {baby = {kind: 'baby', skin: '#8a5a3c', blanket: '#f3d36b', hairColor: '#1f1512'}} = {}) { // framed photo of a grey newborn in a crib
    ctx.save(); ctx.rotate(-0.04);
    fs(ctx, rr(-160, -190, 320, 380, 10), '#c49a62', 8); fs(ctx, rr(-132, -162, 264, 324, 4), '#8f8c86', 4);
    ctx.save(); ctx.beginPath(); ctx.rect(-132, -162, 264, 324); ctx.clip();
    ctx.fillStyle = '#6f6c67'; ctx.fillRect(-132, 60, 264, 110);
    ctx.save(); ctx.translate(0, 40); ctx.scale(5.2, 5.2); ctx.filter = 'saturate(0)'; drawBaby(ctx, baby, {expr: 'sad'}); ctx.filter = 'none'; ctx.restore();
    for (let x = -120; x <= 120; x += 30) fs(ctx, rr(x - 4, 40, 8, 120, 3), '#bdb8ae', 3);
    fs(ctx, rr(-132, 30, 264, 16, 4), '#a8a39a', 3);
    ctx.restore();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(-132, -162); ctx.lineTo(-20, -162); ctx.lineTo(-132, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  },
  note(ctx) { ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(0, 0, 12, 9, -0.4, 0, 7); ctx.fill(); ctx.fillRect(9, -42, 5, 42); ctx.fillRect(9, -42, 22, 7); },
};

// ---------- ep4 («os filhos escolhem o nome dos pais»): casa, quintal, cartório e objetos ----------
const txt = (ctx, s, x, y, size, color = INK, align = 'center') => { ctx.font = `${size}px R1Caption`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color; ctx.fillText(s, x, y); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic'; };
function woodFloor(ctx, y, c = '#c99866') {
  ctx.fillStyle = c; ctx.fillRect(0, y, 1080, 1920 - y);
  ctx.strokeStyle = dark(c, 0.16); ctx.lineWidth = 4;
  for (let i = 1; i < 6; i++) { const yy = y + i * i * 16 + 30; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(1080, yy); ctx.stroke(); }
  for (let i = 0; i < 9; i++) { const x = 60 + i * 130 + (i % 2) * 40, yy = y + 40 + (i * 97) % 380; ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x, yy + 60); ctx.stroke(); }
  ctx.strokeStyle = INK; ctx.lineWidth = OL; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke();
}
Object.assign(SETS, {
  sala({warm = 0} = {}) {
    return ctx => {
      ctx.fillStyle = '#f3e2c0'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#ecd8ae'; for (let x = 0; x < 1080; x += 120) ctx.fillRect(x, 0, 60, 1360);
      fs(ctx, rr(70, 430, 400, 470, 12), '#f4efe6', 8); fs(ctx, rr(96, 456, 348, 418, 4), '#9fd3f0', 4);
      cloud(ctx, 150, 560, 0.8); ctx.fillStyle = '#ffe08a'; ctx.fill(el(370, 540, 40, 40));
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(270, 456); ctx.lineTo(270, 874); ctx.moveTo(96, 665); ctx.lineTo(444, 665); ctx.stroke();
      for (const x of [40, 440]) fs(ctx, rr(x, 400, 62, 540, 18), '#e8925a', 4);
      fs(ctx, rr(700, 500, 250, 200, 8), '#8a5634', 6); fs(ctx, rr(722, 522, 206, 156, 4), '#fff8e6', 3);
      ctx.strokeStyle = '#e84a5f'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(790, 590, 22, 0, 7); ctx.moveTo(790, 612); ctx.lineTo(790, 655); ctx.moveTo(765, 630); ctx.lineTo(815, 630); ctx.stroke();
      ctx.strokeStyle = '#3f7fd6'; ctx.beginPath(); ctx.arc(868, 600, 16, 0, 7); ctx.moveTo(868, 616); ctx.lineTo(868, 650); ctx.stroke();
      fs(ctx, rr(0, 1318, 1080, 44, 0), '#f4efe6', 4);
      woodFloor(ctx, 1360);
      fs(ctx, el(540, 1640, 430, 110), '#d8566b', 5); ctx.strokeStyle = '#f2a4b0'; ctx.lineWidth = 8; ctx.stroke(el(540, 1640, 360, 80));
      if (warm) { ctx.fillStyle = `rgba(255,170,90,${0.16 * warm})`; ctx.fillRect(0, 0, 1080, 1920); }
    };
  },
  banheiro() {
    return ctx => {
      ctx.fillStyle = '#cfe8ee'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.strokeStyle = '#b3d5de'; ctx.lineWidth = 4; for (let y = 0; y < 1920; y += 96) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke(); } for (let x = 0; x < 1080; x += 96) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1920); ctx.stroke(); }
    };
  },
  // foreground plate: the wall with an oval hole and its frame, so whoever is drawn before it shows INSIDE the mirror
  espelho() {
    return ctx => {
      const hole = new Path2D(); hole.rect(0, 0, 1080, 1920); hole.ellipse(540, 1010, 400, 560, 0, 0, Math.PI * 2);
      ctx.save(); ctx.clip(hole, 'evenodd'); ctx.fillStyle = '#9ed0dc'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.strokeStyle = '#86bfcd'; ctx.lineWidth = 4; for (let y = 0; y < 1920; y += 96) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1080, y); ctx.stroke(); } for (let x = 0; x < 1080; x += 96) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 1920); ctx.stroke(); }
      ctx.restore();
      ctx.lineWidth = 34; ctx.strokeStyle = INK; ctx.stroke(el(540, 1010, 400, 560)); ctx.lineWidth = 24; ctx.strokeStyle = '#f4c542'; ctx.stroke(el(540, 1010, 400, 560));
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(250, 800); ctx.lineTo(330, 640); ctx.moveTo(290, 860); ctx.lineTo(330, 780); ctx.stroke();
      fs(ctx, rr(120, 1640, 840, 300, 40), '#f4f8fa', 8); fs(ctx, rr(480, 1560, 120, 100, 20), '#b9c4cc', 6); fs(ctx, rr(505, 1520, 70, 60, 14), '#d5dde3', 6);
      fs(ctx, rr(820, 1500, 90, 150, 14), '#ffffff', 6); fs(ctx, rr(842, 1380, 14, 130, 6), '#e8414b', 4); fs(ctx, rr(872, 1400, 14, 110, 6), '#3f7fd6', 4);
    };
  },
  quintal({time = 'day'} = {}) {
    return ctx => {
      const [a, b] = SKY[time]; const g = ctx.createLinearGradient(0, 0, 0, 1300); g.addColorStop(0, a); g.addColorStop(1, b); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      cloud(ctx, 110, 560, 1.1); cloud(ctx, 760, 480, 0.8); if (time === 'sunset') { ctx.fillStyle = '#ffe08a'; ctx.fill(el(860, 760, 90, 90)); }
      for (let x = -20; x < 1100; x += 92) { const p = new Path2D(); p.moveTo(x, 1300); p.lineTo(x, 1040); p.lineTo(x + 40, 1000); p.lineTo(x + 80, 1040); p.lineTo(x + 80, 1300); p.closePath(); fs(ctx, p, '#e3c49f'); }
      fs(ctx, rr(-10, 1100, 1100, 30, 6), '#cfa97c', 4); fs(ctx, rr(-10, 1220, 1100, 30, 6), '#cfa97c', 4);
      ctx.fillStyle = '#8fce6a'; ctx.fillRect(0, 1290, 1080, 630); ctx.strokeStyle = INK; ctx.lineWidth = OL; ctx.beginPath(); ctx.moveTo(0, 1290); ctx.lineTo(1080, 1290); ctx.stroke();
      ctx.strokeStyle = '#6fb352'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (let i = 0; i < 26; i++) { const x = (i * 173) % 1080, y = 1340 + (i * 131) % 520; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 8, y - 26); ctx.moveTo(x + 16, y); ctx.lineTo(x + 20, y - 20); ctx.stroke(); }
      tree(ctx, 70, 1330, 1.15);
      if (time === 'sunset') { ctx.fillStyle = 'rgba(255,150,80,.10)'; ctx.fillRect(0, 0, 1080, 1920); }
    };
  },
  cartorio({clean = 0} = {}) { // clean: parede sem placa, estantes nem painel (planos fechados, onde eles subiriam para a faixa da legenda)
    return ctx => {
      ctx.fillStyle = '#ece5d2'; ctx.fillRect(0, 0, 1080, 1920);
      fs(ctx, rr(0, 1040, 1080, 330, 0), '#b98f61', 5); ctx.strokeStyle = dark('#b98f61', 0.18); ctx.lineWidth = 5; for (let x = 90; x < 1080; x += 180) ctx.strokeRect(x - 70, 1075, 140, 250);
      if (!clean) { fs(ctx, rr(290, 440, 500, 130, 14), '#2f4f8f', 7); txt(ctx, 'CARTÓRIO', 540, 510, 92, '#ffffff'); }
      for (const [x0, y0] of clean ? [] : [[60, 640], [760, 640]]) {
        fs(ctx, rr(x0, y0, 260, 330, 6), '#8a5634', 6); fs(ctx, rr(x0 + 14, y0 + 14, 232, 140, 2), '#5e3b22', 3); fs(ctx, rr(x0 + 14, y0 + 172, 232, 144, 2), '#5e3b22', 3);
        ['#e84a5f', '#f5c518', '#3db37a', '#3f7fd6', '#ff8c2f', '#9b59b6'].forEach((c, i) => { fs(ctx, rr(x0 + 22 + i * 37, y0 + 28, 30, 124, 3), c, 3); fs(ctx, rr(x0 + 22 + i * 37, y0 + 190 + (i % 2) * 10, 30, 124 - (i % 2) * 10, 3), ['#3f7fd6', '#e84a5f', '#f5c518', '#9b59b6', '#3db37a', '#ff8c2f'][i], 3); });
      }
      if (!clean) { fs(ctx, rr(430, 640, 220, 150, 10), '#1b1d24', 6); txt(ctx, 'SENHA', 540, 678, 34, '#9aa3b2'); txt(ctx, '007', 540, 742, 70, '#47f08a'); }
      ctx.fillStyle = '#9aa0ab'; ctx.fillRect(0, 1370, 1080, 550);
      ctx.fillStyle = '#aab0ba'; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) ctx.fillRect(i * 180, 1370 + j * 140, 180, 140);
      ctx.strokeStyle = INK; ctx.lineWidth = OL; ctx.beginPath(); ctx.moveTo(0, 1370); ctx.lineTo(1080, 1370); ctx.stroke();
    };
  },
});
Object.assign(PROPS, {
  // ironing board with a laptop; origin = floor under the board's centre. open 0 (closed lid) .. 1
  tabua(ctx, {open = 1, glow = 1} = {}) {
    ctx.strokeStyle = INK; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-150, -330); ctx.lineTo(120, 0); ctx.moveTo(150, -330); ctx.lineTo(-120, 0); ctx.stroke();
    ctx.strokeStyle = '#c9ced6'; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(-150, -330); ctx.lineTo(120, 0); ctx.moveTo(150, -330); ctx.lineTo(-120, 0); ctx.stroke();
    const top = new Path2D(); top.moveTo(-250, -372); top.lineTo(190, -372); top.quadraticCurveTo(290, -352, 190, -332); top.lineTo(-250, -332); top.closePath(); fs(ctx, top, '#8fd1e8');
    ctx.fillStyle = '#ffffff'; for (let x = -220; x < 190; x += 60) ctx.fill(el(x, -352, 7, 7));
    fs(ctx, rr(-150, -392, 230, 20, 5), '#5b6170', 4);
    if (open > 0.05) { // screen seen from the front once the lid is up
      const h = 150 * open; fs(ctx, rr(-150, -392 - h, 230, h, 8), '#5b6170', 5);
      if (open > 0.6) { fs(ctx, rr(-136, -392 - h + 12, 202, h - 26, 4), glow ? '#dff3ff' : '#2b3040', 3); if (glow) { ctx.fillStyle = '#3f7fd6'; for (let i = 0; i < 4; i++) ctx.fillRect(-122, -392 - h + 28 + i * 24, 110 + (i * 37) % 60, 10); } }
    }
  },
  lixo(ctx) { const p = new Path2D(); p.moveTo(-50, 0); p.quadraticCurveTo(-74, -70, -30, -118); p.lineTo(30, -118); p.quadraticCurveTo(74, -70, 50, 0); p.closePath(); fs(ctx, p, '#3b3f4a'); const k = new Path2D(); k.moveTo(-26, -118); k.lineTo(0, -160); k.lineTo(26, -118); k.closePath(); fs(ctx, k, '#3b3f4a', 4); ctx.strokeStyle = '#5d6370'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(-20, -84); ctx.quadraticCurveTo(-34, -50, -22, -22); ctx.stroke(); },
  // kite; origin = centre of the kite. sx,sy = where the string ends (relative)
  pipa(ctx, {sx = -300, sy = 700, wave = 0} = {}) {
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 110); ctx.quadraticCurveTo(sx * 0.35, sy * 0.75, sx, sy); ctx.stroke();
    const d = new Path2D(); d.moveTo(0, -130); d.lineTo(95, -10); d.lineTo(0, 110); d.lineTo(-95, -10); d.closePath(); fs(ctx, d, '#ffcf2e');
    const h = new Path2D(); h.moveTo(0, -130); h.lineTo(95, -10); h.lineTo(0, -10); h.closePath(); ctx.fillStyle = '#e84a5f'; ctx.fill(h); const h2 = new Path2D(); h2.moveTo(0, 110); h2.lineTo(-95, -10); h2.lineTo(0, -10); h2.closePath(); ctx.fillStyle = '#3f7fd6'; ctx.fill(h2);
    ctx.strokeStyle = INK; ctx.lineWidth = OL; ctx.lineJoin = 'round'; ctx.stroke(d); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, -130); ctx.lineTo(0, 110); ctx.moveTo(-95, -10); ctx.lineTo(95, -10); ctx.stroke();
    ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 110); for (let i = 1; i <= 10; i++) ctx.lineTo(Math.sin(i * 0.9 + wave) * 26 + i * 6, 110 + i * 24); ctx.stroke();
    for (let i = 3; i <= 9; i += 3) { const bx = Math.sin(i * 0.9 + wave) * 26 + i * 6, by = 110 + i * 24; const bow = new Path2D(); bow.moveTo(bx, by); bow.lineTo(bx - 20, by - 12); bow.lineTo(bx - 20, by + 12); bow.closePath(); bow.moveTo(bx, by); bow.lineTo(bx + 20, by - 12); bow.lineTo(bx + 20, by + 12); bow.closePath(); fs(ctx, bow, ['#e84a5f', '#3db37a', '#3f7fd6'][i / 3 - 1], 3); }
  },
  // birthday cake with a number candle; origin = base centre
  bolo(ctx, {n = 3} = {}) {
    fs(ctx, el(0, 0, 150, 26), '#f4efe6'); fs(ctx, rr(-110, -120, 220, 116, 14), '#f7c9d4');
    const ic = new Path2D(); ic.moveTo(-110, -108); ic.lineTo(110, -108); ic.lineTo(110, -78); for (let x = 110; x > -110; x -= 44) ic.quadraticCurveTo(x - 11, -40, x - 22, -74), ic.quadraticCurveTo(x - 33, -90, x - 44, -78); ic.closePath(); fs(ctx, ic, '#ffffff', 4);
    for (const x of [-70, 0, 70]) fs(ctx, el(x, -128, 14, 12), '#e84a5f', 3);
    if (n === null) return; // bolo sem vela (ep5)
    fs(ctx, rr(-34, -240, 68, 112, 10), '#3f7fd6', 5); txt(ctx, String(n), 0, -182, 86, '#ffffff');
    const fl = new Path2D(); fl.moveTo(0, -300); fl.quadraticCurveTo(22, -268, 0, -246); fl.quadraticCurveTo(-22, -268, 0, -300); fs(ctx, fl, '#ffb02e', 4);
  },
  carimbo(ctx) { fs(ctx, rr(-26, -150, 52, 96, 16), '#8a5634'); fs(ctx, el(0, -150, 34, 26), '#a66a3f'); fs(ctx, rr(-60, -58, 120, 40, 8), '#5e3b22'); fs(ctx, rr(-66, -22, 132, 22, 5), '#3558c9', 4); },
  almofada(ctx) { fs(ctx, rr(-80, -26, 160, 30, 6), '#1b1d24', 5); fs(ctx, rr(-66, -22, 132, 14, 3), '#3558c9', 3); },
  // a child's drawing on paper; origin = centre
  papel(ctx) {
    fs(ctx, rr(-80, -100, 160, 200, 6), '#fffdf4');
    ctx.strokeStyle = '#e84a5f'; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(-10, -40, 22, 0, 7); ctx.moveTo(-10, -18); ctx.lineTo(-10, 40); ctx.moveTo(-40, 0); ctx.lineTo(20, 0); ctx.moveTo(-10, 40); ctx.lineTo(-30, 76); ctx.moveTo(-10, 40); ctx.lineTo(12, 76); ctx.stroke();
    ctx.strokeStyle = '#f5c518'; ctx.beginPath(); ctx.arc(46, -66, 14, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#3f7fd6'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(30, 10); ctx.lineTo(56, 50); ctx.lineTo(34, 50); ctx.lineTo(60, 84); ctx.stroke();
  },
  // lightning doodle; k = size 0..1 (a failed thunder is a tiny one)
  raio(ctx, {k = 1} = {}) { const p = new Path2D(); p.moveTo(20 * k, -120 * k); p.lineTo(-50 * k, 10 * k); p.lineTo(0, 10 * k); p.lineTo(-30 * k, 120 * k); p.lineTo(60 * k, -30 * k); p.lineTo(8 * k, -30 * k); p.closePath(); fs(ctx, p, '#ffd23f', Math.max(3, 6 * k)); },
  nuvem(ctx, {c = '#7c7f86'} = {}) { cloud(ctx, -110, 0, 1.3, c); ctx.strokeStyle = INK; ctx.lineWidth = 0; },
  // registry counter seen from the front; origin = top-left of the counter top
  balcao(ctx, {w = 620, h = 520} = {}) {
    fs(ctx, rr(0, 30, w, h, 6), '#a6744a'); ctx.strokeStyle = dark('#a6744a', 0.2); ctx.lineWidth = 5; for (let x = 40; x < w - 60; x += 190) ctx.strokeRect(x, 80, 150, h - 110);
    fs(ctx, rr(-24, 0, w + 48, 46, 10), '#c99866');
  },
  placa(ctx, {text = '', w = 360, h = 96, c = '#2f4f8f', fg = '#ffffff', size = 0} = {}) { fs(ctx, rr(-w / 2, -h / 2, w, h, 14), c, 6); txt(ctx, text, 0, 4, size || h * 0.66, fg); },
  toldo(ctx, {text = 'PADARIA', w = 300} = {}) {
    fs(ctx, rr(-w / 2, -150, w, 74, 10), '#fff6e0', 5); txt(ctx, text, 0, -111, 54, '#8a3b2a');
    const a = new Path2D(); a.moveTo(-w / 2 - 14, -70); a.lineTo(w / 2 + 14, -70); a.lineTo(w / 2 + 40, 20); a.lineTo(-w / 2 - 40, 20); a.closePath(); fs(ctx, a, '#e84a5f');
    ctx.save(); ctx.clip(a); ctx.fillStyle = '#ffffff'; for (let x = -w / 2 - 40; x < w / 2 + 40; x += 76) { const s = new Path2D(); s.moveTo(x + 10, -70); s.lineTo(x + 44, -70); s.lineTo(x + 40, 20); s.lineTo(x - 2, 20); s.closePath(); ctx.fill(s); } ctx.restore(); ctx.strokeStyle = INK; ctx.lineWidth = OL; ctx.lineJoin = 'round'; ctx.stroke(a);
  },
  panela(ctx, a = {}) { fs(ctx, rr(-46, -40, 92, 50, 10), '#9aa3b2'); fs(ctx, rr(-56, -52, 112, 16, 6), '#c9ced6', 4); fs(ctx, el(0, -58, 12, 8), '#3b3f4a', 3); if (a.steam === false) return; ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (const x of [-18, 6]) { ctx.beginPath(); ctx.moveTo(x, -76); ctx.quadraticCurveTo(x + 14, -96, x, -112); ctx.stroke(); } },
  paes(ctx) { for (const [x, y] of [[-40, 0], [30, 4], [-4, -22]]) { fs(ctx, el(x, y, 44, 18, -0.12), '#e0a35c', 4); ctx.strokeStyle = dark('#e0a35c', 0.3); ctx.lineWidth = 3; for (const d of [-16, 0, 16]) { ctx.beginPath(); ctx.moveTo(x + d - 4, y - 8); ctx.lineTo(x + d + 4, y + 6); ctx.stroke(); } } },
});

// ===== «Nesse mundo» #5 (o sino e o Paçoca): cachorro caramelo, sino e torre, e as coisas pequenas que o sino não avisa =====
Object.assign(PROPS, {
  // origem nos pés, olhando para a direita (dir: -1 espelha). bark 0..1 abre a boca e ergue a cabeça; wag −1..1 balança o rabo; sit senta
  cachorro(ctx, {bark = 0, wag = 0, sit = 0, dir = 1, riscos = 1, c = '#d9963a', ear = '#a8672a'} = {}) {
    ctx.save(); ctx.scale(dir, 1);
    const hy = -124 - bark * 12 - (sit ? 10 : 0), hx = sit ? 34 : 60;
    ctx.save(); ctx.translate(sit ? -58 : -64, sit ? -34 : -84); ctx.rotate(-0.95 + wag * 0.55); fs(ctx, rr(-8, -60, 16, 64, 8), c); ctx.restore(); // rabo
    if (sit) {
      fs(ctx, el(-36, -26, 40, 28), c);                                            // quadril
      ctx.save(); ctx.translate(-4, -64); ctx.rotate(-0.55); fs(ctx, rr(-34, -52, 68, 104, 30), c); ctx.restore(); // tronco em pé
      fs(ctx, rr(20, -62, 18, 62, 8), c); fs(ctx, rr(-16, -18, 46, 18, 9), dark(c, 0.1)); // pata da frente, pé de trás
    } else {
      for (const x of [-30, 24]) fs(ctx, rr(x - 9, -54, 18, 54, 8), dark(c, 0.12));   // patas de trás do par
      fs(ctx, rr(-68, -106, 136, 64, 30), c);                                      // tronco
      for (const x of [-54, 46]) fs(ctx, rr(x - 9, -54, 18, 54, 8), c);
    }
    ctx.save(); ctx.translate(hx, hy); ctx.rotate(-bark * 0.32);
    fs(ctx, el(0, 0, 42, 38), c);                                                  // cabeça
    ctx.save(); ctx.translate(-14, -30); ctx.rotate(0.35 - bark * 0.5); fs(ctx, rr(-13, 0, 26, 50, 13), ear); ctx.restore(); // orelha caída, por cima
    if (bark > 0.05) fs(ctx, rr(20, 14, 40, 12 + bark * 16, 7), '#7a2f2f');         // boca aberta
    fs(ctx, rr(16, -8, 50, 26, 12), light(c, 0.3));                                // focinho
    fs(ctx, el(64, -2, 9, 8), '#2a211e', 0);                                       // nariz
    if (bark > 0.5 && riscos) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const [dx, dy] of [[1, -0.7], [1.15, 0], [1, 0.7]]) { ctx.beginPath(); ctx.moveTo(84 + dx * 12, 6 + dy * 26); ctx.lineTo(84 + dx * 44, 6 + dy * 52); ctx.stroke(); } } // risquinhos do latido
    fs(ctx, el(8, -12, 5.5, 6.5), '#2a211e', 0); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(10, -14, 2, 0, 7); ctx.fill(); // olho
    ctx.restore(); ctx.restore();
  },
  // torre do sino: origem na base
  torre(ctx, {h = 760} = {}) {
    fs(ctx, rr(-120, -h, 240, h, 8), '#d8ccb6');
    ctx.strokeStyle = dark('#d8ccb6', 0.14); ctx.lineWidth = 4; for (let y = -h + 300; y < -20; y += 70) { ctx.beginPath(); ctx.moveTo(-120, y); ctx.lineTo(120, y); ctx.stroke(); }
    fs(ctx, rr(-84, -h + 40, 168, 210, 84), '#33415a');                             // o vão do sino
    const r = new Path2D(); r.moveTo(-150, -h); r.lineTo(0, -h - 170); r.lineTo(150, -h); r.closePath(); fs(ctx, r, '#b5533c');
    fs(ctx, rr(-60, -150, 120, 150, 60), '#6b4a34');                                // porta
  },
  // sino: origem no eixo; swing em radianos
  sino(ctx, {swing = 0} = {}) {
    ctx.save(); ctx.rotate(swing);
    fs(ctx, rr(-10, -8, 20, 26, 6), '#8a6a2a');
    const b = new Path2D(); b.moveTo(-34, 16); b.quadraticCurveTo(-40, 96, -70, 122); b.lineTo(70, 122); b.quadraticCurveTo(40, 96, 34, 16); b.closePath(); fs(ctx, b, '#f2c230');
    fs(ctx, rr(-74, 116, 148, 16, 8), '#e0ad1c');
    ctx.restore();
    ctx.save(); ctx.rotate(-swing * 0.9); fs(ctx, el(0, 138, 13, 13), '#8a6a2a'); ctx.restore(); // o badalo vai para o outro lado
  },
  prato(ctx, {quebrado = 0} = {}) {
    if (!quebrado) { fs(ctx, el(0, 0, 54, 16), '#ffffff'); fs(ctx, el(0, -2, 34, 9), '#e8edf3', 3); return; }
    for (const [x, r, w] of [[-52, -0.3, 44], [0, 0.15, 38], [50, 0.5, 46]]) { ctx.save(); ctx.translate(x, 0); ctx.rotate(r); const p = new Path2D(); p.moveTo(-w / 2, 6); p.lineTo(-w / 4, -14); p.lineTo(w / 3, -10); p.lineTo(w / 2, 8); p.closePath(); fs(ctx, p, '#ffffff', 4); ctx.restore(); }
  },
  // leiteira: k 0..1 = o leite subindo e derramando
  leiteira(ctx, {k = 0} = {}) {
    if (k > 0.02) { ctx.fillStyle = '#ffffff'; ctx.strokeStyle = INK; ctx.lineWidth = 4; const s = new Path2D(); s.ellipse(0, -64, 50 + k * 16, 16 + k * 22, 0, 0, 7); ctx.fill(s); ctx.stroke(s);
      for (const x of [-54, 50]) { const d = rr(x - 9, -62, 18, 30 + k * 90, 9); ctx.fill(d); ctx.stroke(d); } }
    fs(ctx, rr(-46, -62, 92, 62, 10), '#c94f4f'); fs(ctx, rr(44, -48, 46, 14, 7), '#3b3f4a', 4);
  },
  // tapete visto de lado, com franja; dobras: lados em que ele está embolado (1 = ponta direita, -1 = ponta esquerda)
  tapete(ctx, {bump = 0, w = 300, dobras = null} = {}) {
    const c = '#7b4bb8', ds = dobras || (bump ? [1] : []);
    fs(ctx, rr(-w / 2, -30, w, 44, 18), c); fs(ctx, rr(-w / 2 + 16, -22, w - 32, 26, 10), light(c, 0.3), 4);
    for (const d of ds) { const x = d * (w / 2 - 46), p = new Path2D(); p.moveTo(x - 58, -28); p.quadraticCurveTo(x, -28 - 104, x + 44, -28); p.closePath(); fs(ctx, p, c); }
  },
  peruca(ctx) { const p = new Path2D(); p.moveTo(-58, 18); p.bezierCurveTo(-76, -40, -30, -64, 0, -52); p.bezierCurveTo(34, -66, 78, -38, 58, 18); p.bezierCurveTo(40, 4, 20, 22, 0, 8); p.bezierCurveTo(-20, 22, -40, 4, -58, 18); p.closePath(); fs(ctx, p, '#5a3a22'); },
  guardachuva(ctx, {c = '#e63946'} = {}) { const p = new Path2D(); p.moveTo(-90, 0); p.quadraticCurveTo(0, -120, 90, 0); p.quadraticCurveTo(60, -22, 30, 0); p.quadraticCurveTo(0, -22, -30, 0); p.quadraticCurveTo(-60, -22, -90, 0); p.closePath(); fs(ctx, p, c); fs(ctx, rr(-4, -6, 8, 150, 4), '#3b3f4a', 3); },
  corda(ctx, {sx = 100, sy = 0, c = '#c0392b'} = {}) { ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(sx / 2, Math.max(0, sy) + 40, sx, sy); ctx.stroke(); },
  chuva(ctx, {t = 0, w = 420, h = 520} = {}) { ctx.strokeStyle = '#2f7fd6'; ctx.lineWidth = 9; ctx.lineCap = 'round'; for (let i = 0; i < 30; i++) { const x = -w / 2 + (i * 53) % w, y = ((t * 1100 + i * 97) % h); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 46); ctx.stroke(); } },
});

// ep5 («o sino»): a cozinha, o churrasco, o portão
Object.assign(PROPS, {
  churrasqueira(ctx, {fogo = 1} = {}) { // origem nos pés
    for (const x of [-60, 60]) fs(ctx, rr(x - 7, -150, 14, 150, 4), '#3b3f4a', 3);
    fs(ctx, rr(-112, -232, 224, 92, 22), '#2f3340'); fs(ctx, rr(-122, -244, 244, 18, 8), '#9aa3b2', 4);
    for (const x of [-64, 0, 64]) fs(ctx, rr(x - 26, -268, 52, 22, 11), '#b5533c', 4);
    if (fogo) { ctx.strokeStyle = '#c9ccd4'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (const x of [-40, 30]) { ctx.beginPath(); ctx.moveTo(x, -290); ctx.quadraticCurveTo(x + 26, -330, x, -370); ctx.quadraticCurveTo(x - 22, -400, x + 6, -430); ctx.stroke(); } }
  },
  ilha(ctx, {w = 520, h = 330, c = '#e8925a'} = {}) { // bancada fechada da cozinha: origem no chão, no centro
    fs(ctx, rr(-w / 2, -h, w, h, 10), c); fs(ctx, rr(-w / 2 + 24, -h + 50, w / 2 - 36, h - 76, 6), light(c, 0.18), 4); fs(ctx, rr(12, -h + 50, w / 2 - 36, h - 76, 6), light(c, 0.18), 4);
    fs(ctx, rr(-w / 2 - 16, -h - 26, w + 32, 40, 8), '#f4efe6');
  },
  fogao(ctx) { // origem no chão
    fs(ctx, rr(-120, -330, 240, 330, 10), '#f4efe6'); fs(ctx, rr(-92, -212, 184, 172, 8), '#3b3f4a'); fs(ctx, rr(-70, -238, 140, 12, 6), '#9aa3b2', 3);
    for (const x of [-72, -24, 24, 72]) fs(ctx, el(x, -288, 12, 12), '#3b3f4a', 3);
    fs(ctx, rr(-126, -346, 252, 20, 6), '#2f3340');
  },
  prateleira(ctx, {w = 340} = {}) { fs(ctx, rr(-w / 2, 0, w, 20, 6), '#8a5634'); for (const x of [-w / 2 + 44, w / 2 - 44]) fs(ctx, rr(x - 6, 20, 12, 40, 4), '#6b4a34', 3); },
  pratoEmPe(ctx) { fs(ctx, el(0, -44, 42, 44), '#ffffff'); fs(ctx, el(0, -44, 27, 29), '#e8edf3', 3); }, // prato de pé na prateleira: origem na base
  geladeira(ctx) { fs(ctx, rr(-135, -640, 270, 640, 18), '#dfe7ee'); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-135, -420); ctx.lineTo(135, -420); ctx.stroke(); fs(ctx, rr(86, -530, 14, 80, 6), '#9aa3b2', 3); fs(ctx, rr(86, -390, 14, 110, 6), '#9aa3b2', 3); },
  portao(ctx, {open = 0} = {}) { // origem no chão, no centro do vão; open 0..1 encolhe a folha (aberta para o fundo)
    for (const x of [-170, 170]) { fs(ctx, rr(x - 26, -390, 52, 390, 6), '#b08a5e'); fs(ctx, rr(x - 34, -410, 68, 30, 8), '#cfa97c', 4); }
    const w = 290 * (1 - open * 0.8); fs(ctx, rr(-145, -330, w, 320, 8), '#f4efe6');
    ctx.strokeStyle = INK; ctx.lineWidth = 4; for (let x = -145 + w / 5; x < -145 + w - 4; x += w / 5) { ctx.beginPath(); ctx.moveTo(x, -330); ctx.lineTo(x, -10); ctx.stroke(); }
    if (!open) fs(ctx, el(118, -170, 11, 11), '#f2c230', 3);
  },
  tigela(ctx, {mix = 0} = {}) { // origem na base; mix = fase do batedor
    ctx.save(); ctx.translate(Math.sin(mix) * 14, -56); ctx.rotate(0.35 + Math.cos(mix) * 0.12); fs(ctx, rr(-5, -86, 10, 96, 5), '#9aa3b2', 3); ctx.restore();
    const b = new Path2D(); b.moveTo(-64, -58); b.quadraticCurveTo(-58, 0, -30, 0); b.lineTo(30, 0); b.quadraticCurveTo(58, 0, 64, -58); b.closePath(); fs(ctx, b, '#6fb1e6');
  },
  joinha(ctx, {skin = '#7a4a2e', sleeve = '#9b59b6'} = {}) { // braço saindo de trás de um móvel, polegar para cima: origem na base do braço
    fs(ctx, rr(-20, -150, 40, 150, 14), sleeve); fs(ctx, rr(-30, -214, 60, 70, 18), skin); fs(ctx, rr(-34, -262, 26, 62, 13), skin);
  },
  retrato(ctx) { fs(ctx, rr(-125, -100, 250, 200, 8), '#8a5634', 6); fs(ctx, rr(-103, -78, 206, 156, 4), '#bfe3f5', 3); ctx.save(); ctx.translate(-18, 72); ctx.scale(0.78, 0.78); PROPS.cachorro(ctx, {sit: 1}); ctx.restore(); }, // o retrato do cachorro na parede da sala (ep5)
  caixa(ctx) { // a caixa com a caminha e o pote do cachorro: origem na base, no centro
    fs(ctx, rr(-66, -120, 96, 40, 18), '#5b8fd6'); fs(ctx, el(34, -92, 34, 16), '#e63946'); fs(ctx, el(34, -96, 22, 8), '#8a5634', 3);
    fs(ctx, rr(-80, -84, 160, 84, 6), '#c99a6b'); ctx.strokeStyle = dark('#c99a6b', 0.25); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(0, -40); ctx.stroke();
  },
  // o cachorro de frente, sentado, olhando para quem assiste: origem nos pés
  cachorroFrente(ctx, {bark = 0, wag = 0, tilt = 0, c = '#d9963a', ear = '#a8672a'} = {}) { // tilt: a cabeça inclina (radianos)
    ctx.save(); ctx.translate(48, -40); ctx.rotate(0.9 + wag * 0.5); fs(ctx, rr(-8, -64, 16, 68, 8), c); ctx.restore();   // rabo
    fs(ctx, el(0, -74, 64, 76), c);                                                                                    // corpo
    fs(ctx, rr(-44, -138, 88, 18, 9), '#e63946');                                                                      // coleira
    for (const x of [-26, 26]) { fs(ctx, rr(x - 12, -78, 24, 78, 10), light(c, 0.12)); fs(ctx, el(x, -6, 18, 10), light(c, 0.3)); }
    ctx.save(); ctx.translate(0, -176 - bark * 10); ctx.translate(0, 50); ctx.rotate(tilt); ctx.translate(0, -50);
    fs(ctx, el(0, 0, 62, 54), c);
    for (const sg of [-1, 1]) { ctx.save(); ctx.translate(sg * 54, -40); ctx.rotate(-sg * (0.22 + bark * 0.45)); fs(ctx, rr(-16, 0, 32, 84, 16), ear); ctx.restore(); } // orelhas caídas, por cima
    if (bark > 0.05) fs(ctx, el(0, 38, 20, 8 + bark * 16), '#7a2f2f');
    fs(ctx, el(0, 18, 32, 24), light(c, 0.3)); fs(ctx, el(0, 6, 11, 9), '#2a211e', 0);
    for (const sg of [-1, 1]) { fs(ctx, el(sg * 24, -14, 7, 8.5), '#2a211e', 0); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(sg * 24 + 2, -17, 2.4, 0, 7); ctx.fill(); }
    if (bark > 0.5) { ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (const sg of [-1, 1]) for (const dy of [-0.5, 0.1, 0.7]) { ctx.beginPath(); ctx.moveTo(sg * 78, 20 + dy * 30); ctx.lineTo(sg * 112, 20 + dy * 58); ctx.stroke(); } }
    ctx.restore();
  },
  veu(ctx) { const p = new Path2D(); p.moveTo(0, 0); p.bezierCurveTo(60, 10, 110, 60, 150, 150); p.bezierCurveTo(90, 130, 40, 150, -10, 130); p.closePath(); ctx.globalAlpha *= 0.85; fs(ctx, p, '#ffffff', 4); },
  linhasVento(ctx, {t = 0} = {}) { ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; for (let i = 0; i < 5; i++) { const x = ((t * 1500 + i * 331) % 1500) - 300, y = i * 150; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 90, y - 26, x + 190, y); ctx.stroke(); } },
});

// ===== «Nesse mundo» #6 (o bocejo): festa e cerimônia de casamento no jardim, a padaria às três da manhã =====
function jardim(ctx, {luzes = true} = {}) {
  const g = ctx.createLinearGradient(0, 0, 0, 1200); g.addColorStop(0, '#9fd3f0'); g.addColorStop(1, '#e4f4fa'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
  cloud(ctx, 640, 250, 1.0); cloud(ctx, 40, 420, 0.8);
  const hill = new Path2D(); hill.moveTo(0, 1090); hill.quadraticCurveTo(280, 960, 600, 1060); hill.quadraticCurveTo(860, 980, 1080, 1050); hill.lineTo(1080, 1920); hill.lineTo(0, 1920); hill.closePath(); fs(ctx, hill, '#a7d98a');
  tree(ctx, 110, 1140, 1.25); tree(ctx, 985, 1120, 1.1);
  ground(ctx, 1250, '#8fcf6b', 1, false);
  ctx.fillStyle = '#7fc25c'; for (const [x, y] of [[90, 1420], [300, 1560], [820, 1480], [960, 1700], [520, 1790], [180, 1760], [700, 1340]]) { ctx.beginPath(); ctx.moveTo(x - 16, y); ctx.lineTo(x - 6, y - 22); ctx.lineTo(x, y); ctx.lineTo(x + 8, y - 26); ctx.lineTo(x + 16, y); ctx.fill(); }
  if (luzes) { // varal de bandeirinhas brancas e rosa
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-20, 640); ctx.quadraticCurveTo(540, 760, 1100, 640); ctx.stroke();
    for (let i = 1; i < 14; i++) { const t = i / 14, px = -20 + 1120 * t, py = (1 - t) * (1 - t) * 640 + 2 * (1 - t) * t * 760 + t * t * 640; const p = new Path2D(); p.moveTo(px - 16, py); p.lineTo(px + 16, py); p.lineTo(px, py + 36); p.closePath(); fs(ctx, p, i % 2 ? '#ffffff' : '#f7a8b8', 3); }
  }
}
Object.assign(SETS, {
  festa() { return ctx => { jardim(ctx); }; },
  cerimonia() {
    return ctx => {
      jardim(ctx, {luzes: false});
      const pass = new Path2D(); pass.moveTo(440, 1250); pass.lineTo(640, 1250); pass.lineTo(820, 1920); pass.lineTo(260, 1920); pass.closePath(); fs(ctx, pass, '#fbeef0', 4); // passadeira até o arco
      const arco = () => { ctx.beginPath(); ctx.moveTo(290, 1260); ctx.lineTo(290, 860); ctx.arc(540, 860, 250, Math.PI, 0); ctx.lineTo(790, 1260); ctx.stroke(); };
      ctx.lineCap = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 38; arco(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 28; arco();
      const cols = ['#f7a8b8', '#ffffff', '#ffd23f', '#f2708a', '#8fcf6b'];
      for (let i = 0; i <= 16; i++) { const a = Math.PI + (i / 16) * Math.PI; fs(ctx, el(540 + Math.cos(a) * 250, 860 + Math.sin(a) * 250, 30, 30), cols[i % 5], 4); }
      for (const [x, y, c] of [[290, 960, 0], [290, 1080, 3], [790, 960, 2], [790, 1080, 0], [290, 1200, 4], [790, 1200, 3]]) fs(ctx, el(x, y, 28, 28), cols[c], 4);
    };
  },
  padaria() { // por dentro, às três da manhã: forno aceso, prateleira de pães, janela com a noite
    return ctx => {
      ctx.fillStyle = '#f6e3bd'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#efd6a4'; for (let x = 0; x < 1080; x += 140) ctx.fillRect(x, 0, 70, 1380);
      fs(ctx, rr(640, 470, 360, 380, 14), '#f4efe6', 8); fs(ctx, rr(664, 494, 312, 332, 6), '#1d2547', 4); ctx.fillStyle = '#fff6c9'; ctx.fill(el(900, 580, 40, 40)); ctx.fillStyle = '#ffffff'; for (const [x, y] of [[710, 560], [790, 700], [740, 770], [930, 760]]) ctx.fill(el(x, y, 4, 4));
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(820, 494); ctx.lineTo(820, 826); ctx.stroke();
      fs(ctx, rr(70, 560, 440, 22, 6), '#8a5634'); fs(ctx, rr(70, 760, 440, 22, 6), '#8a5634');
      for (const [x, y] of [[150, 536], [290, 534], [420, 538], [200, 736], [360, 734]]) { fs(ctx, el(x, y, 58, 24, -0.1), '#e0a35c', 4); ctx.strokeStyle = dark('#e0a35c', 0.3); ctx.lineWidth = 3; for (const d of [-20, 0, 20]) { ctx.beginPath(); ctx.moveTo(x + d - 5, y - 10); ctx.lineTo(x + d + 5, y + 8); ctx.stroke(); } }
      fs(ctx, rr(60, 930, 380, 450, 18), '#7d7468'); fs(ctx, rr(100, 990, 300, 230, 60), '#2b2b2b', 6);
      const g = ctx.createRadialGradient(250, 1160, 10, 250, 1130, 150); g.addColorStop(0, '#ffd23f'); g.addColorStop(1, '#e8502a'); ctx.fillStyle = g; ctx.fill(rr(118, 1008, 264, 194, 48));
      fs(ctx, rr(150, 1270, 200, 26, 10), '#3b3f4a', 4);
      woodFloor(ctx, 1380, '#c99866');
      const lz = ctx.createRadialGradient(250, 1150, 40, 250, 1300, 700); lz.addColorStop(0, 'rgba(255,190,90,.30)'); lz.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = lz; ctx.fillRect(0, 600, 1080, 1320);
    };
  },
});
Object.assign(PROPS, {
  // bolo de casamento de três andares: origem na base, no centro; marca n = 1..3 acende um andar (contagem «três andares!»)
  boloNoiva(ctx, {marca = 0} = {}) {
    fs(ctx, el(0, 0, 170, 24), '#f4efe6');
    [[280, 110, 0], [200, 96, -110], [124, 84, -206]].forEach(([w, h, y], k) => {
      fs(ctx, rr(-w / 2, y - h, w, h, 14), marca > k ? '#ffe45c' : '#ffffff');
      const ic = new Path2D(); ic.moveTo(-w / 2, y - h + 10); ic.lineTo(w / 2, y - h + 10); ic.lineTo(w / 2, y - h + 34); for (let x = w / 2; x > -w / 2 + 1; x -= w / 6) ic.quadraticCurveTo(x - w / 24, y - h + 62, x - w / 12, y - h + 38), ic.quadraticCurveTo(x - w / 8, y - h + 24, x - w / 6, y - h + 34); ic.closePath(); fs(ctx, ic, '#f7a8b8', 4);
    });
    fs(ctx, el(0, -300, 16, 16), '#e84a5f', 4); fs(ctx, el(-20, -292, 10, 10), '#f7a8b8', 3); fs(ctx, el(20, -292, 10, 10), '#f7a8b8', 3);
  },
  // mesa com toalha branca: origem no chão, no centro; o tampo fica em y = -h
  mesaFesta(ctx, {w = 440, h = 210} = {}) {
    fs(ctx, rr(-w / 2 + 30, -h + 20, 18, h - 20, 4), '#8a5634'); fs(ctx, rr(w / 2 - 48, -h + 20, 18, h - 20, 4), '#8a5634');
    const t = new Path2D(); t.moveTo(-w / 2, -h); t.lineTo(w / 2, -h); t.lineTo(w / 2, -h + 120); for (let x = w / 2; x > -w / 2 + 1; x -= w / 5) t.quadraticCurveTo(x - w / 10, -h + 150, x - w / 5, -h + 120); t.closePath(); fs(ctx, t, '#ffffff');
    fs(ctx, rr(-w / 2 - 12, -h - 14, w + 24, 26, 8), '#fbeef0');
  },
  // pratinho com uma fatia de bolo: origem no centro do prato
  fatia(ctx) {
    fs(ctx, el(0, 0, 46, 13), '#ffffff', 4);
    fs(ctx, rr(-26, -40, 50, 36, 3), '#fff6e0', 4); fs(ctx, rr(-26, -48, 50, 12, 4), '#f7a8b8', 3);
    ctx.strokeStyle = '#e84a5f'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-26, -22); ctx.lineTo(24, -22); ctx.stroke();
  },
  // massa de pão na bancada: k 0..1 amassa; origem na base
  massa(ctx, {k = 0} = {}) { fs(ctx, el(0, -26 + 8 * k, 92 + 16 * k, 40 - 10 * k), '#f3e3c3'); ctx.fillStyle = 'rgba(255,255,255,.85)'; for (const [x, y] of [[-130, 4], [120, 2], [150, -6], [-100, -2]]) ctx.fill(el(x, y, 9, 4)); },
  // livro aberto do padre: origem no centro
  livro(ctx) { fs(ctx, rr(-46, -30, 92, 60, 6), '#7a2f3a'); fs(ctx, rr(-40, -26, 38, 50, 3), '#fffdf4', 3); fs(ctx, rr(2, -26, 38, 50, 3), '#fffdf4', 3); },
  // fachada da padaria na rua: vitrine que acende (on) e o toldo; origem no chão, no centro
  vitrine(ctx, {on = 0} = {}) {
    if (on) { const g = ctx.createRadialGradient(0, -120, 20, 0, -60, 520); g.addColorStop(0, 'rgba(255,216,119,.5)'); g.addColorStop(1, 'rgba(255,216,119,0)'); ctx.fillStyle = g; ctx.fillRect(-520, -640, 1040, 1100); }
    fs(ctx, rr(-150, -250, 300, 250, 8), on ? '#ffd877' : '#2a3050', 6);
    if (on) for (const x of [-80, 0, 80]) fs(ctx, el(x, -40, 44, 18, -0.1), '#e0a35c', 4);
    ctx.save(); ctx.translate(0, -250); PROPS.toldo(ctx, {text: 'PADARIA', w: 300}); ctx.restore();
  },
});
Object.assign(PROPS, {
  // ep6: liquidificador com laço (o presente do padrinho) e caixa de presente; origem na base, no centro
  liquidificador(ctx) {
    fs(ctx, rr(58, -205, 34, 96, 14), null, 7);
    const j = new Path2D(); j.moveTo(-44, -70); j.lineTo(-60, -232); j.lineTo(60, -232); j.lineTo(44, -70); j.closePath(); fs(ctx, j, '#d8f1fb');
    ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillRect(-40, -215, 14, 120);
    fs(ctx, rr(-54, -72, 108, 72, 12), '#e84a5f'); fs(ctx, el(0, -36, 14, 14), '#ffffff', 4); fs(ctx, rr(-66, -252, 132, 26, 8), '#3b3f4a');
    fs(ctx, el(-34, -278, 34, 20, -0.4), '#ffd23f', 4); fs(ctx, el(34, -278, 34, 20, 0.4), '#ffd23f', 4); fs(ctx, el(0, -272, 14, 14), '#f5c518', 4);
  },
  presente(ctx, {c = '#3f7fd6', w = 130, h = 110} = {}) {
    fs(ctx, rr(-w / 2, -h, w, h, 8), c); fs(ctx, rr(-10, -h, 20, h, 0), '#ffffff', 3); fs(ctx, rr(-w / 2, -h * 0.62, w, 18, 0), '#ffffff', 3);
    fs(ctx, el(-18, -h - 12, 20, 12, -0.4), '#ffffff', 3); fs(ctx, el(18, -h - 12, 20, 12, 0.4), '#ffffff', 3);
  },
});
Object.assign(SETS, {
  // ep6: quarto com sol alto na janela (aqui todo mundo dorme até tarde)
  quartoDia() {
    return ctx => {
      ctx.fillStyle = '#f4e3b5'; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#ead79f'; for (let x = 0; x < 1080; x += 90) ctx.fillRect(x, 0, 45, 1420);
      fs(ctx, rr(560, 420, 400, 480, 12), '#f4efe6', 8); fs(ctx, rr(585, 445, 350, 430, 4), '#9fd3f0', 4);
      ctx.fillStyle = 'rgba(255,224,138,.4)'; ctx.fill(el(760, 570, 112, 112)); ctx.fillStyle = '#ffd23f'; ctx.fill(el(760, 570, 72, 72));
      ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(760, 445); ctx.lineTo(760, 875); ctx.moveTo(585, 660); ctx.lineTo(935, 660); ctx.stroke();
      for (const x of [520, 930]) fs(ctx, rr(x, 390, 70, 560, 20), '#3f7fd6', 4);
      woodFloor(ctx, 1420, '#c99866');
      const sol = new Path2D(); sol.moveTo(585, 1420); sol.lineTo(935, 1420); sol.lineTo(700, 1920); sol.lineTo(150, 1920); sol.closePath(); ctx.fillStyle = 'rgba(255,236,160,.38)'; ctx.fill(sol);
    };
  },
});
Object.assign(PROPS, {
  // ep6: cama vista de lado. Origem no chão, na cabeceira (esquerda); o colchão vai de x=40 a x=760. O cobertor é desenhado depois de quem dorme
  cama(ctx) {
    fs(ctx, rr(0, -330, 60, 330, 12), '#8a5634'); fs(ctx, rr(740, -220, 50, 220, 10), '#8a5634');
    fs(ctx, rr(40, -150, 720, 110, 14), '#f4efe6'); fs(ctx, rr(30, -60, 740, 34, 8), '#6b4a34'); fs(ctx, rr(70, -212, 210, 72, 30), '#ffffff');
  },
  cobertor(ctx, {c = '#e84a5f'} = {}) {
    const p = new Path2D(); p.moveTo(255, -230); p.quadraticCurveTo(500, -270, 760, -215); p.lineTo(768, -60); p.lineTo(255, -60); p.closePath(); fs(ctx, p, c);
    ctx.strokeStyle = dark(c, 0.2); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(255, -160); ctx.quadraticCurveTo(500, -200, 765, -150); ctx.stroke();
  },
});
// ===== ep7 «o placar de visitas» (NM7): a sala da mãe na véspera de Natal. O letreiro é PROP: o número muda no tempo.
Object.assign(SETS, {
  // lado 'porta': a parede da porta aberta para a noite (à esquerda); lado 'mesa': o outro lado da mesma sala, com a janela
  salaNatal({lado = 'porta', parede = '#f6e3bd', listra = '#efd6a4'} = {}) { // parede/listra: cada casa da rua com a sua cor
    return ctx => {
      ctx.fillStyle = parede; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = listra; for (let x = 0; x < 1080; x += 120) ctx.fillRect(x, 0, 60, 1360);
      ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = 16; ctx.lineCap = 'round'; ctx.beginPath(); for (let x = 0; x < 1080; x += 180) { ctx.moveTo(x, 372); ctx.quadraticCurveTo(x + 90, 432, x + 180, 372); } ctx.stroke(); // festão
      for (let i = 0; i < 12; i++) fs(ctx, el(45 + i * 90, i % 2 ? 374 : 404, 13, 13), ['#e23b3b', '#ffd23f', '#3f7fd6'][i % 3], 3);
      fs(ctx, rr(0, 1318, 1080, 44, 0), '#f4efe6', 4);
      if (lado === 'porta') {
        fs(ctx, rr(36, 470, 316, 892, 10), '#8a5634', 8); ctx.fillStyle = '#1d2547'; ctx.fillRect(62, 496, 264, 866); // batente e a noite lá fora
        ctx.fillStyle = '#ffffff'; for (const [x, y] of [[100, 560], [250, 610], [180, 700], [290, 800], [120, 860]]) ctx.fill(el(x, y, 4, 4));
        ctx.fillStyle = '#2f3a63'; ctx.fillRect(62, 1180, 264, 182); ctx.fillStyle = '#46527f'; ctx.fillRect(62, 1180, 264, 10); // a rua
      } else {
        fs(ctx, rr(90, 450, 400, 470, 12), '#f4efe6', 8); fs(ctx, rr(116, 476, 348, 418, 4), '#1d2547', 4); // janela para a noite
        ctx.fillStyle = '#ffffff'; for (const [x, y] of [[160, 540], [300, 520], [420, 600], [220, 640]]) ctx.fill(el(x, y, 4, 4));
        ctx.fillStyle = '#2b3358'; ctx.fillRect(120, 760, 110, 134); ctx.fillRect(250, 700, 90, 194); ctx.fillRect(360, 780, 100, 114);
        ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(290, 476); ctx.lineTo(290, 894); ctx.moveTo(116, 685); ctx.lineTo(464, 685); ctx.stroke();
        for (const x of [60, 462]) fs(ctx, rr(x, 420, 62, 540, 18), '#c0392b', 4);
      }
      woodFloor(ctx, 1360);
      fs(ctx, el(560, 1660, 430, 104), '#c0392b', 5); ctx.strokeStyle = '#f2a4b0'; ctx.lineWidth = 8; ctx.stroke(el(560, 1660, 356, 74));
      if (lado === 'porta') fs(ctx, rr(84, 1372, 220, 50, 8), '#7d5a3a', 5); // o capacho que zera o placar
    };
  },
  // a rua vista da janela, à noite: o prédio do Júnior aceso, a duas quadras (a seta e os dizeres vão por título, na tela)
  vistaRua() {
    return ctx => {
      const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#141a38'); g.addColorStop(1, '#2a3566'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 26; i++) ctx.fill(el((i * 197) % 1080, 380 + (i * 131) % 500, 3 + i % 3, 3 + i % 3));
      ctx.fillStyle = '#fff6c9'; ctx.fill(el(880, 520, 54, 54));
      const rua = new Path2D(); rua.moveTo(380, 1920); rua.lineTo(1080, 1920); rua.lineTo(1080, 1640); rua.lineTo(640, 1180); rua.lineTo(560, 1180); rua.closePath(); ctx.fillStyle = '#3a4372'; ctx.fill(rua);
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 8; ctx.setLineDash([46, 40]); ctx.beginPath(); ctx.moveTo(760, 1920); ctx.lineTo(600, 1190); ctx.stroke(); ctx.setLineDash([]);
      for (const [x, y, w, h, c] of [[0, 1330, 400, 590, '#232b52'], [40, 1210, 300, 140, '#1c2345'], [700, 1260, 380, 420, '#232b52'], [430, 1040, 130, 150, '#1c2345']]) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
      fs(ctx, rr(470, 700, 230, 490, 8), '#2f3a6b', 6); // o prédio dele
      for (let r = 0; r < 5; r++) for (let c = 0; c < 2; c++) { const lit = r === 1 && c === 1; if (lit) { ctx.save(); ctx.globalAlpha = 0.4; ctx.fillStyle = '#ffd23f'; ctx.fill(el(643, 868, 110, 90)); ctx.restore(); } fs(ctx, rr(500 + c * 100, 740 + r * 88, 70, 56, 6), lit ? '#ffd23f' : '#1a2145', 4); }
    };
  },
});
Object.assign(PROPS, {
  // letreiro de fábrica («estamos há N dias sem…»): origem no centro do topo; 400 de altura + as linhas pequenas embaixo
  placar(ctx, {dias = 365, nome = 'JÚNIOR', de = 'DO', minis = [['PAULA', 3], ['GILMAR', 0]], w = 600, cor = '#ff4d3d', teia = -1} = {}) {
    fs(ctx, rr(-w / 2, 0, w, 400, 18), '#22252d', 8);
    ctx.save(); ctx.beginPath(); ctx.roundRect(-w / 2 + 12, 12, w - 24, 34, 8); ctx.clip(); ctx.fillStyle = '#ffd23f'; ctx.fillRect(-w / 2, 0, w, 60); ctx.fillStyle = '#141414';
    for (let x = -w / 2 - 40; x < w / 2; x += 56) { const p = new Path2D(); p.moveTo(x, 46); p.lineTo(x + 28, 46); p.lineTo(x + 56, 12); p.lineTo(x + 28, 12); p.closePath(); ctx.fill(p); } ctx.restore();
    txt(ctx, 'ESTAMOS HÁ', 0, 88, 46, '#ffffff');
    fs(ctx, rr(-170, 116, 340, 136, 12), '#0b0b0f', 5);
    ctx.save(); ctx.shadowColor = cor; ctx.shadowBlur = 24; txt(ctx, String(Math.round(dias)), 0, 190, dias >= 1000 ? 108 : 124, cor); ctx.restore();
    if (teia === 'n') { ctx.save(); ctx.translate(-170, 116); ctx.scale(1.5, 1.5); PROPS.teia(ctx); ctx.restore(); } // teia no número grande: ninguém zera há anos
    txt(ctx, `DIAS SEM VISITA ${de}`, 0, 292, 42, '#ffffff'); txt(ctx, nome, 0, 350, 66, '#ffd23f');
    const mw = (w - 16 * (minis.length - 1)) / Math.max(1, minis.length);
    minis.forEach(([nm, d], i) => { const x = -w / 2 + i * (mw + 16);
      fs(ctx, rr(x, 414, mw, 86, 12), '#22252d', 6); txt(ctx, nm, x + 18, 460, 40, '#ffffff', 'left'); fs(ctx, rr(x + mw - 118, 424, 104, 66, 8), '#0b0b0f', 4);
      ctx.save(); ctx.shadowColor = '#ff4d3d'; ctx.shadowBlur = 14; txt(ctx, String(d), x + mw - 66, 460, 52, '#ff4d3d'); ctx.restore();
      if (teia === i) { ctx.save(); ctx.translate(x + mw - 118, 424); PROPS.teia(ctx); ctx.restore(); } });
  },
  // o placar de bolsa da vó, com cabo: origem na ponta do cabo (a mão)
  placarPortatil(ctx, {dias = 512, texto = 'DIAS SEM VISITA', nome = 'DA MARLENE'} = {}) {
    fs(ctx, rr(-9, -74, 18, 80, 6), '#8a5634'); fs(ctx, rr(-160, -300, 320, 232, 16), '#22252d', 7); fs(ctx, rr(-116, -284, 232, 108, 10), '#0b0b0f', 4);
    ctx.save(); ctx.shadowColor = '#ff4d3d'; ctx.shadowBlur = 20; txt(ctx, String(Math.round(dias)), 0, -226, 100, '#ff4d3d'); ctx.restore();
    txt(ctx, texto, 0, -146, 31, '#ffffff'); txt(ctx, nome, 0, -102, 40, '#ffd23f');
  },
  // sirene de giroflex: origem na base; on acende e gira o facho (t em segundos)
  sirene(ctx, {on = 0, t = 0} = {}) {
    if (on) { const a = t * 5; ctx.save(); ctx.globalAlpha = 0.22; ctx.fillStyle = '#ff3b30'; for (const d of [0, Math.PI]) { const p = new Path2D(); p.moveTo(0, -46); p.arc(0, -46, 560, a + d - 0.28, a + d + 0.28); p.closePath(); ctx.fill(p); } ctx.restore(); }
    fs(ctx, rr(-46, -22, 92, 22, 6), '#3b3f4a'); const d = new Path2D(); d.moveTo(-36, -22); d.lineTo(-36, -52); d.quadraticCurveTo(0, -100, 36, -52); d.lineTo(36, -22); d.closePath(); fs(ctx, d, on ? '#ff3b30' : '#b3261e');
    ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.fill(el(-14, -56, 7, 12, 0.4));
  },
  // escada de abrir: origem no chão, no centro; degraus em -h/5, -2h/5…
  escada(ctx, {h = 520} = {}) {
    const leg = (x0, x1) => { const p = new Path2D(); p.moveTo(x0 - 12, 0); p.lineTo(x1 - 12, -h); p.lineTo(x1 + 12, -h); p.lineTo(x0 + 12, 0); p.closePath(); fs(ctx, p, '#c9ced6'); };
    leg(120, 14); leg(-120, -14);
    for (let k = 1; k <= 4; k++) { const half = 120 - 106 * k / 5; fs(ctx, rr(-half - 12, -h * k / 5 - 9, 2 * half + 24, 18, 5), '#9aa3b2', 4); }
    fs(ctx, rr(-44, -h - 16, 88, 22, 6), '#e8925a');
  },
  // sofá: origem no chão, no centro. O sofaFrente (assento) é desenhado DEPOIS de quem senta, para esconder as pernas
  sofa(ctx, {w = 560, c = '#3f7fd6'} = {}) { fs(ctx, rr(-w / 2, -350, w, 300, 44), c); for (const x of [-w / 2 + 40, w / 2 - 66]) fs(ctx, rr(x, -44, 26, 44, 6), '#5e3b22'); },
  sofaFrente(ctx, {w = 560, c = '#3f7fd6'} = {}) { fs(ctx, rr(-w / 2 + 24, -176, w - 48, 136, 26), light(c, 0.14)); for (const x of [-w / 2 - 30, w / 2 - 44]) fs(ctx, rr(x, -250, 74, 212, 28), dark(c, 0.12)); },
  arvoreNatal(ctx) { // origem no chão, no centro
    fs(ctx, rr(-22, -70, 44, 70, 6), '#8a5634');
    for (const [y, w2] of [[-70, 190], [-210, 150], [-340, 110]]) { const p = new Path2D(); p.moveTo(-w2, y); p.lineTo(0, y - 190); p.lineTo(w2, y); p.closePath(); fs(ctx, p, '#2e8b57'); }
    [[-90, -100], [40, -120], [110, -90], [-50, -240], [60, -250], [0, -370], [-30, -160], [80, -180]].forEach(([x, y], i) => fs(ctx, el(x, y, 15, 15), ['#e23b3b', '#ffd23f', '#3f7fd6', '#ffffff'][i % 4], 3));
    fs(ctx, el(0, -536, 24, 24), '#ffd23f', 4);
  },
  panetone(ctx) { // a caixa com alça: origem na alça (a mão)
    ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(0, 28, 30, Math.PI, 0); ctx.stroke();
    fs(ctx, rr(-62, 28, 124, 132, 10), '#e23b3b'); fs(ctx, rr(-62, 28, 124, 30, 8), '#ffd23f', 4); fs(ctx, el(0, 104, 38, 32), '#f3d9a0', 4);
    ctx.fillStyle = '#7a4a2e'; for (const [x, y] of [[-12, 96], [12, 108], [2, 86]]) ctx.fill(el(x, y, 5, 4));
  },
  sacola(ctx, {text = 'PAULA'} = {}) { // sacola de roupa lavada com etiqueta: origem na base
    const p = new Path2D(); p.moveTo(-92, 0); p.lineTo(-112, -150); p.quadraticCurveTo(0, -200, 112, -150); p.lineTo(92, 0); p.closePath();
    fs(ctx, rr(-70, -206, 140, 40, 8), '#ffffff', 4); fs(ctx, rr(-60, -232, 120, 30, 8), '#f7a8b8', 4); fs(ctx, p, '#9fd3f0');
    fs(ctx, rr(-84, -112, 168, 66, 8), '#ffffff', 4); txt(ctx, text, 0, -76, 46, INK);
  },
  potes(ctx, {n = 3} = {}) { // potes de marmita empilhados: origem na base
    for (let k = 0; k < n; k++) { const y = -k * 60; fs(ctx, rr(-70, y - 52, 140, 52, 8), '#e6f4fa'); ctx.fillStyle = ['#e8925a', '#8fcf6b', '#f3d36b'][k % 3]; ctx.fill(rr(-62, y - 40, 124, 28, 4)); fs(ctx, rr(-76, y - 62, 152, 16, 6), ['#3f7fd6', '#e23b3b', '#2e8b57'][k % 3], 4); }
  },
  mesaCeia(ctx, {w = 560, h = 230} = {}) { // origem no chão, no centro; tampo em y = -h
    PROPS.mesaFesta(ctx, {w, h});
    fs(ctx, el(0, -h - 20, 124, 22), '#ffffff', 4); fs(ctx, el(-86, -h - 72, 32, 17, -0.6), '#c9793a', 4); fs(ctx, el(86, -h - 72, 32, 17, 0.6), '#c9793a', 4); fs(ctx, el(0, -h - 66, 84, 56), '#c9793a');
    fs(ctx, rr(-w / 2 + 26, -h - 52, 124, 42, 12), '#f4efe6'); fs(ctx, el(-w / 2 + 88, -h - 56, 54, 16), '#fffdf4', 3);
    fs(ctx, rr(w / 2 - 150, -h - 52, 124, 42, 12), '#f4efe6'); fs(ctx, el(w / 2 - 88, -h - 56, 54, 16), '#e0a35c', 3);
  },
  carro(ctx, {pisca = 0} = {}) { // de frente, ao longe, visto pela porta: origem no chão, no centro
    fs(ctx, rr(-80, -180, 160, 80, 22), '#e23b3b'); fs(ctx, rr(-64, -168, 128, 50, 12), '#9fd3f0', 4); fs(ctx, rr(-110, -120, 220, 100, 22), '#e23b3b');
    for (const x of [-78, 78]) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff6c9'; ctx.fill(el(x, -62, 62, 42)); ctx.restore(); fs(ctx, el(x, -76, 20, 16), '#fff6c9', 4); fs(ctx, el(x * 1.28, -104, 9, 9), pisca ? '#ffb020' : '#7a5a12', 3); }
    ctx.fillStyle = '#141414'; ctx.fill(rr(-96, -26, 42, 30, 8)); ctx.fill(rr(54, -26, 42, 30, 8));
  },
  controle(ctx) { fs(ctx, rr(-16, -64, 32, 64, 8), '#3b3f4a', 4); fs(ctx, el(0, -44, 9, 9), '#ff3b30', 3); }, // o controle da sirene: origem na base (a mão)
  bolsa(ctx, {luz = 0, aberta = 0} = {}) { // a bolsa da vó: origem na base, no centro; luz = o vermelho vazando pelo fecho
    if (luz) { ctx.save(); ctx.globalAlpha = 0.5 * luz; ctx.fillStyle = '#ff3b30'; ctx.fill(el(0, -100, 96, 44)); ctx.restore(); }
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, -92, 44, Math.PI, 0); ctx.stroke();
    fs(ctx, rr(-70, -92, 140, 92, 16), '#7b2cbf'); fs(ctx, rr(-70, -102, 140, 24, 8), aberta ? '#0b0b0f' : '#5a1f8c', 4); fs(ctx, el(0, -90, 9, 9), '#ffd23f', 3);
  },
  confete(ctx, {c = '#ffd23f'} = {}) { fs(ctx, rr(-14, -6, 28, 12, 3), c, 3); },
  caixaSirenes(ctx, {n = 9} = {}) { // a caixa do técnico com as sirenes que as mães mandaram tirar: origem na base, no centro
    for (let k = 0; k < n; k++) { ctx.save(); ctx.translate(-140 + (k % 5) * 70, -104 - Math.floor(k / 5) * 40); ctx.scale(0.55, 0.55); PROPS.sirene(ctx, {}); ctx.restore(); }
    fs(ctx, rr(-180, -110, 360, 110, 10), '#e8925a'); fs(ctx, rr(-180, -110, 360, 26, 8), '#c9793a', 4);
  },
  teia(ctx) { // teia de aranha no canto de cima, à esquerda, de um número que não muda há muito tempo: origem no canto
    ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 3; ctx.beginPath();
    for (let a = 0; a <= 4; a++) { ctx.moveTo(0, 0); ctx.lineTo(64 * Math.cos(a * Math.PI / 8), 64 * Math.sin(a * Math.PI / 8)); }
    for (const r of [22, 42, 62]) { ctx.moveTo(r, 0); for (let a = 1; a <= 4; a++) ctx.quadraticCurveTo(r * 0.84 * Math.cos((a - 0.5) * Math.PI / 8), r * 0.84 * Math.sin((a - 0.5) * Math.PI / 8), r * Math.cos(a * Math.PI / 8), r * Math.sin(a * Math.PI / 8)); }
    ctx.stroke();
  },
});
Object.assign(SETS, {
  // ep7: a casa da mãe vista da rua, de noite: a janela acesa por onde a vizinhança lê o placar (o placar e a sirene são PROPS, por cima)
  fachadaNatal() {
    return ctx => {
      const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#141a38'); g.addColorStop(1, '#232b52'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 14; i++) ctx.fill(el((i * 211) % 1080, 60 + (i * 97) % 260, 3 + i % 3, 3 + i % 3));
      const telhado = new Path2D(); telhado.moveTo(40, 470); telhado.lineTo(540, 330); telhado.lineTo(1040, 470); telhado.closePath(); fs(ctx, telhado, '#7a3b2e', 6);
      fs(ctx, rr(80, 470, 920, 1090, 0), '#3b4474', 6);
      fs(ctx, rr(196, 560, 688, 640, 14), '#f4efe6', 8); fs(ctx, rr(222, 586, 636, 588, 6), '#ffe2a8', 4); // a janela, acesa por dentro
      for (let i = 0; i < 13; i++) fs(ctx, el(212 + i * 55, i % 2 ? 540 : 556, 12, 12), ['#e23b3b', '#ffd23f', '#3ddc84'][i % 3], 3);
      ctx.fillStyle = '#2f3a63'; ctx.fillRect(0, 1560, 1080, 360); ctx.fillStyle = '#46527f'; ctx.fillRect(0, 1560, 1080, 12);
    };
  },
});
Object.assign(PROPS, {
  seta(ctx, {c = '#ffd23f'} = {}) { const p = new Path2D(); p.moveTo(-26, -150); p.lineTo(26, -150); p.lineTo(26, -60); p.lineTo(64, -60); p.lineTo(0, 0); p.lineTo(-64, -60); p.lineTo(-26, -60); p.closePath(); fs(ctx, p, c, 7); }, // seta para baixo: origem na ponta
});
Object.assign(PROPS, {
  // ep7: uma linha pequena do letreiro, solta (a plaquinha de cada pessoa): origem no centro
  miniPlacar(ctx, {nome = 'O GENRO', dias = 0, w = 330, teia = false} = {}) {
    fs(ctx, rr(-w / 2, -46, w, 92, 12), '#22252d', 6); txt(ctx, nome, -w / 2 + 20, 2, 42, '#ffffff', 'left'); fs(ctx, rr(w / 2 - 124, -36, 110, 72, 8), '#0b0b0f', 4);
    ctx.save(); ctx.shadowColor = '#ff4d3d'; ctx.shadowBlur = 14; txt(ctx, String(dias), w / 2 - 69, 2, 56, '#ff4d3d'); ctx.restore();
    if (teia) { ctx.save(); ctx.translate(w / 2 - 124, -36); ctx.scale(0.6, 0.6); PROPS.teia(ctx); ctx.restore(); } // pequena: o número continua legível
  },
});

// ===== ep7, versão longa: o mundo antes do caso (a rua dos placares, os filhos ao telefone, três vizinhas) e o fim (a escada do sobrado)
Object.assign(SETS, {
  // a rua da mãe, de noite, de frente: calçada e asfalto (as casas são PROPS casaPlacar, para acenderem uma a uma)
  ruaNoite() {
    return ctx => {
      const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#141a38'); g.addColorStop(1, '#2a3566'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 24; i++) ctx.fill(el((i * 197) % 1080, 330 + (i * 131) % 430, 3 + i % 3, 3 + i % 3));
      ctx.fillStyle = '#fff6c9'; ctx.fill(el(900, 470, 50, 50));
      ctx.fillStyle = '#1c2345'; ctx.fill(el(380, 1300, 760, 520)); ctx.fill(el(980, 1340, 520, 420)); // o morro ao fundo
      for (let i = 0; i < 26; i++) { const x = 40 + (i * 173) % 1010, y = 870 + (i * 97) % 210 + Math.abs(x - 420) * 0.12;
        ctx.fillStyle = '#2b3358'; ctx.fillRect(x - 26, y - 34, 52, 40); const t = new Path2D(); t.moveTo(x - 32, y - 34); t.lineTo(x, y - 58); t.lineTo(x + 32, y - 34); t.closePath(); ctx.fill(t);
        ctx.save(); ctx.shadowColor = '#ff4d3d'; ctx.shadowBlur = 12; ctx.fillStyle = '#ff4d3d'; ctx.fillRect(x - 12, y - 24, 24, 12); ctx.restore(); }
      ctx.fillStyle = '#46527f'; ctx.fillRect(0, 1500, 1080, 96); ctx.fillStyle = '#5a6699'; ctx.fillRect(0, 1500, 1080, 12);
      ctx.fillStyle = '#2f3a63'; ctx.fillRect(0, 1596, 1080, 324);
      ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 10; ctx.setLineDash([70, 60]); ctx.beginPath(); ctx.moveTo(0, 1790); ctx.lineTo(1080, 1790); ctx.stroke(); ctx.setLineDash([]);
    };
  },
  // tela dividida em três faixas (três filhos ao telefone): cada faixa com a sua parede e o seu chão
  tresFaixas({cores = ['#f7c59f', '#bfe3f5', '#d9c2f0']} = {}) {
    return ctx => {
      cores.forEach((c, i) => { const y = i * 640; ctx.fillStyle = c; ctx.fillRect(0, y, 1080, 640); ctx.fillStyle = dark(c, 0.16); ctx.fillRect(0, y + 548, 1080, 92); });
      ctx.fillStyle = INK; ctx.fillRect(0, 632, 1080, 16); ctx.fillRect(0, 1272, 1080, 16);
    };
  },
  // a escada de fora do sobrado, de noite: sobe da esquerda para a porta da vó, no andar de cima
  escadaSobrado() {
    return ctx => {
      const g = ctx.createLinearGradient(0, 0, 0, 1920); g.addColorStop(0, '#141a38'); g.addColorStop(1, '#232b52'); ctx.fillStyle = g; ctx.fillRect(0, 0, 1080, 1920);
      ctx.fillStyle = '#ffffff'; for (let i = 0; i < 12; i++) ctx.fill(el((i * 211) % 1080, 300 + (i * 97) % 150, 3 + i % 3, 3 + i % 3));
      fs(ctx, rr(330, 470, 760, 1330, 0), '#3b4474', 6);                                   // a parede do sobrado
      ctx.fillStyle = '#2f3a63'; ctx.fillRect(0, 1760, 1080, 160); ctx.fillStyle = '#46527f'; ctx.fillRect(0, 1760, 1080, 12);
      fs(ctx, rr(520, 1300, 250, 460, 8), '#8a5634', 6); fs(ctx, rr(820, 1330, 170, 200, 8), '#ffe2a8', 6); // a porta e a janela da mãe, embaixo
      const d = new Path2D(); d.moveTo(60, 1760); for (let k = 0; k < 9; k++) { d.lineTo(60 + k * 70, 1760 - (k + 1) * 76); d.lineTo(130 + k * 70, 1760 - (k + 1) * 76); } d.lineTo(900, 1076); d.lineTo(900, 1130); d.lineTo(690, 1130); d.lineTo(240, 1760); d.closePath();
      fs(ctx, d, '#9aa3b2', 6);                                                             // os degraus e o patamar
      ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffd23f'; ctx.fill(el(805, 850, 210, 290)); ctx.restore();
      fs(ctx, rr(690, 606, 230, 472, 8), '#8a5634', 8); fs(ctx, rr(712, 628, 186, 450, 4), '#ffe2a8', 4); // a porta da vó, acesa
      fs(ctx, rr(690, 1064, 230, 24, 6), '#7d5a3a', 4);                                     // o capacho dela
      for (let i = 0; i < 9; i++) fs(ctx, el(370 + i * 80, i % 2 ? 500 : 516, 12, 12), ['#e23b3b', '#ffd23f', '#3ddc84'][i % 3], 3);
    };
  },
});
Object.assign(PROPS, {
  // casa da rua com o placar aceso na janela: origem no chão, no centro. gente = alguém espiando na janela (silhueta)
  casaPlacar(ctx, {n = 58, cor = '#3b4474', aceso = 1, w = 300, h = 420, gente = 0} = {}) {
    const t = new Path2D(); t.moveTo(-w / 2 - 24, -h); t.lineTo(0, -h - 120); t.lineTo(w / 2 + 24, -h); t.closePath(); fs(ctx, t, '#7a3b2e', 6);
    fs(ctx, rr(-w / 2, -h, w, h, 0), cor, 6);
    if (aceso) { ctx.save(); ctx.globalAlpha = 0.3; ctx.fillStyle = '#ffd23f'; ctx.fill(el(0, -h + 156, w * 0.62, 150)); ctx.restore(); }
    fs(ctx, rr(-w / 2 + 30, -h + 56, w - 60, 200, 10), '#f4efe6', 6); fs(ctx, rr(-w / 2 + 46, -h + 72, w - 92, 168, 4), aceso ? '#ffe2a8' : '#1a2145', 4);
    if (aceso) { fs(ctx, rr(-w / 2 + 60, -h + 88, w - 120, 108, 8), '#22252d', 4); ctx.save(); ctx.shadowColor = '#ff4d3d'; ctx.shadowBlur = 16; txt(ctx, String(n), 0, -h + 144, String(n).length > 3 ? 70 : 84, '#ff4d3d'); ctx.restore(); }
    fs(ctx, rr(-44, -128, 88, 128, 6), gente ? '#ffe2a8' : '#8a5634', 5);
    if (gente) { ctx.fillStyle = '#141414'; ctx.fill(el(0, -88, 21, 23)); ctx.fill(el(0, -114, 11, 9)); ctx.fill(rr(-27, -68, 54, 68, 14)); }
    for (let i = 0; i < 6; i++) fs(ctx, el(-w / 2 + 20 + i * (w - 40) / 5, -h + (i % 2 ? 14 : 28), 10, 10), ['#e23b3b', '#ffd23f', '#3ddc84'][i % 3], 3);
  },
  // celular na mão: origem no centro. tela: 'toque' (vibrando, t em segundos), 'audio' (a onda de um áudio tocando), 'video' (um rosto dando tchau) ou '' (apagado)
  celular(ctx, {tela = '', t = 0, skin = '#c98b5e', camisa = '#3f7fd6'} = {}) {
    if (tela === 'toque') { ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 6; ctx.lineCap = 'round'; const k = Math.floor(t * 8) % 2; for (const sx of [-1, 1]) for (const r of [22, 40]) { ctx.beginPath(); ctx.arc(sx * 34, -8, r + k * 8, sx < 0 ? Math.PI * 0.78 : -Math.PI * 0.22, sx < 0 ? Math.PI * 1.22 : Math.PI * 0.22); ctx.stroke(); } }
    fs(ctx, rr(-30, -56, 60, 112, 12), '#22252d', 5); fs(ctx, rr(-23, -46, 46, 88, 6), tela ? '#e9f6ff' : '#3b3f4a', 3);
    if (tela === 'audio') { ctx.strokeStyle = '#2e8b57'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); for (let i = 0; i < 5; i++) { const hh = 8 + 16 * Math.abs(Math.sin(t * 9 + i * 1.3)); ctx.moveTo(-16 + i * 8, -2 - hh); ctx.lineTo(-16 + i * 8, -2 + hh); } ctx.stroke(); }
    if (tela === 'video') { fs(ctx, el(0, -8, 15, 16), skin, 3); ctx.fillStyle = INK; ctx.fill(el(-5, -11, 2.4, 2.4)); ctx.fill(el(5, -11, 2.4, 2.4)); ctx.strokeStyle = INK; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(0, -5, 6, 0.2, Math.PI - 0.2); ctx.stroke(); fs(ctx, rr(-17, 12, 34, 30, 8), camisa, 3); }
  },
  // a caixa de ferramentas do técnico, com o lema na tampa: origem na alça (a mão)
  caixaFerramentas(ctx, {text = 'PLACAR DE MÃE', text2 = 'NÃO ERRA'} = {}) {
    ctx.strokeStyle = INK; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(0, 26, 34, Math.PI, 0); ctx.stroke();
    fs(ctx, rr(-104, 26, 208, 116, 12), '#e23b3b'); fs(ctx, rr(-104, 26, 208, 40, 10), '#b3261e', 4); fs(ctx, rr(-16, 56, 32, 22, 5), '#ffd23f', 4);
    txt(ctx, text, 0, text2 ? 96 : 108, 25, '#ffffff'); if (text2) txt(ctx, text2, 0, 124, 25, '#ffd23f');
  },
  // carro de lado, passando na rua: origem no chão, no centro. O carroLadoFrente (a lataria da janela para baixo) é desenhado DEPOIS do motorista
  carroLado(ctx, {c = '#e8925a'} = {}) {
    const p = new Path2D(); p.moveTo(-250, -40); p.lineTo(-250, -150); p.quadraticCurveTo(-240, -180, -190, -184); p.lineTo(-130, -300); p.lineTo(110, -300); p.lineTo(170, -184); p.lineTo(230, -170); p.quadraticCurveTo(262, -160, 262, -120); p.lineTo(262, -40); p.closePath(); fs(ctx, p, c);
    fs(ctx, rr(-112, -282, 100, 100, 8), '#9fd3f0', 4); fs(ctx, rr(8, -282, 96, 100, 8), '#1d2547', 4); // vidro de trás e a janela do motorista, aberta
    ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#fff6c9'; const f = new Path2D(); f.moveTo(262, -130); f.lineTo(560, -40); f.lineTo(560, -190); f.closePath(); ctx.fill(f); ctx.restore();
  },
  carroLadoFrente(ctx, {c = '#e8925a'} = {}) {
    ctx.save(); ctx.globalAlpha = 0.55; ctx.fillStyle = '#141414'; ctx.fill(el(6, 6, 280, 18)); ctx.restore();
    const p = new Path2D(); p.moveTo(-250, -14); p.lineTo(-250, -150); p.quadraticCurveTo(-240, -180, -190, -184); p.lineTo(170, -184); p.lineTo(230, -170); p.quadraticCurveTo(262, -160, 262, -120); p.lineTo(262, -14); p.closePath(); fs(ctx, p, c);
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-6, -184); ctx.lineTo(-6, -20); ctx.moveTo(118, -184); ctx.lineTo(118, -20); ctx.stroke(); fs(ctx, rr(72, -150, 34, 12, 5), '#22252d', 3);
    fs(ctx, el(246, -128, 12, 18), '#fff6c9', 4);
    for (const x of [-150, 160]) { fs(ctx, el(x, -36, 50, 50), '#141414'); fs(ctx, el(x, -36, 21, 21), '#c9ced6', 4); }
  },
  // a parede da casa da janela para baixo, por cima de quem está à janela: origem no canto de cima, à esquerda (o parapeito)
  parapeito(ctx, {w = 920, h = 360, cor = '#3b4474'} = {}) { fs(ctx, rr(0, 0, w, h, 0), cor, 6); fs(ctx, rr(96, -18, w - 192, 36, 8), '#f4efe6', 6); },
  // janela acesa do outro lado da rua, vista de dentro: origem no centro
  janelaVizinha(ctx, {w = 150, h = 170} = {}) { ctx.save(); ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffd23f'; ctx.fill(el(0, 0, w * 0.8, h * 0.8)); ctx.restore(); fs(ctx, rr(-w / 2, -h / 2, w, h, 6), '#ffe2a8', 5); },
  // cartão-postal na parede: origem no centro
  postal(ctx, {text = 'LISBOA'} = {}) {
    ctx.save(); ctx.rotate(-0.06); fs(ctx, rr(-120, -84, 240, 168, 6), '#ffffff', 6); fs(ctx, rr(-106, -70, 212, 104, 3), '#9fd3f0', 3);
    fs(ctx, rr(-70, -22, 120, 50, 10), '#ffd23f', 4); for (const x of [-56, -18]) fs(ctx, rr(x, -12, 26, 22, 3), '#e9f6ff', 3); fs(ctx, rr(20, -12, 18, 22, 3), '#e9f6ff', 3); fs(ctx, el(-40, 30, 10, 10), '#141414', 2); fs(ctx, el(22, 30, 10, 10), '#141414', 2);
    txt(ctx, text, 0, 60, 36, INK); ctx.restore();
  },
  // prateleira com os cartões de Natal do Tavinho, todos iguais, um por ano: origem no centro da tábua
  cartoes(ctx, {anos = [2021, 2022, 2023, 2024, 2025, 2026], n = 6} = {}) {
    const w = 150, gap = 18, tot = anos.length * w + (anos.length - 1) * gap; fs(ctx, rr(-tot / 2 - 30, 0, tot + 60, 24, 6), '#8a5634');
    anos.slice(0, n).forEach((a, i) => { const x = -tot / 2 + i * (w + gap);
      fs(ctx, rr(x, -214, w, 214, 6), '#fffdf4', 5); const tr = new Path2D(); tr.moveTo(x + w / 2, -196); tr.lineTo(x + w / 2 - 34, -128); tr.lineTo(x + w / 2 + 34, -128); tr.closePath(); fs(ctx, tr, '#2e8b57', 3);
      txt(ctx, 'ESSE NATAL', x + w / 2, -96, 21, '#c0392b'); txt(ctx, 'EU VOU!', x + w / 2, -68, 25, '#c0392b'); txt(ctx, String(a), x + w / 2, -28, 34, INK); });
  },
  // o capacho com letreiro: origem no centro
  capacho(ctx, {text = 'PISE AQUI', w = 220} = {}) { fs(ctx, rr(-w / 2, -25, w, 50, 8), '#7d5a3a', 5); txt(ctx, text, 0, 2, 30, '#fff6c9'); },
  // prato coberto com pano de prato (a farofa): origem na base, no centro
  pratoCoberto(ctx) { fs(ctx, el(0, -8, 78, 16), '#ffffff', 5); const p = new Path2D(); p.moveTo(-64, -12); p.quadraticCurveTo(0, -92, 64, -12); p.closePath(); fs(ctx, p, '#fffdf4', 5); ctx.strokeStyle = '#e23b3b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-40, -30); ctx.quadraticCurveTo(0, -66, 40, -30); ctx.stroke(); },
  // «z z z» de quem dorme: origem embaixo, à esquerda; t em segundos (os três sobem em fila)
  zzz(ctx, {t = 0} = {}) { for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; ctx.save(); ctx.globalAlpha = Math.sin(k * Math.PI); txt(ctx, 'z', 30 * i + 40 * k, -60 * i - 50 * k, 44 + 14 * i, '#ffffff'); ctx.restore(); } },
});
Object.assign(SETS, {
  // tela dividida ao meio (dois filhos ao telefone, cada um na sua casa): parede, rodapé e chão de cada lado
  ladoALado({cores = ['#f7c59f', '#bfe3f5'], chao = 1500} = {}) {
    return ctx => {
      cores.forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(i * 540, 0, 540, 1920); ctx.fillStyle = dark(c, 0.2); ctx.fillRect(i * 540, chao, 540, 1920 - chao); ctx.fillStyle = light(c, 0.4); ctx.fillRect(i * 540, chao - 26, 540, 26); });
      ctx.fillStyle = INK; ctx.fillRect(532, 0, 16, 1920);
    };
  },
});

Object.assign(PROPS, {
  // balão de fala que sai de um aparelho (o áudio do Tavinho): origem na ponta do rabicho, que aponta para a esquerda; o balão fica à direita
  balaoAparelho(ctx, {linhas = ['ESSE NATAL', 'EU VOU, MÃE!'], size = 44, lado = 'direita'} = {}) {
    ctx.font = `${size}px R1Caption`; const w = Math.max(...linhas.map(l => ctx.measureText(l).width)) + size * 1.1, lh = size * 1.14, h = lh * linhas.length + size * 0.7;
    // «esquerda»: o corpo do balão fica à esquerda da ponta (a voz de quem está fora do quadro, à direita)
    const cima = lado === 'cima', baixo = lado === 'baixo' || cima, esq = lado === 'esquerda', x0 = baixo ? -w / 2 : esq ? -46 - w : 46, y0 = cima ? -40 - h : baixo ? 40 : -h / 2, r = new Path2D(), xb = esq ? x0 + w - 6 : x0 + 6, yb = cima ? y0 + h - 6 : y0 + 6; // «cima»: o corpo fica acima da ponta
    if (baixo) { r.moveTo(0, 0); r.lineTo(-22, yb); r.lineTo(22, yb); } else { r.moveTo(0, 0); r.lineTo(xb, -22); r.lineTo(xb, 22); } r.closePath();
    fs(ctx, rr(x0, y0, w, h, 26), '#ffffff', 6); fs(ctx, r, '#ffffff', 6); ctx.fillStyle = '#ffffff'; if (baixo) ctx.fillRect(-18, cima ? yb - 6 : y0 + 2, 36, 10); else ctx.fillRect(esq ? xb - 6 : x0 + 2, -18, 10, 36);
    linhas.forEach((l, i) => txt(ctx, l, x0 + w / 2, y0 + size * 0.35 + lh * (i + 0.5), size, INK));
  },
});

// ===== ep8 («o número na cabeça»): o número de LED que flutua em cima de cada pessoa, a porta do banheiro do quintal e o celular da vó com as três tias
Object.assign(PROPS, {
  // origem no centro da plaquinha. «grande»: com a etiqueta FALANDO DE VOCÊ (quadro 0 e planos fechados); pequena: só o algarismo
  numeroCabeca(ctx, {n = 0, grande = 0, cor = '#ff4d3d'} = {}) {
    const s = String(n), w = grande ? 380 : 84 + 26 * s.length, h = grande ? 196 : 86;   // grande: a etiqueta tem de ser lida em 1 s no quadro aberto (44 px)
    fs(ctx, rr(-w / 2, -h / 2, w, h, 14), '#16181d', 5); fs(ctx, rr(-w / 2 + 10, -h / 2 + 10, w - 20, grande ? 118 : h - 20, 8), '#0b0b0f', 3);
    ctx.save(); ctx.shadowColor = cor; ctx.shadowBlur = 16; txt(ctx, s, 0, grande ? -h / 2 + 72 : 3, grande ? 112 : 60, cor); ctx.restore();
    if (grande) txt(ctx, 'FALANDO DE VOCÊ', 0, h / 2 - 33, 44, '#ffffff');
  },
  // a parede dos fundos da casa com a porta do banheiro aberta (origem no chão, no centro da porta)
  casaBanheiro(ctx, {w = 330, h = 640} = {}) {
    fs(ctx, rr(-w / 2 - 330, -h - 272, w + 380, h + 272, 10), '#f1e3c8', 6);                  // parede alta e larga para a esquerda: a plaquinha fica no alto, fora da faixa da legenda nos planos fechados
    fs(ctx, rr(-w / 2 + 44, -h + 120, w - 88, h - 120, 8), '#3a2a20', 6);
    fs(ctx, rr(-w / 2 + 44, -h + 120, 64, h - 120, 6), '#9a6b43', 5); fs(ctx, el(-w / 2 + 92, -h / 2 + 60, 9, 9), '#f2c230', 3);
    fs(ctx, rr(-w / 2 - 309, -h - 235, 204, 76, 12), '#ffffff', 5); txt(ctx, 'BANHEIRO', -w / 2 - 207, -h - 196, 38, INK); // no alto, à esquerda da porta: o número em cima da cabeça cobre o alto da porta
  },
  // o encosto de uma cadeira vazia atrás da mesa (origem no centro do encosto)
  encosto(ctx, {c = '#9a6b43'} = {}) { fs(ctx, rr(-46, -70, 92, 150, 14), c, 5); ctx.strokeStyle = INK; ctx.lineWidth = 4; for (const x of [-18, 18]) { ctx.beginPath(); ctx.moveTo(x, -52); ctx.lineTo(x, 60); ctx.stroke(); } },
  // um saco de gelo e uma travessa de farofa (origem na base)
  guardanapo(ctx) { fs(ctx, rr(-28, -28, 56, 56, 6), '#ffffff', 4); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-28, 28); ctx.lineTo(28, -28); ctx.stroke(); }, // dobrado, na mão (origem no centro)
  sacoGelo(ctx) { fs(ctx, rr(-34, -92, 68, 92, 12), '#cfeaff', 4); txt(ctx, 'GELO', 0, -44, 22, '#2b6cb0'); },
  travessa(ctx) { fs(ctx, el(0, -14, 62, 20), '#e8c36a', 4); fs(ctx, rr(-64, -14, 128, 30, 12), '#f4efe6', 4); },
  // o celular da vó em chamada de vídeo: três tias de bobe, espremidas na tela (origem no centro do aparelho)
  celularTias(ctx, {t = 0} = {}) {
    fs(ctx, rr(-150, -100, 300, 200, 22), '#22252d', 6); fs(ctx, rr(-136, -86, 272, 172, 10), '#e9f6ff', 4);
    [[-84, '#c98b5e', '#ff7a90'], [0, '#8a5a3c', '#9fd3f0'], [84, '#e5b48f', '#ffd23f']].forEach(([x, pele, bobe], i) => {
      const y = 8 + 4 * Math.sin(t * 5 + i * 2);
      for (const bx of [-24, 0, 24]) fs(ctx, rr(x + bx - 10, y - 62, 20, 26, 9), bobe, 3);                 // os bobes
      fs(ctx, el(x, y, 36, 40), pele, 4); ctx.fillStyle = INK; ctx.fill(el(x - 12, y - 6, 4.5, 4.5)); ctx.fill(el(x + 12, y - 6, 4.5, 4.5));
      ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(x, y + 8, 12, 0.15, Math.PI - 0.15); ctx.stroke();
    });
    fs(ctx, el(120, -70, 8, 8), '#e23b3b', 3);                                                              // a luzinha de «ao vivo»
  },
});
