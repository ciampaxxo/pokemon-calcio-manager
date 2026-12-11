// Il campo della partita in diretta: i 22 Pokémon con gli sprite "Followers" di Pokémon Essentials
// (fogli 4x4: giù, sinistra, destra, su).
// Il motore registra ogni azione del minuto (passaggi, contrasti, dribbling, cross, tiri, parate,
// falli, cartellini, angoli, gol): il campo le riproduce una dopo l'altra con i giocatori veri
// che le hanno fatte, e il tabellone si aggiorna solo quando il pallone entra in porta.
import { SPECIES } from './data.js';

const IMG = {};
// fa = [atlante, x, y, lato del foglio nell'atlante, lato originale]
function sheet(sp) {
  const s = SPECIES[sp], fa = s.fa; if (!fa) return null;
  const key = (s.fp || 'atlas') + fa[0];
  if (!IMG[key]) { const i = new Image(); i.src = `data/followers/${key}.png`; IMG[key] = i; }
  const i = IMG[key];
  return i.complete && i.naturalWidth ? { i, fa } : null;
}
// avanzamento della squadra in possesso e arretramento di chi difende, per zona del pallone
const ATT = [0, 8, 16, 23], DEF = [-2, 3, 9, 15];
// profondità del pallone (0-100 verso la porta avversaria) per zona
const BALLD = [24, 46, 68, 85];
// durata di ogni tipo di azione, in multipli dell'unità scelta con la velocità
const DUR = { pass: 1, cross: 1.25, drib: 1.25, int: .8, tackle: .8, restart: .8, corner: 1.4, foul: 1.3, card: 1.4, shot: 1.1, goal: 2.8, ko: 1 };

export function pitchState(m) {
  if (!m._pitch) m._pitch = { pl: {}, ball: { x: 50, y: 50, h: 0 }, from: null, to: null, q: [], cur: null, t0: 0, dur: 0, unit: 380, lane: 50, sg: [0, 0], smin: 0, label: '', labelT: 0, mark: null, t: performance.now(), k: m.ball, z: 1 };
  return m._pitch;
}
const toPitch = (k, lat, depth) => k === 0 ? { x: depth, y: lat } : { x: 100 - depth, y: 100 - lat };
const name = (m, id) => { const p = id != null && m.W.players[id]; return p ? SPECIES[p.sp].n : ''; };
const R = () => Math.random();

// le azioni nuove del motore entrano in coda; con la velocità massima si salta l'animazione
export function pitchFeed(m, unit) {
  const S = pitchState(m);
  S.unit = unit;
  syncPlayers(m, S);
  const tr = m.trace.splice(0);
  if (!unit) { S.q.length = 0; S.cur = null; S.sg = [m.g[0], m.g[1]]; S.smin = m.min; if (tr.length) start(m, S, tr.at(-1), true); return; }
  S.q.push(...tr);
  if (!S.cur && !S.q.length) S.smin = m.min;
}
// fine anticipata (salta al fischio finale): si mostra subito lo stato finale
export function pitchFlush(m) {
  const S = pitchState(m); m.trace.length = 0; S.q.length = 0; S.cur = null;
  S.sg = [m.g[0], m.g[1]]; S.smin = m.min; syncPlayers(m, S); layout(S, m.ball, 1);
}
export const pitchBusy = m => { const S = m._pitch; return !!S && (S.q.length > 0 || !!S.cur); };

function syncPlayers(m, S) {
  const seen = new Set();
  for (const s of m.s) for (const x of s.on) {
    seen.add(x.id);
    if (!S.pl[x.id]) { const P = toPitch(s.k, x.x, x.role === 'POR' ? 4 : x.y * .9 + 4); S.pl[x.id] = { x: P.x, y: P.y, tx: P.x, ty: P.y, v: 20, dir: s.k === 0 ? 2 : 1, ph: R() * 4 }; }
    const o = S.pl[x.id]; o.id = x.id; o.sp = x.p.sp; o.k = s.k; o.n = x.p.sh; o.x0 = x.x; o.y0 = x.y; o.gk = x.role === 'POR';
  }
  for (const id of Object.keys(S.pl)) if (!seen.has(+id)) delete S.pl[id];
}
// posizioni di tutti: modulo, spostato avanti o indietro secondo chi ha palla e dove, e verso la fascia del pallone
function layout(S, k, z) {
  for (const o of Object.values(S.pl)) {
    const shift = o.k === k ? ATT[z] : -DEF[z];
    const depth = o.gk ? 4 : Math.max(3, Math.min(95, o.y0 * .9 + 4 + shift));
    const lane = o.k === 0 ? S.lane : 100 - S.lane;
    const lat = o.x0 + (lane - o.x0) * (o.gk ? .12 : .3);
    const P = toPitch(o.k, lat, depth);
    o.tx = P.x + (o.gk ? 0 : (R() - .5) * 5); o.ty = P.y + (o.gk ? 0 : (R() - .5) * 5);
  }
}
const ballAt = (k, z, lane) => toPitch(k, k === 0 ? lane : 100 - lane, BALLD[z]);

// una nuova azione: dove va il pallone, chi si muove, che cosa dice la scritta
function start(m, S, a, instant = false) {
  const now = performance.now();
  S.cur = a; S.t0 = now; S.smin = a.m;
  let dur = (DUR[a.t] || 1) * S.unit;
  if (S.q.length > 8) dur *= .45; // coda lunga: si accelera per non restare indietro
  S.dur = instant ? 1 : dur;
  const k = a.k;
  if (a.t !== 'card' && a.t !== 'foul') { S.k = k; S.z = a.z ?? S.z; }
  if (['pass', 'int', 'tackle', 'drib', 'restart'].includes(a.t)) S.lane = Math.max(10, Math.min(90, S.lane + (R() - .5) * 40));
  if (a.t === 'ko') S.lane = 50;
  if (a.t === 'cross') S.lane = R() < .5 ? 10 : 90;
  layout(S, S.k, S.z);
  const A = S.pl[a.a], B = S.pl[a.b], all = Object.values(S.pl);
  const from = { x: S.ball.x, y: S.ball.y };
  let to = { ...from }, h = 0, label = '';
  const gx = k === 0 ? 100 : 0; // la porta che attacca chi ha il pallone
  const box = d => toPitch(k, 50 + (R() - .5) * 24, d);
  switch (a.t) {
    case 'ko':
      to = { x: 50, y: 50 }; label = a.ht ? 'Si riparte: secondo tempo' : 'Calcio d’inizio';
      for (const o of all) { const P = toPitch(o.k, o.x0, o.gk ? 4 : Math.min(45, o.y0 * .55 + 3)); o.tx = P.x; o.ty = P.y; }
      break;
    case 'pass':
      to = B ? { x: B.tx, y: B.ty } : ballAt(k, S.z, S.lane);
      if (A) { A.tx = from.x; A.ty = from.y; }
      h = Math.hypot(to.x - from.x, to.y - from.y) > 30 ? 6 : 0;
      label = B ? `${name(m, a.a)} ➜ ${name(m, a.b)}` : `Passaggio di ${name(m, a.a)}`;
      break;
    case 'drib':
      to = box(84); if (A) { A.tx = to.x; A.ty = to.y; } if (B) { B.tx = to.x + (k === 0 ? 3 : -3); B.ty = to.y + 3; }
      label = `${name(m, a.a)} salta ${name(m, a.b)}`;
      break;
    case 'cross': {
      const wing = ballAt(k, 2, S.lane); wing.x = k === 0 ? 86 : 14;
      if (A) { A.x = A.tx = wing.x; A.y = A.ty = wing.y; }
      from.x = wing.x; from.y = wing.y; to = box(88); h = 8; label = `Cross di ${name(m, a.a)}`;
      break;
    }
    case 'int': case 'tackle':
      if (A) { A.tx = from.x; A.ty = from.y; }
      label = a.t === 'int' ? `Intercetta ${name(m, a.a)}` : a.a != null ? `Recupero di ${name(m, a.a)}` : 'Palla persa';
      break;
    case 'restart':
      if (a.r === 'save' && A) { to = { x: A.x, y: A.y }; label = `Il pallone è di ${name(m, a.a)}`; }
      else { const gk = all.find(o => o.k === k && o.gk); to = gk ? { x: gk.x + (k === 0 ? 6 : -6), y: gk.y } : ballAt(k, 0, S.lane); label = 'Rimessa dal fondo'; }
      break;
    case 'corner': {
      to = { x: gx === 100 ? 99.5 : .5, y: R() < .5 ? 1 : 99 };
      for (const o of all) if (!o.gk) { const P = box(86 + R() * 8); o.tx = P.x; o.ty = P.y; }
      label = `Calcio d’angolo per ${m.s[k].team.n}`;
      break;
    }
    case 'foul': label = `Fallo di ${name(m, a.a)}`; S.mark = { t: 'whistle', at: now }; break;
    case 'card': label = `${a.c === 'r' ? 'Cartellino rosso' : 'Giallo'} a ${name(m, a.a)}`; S.mark = { t: 'card', c: a.c, id: a.a, at: now }; break;
    case 'shot': {
      if (a.how === 'pen') {
        from.x = gx === 100 ? 89 : 11; from.y = 50;
        if (A) { A.x = A.tx = from.x + (k === 0 ? -3 : 3); A.y = A.ty = 50; }
        for (const o of all) if (!o.gk && o !== A) { o.tx = gx === 100 ? 78 + R() * 4 : 18 + R() * 4; o.ty = 30 + R() * 40; }
      } else if (A) {
        const P = a.how === 'fk' ? toPitch(k, S.lane, 72) : toPitch(k, 50 + (R() - .5) * 30, 80 + R() * 6);
        A.tx = P.x; A.ty = P.y; from.x = P.x; from.y = P.y;
        if (a.how === 'fk') { A.x = P.x - (k === 0 ? 2 : -2); A.y = P.y; }
      }
      S.ball.x = from.x; S.ball.y = from.y;
      const gy = 50 + (R() - .5) * 10;
      const gkO = B && B.gk ? B : all.find(o => o.k !== k && o.gk);
      if (a.r === 'goal') { to = { x: gx === 100 ? 101.5 : -1.5, y: gy }; h = a.how === 'fk' ? 7 : 2; if (gkO) { gkO.tx = gx === 100 ? 97 : 3; gkO.ty = gy > 50 ? gy - 8 : gy + 8; } }
      else if (a.r === 'save') { to = { x: gx === 100 ? 97 : 3, y: gy }; h = 2; if (gkO) { gkO.tx = to.x; gkO.ty = to.y; } }
      else if (a.r === 'post') to = { x: gx === 100 ? 99.5 : .5, y: R() < .5 ? 44 : 56 };
      else if (a.r === 'block') { to = { x: from.x + (gx === 100 ? 4 : -4), y: from.y }; if (B) { B.tx = to.x; B.ty = to.y; } }
      else { to = { x: gx === 100 ? 103 : -3, y: 50 + (R() < .5 ? -1 : 1) * (9 + R() * 8) }; h = 9; }
      const who = name(m, a.a);
      label = (a.how === 'pen' ? `Rigore di ${who}` : a.how === 'fk' ? `Punizione di ${who}` : `Tiro di ${who}`)
        + ({ goal: '… GOL!', save: `… para ${gkO ? name(m, gkO.id) : 'il portiere'}`, post: '… palo!', block: '… murato', miss: '… fuori' }[a.r] || '');
      break;
    }
    case 'goal': {
      S.sg = [a.g[0], a.g[1]]; S.goalT = now; label = `GOL di ${name(m, a.a)}!${a.b != null ? ` Assist di ${name(m, a.b)}` : ''}`;
      const sc = A || all.find(o => o.k === k);
      for (const o of all) if (o.k === k && !o.gk && sc) { o.tx = sc.x + (R() - .5) * 10; o.ty = sc.y + (R() - .5) * 10; }
      break;
    }
  }
  S.from = { x: from.x, y: from.y }; S.to = to; S.h = h; S.label = label; S.labelT = now;
  if (instant) { S.ball.x = to.x; S.ball.y = to.y; for (const o of all) { o.x = o.tx; o.y = o.ty; } }
  // ognuno arriva in posizione entro la durata dell'azione
  for (const o of all) o.v = Math.max(10, Math.hypot(o.tx - o.x, o.ty - o.y) / Math.max(.15, S.dur / 1000));
  if (S.onMicro) S.onMicro();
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

export function drawPitch(cv, m, teams) {
  const S = pitchState(m), c = cv.getContext('2d');
  const r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  const W = cv.width, H = cv.height;
  c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = false;
  drawField(c, W, H);
  const now = performance.now(), dt = Math.min(.1, (now - S.t) / 1000); S.t = now;
  // avanzamento della coda di azioni
  if (S.cur && now - S.t0 >= S.dur) S.cur = null;
  if (!S.cur && S.q.length) start(m, S, S.q.shift());
  const X = x => 10 * dpr + (W - 20 * dpr) * x / 100, Y = y => 10 * dpr + (H - 20 * dpr) * y / 100;
  S.cols ||= kitColors(teams);
  const list = Object.values(S.pl).sort((a, b) => a.y - b.y);
  const size = H / 7.5;
  // pallone: lungo la traiettoria dell'azione in corso (con parabola per cross e tiri alti)
  if (S.cur && S.from && S.to) {
    const t = Math.min(1, (now - S.t0) / Math.max(1, S.dur * (S.cur.t === 'shot' ? .55 : .75)));
    const e = t < .5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
    S.ball.x = S.from.x + (S.to.x - S.from.x) * e; S.ball.y = S.from.y + (S.to.y - S.from.y) * e; S.ball.h = Math.sin(Math.PI * t) * (S.h || 0);
  } else S.ball.h = 0;
  const still = m.done && !S.cur && !S.q.length;
  for (const o of list) {
    const dx = o.tx - o.x, dy = o.ty - o.y, d = Math.hypot(dx, dy);
    const moving = d > .3 && !still;
    if (moving) { const st = Math.min(d, (o.v || 20) * dt); o.x += dx / d * st; o.y += dy / d * st; o.dir = Math.abs(dx) * 1.4 > Math.abs(dy) ? (dx > 0 ? 2 : 1) : (dy > 0 ? 0 : 3); o.ph += dt * 7; }
    else { const bx = S.ball.x - o.x; o.dir = Math.abs(bx) > 4 ? (bx > 0 ? 2 : 1) : o.dir; }
    const px = X(o.x), py = Y(o.y);
    const col = S.cols[o.k];
    const act = S.cur && S.cur.a === o.id;
    c.fillStyle = '#0006'; c.beginPath(); c.ellipse(px, py, size * .3, size * .1, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = act ? '#ffd400' : col; c.lineWidth = (act ? 4 : 3) * dpr; c.beginPath(); c.ellipse(px, py, size * .32, size * .12, 0, 0, Math.PI * 2); c.stroke();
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
    // cartellino sopra la testa
    if (S.mark && S.mark.t === 'card' && S.mark.id === o.id && now - S.mark.at < 1800) {
      c.fillStyle = S.mark.c === 'r' ? '#e02020' : '#ffd400'; c.strokeStyle = '#000'; c.lineWidth = 1.5 * dpr;
      c.fillRect(px + size * .12, py - size * 1.05, size * .16, size * .22); c.strokeRect(px + size * .12, py - size * 1.05, size * .16, size * .22);
    }
  }
  const br = size * .09, lift = S.ball.h * size * .06;
  c.fillStyle = '#0007'; c.beginPath(); c.ellipse(X(S.ball.x), Y(S.ball.y) + br * .6, br, br * .4, 0, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#fff'; c.strokeStyle = '#111'; c.lineWidth = 1.5 * dpr; c.beginPath(); c.arc(X(S.ball.x), Y(S.ball.y) - lift, br * (1 + S.ball.h / 25), 0, Math.PI * 2); c.fill(); c.stroke();
  // scritta dell'azione in corso
  if (S.label && now - S.labelT < Math.max(1200, S.dur + 400)) {
    c.font = `700 ${Math.round(H / 18)}px Saira Condensed, Arial Narrow, sans-serif`; c.textAlign = 'left';
    const tw = c.measureText(S.label).width, pad = 8 * dpr;
    c.fillStyle = '#000a'; c.fillRect(14 * dpr, 14 * dpr, tw + pad * 2, H / 18 + pad * 1.4);
    c.fillStyle = '#fff'; c.fillText(S.label, 14 * dpr + pad, 14 * dpr + pad * .7 + H / 18 * .85);
  }
  if (S.mark && S.mark.t === 'whistle' && now - S.mark.at < 900) {
    c.font = `800 ${Math.round(H / 12)}px Saira Condensed, Arial Narrow, sans-serif`; c.textAlign = 'center';
    c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 4 * dpr; c.strokeText('FALLO', W / 2, H * .18); c.fillText('FALLO', W / 2, H * .18);
  }
  const sinceGoal = now - (S.goalT || 0);
  if (S.goalT && sinceGoal < 2400) {
    c.globalAlpha = Math.max(0, 1 - sinceGoal / 2400);
    c.font = `800 ${Math.round(H / 5)}px Saira Condensed, Arial Narrow, sans-serif`; c.textAlign = 'center';
    c.fillStyle = '#ffd400'; c.strokeStyle = '#000'; c.lineWidth = 6 * dpr; c.strokeText('GOL!', W / 2, H / 2 + H / 14); c.fillText('GOL!', W / 2, H / 2 + H / 14);
    c.globalAlpha = 1;
  }
}
