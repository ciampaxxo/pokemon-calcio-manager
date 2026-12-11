// Sorteggi di coppa: quando un sorteggio coinvolge la tua squadra, gli accoppiamenti escono uno alla volta,
// alla velocità scelta nelle impostazioni (o tutti insieme con «Mostra tutto»).
import { team } from './comps.js';
import { esc, crest, modal, closeModal, tName } from './ui.js';
import { A } from './screens.js';

export const DRAW_SPEED = { 1200: 'Lenta', 550: 'Normale', 180: 'Veloce', 0: 'Istantanea' };
export const drawPending = W => !!(W && W.drawQ && W.drawQ.length);
let timer = null;

export function drawView(G) {
  const W = G.W, d = W.drawQ && W.drawQ.shift(); if (!d) return;
  const me = W.user.team, c = W.comps[d.c];
  const ms = G.drawSpeed ?? 550;
  const items = d.ties ? d.ties.map(([a, b]) => ({ a, b })) : [0, 1, 2, 3].flatMap(pos => d.groups.map((g, gi) => g[pos] != null ? { g: gi, id: g[pos] } : null)).filter(Boolean); // fascia per fascia
  const line = it => it.id != null
    ? `<div class="dr ${it.id === me ? 'me' : ''}">${crest(team(W, it.id), 18)} ${esc(tName(W, it.id))}</div>`
    : `<div class="dr ${it.a === me || it.b === me ? 'me' : ''}"><span class="pn">${crest(team(W, it.a), 18)} ${esc(tName(W, it.a))}</span><span class="mut">–</span><span class="pn">${esc(tName(W, it.b))} ${crest(team(W, it.b), 18)}</span></div>`;
  const slots = d.ties
    ? `<div class="drl">${items.map((it, i) => `<div class="drs" data-i="${i}"></div>`).join('')}</div>`
    : `<div class="grid g2">${d.groups.map((g, gi) => `<div class="card" style="padding:8px"><b>Girone ${String.fromCharCode(65 + gi)}</b>${g.map(() => '').join('')}<div class="drl">${items.map((it, i) => it.g === gi ? `<div class="drs" data-i="${i}"></div>` : '').join('')}</div></div>`).join('')}</div>`;
  modal(`<h3>Sorteggio: ${esc(c ? c.n : 'Coppa')}</h3><h4 class="mut" style="margin:0">${esc(d.n)}</h4>
    <p class="mut" style="margin:0" id="dr-st">Le palline girano nell'urna…</p>${slots}
    <div class="row"><button class="btn" data-act="drawAll">Mostra tutto</button><button class="btn pri" data-act="drawNext" id="dr-ok" disabled>${W.drawQ.length ? 'Prossimo sorteggio ▸' : 'Chiudi'}</button></div>`);
  let i = 0;
  const reveal = () => {
    const el = document.querySelector(`.drs[data-i="${i}"]`); if (!el) return finish();
    el.innerHTML = line(items[i]); el.classList.add('on');
    if (items[i].a === me || items[i].b === me || items[i].id === me) { const st = document.getElementById('dr-st'); if (st) st.innerHTML = `<b class="acc">${items[i].id != null ? `Sei nel girone ${String.fromCharCode(65 + items[i].g)}` : `Affronterai ${esc(tName(W, items[i].a === me ? items[i].b : items[i].a))}`}</b>`; }
    i++;
    if (i >= items.length) return finish();
    timer = setTimeout(reveal, ms);
  };
  const finish = () => { clearTimeout(timer); timer = null; const ok = document.getElementById('dr-ok'); if (ok) ok.disabled = false; };
  A.drawAll = () => { clearTimeout(timer); while (i < items.length) { const el = document.querySelector(`.drs[data-i="${i}"]`); if (el) { el.innerHTML = line(items[i]); el.classList.add('on'); } if (items[i].a === me || items[i].b === me || items[i].id === me) { const st = document.getElementById('dr-st'); if (st) st.innerHTML = `<b class="acc">${items[i].id != null ? `Sei nel girone ${String.fromCharCode(65 + items[i].g)}` : `Affronterai ${esc(tName(W, items[i].a === me ? items[i].b : items[i].a))}`}</b>`; } i++; } finish(); };
  A.drawNext = () => { clearTimeout(timer); if (W.drawQ.length) drawView(G); else closeModal(); };
  if (!ms) A.drawAll(); else timer = setTimeout(reveal, Math.min(700, ms));
}
