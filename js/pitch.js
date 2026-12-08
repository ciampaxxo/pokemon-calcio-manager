// Il campo della partita in diretta: i 22 Pokémon con gli sprite "Followers" di Pokémon Essentials
// (fogli 4x4: giù, sinistra, destra, su) che si spostano secondo la zona del pallone.
// Il motore non ha coordinate: le posizioni vengono dal modulo, spostate in avanti o indietro
// a seconda di chi ha palla e di dove si gioca. È una rappresentazione, non una simulazione.
import { SPECIES } from './data.js';

const IMG = {};
// fa = [atlante, x, y, lato del foglio nell'atlante, lato originale]
function sheet(sp) {
  const fa = SPECIES[sp].fa; if (!fa) return null;
  if (!IMG[fa[0]]) { const i = new Image(); i.src = `data/followers/atlas${fa[0]}.png`; IMG[fa[0]] = i; }
  const i = IMG[fa[0]];
  return i.complete && i.naturalWidth ? { i, fa } : null;
}
const ATT = [0, 7, 15, 22], DEF = [-2, 3, 9, 15];
const BALL = [.3, .5, .72, .9];

// stato dell'animazione legato alla partita
export function pitchState(m) {
  if (!m._pitch) m._pitch = { pl: {}, ball: { x: 50, y: 50 }, lane: 50, t: performance.now(), goalT: 0, lastG: m.g[0] + m.g[1] };
  return m._pitch;
}
// coordinate sul campo orizzontale (0-100): la squadra di casa attacca verso destra
const toPitch = (k, x, y) => k === 0 ? { x: y, y: x } : { x: 100 - y, y: 100 - x };

// nuovi bersagli a ogni minuto di gioco
export function pitchTargets(m) {
  const S = pitchState(m);
  S.lane = Math.max(12, Math.min(88, S.lane + (Math.random() - .5) * 34));
  const k = m.ball, f = BALL[m.zone] ?? .5;
  const bx = k === 0 ? f * 100 : (1 - f) * 100;
  const seen = new Set();
  for (const s of m.s) {
    const has = s.k === k;
    const shift = has ? ATT[m.zone] : -DEF[m.zone];
    for (const x of s.on) {
      seen.add(x.id);
      const gk = x.role === 'POR';
      let yy = gk ? 4 : Math.max(3, Math.min(96, x.y * .9 + 4 + shift));
      let xx = x.x + ((s.k === 0 ? S.lane : 100 - S.lane) - x.x) * (gk ? .1 : .28);
      const P = toPitch(s.k, xx, yy);
      const o = S.pl[x.id] ||= { x: P.x, y: P.y, dir: s.k === 0 ? 2 : 1, ph: Math.random() * 4 };
      o.tx = P.x + (gk ? 0 : (Math.random() - .5) * 6); o.ty = P.y + (gk ? 0 : (Math.random() - .5) * 6);
      o.sp = x.p.sp; o.k = s.k; o.n = x.p.sh; o.on = true;
    }
  }
  for (const [id, o] of Object.entries(S.pl)) if (!seen.has(+id)) delete S.pl[id];
  // il pallone va al giocatore della squadra in possesso più vicino alla zona di gioco
  let best = null, bd = 1e9;
  for (const o of Object.values(S.pl)) if (o.k === k) { const d = (o.tx - bx) ** 2 + (o.ty - S.lane) ** 2; if (d < bd) { bd = d; best = o; } }
  S.carrier = best;
  const g = m.g[0] + m.g[1];
  if (g !== S.lastG) { S.lastG = g; S.goalT = performance.now(); S.goalSide = m.goals.length ? m.goals[m.goals.length - 1].side : 0; }
}

// colori delle divise sul campo: se si somigliano, l'ospite usa il secondo colore (o il bianco)
const rgb = h => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
const near = (a, b) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]) < 120; };
function kitColors(t) {
  const h = t[0].c1;
  const a = !near(h, t[1].c1) ? t[1].c1 : !near(h, t[1].c2) ? t[1].c2 : near(h, '#ffffff') ? '#111111' : '#ffffff';
  return [h, a];
}
function drawField(c, W, H) {
  c.fillStyle = '#2f7d3a'; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 10; i++) if (i % 2) { c.fillStyle = '#2a7234'; c.fillRect(i * W / 10, 0, W / 10, H); }
  c.strokeStyle = '#ffffffb0'; c.lineWidth = 2;
  const m = 10;
  c.strokeRect(m, m, W - 2 * m, H - 2 * m);
  c.beginPath(); c.moveTo(W / 2, m); c.lineTo(W / 2, H - m); c.stroke();
  c.beginPath(); c.arc(W / 2, H / 2, H * .14, 0, Math.PI * 2); c.stroke();
  const bw = W * .14, bh = H * .5, sw = W * .05, sh = H * .24;
  c.strokeRect(m, (H - bh) / 2, bw, bh); c.strokeRect(W - m - bw, (H - bh) / 2, bw, bh);
  c.strokeRect(m, (H - sh) / 2, sw, sh); c.strokeRect(W - m - sw, (H - sh) / 2, sw, sh);
  c.fillStyle = '#ffffff40'; c.fillRect(0, H / 2 - H * .07, m, H * .14); c.fillRect(W - m, H / 2 - H * .07, m, H * .14);
}

export function drawPitch(cv, m, teams, speed) {
  const S = pitchState(m), c = cv.getContext('2d');
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  const W = cv.width, H = cv.height;
  c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
  drawField(c, W, H);
  const now = performance.now(), dt = Math.min(.1, (now - S.t) / 1000); S.t = now;
  const v = Math.max(14, 4200 / (speed || 250)); // unità di campo al secondo: più veloce con la diretta veloce
  const X = x => 10 * dpr + (W - 20 * dpr) * x / 100, Y = y => 10 * dpr + (H - 20 * dpr) * y / 100;
  S.cols ||= kitColors(teams);
  const list = Object.values(S.pl).sort((a, b) => a.y - b.y);
  const size = H / 7.5;
  for (const o of list) {
    const dx = (o.tx ?? o.x) - o.x, dy = (o.ty ?? o.y) - o.y, d = Math.hypot(dx, dy);
    const moving = d > .4 && !m.done;
    if (moving) { const st = Math.min(d, v * dt); o.x += dx / d * st; o.y += dy / d * st; o.dir = Math.abs(dx) * 1.4 > Math.abs(dy) ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3); o.ph += dt * 7; }
    else if (S.carrier) { const bx = S.ball.x - o.x; o.dir = Math.abs(bx) > 4 ? (bx > 0 ? 2 : 1) : o.dir; }
    const px = X(o.x), py = Y(o.y);
    const col = S.cols[o.k];
    c.fillStyle = '#0006'; c.beginPath(); c.ellipse(px, py, size * .3, size * .1, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = col; c.lineWidth = 3 * dpr; c.beginPath(); c.ellipse(px, py, size * .32, size * .12, 0, 0, Math.PI * 2); c.stroke();
    const sh = sheet(o.sp);
    if (sh) {
      const [, ax, ay, w, w0] = sh.fa, fs = w / 4, scale = Math.pow(w0 / 256, .55), sz = size * scale;
      const fr = moving ? Math.floor(o.ph) % 4 : 0;
      c.drawImage(sh.i, ax + fr * fs, ay + o.dir * fs, fs, fs, px - sz / 2, py - sz * .82, sz, sz);
    } else { c.fillStyle = col; c.beginPath(); c.arc(px, py - size * .25, size * .2, 0, Math.PI * 2); c.fill(); }
    if (o.n) {
      c.font = `700 ${Math.round(size * .2)}px Saira Condensed, Arial Narrow, sans-serif`; c.textAlign = 'center';
      const ty = py + size * .3;
      c.fillStyle = col; c.fillRect(px - size * .17, ty - size * .17, size * .34, size * .21);
      c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2 * dpr; c.strokeText(o.n, px, ty); c.fillText(o.n, px, ty);
    }
  }
  // pallone: ai piedi di chi ce l'ha, in rete dopo un gol
  let bx = S.ball.x, by = S.ball.y;
  const sinceGoal = now - S.goalT;
  if (S.goalT && sinceGoal < 1600) { bx = S.goalSide === 0 ? 99.5 : .5; by = 50; }
  else if (S.carrier) { bx = S.carrier.x + (S.carrier.dir === 1 ? -1.8 : 1.8); by = S.carrier.y + .8; }
  const bd = Math.hypot(bx - S.ball.x, by - S.ball.y);
  if (bd > .1) { const st = Math.min(bd, v * 2.2 * dt); S.ball.x += (bx - S.ball.x) / bd * st; S.ball.y += (by - S.ball.y) / bd * st; }
  const br = size * .09;
  c.fillStyle = '#0007'; c.beginPath(); c.ellipse(X(S.ball.x), Y(S.ball.y) + br * .6, br, br * .4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.5 * dpr; c.beginPath(); c.arc(X(S.ball.x), Y(S.ball.y), br, 0, Math.PI * 2); c.fill(); c.stroke();
  if (S.goalT && sinceGoal < 2200) {
    c.globalAlpha = Math.max(0, 1 - sinceGoal / 2200);
    c.font = `800 ${Math.round(H / 5)}px Saira Condensed, Arial Narrow, sans-serif`; c.textAlign = 'center';
    c.fillStyle = '#ffd400'; c.strokeStyle = '#000'; c.lineWidth = 6 * dpr; c.strokeText('GOL!', W / 2, H / 2 + H / 14); c.fillText('GOL!', W / 2, H / 2 + H / 14);
    c.globalAlpha = 1;
  }
}
