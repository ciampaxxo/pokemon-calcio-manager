// Interfaccia della modalità Draft.
import { SPECIES, FORMATIONS, ROLE_NAME, ATTR, ATTR_NAME } from './data.js';
import { ovrAt, attrs } from './world.js';
import { newDraft, place, score, draftTeam, playChallenge, CHALLENGE, DIFF } from './draft.js';
import { esc, sprite, types, ovrBox, bar, roleTag, toast, spName, modal } from './ui.js';
import { A } from './screens.js';
import { pref } from './store.js';
import { seed } from './rng.js';

const G = () => window.G;
const rerender = () => A.render();
const STATN = ['Forza', 'Destrezza', 'Vitalità', 'Speciale', 'Intuito'];

export function draftView(g) {
  const D = g.draft;
  const best = pref('draftBest') || {};
  if (!D) {
    const s = g.dset || (g.dset = { f: '4-3-3', diff: 'normale' });
    return `<div class="main" style="max-width:900px;margin:auto"><div class="head"><h1>Draft</h1><button class="btn ghost" data-act="toTitle">Menu</button></div>
      <p style="margin:0">Undici turni. A ogni turno ti vengono proposti tre Pokémon: ne scegli uno e lo metti in un posto del modulo. Il punteggio confronta la tua squadra con la migliore disposizione possibile degli stessi undici: devi indovinare il ruolo giusto per ognuno. Alla fine sfidi quattro squadre sempre più forti.</p>
      <div class="card row" style="align-items:flex-end"><label class="f">Modulo<select data-ch="dsF">${Object.keys(FORMATIONS).map(f => `<option ${f === s.f ? 'selected' : ''}>${f}</option>`).join('')}</select></label>
      <label class="f">Difficoltà<select data-ch="dsD">${Object.entries(DIFF).map(([k, v]) => `<option value="${k}" ${k === s.diff ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select></label>
      <button class="btn pri" data-act="dStart">Inizia il draft</button></div>
      ${Object.keys(best).length ? `<div class="card"><h3>I tuoi record</h3>${Object.entries(best).map(([k, v]) => `<p style="margin:2px 0">${esc(DIFF[k]?.split(':')[0] || k)}: <b>${v.pct}%</b> di precisione · valutazione media ${v.avg}${v.wins != null ? ` · ${v.wins}/4 sfide vinte` : ''}</p>`).join('')}</div>` : ''}</div>`;
  }
  const slots = FORMATIONS[D.f];
  const pitch = (xi, reveal) => `<div class="pitch"><div class="box" style="top:0"></div><div class="box" style="bottom:0"></div>${slots.map(([r, x, y], i) => {
    const p = D.W.players[xi[i]];
    const canDrop = !D.done && !p && g.dpick != null;
    return `<button class="slot ${p ? '' : 'empty'} ${canDrop ? 'drop' : ''}" style="left:${x}%;top:${93 - y * .95}%" ${!D.done && !p ? `data-act="dSlot" data-i="${i}"` : ''}>${p ? sprite(p.sp) : '<span class="spr"></span>'}<span class="nm">${p ? esc(spName(p.sp)) : ROLE_NAME[r]}</span><span class="rl">${r}${p && reveal ? ' ' + ovrAt(p, r) : ''}</span></button>`;
  }).join('')}</div>`;
  const last = D.log.at(-1);
  const reveal = last ? `<div class="reveal">${esc(spName(D.W.players[last.pid].sp))} come ${ROLE_NAME[last.role]}: <b>${last.got}</b>. ${last.got >= last.bestFree ? 'Scelta perfetta fra i posti liberi!' : `Nei posti liberi poteva rendere ${last.bestFree}.`} Ruolo migliore in assoluto: ${ROLE_NAME[last.bestRole]} (${last.best}).</div>` : '';
  if (!D.done) {
    return `<div class="main" style="max-width:1200px;margin:auto"><div class="head"><h1>Turno ${D.round + 1}/11</h1><div class="row"><span class="pill">${esc(DIFF[D.diff].split(':')[0])}</span><button class="btn ghost" data-act="dQuit">Abbandona</button></div></div>
      ${reveal}<div class="grid g2"><div>${pitch(D.xi, true)}</div><div style="display:grid;gap:12px;align-content:start"><h3>${g.dpick != null ? 'Ora tocca un posto libero sul campo' : 'Scegli un Pokémon'}</h3><div class="offer">${D.offer.map(id => offerCard(D, id, g.dpick === id)).join('')}</div></div></div></div>`;
  }
  const S = score(D);
  const games = D.games;
  return `<div class="main" style="max-width:1200px;margin:auto"><div class="head"><h1>Risultato del draft</h1><div class="row"><button class="btn pri" data-act="dAgain">Nuovo draft</button><button class="btn ghost" data-act="toTitle">Menu</button></div></div>
    <div class="grid g3"><div class="card"><h4>Precisione dei ruoli</h4><div class="big ${S.pct >= 95 ? 'good' : S.pct >= 85 ? 'acc' : 'bad'}">${S.pct}%</div><p class="mut" style="margin:0">${S.mine} punti contro ${S.opt} della disposizione ottima.</p></div>
    <div class="card"><h4>Valutazione media</h4><div class="big">${S.avg}</div><p class="mut" style="margin:0">Con i ruoli ottimi sarebbe ${S.optAvg}.</p></div>
    <div class="card"><h4>Sfide</h4>${CHALLENGE.map((c, k) => { const r = games[k]; return `<div class="row sp" style="padding:4px 0"><span>${esc(c.n)}</span>${r ? `<b class="${r.hg > r.ag ? 'good' : r.hg < r.ag ? 'bad' : ''}">${r.hg}-${r.ag}</b>` : k === games.length ? `<button class="btn sm pri" data-act="dPlay" data-k="${k}">Gioca</button>` : '<span class="mut">—</span>'}</div>`; }).join('')}</div></div>
    <div class="grid g2"><div><h3>La tua squadra</h3>${pitch(D.xi, true)}</div><div><h3>La disposizione migliore</h3>${pitch(S.optXi, true)}</div></div></div>`;
}
function offerCard(D, id, on) {
  const p = D.W.players[id], sp = SPECIES[p.sp], a = attrs(p);
  let info = '';
  if (D.diff === 'facile') info = ATTR.map(k => `<div class="attr" style="width:100%"><span>${ATTR_NAME[k]}</span>${bar(a[k], 99)}<b class="num">${a[k]}</b></div>`).join('');
  if (D.diff === 'normale') info = `<div class="roles" style="grid-template-columns:repeat(5,1fr);width:100%">${sp.st.map((v, i) => `<div>${STATN[i].slice(0, 3)}<b>${v}</b></div>`).join('')}</div><small class="mut">${sp.h} m · ${sp.w} kg · PS ${sp.hp}</small>`;
  return `<button class="oc ${on ? 'sel' : ''}" data-act="dPick" data-id="${id}">${sprite(p.sp, 'mid')}<h3>${esc(spName(p.sp))}</h3><div class="row" style="justify-content:center">${types(p.sp)}${sp.leg ? ' <span class="tag" style="background:#7b2cbf">Leggendario</span>' : ''}</div>${info}</button>`;
}
A.dsF = el => { G().dset.f = el.value; };
A.dsD = el => { G().dset.diff = el.value; };
A.dStart = () => { const g = G(); seed(Math.floor(Math.random() * 1e9)); g.draft = newDraft(g.dset.f, g.dset.diff); g.dpick = null; rerender(); };
A.dAgain = () => { G().draft = null; rerender(); };
A.dQuit = () => { G().draft = null; rerender(); };
A.dPick = el => { const g = G(); g.dpick = +el.dataset.id; rerender(); };
A.dSlot = el => {
  const g = G(), D = g.draft;
  if (g.dpick == null) { toast('Prima scegli uno dei tre Pokémon'); return; }
  place(D, g.dpick, +el.dataset.i); g.dpick = null;
  if (D.done) saveBest(D);
  rerender();
};
function saveBest(D) {
  const S = score(D), best = pref('draftBest') || {};
  const cur = best[D.diff];
  const wins = D.games.filter(r => r && r.hg > r.ag).length;
  if (!cur || S.pct > cur.pct || (S.pct === cur.pct && S.avg > cur.avg)) best[D.diff] = { pct: S.pct, avg: S.avg, wins: D.games.length ? wins : null };
  else if (D.games.length && (cur.wins == null || wins > cur.wins) && S.pct === cur.pct) cur.wins = wins;
  pref('draftBest', best);
}
A.dPlay = el => {
  const g = G(), D = g.draft, k = +el.dataset.k;
  D.team = D.team || draftTeam(D, 'La tua squadra');
  const r = playChallenge(D, k, D.team);
  saveBest(D);
  const goals = side => r.goals.filter(x => x.side === side).map(x => `${esc(spName(D.W.players[x.id].sp))} ${x.m}'`).join(', ') || '—';
  modal(`<h4>${esc(CHALLENGE[k].n)}</h4><div class="board"><div class="tm">La tua squadra</div><div class="sc">${r.hg}-${r.ag}</div><div class="tm r">${esc(r.rival.n)}</div></div>
    <div class="row sp mut"><span>${goals(0)}</span><span>${goals(1)}</span></div><p class="mut" style="margin:0">Forza ${r.ovr[0]} contro ${r.ovr[1]}.</p>
    <div class="feed" style="height:240px">${r.ev.filter(e => ['goal', 'red', 'pen', 'ht', 'ft', 'inj'].includes(e.k)).map(e => `<div class="${e.k === 'goal' ? 'goal' : ''}"><b>${e.m}'</b>${esc(e.txt)}</div>`).reverse().join('')}</div>
    <div class="row"><button class="btn pri" data-act="close">Chiudi</button></div>`);
  rerender();
};
