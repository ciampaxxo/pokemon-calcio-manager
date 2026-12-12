// La nazionale dell'utente per la Coppa dei Tipi: scelta del tipo e convocazioni.
import { SPECIES, TYPES, FORMATIONS, ROLES, ROLE_NAME } from './data.js';
import { ovr, natRole, teamOvr } from './world.js';
import { STYLES } from './engine.js';
import { team, TC, natPool, userCT, userNatId, natAllowed, NAT_MAX, NAT_MIN, NAT_GK } from './comps.js';
import { esc, sprite, typeTag, ovrShown, roleTag, tName, toast, crest, pName } from './ui.js';
import { A, SCREENS } from './screens.js';

const G = () => window.G;
const W = () => window.G.W;
const rerender = () => A.render();
const PAGE = 40;
const sel = (ch, opts, cur) => `<select data-ch="${ch}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const isGK = p => natRole(p) === 'POR';
// la forza di una nazionale: media dei migliori 11 del tipo, come stima per la scelta
function typeStrength(Wd, ty) {
  const pool = natPool(Wd, ty).filter(p => !p.inj).map(ovr).sort((a, b) => b - a).slice(0, 11);
  return { n: natPool(Wd, ty).length, f: pool.length ? Math.round(pool.reduce((s, v) => s + v, 0) / pool.length) : 0 };
}

SCREENS.nazionale = g => {
  const Wd = g.W, ct = userCT(Wd), started = !!Wd.comps[TC];
  const head = `<div class="head"><h1>Nazionale</h1><div class="row">${ct ? typeTag(ct.ty) : ''}</div></div>`;
  if (started) return head + startedView(Wd);
  if (!natAllowed(Wd)) return head + `<div class="card"><h3>🔒 Si sblocca in Prima Divisione</h3><p class="mut" style="margin:0">A fine stagione 18 nazionali, una per ogni tipo principale, si sfidano nella Coppa dei Tipi. Possono allenarne una solo gli allenatori di un club di prima divisione: quando la tua squadra gioca in Prima Divisione, a inizio stagione potrai scegliere la nazionale e convocare i giocatori.</p>${Wd.user.ct && Wd.user.ct.s === Wd.season ? '<p class="acc" style="margin:8px 0 0">Non alleni più un club di prima divisione: la nazionale che avevi scelto passa a un altro allenatore.</p>' : ''}<div class="row" style="margin-top:8px"><button class="btn" data-act="nav" data-v="competizioni" data-arg="${TC}">Segui la Coppa dei Tipi</button></div></div>`;
  const intro = `<div class="card"><h3>Coppa dei Tipi</h3><p class="mut" style="margin:0">A fine stagione 18 nazionali, una per ogni tipo principale, si sfidano in gironi e poi a eliminazione diretta. Scegli quale allenare e convoca da ${NAT_MIN} a ${NAT_MAX} Pokémon di quel tipo, da qualsiasi club (almeno ${NAT_GK} portieri). Chi manca all'inizio del torneo viene sostituito dal tuo vice con il migliore rimasto. Puoi cambiare scelta fino al primo giorno del torneo.</p></div>`;
  const types = `<div class="card"><h3>Scegli la nazionale</h3><div class="grid g4" style="gap:8px">${TYPES.map(ty => {
    const s = typeStrength(Wd, ty);
    return `<button class="btn ${ct && ct.ty === ty ? 'pri' : ''}" style="justify-content:space-between" data-act="natTy" data-ty="${esc(ty)}">${typeTag(ty)}<small>${s.n} Pokémon · forza ${s.f}</small></button>`;
  }).join('')}</div>${ct ? '<div class="row" style="margin-top:8px"><button class="btn ghost sm" data-act="natTy" data-ty="">Non allenare nessuna nazionale</button></div>' : ''}</div>`;
  if (!ct) return head + intro + types;
  const s = typeStrength(Wd, ct.ty);
  const picked = g.natPick ? types : `<div class="card row sp"><span class="row">${typeTag(ct.ty)}<b>Nazionale ${esc(ct.ty)}</b><small class="mut">${s.n} Pokémon · forza ${s.f}</small></span><button class="btn sm" data-act="natPick">Cambia nazionale</button></div>`;
  return head + (g.natPick ? intro : '') + picked + squadView(Wd, ct, g);
};

function squadView(Wd, ct, g) {
  const f = g.natF || (g.natF = { r: '', q: '', only: 0, pg: 0 });
  const chosen = new Set(ct.pl);
  let list = natPool(Wd, ct.ty).sort((a, b) => ovr(b) - ovr(a));
  if (f.r) list = list.filter(p => natRole(p) === f.r);
  if (f.q) { const q = f.q.toLowerCase(); list = list.filter(p => pName(p).toLowerCase().includes(q) || tName(Wd, p.team).toLowerCase().includes(q)); }
  if (f.only) list = list.filter(p => chosen.has(p.id));
  const pages = Math.max(1, Math.ceil(list.length / PAGE)); f.pg = Math.min(f.pg, pages - 1);
  const rows = list.slice(f.pg * PAGE, f.pg * PAGE + PAGE).map(p => {
    const on = chosen.has(p.id);
    return `<tr class="${on ? 'on' : ''}"><td><button class="btn sm ${on ? 'pri' : ''}" data-act="natTog" data-id="${p.id}" title="${on ? 'Togli dai convocati' : 'Convoca'}">${on ? '✓' : '+'}</button></td>
      <td class="click" data-act="player" data-id="${p.id}"><span class="pn">${sprite(p.sp)}<span><b>${esc(pName(p))}</b>${p.inj ? ' <span class="tag" style="background:#8b2a2a">INF</span>' : ''}<br><small class="mut">${esc(tName(Wd, p.team))}</small></span></span></td>
      <td>${roleTag(natRole(p))}</td><td class="num">${p.age}</td><td>${ovrShown(Wd, p)}</td></tr>`;
  }).join('');
  const sq = ct.pl.map(id => Wd.players[id]).filter(Boolean);
  const gk = sq.filter(isGK).length, inj = sq.filter(p => p.inj).length;
  const byRole = ROLES.map(r => [r, sq.filter(p => natRole(p) === r).length]).filter(x => x[1]).map(([r, n]) => `${r} ${n}`).join(' · ');
  const warn = sq.length < NAT_MIN ? `Ne servono almeno ${NAT_MIN}: gli altri li sceglierà il vice.` : gk < NAT_GK ? `Servono almeno ${NAT_GK} portieri: il vice aggiungerà quelli mancanti.` : '';
  const pager = pages > 1 ? `<div class="row" style="justify-content:center"><button class="btn sm" data-act="natPg" data-d="-1" ${f.pg ? '' : 'disabled'}>◂</button><span class="mut">Pagina ${f.pg + 1} di ${pages}</span><button class="btn sm" data-act="natPg" data-d="1" ${f.pg < pages - 1 ? '' : 'disabled'}>▸</button></div>` : '';
  return `<div class="grid g2" style="align-items:start">
    <div class="card" style="display:grid;gap:8px"><div class="row sp"><h3>Convocati: ${sq.length}/${NAT_MAX}</h3><span class="mut">${gk} portieri${inj ? ` · ${inj} infortunati` : ''}</span></div>
      <small class="mut">${byRole || 'Nessun convocato.'}</small>${warn ? `<small class="acc">${warn}</small>` : ''}
      <div class="row"><button class="btn" data-act="natAuto">Convoca i migliori</button><button class="btn ghost" data-act="natClear">Svuota</button></div>
      <div class="row"><label class="f">Modulo${sel('natForm', [['', 'Il migliore (sceglie il vice)'], ...Object.keys(FORMATIONS).map(k => [k, k])], ct.f || '')}</label><label class="f">Stile${sel('natStyle', Object.entries(STYLES).map(([k, v]) => [k, v.n]), ct.style || 'equilibrato')}</label></div>
      <small class="mut">Modulo e stile valgono dall'inizio del torneo; durante la coppa puoi cambiare formazione e tattica dalla pagina Tattiche.</small></div>
    <div class="card" style="display:grid;gap:8px"><h3>Pokémon di tipo ${esc(ct.ty)}</h3>
      <div class="row"><label class="f">Ruolo${sel('natR', [['', 'Tutti'], ...ROLES.map(r => [r, ROLE_NAME[r]])], f.r)}</label><label class="f">Cerca<input type="text" value="${esc(f.q)}" placeholder="Nome o club" data-ch="natQ"></label><label class="row" style="align-items:center;gap:6px;align-self:end;min-height:40px"><input type="checkbox" style="width:auto" ${f.only ? 'checked' : ''} data-ch="natOnly">Solo convocati</label></div>
      <div class="tw"><table><thead><tr><th></th><th>Giocatore</th><th>Ruolo</th><th>Età</th><th>Overall</th></tr></thead><tbody>${rows || '<tr><td colspan="5" class="mut">Nessun Pokémon con questi filtri.</td></tr>'}</tbody></table></div>${pager}</div>
  </div>`;
}

function startedView(Wd) {
  const n = userNatId(Wd), ct = userCT(Wd);
  if (n == null) return `<div class="card"><h3>La Coppa dei Tipi è cominciata</h3><p class="mut">Quest'anno non alleni nessuna nazionale. Potrai sceglierne una all'inizio della prossima stagione.</p><button class="btn" data-act="nav" data-v="competizioni" data-arg="${TC}">Segui la Coppa dei Tipi</button></div>`;
  const t = team(Wd, n), sq = t.pl.map(id => Wd.players[id]).filter(Boolean).sort((a, b) => ROLES.indexOf(natRole(a)) - ROLES.indexOf(natRole(b)) || ovr(b) - ovr(a));
  const miss = (ct.miss || []).map(id => Wd.players[id]).filter(Boolean), add = (ct.add || []).map(id => Wd.players[id]).filter(Boolean);
  return `<div class="card" style="display:grid;gap:8px"><div class="row">${crest(t, 40)}<div><h3 style="margin:0">${esc(t.n)}</h3><span class="mut">Forza ${teamOvr(Wd, t)} · ${esc(t.tac.f)}</span></div></div>
    ${miss.length ? `<small class="mut">Non disponibili all'inizio del torneo: ${miss.map(p => esc(pName(p))).join(', ')}.</small>` : ''}
    ${add.length ? `<small class="mut">Aggiunti dal vice: ${add.map(p => esc(pName(p))).join(', ')}.</small>` : ''}
    <div class="row"><button class="btn pri" data-act="natTactics">Formazione e tattica</button><button class="btn" data-act="nav" data-v="competizioni" data-arg="${TC}">Classifiche e tabellone</button></div></div>
    <div class="card"><h3>Convocati (${sq.length})</h3><div class="tw"><table><thead><tr><th>Giocatore</th><th>Ruolo</th><th>Club</th><th>Overall</th></tr></thead><tbody>${sq.map(p => `<tr class="click" data-act="player" data-id="${p.id}"><td><span class="pn">${sprite(p.sp)}<b>${esc(pName(p))}</b>${t.xi.includes(p.id) ? ' <span class="tag" style="background:#1d5f32">XI</span>' : ''}${p.inj ? ' <span class="tag" style="background:#8b2a2a">INF</span>' : ''}</span></td><td>${roleTag(natRole(p))}</td><td>${esc(tName(Wd, p.team))}</td><td>${ovrShown(Wd, p)}</td></tr>`).join('')}</tbody></table></div></div>`;
}

const ctOf = () => userCT(W());
A.natTy = el => {
  const Wd = W(), ty = el.dataset.ty;
  if (Wd.comps[TC]) { toast('Il torneo è già cominciato.'); return; }
  if (!natAllowed(Wd)) { toast('Si sblocca allenando un club di prima divisione.'); return; }
  if (!ty) { Wd.user.ct = null; toast('Quest’anno niente nazionale'); rerender(); return; }
  const ct = userCT(Wd);
  G().natPick = 0;
  if (ct && ct.ty === ty) { rerender(); return; }
  Wd.user.ct = { s: Wd.season, ty, pl: [], f: '', style: 'equilibrato' };
  G().natF = null;
  autoFill(Wd, Wd.user.ct);
  toast(`Allenerai la Nazionale ${ty}: il vice ha preparato una prima lista di convocati`);
  rerender();
};
function autoFill(Wd, ct) {
  const pool = natPool(Wd, ct.ty).filter(p => !p.inj).sort((a, b) => ovr(b) - ovr(a));
  const gks = pool.filter(isGK).slice(0, 3);
  ct.pl = [...gks, ...pool.filter(p => !isGK(p)).slice(0, NAT_MAX - gks.length)].map(p => p.id);
}
A.natTog = el => {
  const ct = ctOf(); if (!ct) return;
  const id = +el.dataset.id;
  if (ct.pl.includes(id)) ct.pl = ct.pl.filter(x => x !== id);
  else if (ct.pl.length >= NAT_MAX) { toast(`Puoi convocare al massimo ${NAT_MAX} giocatori.`); return; }
  else ct.pl.push(id);
  rerender();
};
A.natPick = () => { G().natPick = 1; rerender(); };
A.natAuto = () => { const ct = ctOf(); if (!ct) return; autoFill(W(), ct); toast('Convocati i migliori disponibili'); rerender(); };
A.natClear = () => { const ct = ctOf(); if (!ct) return; ct.pl = []; rerender(); };
A.natForm = el => { const ct = ctOf(); if (ct) ct.f = el.value; };
A.natStyle = el => { const ct = ctOf(); if (ct) ct.style = el.value; };
const filt = () => G().natF || (G().natF = { r: '', q: '', only: 0, pg: 0 });
A.natR = el => { const f = filt(); f.r = el.value; f.pg = 0; rerender(); };
A.natQ = el => { const f = filt(); f.q = el.value.trim(); f.pg = 0; rerender(); };
A.natOnly = el => { const f = filt(); f.only = el.checked ? 1 : 0; f.pg = 0; rerender(); };
A.natPg = el => { const f = filt(); f.pg = Math.max(0, f.pg + +el.dataset.d); rerender(); };
A.natTactics = () => { G().tnat = 1; G().tsel = null; A.nav({ dataset: { v: 'tattiche' } }); };
