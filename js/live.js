// La partita in diretta: cronaca minuto per minuto, cambi e tattica a gara in corso.
import { SPECIES, WEATHER, ROLE_NAME } from './data.js';
import { ovrAt } from './world.js';
import { Match, shootout, STYLES, DIALS, SHOUTS, analysis } from './engine.js';
import { team, needsShootout, userSide } from './comps.js';
import { runSlot } from './season.js';
import { esc, crest, sprite, bar, fitCol, roleTag, toast, pName, boardName } from './ui.js';
import { A } from './screens.js';
import { pitchFeed, pitchFlush, pitchState, drawPitch } from './pitch.js';

export function startLive(G, P) {
  const W = G.W, f = P.userFx, side = f.h === userSide(W, f) ? 0 : 1;
  const m = new Match(W, team(W, f.h), team(W, f.a), { weather: f.weather, neutral: f.neutral, log: true, manual: side, trace: true });
  G.live = { m, f, P, side, speed: G.speed || 250, run: true, timer: null, out: null, nEv: 0, ht: false, pen: null, last: 0 };
  G.view = 'live';
  m.tr('ko', m.ball, null, null, { z: 1 });
  pitchFeed(m, UNIT[G.live.speed] ?? 420);
  pitchState(m).onMicro = () => { if (G.live && G.live.m === m) update(G); };
  setTimer(G);
  animate(G);
}
// il campo si ridisegna a ogni fotogramma finché la diretta è aperta
function animate(G) {
  const L = G.live; if (!L) return;
  const cv = document.getElementById('lv-pitch');
  if (cv) drawPitch(cv, L.m, [L.m.s[0].team, L.m.s[1].team]);
  // a partita finita, quando il campo ha mostrato l'ultima azione, il tabellone passa a "Finale"
  if (L.m.done && !L.fin && shownMin(L.m) === Infinity) { L.fin = true; update(G); }
  requestAnimationFrame(() => { if (G.live === L) animate(G); });
}
// durata di un'azione sul campo per ogni velocità (0: niente animazione)
const UNIT = { 600: 650, 250: 290, 90: 120, 25: 0 };
// un minuto di gioco passa quando il campo ha finito di mostrare le azioni del precedente
function setTimer(G) {
  const L = G.live; if (!L) return;
  clearInterval(L.timer);
  if (!L.run || L.m.done) return;
  L.timer = setInterval(() => {
    const now = performance.now();
    if (now - L.last < L.speed) return;
    if (UNIT[L.speed] && pitchState(L.m).q.length) return;
    L.last = now; tick(G);
  }, Math.min(40, L.speed));
}
function tick(G) {
  const L = G.live; if (!L) return;
  const m = L.m;
  m.step();
  pitchFeed(m, UNIT[L.speed] ?? 420);
  if (m.htDone && !L.ht) { L.ht = true; L.run = false; clearInterval(L.timer); toast('Intervallo: puoi cambiare tattica e giocatori'); }
  if (m.pendingInjury != null) { L.run = false; clearInterval(L.timer); toast('Un tuo giocatore è infortunato: scegli il cambio'); L.out = m.pendingInjury; }
  if (m.done) { clearInterval(L.timer); L.run = false; finishShootout(G); }
  update(G);
}
const evCls = k => ({ goal: 'goal', red: 'red', yc: 'yc', ht: 'ht', ft: 'ft', ko: 'ko' }[k] || '');
// cronaca e tabellone seguono il campo: un gol compare quando il pallone entra in porta
const shownMin = m => { const S = m._pitch; return !S || (m.done && !S.cur && !S.q.length) ? Infinity : S.smin; };
const shownG = m => { const S = m._pitch; return !S || (m.done && !S.cur && !S.q.length) ? m.g : S.sg; };
function feed(m) { const t = shownMin(m), ng = shownG(m)[0] + shownG(m)[1]; let gi = 0; return m.ev.filter(e => e.k === 'goal' ? gi++ < ng : e.k === 'ft' ? t === Infinity : e.mm <= t).map(e => `<div class="${evCls(e.k)}"><b>${e.m}'</b>${esc(e.txt)}</div>`).reverse().join(''); }
function stats(m) {
  const s = m.st, tot = Math.max(1, s.poss[0] + s.poss[1]);
  const rows = [['Possesso', Math.round(s.poss[0] / tot * 100), Math.round(s.poss[1] / tot * 100), '%'], ['Tiri', s.sh[0], s.sh[1]], ['In porta', s.sot[0], s.sot[1]], ['Angoli', s.cor[0], s.cor[1]], ['Falli', s.fou[0], s.fou[1]], ['Gialli', s.yc[0], s.yc[1]], ['Rossi', s.rc[0], s.rc[1]]];
  return rows.map(([n, a, b, u = '']) => { const t = Math.max(1, a + b); return `<div class="stat"><b class="num">${a}${u}</b><div><small class="mut">${n}</small><div class="dual"><i style="width:${a / t * 100}%"></i><u style="width:${b / t * 100}%"></u></div></div><b class="num r" style="text-align:right">${b}${u}</b></div>`; }).join('');
}
function teamPanel(G) {
  const L = G.live, m = L.m, s = m.s[L.side], W = G.W;
  const on = s.on.slice().sort((a, b) => b.y - a.y);
  return `<div class="card" style="display:grid;gap:10px"><div class="row sp"><h3>La tua squadra</h3><span class="pill">Cambi rimasti: ${s.subs}</span></div>
    <div class="row">${sel2('lvStyle', Object.entries(STYLES).map(([k, v]) => [k, v.n]), s.tac.style)}${Object.entries(DIALS).map(([k, v]) => sel2('lvDial', v.map((l, i) => [i, { tempo: 'Ritmo: ', line: 'Linea: ', press: 'Pressione: ' }[k] + l.toLowerCase()]), s.tac[k], `data-k="${k}"`)).join('')}</div>
    <div class="row" style="gap:6px"><small class="mut" style="width:100%">Indicazioni dalla panchina${s.shout && m.min < s.shout.until ? ` · attiva: ${esc(SHOUTS[s.shout.k].n)} fino al ${s.shout.until}'` : ''}</small>${Object.entries(SHOUTS).map(([k, v]) => `<button class="btn sm" data-act="lvShout" data-k="${k}" title="${esc(v.d)}" ${m.done || (s.shout && m.min < s.shout.next) ? 'disabled' : ''}>${esc(v.n)}</button>`).join('')}</div>
    <p class="mut" style="margin:0">${L.out != null ? 'Ora scegli chi entra dalla panchina.' : 'Per un cambio tocca prima chi esce, poi chi entra.'}</p>
    <div class="tw"><table><tbody>${on.map(x => `<tr class="click ${L.out === x.id ? 'me' : ''}" data-act="lvOut" data-id="${x.id}"><td>${roleTag(x.role)}</td><td><span class="pn">${sprite(x.p.sp)}<b>${esc(pName(x.p))}</b>${x.yc ? ' <span class="tag" style="background:#e6c200;color:#111">G</span>' : ''}${x.hurt ? ' <span class="tag" style="background:#5a2420">INF</span>' : ''}</span></td><td style="min-width:60px">${bar(x.p.fit, 100, fitCol(x.p.fit))}</td><td class="r num">${(m.rt[x.id] ?? 6).toFixed(1)}</td></tr>`).join('')}</tbody></table></div>
    <h4>Panchina</h4><div class="tw"><table><tbody>${s.bench.map(id => { const p = W.players[id]; const outX = s.on.find(x => x.id === L.out); return `<tr class="${L.out != null ? 'click' : ''}" ${L.out != null ? `data-act="lvIn" data-id="${id}"` : ''}><td>${roleTag(SPECIES[p.sp].role)}</td><td><span class="pn">${sprite(p.sp)}<b>${esc(pName(p))}</b></span></td><td class="r">${outX ? `<span class="mut">come ${outX.role}</span> <b>${ovrAt(p, outX.role)}</b>` : ''}</td></tr>`; }).join('') || '<tr><td class="mut">Nessuno</td></tr>'}</tbody></table></div></div>`;
}
const sel2 = (ch, opts, cur, attrs = '') => `<select data-ch="${ch}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

export function liveView(G) {
  const L = G.live, m = L.m, H = m.s[0].team, Aw = m.s[1].team;
  const end = m.done;
  return `<div class="main" style="max-width:1300px;margin:auto">
    <div class="board"><div class="tm">${crest(H, 46)}<span>${boardName(H)}</span></div><div><div class="sc" id="lv-sc">${shownG(m)[0]}-${shownG(m)[1]}</div><div class="min" id="lv-min">${minTxt(m)}</div></div><div class="tm r"><span>${boardName(Aw)}</span>${crest(Aw, 46)}</div></div>
    <div class="lvpitch"><canvas id="lv-pitch" aria-label="Il campo: dove si gioca il pallone"></canvas></div>
    <div class="row sp"><div class="row" id="lv-ctl">${controls(G)}</div><span class="mut">${esc(G.W.comps[L.f.c]?.n || 'Amichevole')} · meteo ${esc(WEATHER[m.weather]?.n || m.weather)}</span></div>
    <div class="grid g2"><div style="display:grid;gap:12px;align-content:start"><div class="feed" id="lv-feed">${feed(m)}</div><div class="card" id="lv-st" style="display:grid;gap:6px">${stats(m)}</div></div><div id="lv-team">${teamPanel(G)}</div></div></div>`;
}
const minTxt = m => { const t = shownMin(m); return t === Infinity ? 'Finale' : t === 0 ? 'Si comincia' : `${Math.min(t, 90)}'${t > 90 ? '+' + (t - 90) : ''}`; };
function controls(G) {
  const L = G.live, m = L.m;
  if (m.done) return `${L.pen ? `<span class="pill acc">Rigori ${L.pen[0]}-${L.pen[1]}</span>` : ''}<button class="btn pri" data-act="lvEnd">Fine partita ▸</button>`;
  const sp = [[600, 'Lenta'], [250, 'Normale'], [90, 'Veloce'], [25, 'Velocissima']];
  return `<button class="btn pri" data-act="lvPlay">${L.run ? 'Pausa' : 'Gioca'}</button>${sp.map(([v, l]) => `<button class="btn sm ${L.speed === v ? 'pri' : ''}" data-act="lvSpeed" data-v="${v}">${l}</button>`).join('')}<button class="btn sm ghost" data-act="lvSkip">Vai al fischio finale</button>`;
}
function update(G) {
  const L = G.live, m = L.m;
  const q = id => document.getElementById(id);
  if (!q('lv-sc')) return;
  q('lv-sc').textContent = `${shownG(m)[0]}-${shownG(m)[1]}`;
  q('lv-min').textContent = minTxt(m);
  q('lv-feed').innerHTML = feed(m);
  q('lv-st').innerHTML = stats(m);
  q('lv-ctl').innerHTML = controls(G);
  // il pannello della squadra si ridisegna solo se qualcosa è cambiato, per non chiudere i menu aperti
  const sig = m.ev.length + ':' + shownMin(m) + ':' + (m.min % 5 === 0 ? m.min : '') + ':' + L.out;
  if (sig !== L.sig) { L.sig = sig; q('lv-team').innerHTML = teamPanel(G); }
}
const G = () => window.G;
A.lvPlay = () => { const L = G().live; if (L.m.pendingInjury != null) { toast('Prima sostituisci il giocatore infortunato'); return; } L.run = !L.run; setTimer(G()); update(G()); };
A.lvSpeed = el => { const L = G().live; L.speed = +el.dataset.v; G().speed = L.speed; if (!UNIT[L.speed]) pitchFeed(L.m, 0); else pitchState(L.m).unit = UNIT[L.speed]; setTimer(G()); update(G()); };
A.lvSkip = () => {
  const L = G().live, m = L.m;
  m.o.manual = null; if (m.pendingInjury != null) { const s = m.s[L.side], x = s.on.find(y => y.id === m.pendingInjury); if (x) m.autoSub(s, x); m.pendingInjury = null; }
  while (!m.done) m.step();
  pitchFlush(m);
  L.run = false; clearInterval(L.timer); finishShootout(G()); update(G());
};
A.lvOut = el => { const L = G().live, id = +el.dataset.id; L.out = L.out === id ? null : id; L.sig = null; update(G()); };
A.lvIn = el => {
  const L = G().live, m = L.m, s = m.s[L.side], outX = s.on.find(x => x.id === L.out);
  if (!outX) return;
  if (!m.sub(s, outX, +el.dataset.id)) { toast('Cambio non possibile'); return; }
  if (m.pendingInjury === outX.id) m.pendingInjury = null;
  L.out = null; L.sig = null; update(G());
};
A.lvShout = el => { const L = G().live; if (!L || L.m.done) return; const r = L.m.shout(L.side, el.dataset.k); toast(r.txt); update(G()); };
A.lvStyle = el => { const L = G().live; L.m.s[L.side].tac.style = el.value; L.m.calc(); };
A.lvDial = el => { const L = G().live; L.m.s[L.side].tac[el.dataset.k] = +el.value; L.m.calc(); };
function finishShootout(G) {
  const L = G.live, m = L.m;
  if (!m.done || L.pen) return;
  const r = m.result();
  if (needsShootout(G.W, L.f, r)) { L.pen = shootout(G.W, m.s[0].team, m.s[1].team); m.ev.push({ m: '120', mm: 120, s: -1, k: 'ft', txt: `Rigori: ${m.s[0].team.n} ${L.pen[0]}-${L.pen[1]} ${m.s[1].team.n}.` }); }
}
A.lvEnd = () => {
  const g = G(), L = g.live, m = L.m;
  finishShootout(g);
  const r = m.result(); r.ev = m.ev; r.an = analysis(m); if (L.pen) r.pen = L.pen;
  clearInterval(L.timer); g.live = null;
  A.finishWeek(runSlot(g.W, r));
};
