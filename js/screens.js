// Le schermate della carriera, in stile Football Manager.
import { SPECIES, REGIONS, ROLES, ROLE_NAME, ATTR, ATTR_NAME, FORMATIONS, TYPES, WEATHER } from './data.js';
import { DIV_NAME, DIVS, SQUAD_MAX, SQUAD_MIN, isUnique, joinBlock, ovr, ovrAt, natRole, value, attrs, teamOvr, autoPick, slotsOf, available, trSum } from './world.js';
import { STYLES, DIALS, traitsOf, TRAITS } from './engine.js';
import { team, leagueId, cupId, playoffId, CL, EL, TC, sortTable, fixturesFor, slotLabel, windowOpen, compWinner } from './comps.js';
import { userTeam, slotCode, FOCUS, INTENSITY, STAFF_ROLES, makeStaff, evaluateBid, evaluateContract, wageAsk, negState, ROLE_PROM, PATIENCE, counterBid, moveTo, release, renew, acceptBid, takeJob, applyJob, msg, news, sellerMin, fixXI, assignNumbers, TV, sack, PRIZE_POS, CUP_PRIZE, CUP_RUNNER, EURO_PRIZE, EURO_RUNNER, BOARD, PROMO_BONUS, boardGrant, courseCost, courseWeeks } from './season.js';
import { esc, kit, sprite, types, typeTag, ovrBox, ovrShown, potShown, money, stars, crest, tLink, tName, know, roleTag, status, bar, fitCol, modal, closeModal, toast, pName, spName } from './ui.js';
import { pack } from './store.js';
import { evaluateLoan, loanMove, acceptLoan, budgetCheck, shiftBudget, wageBill, incomeYear, canLose, logTx, transfer } from './market.js';
import { FAC, FAC_KEYS, CAP, facCost, facWeeks, facUpkeep, upkeepYear, canBuild, startProj, merchYear, seats } from './facilities.js';

export const A = {};
export const SCREENS = {};
export const NAV = [
  { v: 'home', l: 'Home', need: 1 }, { v: 'inbox', l: 'Posta' }, { v: 'notizie', l: 'Notizie' }, { sep: 1 },
  { v: 'squadra', l: 'Rosa', need: 1 }, { v: 'tattiche', l: 'Tattiche', need: 1 }, { v: 'allenamento', l: 'Allenamento', need: 1 }, { v: 'giovanili', l: 'Giovanili', need: 1 },
  { sep: 1 }, { v: 'calendario', l: 'Calendario', need: 1 }, { v: 'competizioni', l: 'Competizioni' }, { v: 'mercato', l: 'Mercato', need: 1 }, { v: 'trasferimenti', l: 'Trasferimenti' },
  { sep: 1 }, { v: 'staff', l: 'Staff', need: 1 }, { v: 'finanze', l: 'Finanze', need: 1 }, { v: 'societa', l: 'Strutture', need: 1 }, { v: 'club', l: 'Club', need: 1 }, { v: 'lavoro', l: 'Carriera' },
  { sep: 1 }, { v: 'mondo', l: 'Albo d’oro' }, { v: 'impostazioni', l: 'Impostazioni' }
];
export const unreadCount = W => W.inbox.filter(m => !m.read).length;
const G = () => window.G;
const W = () => window.G.W;
const rerender = () => A.render();
const head = (t, extra = '') => `<div class="head"><h1>${t}</h1><div class="row">${extra}</div></div>`;
const sel = (ch, opts, cur, attrs = '') => `<select data-ch="${ch}" ${attrs}>${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const pct = (a, b) => b ? Math.round(a / b * 100) : 0;

// ---------- prossime partite ----------
export function upcoming(Wd, n = 5) {
  const me = Wd.user.team, out = [];
  for (let w = Wd.week; w < Wd.calendar.length && out.length < n; w++) {
    const s = Wd.calendar[w];
    for (const f of fixturesFor(Wd, s)) if (f.h === me || f.a === me) out.push({ ...f, slot: s, w });
  }
  return out;
}

// ---------- HOME ----------
SCREENS.home = g => {
  const Wd = g.W, u = userTeam(Wd);
  if (!u) return SCREENS.lavoro(g);
  const nx = upcoming(Wd, 4);
  const L = Wd.comps[leagueId(u.reg, u.div)];
  const order = sortTable(L.tab, L.teams), mi = order.indexOf(u.id);
  const near = order.slice(Math.max(0, Math.min(mi - 3, order.length - 7)), Math.max(7, Math.min(order.length, mi + 4)));
  const pl = u.pl.map(id => Wd.players[id]);
  const inj = pl.filter(p => p.inj || p.ban);
  const fit = Math.round(pl.reduce((s, p) => s + p.fit, 0) / pl.length);
  const last = (Wd.user.res || []).slice(-5).reverse();
  const conf = Wd.user.conf;
  return head(esc(u.n), `<button class="btn" data-act="save">Salva</button>`) + `<div class="grid g2">
    <div class="card"><h3>Prossime partite</h3>${nx.length ? nx.map((f, i) => {
    const op = f.h === u.id ? f.a : f.h;
    return `<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--ln)"><span class="row">${crest(team(Wd, op), 26)}<span><b>${esc(tName(Wd, op))}</b> <span class="mut">${f.h === u.id ? '(casa)' : '(trasferta)'}</span><br><small class="mut">${esc((Wd.comps[f.c]?.n || 'Amichevole'))} · ${esc(slotLabel(f.slot))}</small></span></span>${i === 0 ? `<span class="tag" style="background:var(--acc);color:#111">${f.w === Wd.week ? 'Oggi' : `fra ${f.w - Wd.week} turni`}</span>` : ''}</div>`;
  }).join('') : '<p class="mut">Nessuna partita in programma per ora.</p>'}</div>
    <div class="card"><h3>${esc(L.n)}</h3>${leagueTable(Wd, L, near, true)}<button class="btn sm ghost" data-act="nav" data-v="competizioni" data-arg="${L.id}" style="margin-top:8px">Classifica completa</button></div>
    <div class="card"><h3>Dirigenza</h3><p style="margin:0 0 6px">Obiettivo: <b>${esc(Wd.user.obj?.txt || '—')}</b></p>
      <div class="row sp"><span class="mut">Fiducia</span><b class="${conf >= 60 ? 'good' : conf >= 30 ? 'midc' : 'bad'}">${Math.round(conf)}%</b></div>${bar(conf, 100, conf >= 60 ? 'var(--good)' : conf >= 30 ? 'var(--mid)' : 'var(--bad)')}
      <div class="row" style="margin-top:10px">${last.map(r => { const my = r.h === u.id ? r.hg : r.ag, ot = r.h === u.id ? r.ag : r.hg; const c = my > ot ? 'var(--good)' : my < ot ? 'var(--bad)' : '#888'; return `<span class="tag" style="background:${c};color:#111" title="${esc(tName(Wd, r.h))} ${r.hg}-${r.ag} ${esc(tName(Wd, r.a))}">${my}-${ot}</span>`; }).join('')}</div></div>
    <div class="card"><h3>Stato della rosa</h3><div class="row sp"><span class="mut">Condizione media</span><b>${fit}%</b></div>${bar(fit, 100, fitCol(fit))}
      <p style="margin:10px 0 0">${inj.length ? inj.map(p => `<span class="pill" data-act="player" data-id="${p.id}" style="cursor:pointer">${esc(pName(p))} ${status(p)}</span>`).join(' ') : '<span class="mut">Tutti disponibili.</span>'}</p>
      <p class="mut" style="margin:10px 0 0">Forza dell'undici: <b class="num">${teamOvr(Wd, u)}</b> · modulo ${esc(u.tac.f)} · ${esc(STYLES[u.tac.style]?.n || '')}</p></div>
  </div><div class="card"><h3>Ultime notizie</h3>${newsList(Wd.news.slice(0, 8))}</div>`;
};
function newsList(l) { return l.length ? `<div class="news">${l.map(n => `<div class="${n.k}"><small class="mut">S${n.s} · ${esc(slotLabel(W().calendar[Math.min(n.w, W().calendar.length - 1)] || 'P1'))}</small><br>${esc(n.t)}</div>`).join('')}</div>` : '<p class="mut">Nessuna notizia.</p>'; }
SCREENS.notizie = g => head('Notizie') + newsList(g.W.news);

// ---------- POSTA ----------
SCREENS.inbox = g => {
  const Wd = g.W, l = Wd.inbox;
  const cur = l.find(m => m.id === +g.arg) || l[0];
  if (cur) cur.read = true;
  return head('Posta') + (l.length ? `<div class="inbox"><div class="mlist">${l.map(m => `<div class="mi ${m === cur ? 'on' : ''} ${m.read ? '' : 'unread'}" data-act="nav" data-v="inbox" data-arg="${m.id}"><b>${esc(m.t)}</b><small>Stagione ${m.s} · ${esc(slotLabel(Wd.calendar[Math.min(m.w, Wd.calendar.length - 1)] || 'P1'))}${m.act && !m.done ? ' · <span class="acc">azione richiesta</span>' : ''}</small></div>`).join('')}</div>
    <div class="card">${cur ? `<h2>${esc(cur.t)}</h2><p style="white-space:pre-line">${esc(cur.b)}</p>${cur.act && !cur.done ? `<div class="grid" style="gap:8px">${cur.act.map((a, i) => `<button class="btn ${i === 0 ? 'pri' : ''}" style="justify-content:flex-start;white-space:normal;text-align:left" data-act="mail" data-m="${cur.id}" data-i="${i}">${esc(a.l)}</button>`).join('')}</div>` : cur.act ? '<p class="mut">Hai già risposto.</p>' : ''}` : ''}</div></div>` : '<p class="mut">La posta è vuota.</p>');
};
A.mail = el => {
  const Wd = W(), m = Wd.inbox.find(x => x.id === +el.dataset.m); if (!m || m.done) return;
  const a = m.act[+el.dataset.i];
  let out = '';
  if (a.a === 'sponsor') { Wd.user.sponsor = a.d; out = `Accordo firmato con ${a.d.n}.`; news(Wd, 'mine', `${userTeam(Wd).n} firma con lo sponsor ${a.d.n}.`); }
  if (a.a === 'takeJob') { takeJob(Wd, a.d.team); out = `Sei il nuovo allenatore di ${Wd.teams[a.d.team].n}!`; }
  if (a.a === 'acceptBid') out = acceptBid(Wd, a.d);
  if (a.a === 'counterBid') out = counterBid(Wd, a.d);
  if (a.a === 'acceptLoan') out = acceptLoan(Wd, a.d);
  if (a.a === 'dismiss') out = 'Fatto.';
  m.done = true;
  if (out) toast(out);
  rerender();
};

// ---------- ROSA ----------
function sortBy(list, k, d) { return list.sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d); }
A.sort = el => { const g = G(), k = el.dataset.sort; g.sort = g.sort && g.sort.k === k ? { k, d: -g.sort.d } : { k, d: ['n', 'role'].includes(k) ? 1 : -1 }; rerender(); };
const th = (k, l, c = '') => `<th data-sort="${k}" data-act="sort" class="${c}">${l}${G().sort && G().sort.k === k ? (G().sort.d > 0 ? ' ▲' : ' ▼') : ''}</th>`;
function playerRow(p) { const s = p.st, a = s.ap ? s.rt / s.ap : 0; return { p, id: p.id, sh: p.sh || 99, n: pName(p), role: ROLES.indexOf(natRole(p)), age: p.age, ovr: ovr(p), pot: p.pot, fit: p.fit, mor: p.mor, ap: s.ap, g: s.g, as: s.a, rt: a, w: p.con.w, y: p.con.y, v: value(p) }; }
export function squadTable(Wd, ids, opt = {}) {
  const g = G(); const so = g.sort || { k: 'role', d: 1 };
  const rows = sortBy(ids.map(id => Wd.players[id]).filter(Boolean).map(playerRow), so.k, so.d);
  const xi = new Set(opt.team ? opt.team.xi : []), bn = new Set(opt.team ? opt.team.bench : []);
  return `<div class="tw"><table><thead><tr>${th('sh', '#', 'r')}${th('n', 'Pokémon')}${th('role', 'Ruolo')}${th('age', 'Età', 'r')}${th('ovr', 'Val', 'c')}${th('pot', 'Pot')}${th('fit', 'Cond')}${th('mor', 'Mor', 'r')}${th('ap', 'Pres', 'r')}${th('g', 'Gol', 'r')}${th('as', 'Ass', 'r')}${th('rt', 'Voto', 'r')}${th('w', 'Stip.', 'r')}${th('y', 'Anni', 'r')}${th('v', 'Valore', 'r')}<th></th></tr></thead><tbody>${rows.map(r => {
    const p = r.p, sp = SPECIES[p.sp];
    return `<tr class="click" data-act="player" data-id="${p.id}"><td class="r num mut">${p.sh || ''}</td><td><span class="pn">${sprite(p.sp)}<span><b>${esc(r.n)}</b>${xi.has(p.id) ? ' <span class="tag" style="background:#1d5f32">XI</span>' : bn.has(p.id) ? ' <span class="tag">PAN</span>' : ''}<br>${sp.ty.map(t => `<small class="mut">${t}</small>`).join(' · ')}</span></span></td>
    <td>${roleTag(natRole(p))}${sp.role2 ? ` <small class="mut">${sp.role2}</small>` : ''}</td><td class="r">${p.age}</td><td class="c">${ovrShown(Wd, p)}</td><td>${potShown(Wd, p)}</td>
    <td style="min-width:70px">${bar(p.fit, 100, fitCol(p.fit))}</td><td class="r ${p.mor < 40 ? 'bad' : p.mor > 75 ? 'good' : ''}">${Math.round(p.mor)}</td><td class="r">${r.ap}</td><td class="r">${r.g}</td><td class="r">${r.as}</td><td class="r">${r.ap ? r.rt.toFixed(2) : '—'}</td>
    <td class="r">${money(p.con.w)}</td><td class="r">${p.con.y}</td><td class="r">${money(r.v)}</td><td>${status(p)}</td></tr>`;
  }).join('')}</tbody></table></div>`;
}
SCREENS.squadra = g => {
  const u = userTeam(g.W);
  const wages = u.pl.reduce((s, id) => s + g.W.players[id].con.w, 0);
  return head('Rosa', `<span class="pill">${u.pl.length}/${SQUAD_MAX} giocatori</span><span class="pill">Stipendi ${money(wages)}/anno</span>`) + squadTable(g.W, u.pl, { team: u }) + `<p class="mut" style="margin:0">Tocca un giocatore per la scheda: rinnovo, cessione, ruoli. «Val» è la valutazione nel ruolo naturale.</p>`;
};

// ---------- SCHEDA GIOCATORE ----------
A.player = el => openPlayer(+el.dataset.id);
export function openPlayer(id, note = '') {
  const Wd = W(), p = Wd.players[id]; if (!p) return;
  const sp = SPECIES[p.sp], a = attrs(p), k = know(Wd, p), mine = Wd.user.team != null && p.team === Wd.user.team;
  const t = p.team >= 0 ? Wd.teams[p.team] : null;
  const fuzzy = v => k >= 60 ? v : '~' + Math.round(v / 10) * 10;
  const tr = traitsOf(a);
  const st = p.st;
  const statNames = ['Forza', 'Destrezza', 'Vitalità', 'Speciale', 'Intuito'];
  const u = userTeam(Wd);
  let actions = '';
  if (mine) {
    const inXi = u.xi.includes(p.id);
    actions = `<div class="card"><h3>Gestione</h3><div class="grid" style="gap:10px">
      ${p.yt ? `<div class="row"><button class="btn pri" data-act="promote" data-id="${p.id}">Promuovi in prima squadra</button><span class="mut">Contratto da ${money(wageAsk(Wd, p, u))}/anno</span></div>` : `
      <div class="row"><label class="f">Stipendio annuo (M)<input type="number" step="0.01" min="0" id="rw" value="${Math.max(p.con.w, wageAsk(Wd, p, u)).toFixed(2)}"></label><label class="f">Anni${sel('', [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]], 3, 'id="ry"')}</label><button class="btn" data-act="renew" data-id="${p.id}" style="align-self:end">Proponi rinnovo</button></div>
      ${p.loan ? `<p class="mut" style="margin:0">In prestito da ${esc(Wd.teams[p.loan.from].n)} fino a fine stagione: non si può vendere né svincolare.</p>` : `<div class="row">${p.loanList ? '<span>Offerto in prestito: le richieste arriveranno nella posta.</span><button class="btn sm" data-act="loanList" data-id="' + p.id + '">Ritira l’offerta</button>' : `<button class="btn sm" data-act="loanList" data-id="${p.id}">Offri in prestito</button><span class="mut">Un altro club lo farà giocare fino a fine stagione, pagandogli lo stipendio.</span>`}</div>`}
      ${p.loan ? '' : `<div class="row">${p.list ? `<span>In vendita a <b>${money(p.list)}</b></span><button class="btn sm" data-act="unlist" data-id="${p.id}">Togli dal mercato</button>` : `<label class="f">Prezzo richiesto (M)<input type="number" step="0.1" min="0" id="lp" value="${(value(p) * 1.2).toFixed(1)}"></label><button class="btn" data-act="list" data-id="${p.id}" style="align-self:end">Metti in vendita</button>`}</div>`}`}
      <div class="row">${inXi ? `<button class="btn sm" data-act="setRole" data-r="cap" data-id="${p.id}">Capitano</button><button class="btn sm" data-act="setRole" data-r="pen" data-id="${p.id}">Rigorista</button><button class="btn sm" data-act="setRole" data-r="fk" data-id="${p.id}">Punizioni</button>` : ''}
      ${p.loan ? '' : `<button class="btn sm danger" data-act="release" data-id="${p.id}">Svincola (${money(Math.round(p.con.w * p.con.y * .5 * 100) / 100)})</button>`}</div></div></div>`;
  } else if (u && !t?.nat) {
    const open = windowOpen(Wd);
    const neg = G().neg && G().neg.id === p.id ? G().neg : null;
    const ns = open ? negState(Wd, p) : null;
    actions = `<div class="card"><h3>${p.team >= 0 ? 'Trattativa' : 'Svincolato'}</h3>${!open ? '<p class="mut">La finestra di mercato è chiusa: riapre in precampionato e a metà stagione (giornate 9-11).</p>' :
      ns.fee != null || p.team < 0 ? contractForm(Wd, p, u, ns) : ns.c >= PATIENCE ? `<p>${esc(t.n)} ha interrotto la trattativa: riprova la settimana prossima.</p>` : `<div class="row"><label class="f">Offerta al club (M)<input type="number" step="0.1" min="0" id="bf" value="${(ns.ask || value(p)).toFixed(1)}"></label><button class="btn pri" data-act="bid" data-id="${p.id}" style="align-self:end">Fai l'offerta</button>${ns.ask ? `<button class="btn" data-act="bidAsk" data-id="${p.id}" style="align-self:end">Accetta la richiesta (${money(ns.ask)})</button>` : ''}</div><p class="mut" style="margin:6px 0 0">Valore stimato ${money(value(p))} · budget mercato ${money(Wd.user.tb ?? u.bal)} · cassa ${money(u.bal)} · pazienza del club ${patience(ns.c)}</p>
      ${p.team >= 0 && !p.loan ? `<div class="row" style="margin-top:8px"><button class="btn" data-act="askLoan" data-id="${p.id}">Chiedi in prestito</button><span class="mut">Fino a fine stagione, con un piccolo indennizzo e lo stipendio a tuo carico.</span></div>` : ''}${p.loan ? `<p class="mut">In prestito a ${esc(t.n)} da ${esc(Wd.teams[p.loan.from].n)}.</p>` : ''}`}
      ${neg && neg.txt ? `<p class="acc" id="negtxt">${esc(neg.txt)}</p>` : ''}</div>`;
  }
  modal(`<div class="row" style="align-items:flex-start;gap:18px">${sprite(p.sp, 'big')}<div style="flex:1;display:grid;gap:6px">
      <h2>${esc(spName(p.sp))} ${p.sh ? `<span class="mut">#${p.sh}</span>` : ''}</h2>
      <div class="row">${types(p.sp)} ${roleTag(sp.role)} ${sp.role2 ? `<span class="mut">alt. ${sp.role2}</span>` : ''} ${sp.leg ? '<span class="tag" style="background:#7b2cbf">Leggendario</span>' : isUnique(p.sp) ? '<span class="tag" style="background:#8a6d00">Unico</span>' : ''}</div>
      <div class="row">${t ? tLink(Wd, t.id) : t === null && p.team === -1 ? '<span class="mut">Svincolato</span>' : ''}<span class="mut">${p.age} anni · da ${esc(p.from)} · ${sp.h} m · ${sp.w} kg</span></div>
      <div class="row"><span>Valutazione ${ovrShown(Wd, p)}</span><span>Potenziale ${potShown(Wd, p)}</span><span class="mut">Valore ${k >= 60 ? money(value(p)) : '?'}</span>${p.team >= 0 && !p.yt ? `<span class="mut">Contratto ${money(p.con.w)} × ${p.con.y} anni</span>` : ''}</div>
      ${status(p) ? `<div>${status(p)}</div>` : ''}<div class="mut">${isUnique(p.sp) ? '<b class="acc">Esemplare unico al mondo</b>' : 'Forma comune: ne esistono più esemplari'}</div>
    </div></div>${note ? `<div class="reveal">${esc(note)}</div>` : ''}
    <div class="grid g2"><div class="card"><h3>Attributi</h3>${ATTR.map(x => `<div class="attr"><span>${ATTR_NAME[x]}</span>${bar(a[x], 99, a[x] >= 75 ? 'var(--good)' : a[x] >= 55 ? 'var(--acc)' : 'var(--mid)')}<b class="num r">${fuzzy(a[x])}</b></div>`).join('')}
      ${tr.length ? `<div class="row" style="margin-top:8px">${tr.map(x => `<span class="tag" title="${esc(TRAITS[x].d || '')}">${esc(TRAITS[x].n || x)}</span>`).join('')}</div>` : ''}
      ${mine ? `<p class="mut" style="margin:8px 0 0">Crescita in allenamento: ${trSum(p)}/${p.pot * 3 + 4} punti</p>` : ''}</div>
    <div class="card"><h3>Rendimento per ruolo</h3><div class="roles">${ROLES.map(r => `<div class="${r === sp.role ? 'nat' : ''}" title="${ROLE_NAME[r]}">${r}<b>${k >= 60 ? ovrAt(p, r) : '?'}</b></div>`).join('')}</div>
      ${sp.bs ? `<h4 style="margin-top:12px">Statistiche base · BST ${sp.bst}</h4><div class="roles" style="grid-template-columns:repeat(6,1fr)">${sp.bs.map((v, i) => `<div>${['PS', 'Att', 'Dif', 'Vel', 'AtS', 'DiS'][i]}<b>${v}</b></div>`).join('')}</div>` : `<h4 style="margin-top:12px">Statistiche Pokérole</h4><div class="roles" style="grid-template-columns:repeat(5,1fr)">${sp.st.map((v, i) => `<div>${statNames[i].slice(0, 3)}<b>${v}</b></div>`).join('')}</div>`}</div></div>
    <div class="card"><h3>Statistiche</h3><div class="row" style="gap:18px"><span>Stagione: <b>${st.ap}</b> presenze, <b>${st.g}</b> gol, <b>${st.a}</b> assist, voto <b>${st.ap ? (st.rt / st.ap).toFixed(2) : '—'}</b>, ${st.mvp} volte migliore in campo, ${st.yc} gialli, ${st.rc} rossi</span><span class="mut">Carriera: ${p.car.ap} presenze, ${p.car.g} gol, ${p.car.a} assist${p.car.nat ? `, ${p.car.nat} in nazionale (${p.car.ng || 0} gol)` : ''}</span></div></div>
    ${actions}`);
}
const patience = n => `<span title="Offerte rifiutate prima che la trattativa salti">${'●'.repeat(Math.max(0, PATIENCE - n))}${'○'.repeat(Math.min(PATIENCE, n))}</span>`;
function contractForm(Wd, p, u, ns) {
  const ask = wageAsk(Wd, p, u), f = ns.form || {};
  const club = p.team >= 0 ? `Accordo con il club trovato a ${money(ns.fee)} (vale fino a fine settimana). ` : '';
  if (ns.k >= PATIENCE) return `<p>${club}${esc(spName(p.sp))} ha rotto le trattative per il contratto: riprova la settimana prossima.</p>`;
  return `<p style="margin:0 0 8px">${club}Ora il contratto: il giocatore chiede circa <b>${money(ask)}</b> l'anno. Un premio alla firma conta come stipendio spalmato sugli anni; promettergli il posto da titolare abbassa la richiesta, un ruolo da riserva la alza.</p>
   <div class="row"><label class="f">Stipendio annuo (M)<input type="number" step="0.01" min="0" id="cw" value="${(f.w ?? ask).toFixed(2)}"></label><label class="f">Anni${sel('', [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5]], f.y || 3, 'id="cy"')}</label>
   <label class="f">Premio alla firma (M)<input type="number" step="0.05" min="0" id="cb" value="${(f.b || 0).toFixed(2)}"></label><label class="f">Ruolo promesso${sel('', Object.entries(ROLE_PROM).map(([k, v]) => [k, v.n]), f.r || 'rot', 'id="cr"')}</label></div>
   <div class="row" style="margin-top:8px"><button class="btn pri" data-act="sign" data-id="${p.id}">Proponi il contratto</button>${ns.wask ? `<button class="btn" data-act="signAsk" data-id="${p.id}">Accetta la richiesta (${money(ns.wask)}/anno per ${ns.form?.y || 3} anni)</button>` : ''}<span class="mut">Pazienza del giocatore ${patience(ns.k)}</span></div>`;
}
const negTxt = (p, txt) => { G().neg = { id: p.id, txt }; openPlayer(p.id); };
function clubBid(Wd, p, fee) {
  const u = userTeam(Wd), ns = negState(Wd, p);
  if (ns.c >= PATIENCE || ns.fee != null) return openPlayer(p.id);
  const why = budgetCheck(Wd, u, fee, 0); if (why) { toast(why); return; }
  const r = evaluateBid(Wd, u, p, fee);
  if (r.res === 'ok') { ns.fee = fee; ns.ask = null; return negTxt(p, `${Wd.teams[p.team].n} accetta ${money(fee)}.`); }
  if (r.ask) ns.ask = r.ask;
  // un'offerta ridicola consuma più pazienza
  ns.c += r.low ? 2 : 1;
  negTxt(p, r.why + (ns.c >= PATIENCE ? ' La trattativa si chiude qui per questa settimana.' : ''));
}
A.bid = el => { const Wd = W(), p = Wd.players[+el.dataset.id]; clubBid(Wd, p, Math.max(0, parseFloat(document.getElementById('bf').value) || 0)); };
A.bidAsk = el => { const Wd = W(), p = Wd.players[+el.dataset.id], ns = negState(Wd, p); if (ns.ask) clubBid(Wd, p, ns.ask); };
function offerContract(Wd, p, w, y, b, role) {
  const u = userTeam(Wd), ns = negState(Wd, p);
  if (ns.k >= PATIENCE) return openPlayer(p.id);
  ns.form = { w, y, b, r: role };
  const fee = p.team >= 0 ? ns.fee : 0;
  if (fee == null) return openPlayer(p.id);
  const why = budgetCheck(Wd, u, fee + b, w); if (why) return negTxt(p, why);
  const r = evaluateContract(Wd, p, u, w, y, { bonus: b, role });
  if (!r.ok) {
    ns.k++; if (r.ask) ns.wask = r.ask;
    return negTxt(p, r.why + (ns.k >= PATIENCE ? ' Il giocatore si alza dal tavolo: riprova la settimana prossima.' : ''));
  }
  const from = p.team >= 0 ? Wd.teams[p.team].n : 'gli svincolati';
  const fromId = p.team;
  moveTo(Wd, p, u, fee, w, y);
  if (b > 0) { u.bal -= b; u.season.exp['Premi alla firma'] = (u.season.exp['Premi alla firma'] || 0) + b; }
  if (role !== 'ris') p.prom = { r: role, s: Wd.season };
  logTx(Wd, { p: p.id, sp: p.sp, from: fromId, to: u.id, fee, k: fromId >= 0 ? 't' : 'f', o: ovr(p) });
  if (Wd.user.tb != null) Wd.user.tb = Math.max(0, Math.round((Wd.user.tb - fee - b) * 10) / 10);
  news(Wd, 'transfer', `${u.n} acquista ${SPECIES[p.sp].n} da ${from}${fee ? ' per ' + money(fee) : ''}.`, [p.id]);
  delete Wd.negs[p.id];
  G().neg = null; closeModal(); toast(`${spName(p.sp)} è un tuo giocatore!${role === 'tit' ? ' Gli hai promesso il posto da titolare.' : ''}`); rerender();
}
const num = id => Math.max(0, parseFloat(document.getElementById(id).value) || 0);
A.sign = el => { const Wd = W(), p = Wd.players[+el.dataset.id]; offerContract(Wd, p, num('cw'), +document.getElementById('cy').value, num('cb'), document.getElementById('cr').value); };
A.signAsk = el => { const Wd = W(), p = Wd.players[+el.dataset.id], ns = negState(Wd, p); if (ns.wask) offerContract(Wd, p, ns.wask, ns.form?.y || 3, 0, ns.form?.r || 'rot'); };
A.renew = el => {
  const Wd = W(), p = Wd.players[+el.dataset.id], nw = parseFloat(document.getElementById('rw').value) || 0;
  const why = budgetCheck(Wd, userTeam(Wd), 0, nw, p.con.w); if (why) { openPlayer(p.id, why); return; }
  const r = renew(Wd, p, parseFloat(document.getElementById('rw').value) || 0, +document.getElementById('ry').value);
  openPlayer(p.id, r.ok ? 'Rinnovo firmato!' : r.why);
};
A.list = el => { const p = W().players[+el.dataset.id]; p.list = Math.max(.05, parseFloat(document.getElementById('lp').value) || value(p)); openPlayer(p.id, 'Messo in vendita: le offerte arriveranno nella posta quando il mercato è aperto.'); };
A.loanList = el => { const p = W().players[+el.dataset.id]; p.loanList = p.loanList ? null : 1; if (p.loanList) p.list = null; openPlayer(p.id, p.loanList ? 'Offerto in prestito: quando il mercato è aperto le richieste arriveranno nella posta.' : ''); };
A.askLoan = el => {
  const Wd = W(), p = Wd.players[+el.dataset.id], u = userTeam(Wd);
  if (!windowOpen(Wd)) return toast('La finestra di mercato è chiusa.');
  const r = evaluateLoan(Wd, u, p); if (!r.ok) return openPlayer(p.id, r.why);
  const why = budgetCheck(Wd, u, r.fee, p.con.w); if (why) return openPlayer(p.id, why);
  const from = Wd.teams[p.team];
  loanMove(Wd, p, u, r.fee);
  if (Wd.user.tb != null) Wd.user.tb = Math.max(0, Math.round((Wd.user.tb - r.fee) * 10) / 10);
  news(Wd, 'transfer', `${u.n} prende in prestito ${SPECIES[p.sp].n} da ${from.n}.`, [p.id]);
  closeModal(); toast(`${spName(p.sp)} arriva in prestito (${money(r.fee)})`); rerender();
};
A.unlist = el => { const p = W().players[+el.dataset.id]; p.list = null; openPlayer(p.id); };
A.release = el => {
  const p = W().players[+el.dataset.id];
  modal(`<h3>Svincolare ${esc(spName(p.sp))}?</h3><p>Costa metà dell'ingaggio residuo: ${money(Math.round(p.con.w * p.con.y * .5 * 100) / 100)}.</p><div class="row"><button class="btn danger" data-act="releaseOk" data-id="${p.id}">Svincola</button><button class="btn" data-act="close">Annulla</button></div>`);
};
A.releaseOk = el => { const Wd = W(), p = Wd.players[+el.dataset.id]; if (p.loan) { toast('È in prestito: tornerà al suo club a fine stagione.'); return; } if (userTeam(Wd).pl.length <= SQUAD_MIN) { toast(`Servono almeno ${SQUAD_MIN} giocatori in rosa.`); return; } release(Wd, p); fixXI(Wd, userTeam(Wd)); closeModal(); toast('Giocatore svincolato'); rerender(); };
A.setRole = el => { const u = userTeam(W()); u.tac[el.dataset.r] = +el.dataset.id; toast({ cap: 'Nuovo capitano', pen: 'Nuovo rigorista', fk: 'Nuovo battitore delle punizioni' }[el.dataset.r]); };
A.promote = el => {
  const Wd = W(), p = Wd.players[+el.dataset.id], u = userTeam(Wd);
  const blk = joinBlock(Wd, u, p); if (blk) { toast(blk); return; }
  u.yth = u.yth.filter(x => x !== p.id); u.pl.push(p.id); p.yt = 0; p.con = { w: wageAsk(Wd, p, u), y: 3 };
  assignNumbers(Wd, u); closeModal(); toast(`${spName(p.sp)} promosso in prima squadra`); rerender();
};

// ---------- TATTICHE ----------
SCREENS.tattiche = g => {
  const Wd = g.W, u = userTeam(Wd), slots = slotsOf(u.tac.f);
  if (u.xi.length !== slots.length) fixXI(Wd, u);
  const selI = g.tsel ?? null, role = selI != null ? slots[selI][0] : null;
  const pitch = `<div class="pitch"><div class="box" style="top:0"></div><div class="box" style="bottom:0"></div>${slots.map(([r, x, y], i) => {
    const p = Wd.players[u.xi[i]];
    return `<button class="slot ${selI === i ? 'sel' : ''} ${p ? '' : 'empty'}" style="left:${x}%;top:${93 - y * .95}%" data-act="tslot" data-i="${i}">${p ? sprite(p.sp) : '<span class="spr"></span>'}<span class="nm">${p ? esc(pName(p)) : 'Vuoto'}</span><span class="rl">${r} ${p ? ovrAt(p, r) : ''}${p && (p.inj || p.ban) ? ' ⚠' : ''}</span></button>`;
  }).join('')}</div>`;
  const others = u.pl.filter(id => !u.xi.includes(id)).map(id => Wd.players[id]).sort((a, b) => (role ? ovrAt(b, role) - ovrAt(a, role) : ovr(b) - ovr(a)));
  const xiP = u.xi.filter(Boolean).map(id => Wd.players[id]);
  const opt = xiP.map(p => [p.id, pName(p)]);
  return head('Tattiche', `<span class="pill">Forza ${teamOvr(Wd, u)}</span><button class="btn" data-act="tauto">Formazione consigliata</button>`) + `<div class="grid g2">
    <div class="card" style="display:grid;gap:10px"><div class="row">
      <label class="f">Modulo${sel('tform', Object.keys(FORMATIONS).map(f => [f, f]), u.tac.f)}</label>
      <label class="f">Stile${sel('tstyle', Object.entries(STYLES).map(([k, v]) => [k, v.n]), u.tac.style)}</label></div>
      <div class="row">${Object.entries(DIALS).map(([k, v]) => `<label class="f">${{ tempo: 'Ritmo', line: 'Linea difensiva', press: 'Pressione' }[k]}${sel('tdial', v.map((l, i) => [i, l]), u.tac[k] ?? 1, `data-k="${k}"`)}</label>`).join('')}</div>
      ${pitch}<p class="mut" style="margin:0">Tocca un posto sul campo, poi un giocatore dall'elenco per metterlo lì. I numeri sono il rendimento in quel ruolo.</p></div>
    <div class="card" style="display:grid;gap:10px;align-content:start">
      <div class="row"><label class="f">Capitano${sel('trole', opt, u.tac.cap, 'data-r="cap"')}</label><label class="f">Rigori${sel('trole', opt, u.tac.pen, 'data-r="pen"')}</label><label class="f">Punizioni${sel('trole', opt, u.tac.fk, 'data-r="fk"')}</label></div>
      <h3>${selI != null ? `Chi mettere come ${ROLE_NAME[role]}?` : 'Panchina e riserve'}</h3>
      <div class="tw" style="max-height:560px"><table><thead><tr><th>Pokémon</th><th>Ruolo</th><th class="c">${role || 'Val'}</th><th>Cond</th><th></th></tr></thead><tbody>${others.map(p => {
    const onB = u.bench.includes(p.id);
    return `<tr class="${selI != null ? 'click' : ''}" ${selI != null ? `data-act="tpick" data-id="${p.id}"` : ''}><td><span class="pn">${sprite(p.sp)}<b>${esc(pName(p))}</b></span></td><td>${roleTag(natRole(p))}</td><td class="c">${ovrBox(role ? ovrAt(p, role) : ovr(p))}</td><td style="min-width:60px">${bar(p.fit, 100, fitCol(p.fit))}</td><td>${status(p)} ${selI == null ? `<button class="btn sm ${onB ? 'pri' : ''}" data-act="tbench" data-id="${p.id}" ${!available(Wd, p.id) ? 'disabled' : ''}>${onB ? '✓ Pan' : 'Pan'}</button>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div><p class="mut" style="margin:0">Panchina: ${u.bench.length}/9</p></div></div>`;
};
A.tslot = el => { const g = G(), i = +el.dataset.i; g.tsel = g.tsel === i ? null : i; rerender(); };
A.tpick = el => {
  const g = G(), u = userTeam(W()), id = +el.dataset.id;
  if (g.tsel == null) return;
  const old = u.xi[g.tsel];
  u.xi[g.tsel] = id; u.bench = u.bench.filter(x => x !== id);
  if (old != null && u.bench.length < 9 && available(W(), old)) u.bench.push(old);
  g.tsel = null; rerender();
};
A.tbench = (el, e) => { e.stopPropagation(); const u = userTeam(W()), id = +el.dataset.id; if (u.bench.includes(id)) u.bench = u.bench.filter(x => x !== id); else if (u.bench.length < 9) u.bench.push(id); else toast('La panchina è piena (9).'); rerender(); };
A.tauto = () => { const Wd = W(), u = userTeam(Wd); autoPick(Wd, u); G().tsel = null; toast('Il vice ha preparato la formazione migliore'); rerender(); };
A.tform = el => { const Wd = W(), u = userTeam(Wd); u.tac.f = el.value; autoPick(Wd, u, true); G().tsel = null; rerender(); };
A.tstyle = el => { userTeam(W()).tac.style = el.value; };
A.tdial = el => { userTeam(W()).tac[el.dataset.k] = +el.value; };
A.trole = el => { userTeam(W()).tac[el.dataset.r] = +el.value; };

// ---------- ALLENAMENTO ----------
SCREENS.allenamento = g => {
  const Wd = g.W, u = userTeam(Wd), tr = Wd.user.train, st = Wd.user.staff;
  const pl = u.pl.concat(u.yth || []).map(id => Wd.players[id]).sort((a, b) => b.pot * 3 - trSum(b) - (a.pot * 3 - trSum(a)));
  return head('Allenamento') + `<div class="grid g2"><div class="card" style="display:grid;gap:12px"><h3>Programma settimanale</h3>
    <div class="row"><label class="f">Focus${sel('trFocus', Object.entries(FOCUS).map(([k, v]) => [k, v.n]), tr.focus)}</label><label class="f">Intensità${sel('trInt', INTENSITY.map((v, i) => [i, v.n]), tr.int)}</label></div>
    <p class="mut" style="margin:0">Focus «${esc(FOCUS[tr.focus].n)}»: ${FOCUS[tr.focus].at.length ? 'allena ' + FOCUS[tr.focus].at.map(a => ATTR_NAME[a]).join(', ') : 'nessuna crescita, recupero più rapido'}. Intensità alta: più crescita, più fatica e qualche infortunio in più. I giovani crescono più in fretta; ogni giocatore ha un tetto legato al potenziale.</p>
    <p style="margin:0">Allenatore in seconda <b>${esc(st.vice.n)}</b> ${'★'.repeat(st.vice.st)}${st.vice.spec ? ` · specialista ${esc(FOCUS[st.vice.spec]?.n || st.vice.spec)}` : ''}<br>Preparatore <b>${esc(st.prep.n)}</b> ${'★'.repeat(st.prep.st)} · Fisioterapista <b>${esc(st.fisio.n)}</b> ${'★'.repeat(st.fisio.st)}<br>Centro sportivo: livello ${u.fac.tr}/5</p></div>
    <div class="card"><h3>Margini di crescita</h3><div class="tw" style="max-height:480px"><table><thead><tr><th>Pokémon</th><th class="r">Età</th><th>Pot</th><th>Crescita</th><th>Cond</th></tr></thead><tbody>${pl.map(p => `<tr class="click" data-act="player" data-id="${p.id}"><td><span class="pn">${sprite(p.sp)}<b>${esc(pName(p))}</b>${p.yt ? ' <span class="tag">GIO</span>' : ''}</span></td><td class="r">${p.age}</td><td>${stars(p.pot)}</td><td style="min-width:90px">${bar(trSum(p), p.pot * 3 + 4)}</td><td style="min-width:60px">${bar(p.fit, 100, fitCol(p.fit))}</td></tr>`).join('')}</tbody></table></div></div></div>`;
};
A.trFocus = el => { W().user.train.focus = el.value; rerender(); };
A.trInt = el => { W().user.train.int = +el.value; rerender(); };

// ---------- GIOVANILI ----------
SCREENS.giovanili = g => {
  const Wd = g.W, u = userTeam(Wd);
  return head('Giovanili', `<span class="pill">Settore giovanile: livello ${u.fac.yo}/5</span>`) + `<p class="mut" style="margin:0">Ogni estate arrivano nuovi ragazzi. A 19 anni vanno promossi in prima squadra o lasciati andare. Il responsabile delle giovanili (${'★'.repeat(Wd.user.staff.giov.st)}) migliora la qualità degli arrivi e la loro crescita.</p>` +
    ((u.yth || []).length ? squadTable(Wd, u.yth) : '<p class="mut">Nessun ragazzo nelle giovanili.</p>');
};

// ---------- CALENDARIO ----------
SCREENS.calendario = g => {
  const Wd = g.W, me = Wd.user.team;
  const past = (Wd.user.res || []).filter(r => r.s === Wd.season);
  const next = upcoming(Wd, 60);
  const row = (c, slot, h, a, score, cls = '') => `<tr class="${cls}"><td class="mut">${esc(slot)}</td><td>${esc(c)}</td><td class="r">${tLink(Wd, h, me)}</td><td class="c num"><b>${score}</b></td><td>${tLink(Wd, a, me)}</td></tr>`;
  const pre = Wd.calendar.map((s, i) => [s, i]).filter(([s, i]) => s[0] === 'P' && i >= Wd.week);
  const fr = pre.length ? `<div class="card"><h3>Amichevoli di precampionato</h3><p class="mut" style="margin:0 0 8px">Servono a dare minuti e ritmo alla rosa e portano un piccolo incasso se giochi in casa. Niente squalifiche, ma ci si può fare male.</p>${pre.map(([s]) => { const f = (Wd.fr || []).find(x => x.slot === s); return `<div class="row sp" style="padding:4px 0;border-bottom:1px solid var(--ln)"><span>${esc(slotLabel(s))}</span>${f ? `<span class="row">${tLink(Wd, f.h, me)} <span class="mut">vs</span> ${tLink(Wd, f.a, me)} <button class="btn sm ghost" data-act="frDel" data-s="${s}">Annulla</button></span>` : `<button class="btn sm" data-act="frNew" data-s="${s}">Organizza un’amichevole</button>`}</div>`; }).join('')}</div>` : '';
  return head('Calendario') + fr + `<div class="tw"><table><thead><tr><th>Turno</th><th>Competizione</th><th class="r">Casa</th><th class="c">Risultato</th><th>Trasferta</th></tr></thead><tbody>
   ${past.map(r => { const my = r.h === me ? r.hg : r.ag, ot = r.h === me ? r.ag : r.hg; return row(r.cn, slotLabel(Wd.calendar[r.w]), r.h, r.a, `<span class="${my > ot ? 'good' : my < ot ? 'bad' : ''}">${r.hg}-${r.ag}</span>${r.pen ? ` <small class="mut">(${r.pen[0]}-${r.pen[1]} rig.)</small>` : ''}`); }).join('')}
   ${next.map(f => row(Wd.comps[f.c]?.n || 'Amichevole', slotLabel(f.slot), f.h, f.a, 'vs', f.w === Wd.week ? 'me' : '')).join('')}</tbody></table></div><p class="mut" style="margin:0">Le partite delle coppe compaiono dopo ogni sorteggio.</p>`;
};

A.frNew = el => {
  const Wd = W(), u = userTeam(Wd), s = el.dataset.s, busy = new Set((Wd.fr || []).filter(f => f.slot === s).flatMap(f => [f.h, f.a]));
  const ops = Wd.teams.filter(t => t !== u && !busy.has(t.id)).sort((a, b) => (a.reg === u.reg ? 0 : 1) - (b.reg === u.reg ? 0 : 1) || Math.abs(a.div - u.div) - Math.abs(b.div - u.div) || teamOvr(Wd, b) - teamOvr(Wd, a)).slice(0, 18);
  modal(`<h3>Amichevole: ${esc(slotLabel(s))}</h3><p class="mut">Scegli l’avversario. Giochi in casa: incasso ridotto, al 40% del biglietto.</p><div class="grid g3">${ops.map(t => `<button class="card" data-act="frPick" data-s="${s}" data-id="${t.id}" style="text-align:left;cursor:pointer"><div class="row">${crest(t, 28)}<div><b>${esc(t.n)}</b><br><small class="mut">${DIV_NAME[t.div]} di ${t.reg} · forza ${teamOvr(Wd, t)}</small></div></div></button>`).join('')}</div><div class="row"><button class="btn" data-act="close">Annulla</button></div>`);
};
A.frPick = el => { const Wd = W(); (Wd.fr ||= []).push({ slot: el.dataset.s, h: Wd.user.team, a: +el.dataset.id }); closeModal(); toast('Amichevole in calendario'); rerender(); };
A.frDel = el => { const Wd = W(); Wd.fr = (Wd.fr || []).filter(f => !(f.slot === el.dataset.s && (f.h === Wd.user.team || f.a === Wd.user.team))); rerender(); };

// ---------- COMPETIZIONI ----------
function leagueTable(Wd, c, only, compact) {
  const order = sortTable(c.tab, c.teams), me = Wd.user.team;
  // zone: promozione diretta, spareggi (seconda e penultima), retrocessione diretta; in Prima le coppe
  const n = order.length, last = c.div === DIVS - 1;
  const zone = i => c.div < 0 ? '' : c.div === 0 ? (i < 3 ? 'z1' : i < 8 ? 'z2' : i === n - 2 ? 'z4' : i === n - 1 ? 'z3' : '') : (i === 0 ? 'z1' : i === 1 ? 'z4' : !last && i === n - 2 ? 'z4' : !last && i === n - 1 ? 'z3' : '');
  return `<div class="tw"><table><thead><tr><th class="r">#</th><th>Squadra</th><th class="r">G</th>${compact ? '' : '<th class="r">V</th><th class="r">N</th><th class="r">P</th><th class="r">GF</th><th class="r">GS</th>'}<th class="r">DR</th><th class="r">Pt</th>${compact ? '' : '<th>Forma</th>'}</tr></thead><tbody>${order.map((id, i) => {
    if (only && !only.includes(id)) return '';
    const r = c.tab[id];
    return `<tr class="${id === me ? 'me' : zone(i)}"><td class="r num">${i + 1}</td><td>${tLink(Wd, id, me)}</td><td class="r">${r.p}</td>${compact ? '' : `<td class="r">${r.w}</td><td class="r">${r.d}</td><td class="r">${r.l}</td><td class="r">${r.gf}</td><td class="r">${r.ga}</td>`}<td class="r">${r.gf - r.ga}</td><td class="r num"><b>${r.pts}</b></td>${compact ? '' : `<td>${r.f.slice(-5).map(x => `<span class="tag" style="background:${x === 'V' ? 'var(--good)' : x === 'S' ? 'var(--bad)' : '#666'};color:#111;padding:0 4px">${x}</span>`).join(' ')}</td>`}</tr>`;
  }).join('')}</tbody></table></div>`;
}
function scorers(Wd, teamIds, key = 'lg') {
  const set = new Set(teamIds);
  const l = Object.values(Wd.players).filter(p => set.has(p.team) && (p.st[key] || 0) > 0).sort((a, b) => (b.st[key] || 0) - (a.st[key] || 0)).slice(0, 10);
  return l.length ? `<div class="tw"><table><thead><tr><th>Marcatore</th><th>Squadra</th><th class="r">Gol</th></tr></thead><tbody>${l.map(p => `<tr class="click" data-act="player" data-id="${p.id}"><td><span class="pn">${sprite(p.sp)}<b>${esc(pName(p))}</b></span></td><td>${esc(tName(Wd, p.team))}</td><td class="r num"><b>${p.st[key]}</b></td></tr>`).join('')}</tbody></table></div>` : '<p class="mut">Nessun gol ancora.</p>';
}
function koView(Wd, rounds, divs) {
  const me = Wd.user.team;
  if (!rounds.length) return '<p class="mut">Il tabellone si comporrà dopo la fase a gironi.</p>';
  return `<div class="grid g4">${rounds.map(R => `<div><h4 style="margin-bottom:6px">${esc(R.n)}</h4>${R.ties.map(t => {
    const sc = t.l1 ? `${t.l1[0]}-${t.l1[1]}${t.l2 ? ` / ${t.l2[0]}-${t.l2[1]}` : ''}` : t.hg != null ? `${t.hg}-${t.ag}` : '';
    const pen = t.pa != null ? ` <small class="mut">(${t.pa}-${t.pb} rig.)</small>` : '';
    const line = id => `<div class="row sp" style="${t.w === id ? 'font-weight:700' : t.w != null ? 'opacity:.55' : ''};${id === me ? 'color:var(--acc)' : ''}"><span class="pn">${crest(team(Wd, id), 18)}${esc(tName(Wd, id))}</span>${divs ? `<small class="mut">${team(Wd, id).div + 1}ª div.</small>` : ''}</div>`;
    return `<div class="card" style="padding:8px;margin-bottom:6px">${line(t.a)}${line(t.b)}<small class="mut">${sc}${pen}</small></div>`;
  }).join('')}</div>`).join('')}</div>`;
}
SCREENS.competizioni = g => {
  const Wd = g.W, u = userTeam(Wd);
  const defId = u ? leagueId(u.reg, u.div) : leagueId('Kanto', 0);
  const id = g.arg && Wd.comps[g.arg] !== undefined ? g.arg : defId;
  const c = Wd.comps[id];
  const reg = c && c.reg ? c.reg : (/^[LCS]:/.test(id) ? id.split(':')[1] : null);
  const tabs = `<div class="row">${[[CL, 'Lega dei Campioni'], [EL, 'Coppa delle Regioni'], [TC, 'Coppa dei Tipi']].map(([k, l]) => `<button class="btn sm ${id === k ? 'pri' : ''}" data-act="nav" data-v="competizioni" data-arg="${k}">${l}</button>`).join('')}</div>
   <div class="row">${REGIONS.map(r => `<button class="btn sm ${reg === r ? 'pri' : ''}" data-act="nav" data-v="competizioni" data-arg="${leagueId(r, 0)}">${r}</button>`).join('')}</div>
   ${reg ? `<div class="row">${DIV_NAME.slice(0, DIVS).map((d, i) => `<button class="btn sm ${id === leagueId(reg, i) ? 'pri' : ''}" data-act="nav" data-v="competizioni" data-arg="${leagueId(reg, i)}">${d}</button>`).join('')}<button class="btn sm ${id === cupId(reg) ? 'pri' : ''}" data-act="nav" data-v="competizioni" data-arg="${cupId(reg)}">Coppa di ${reg}</button>${Wd.comps[playoffId(reg)] ? `<button class="btn sm ${id === playoffId(reg) ? 'pri' : ''}" data-act="nav" data-v="competizioni" data-arg="${playoffId(reg)}">Spareggi</button>` : ''}</div>` : ''}`;
  let body = '';
  if (!c) body = `<div class="card"><h3>Coppa dei Tipi</h3><p class="mut">Il torneo fra le 18 nazionali, una per ogni tipo principale, si gioca a fine stagione. Le convocazioni arrivano all'inizio del torneo: i migliori Pokémon di ogni tipo, ovunque giochino.</p>${Wd.hist.types.length ? `<p>Ultima vincitrice: <b>${esc(Wd.hist.types.at(-1).wn || 'Nazionale')}</b></p>` : ''}</div>`;
  else if (c.t === 'L') {
    const rounds = c.res.map((r, i) => [i, r]).filter(([, r]) => r && r.length);
    const ri = g.round ?? (rounds.length ? rounds.at(-1)[0] : 0);
    const res = c.res[ri] || [];
    body = `<h2>${esc(c.n)}</h2><div class="grid g2"><div>${leagueTable(Wd, c)}<p class="mut" style="font-size:13px">${c.div === 0 ? 'Verde: Lega dei Campioni · blu: Coppa delle Regioni · giallo: spareggio salvezza · rosso: retrocessione' : c.div < DIVS - 1 ? 'Verde: promozione diretta · giallo: spareggi (la seconda per salire, la penultima per restare) · rosso: retrocessione' : 'Verde: promozione diretta · giallo: spareggio promozione'}</p></div>
     <div class="grid" style="align-content:start"><div class="card"><div class="row sp"><h3>Giornata ${ri + 1}</h3><div class="row"><button class="btn sm" data-act="round" data-d="-1">◂</button><button class="btn sm" data-act="round" data-d="1">▸</button></div></div>
     ${res.length ? `<table><tbody>${res.map(m => `<tr><td class="r">${esc(tName(Wd, m.h))}</td><td class="c num"><b>${m.hg}-${m.ag}</b></td><td>${esc(tName(Wd, m.a))}</td></tr>`).join('')}</tbody></table>` : `<table><tbody>${(c.rounds[ri] || []).map(([h, a]) => `<tr><td class="r">${esc(tName(Wd, h))}</td><td class="c mut">vs</td><td>${esc(tName(Wd, a))}</td></tr>`).join('')}</tbody></table>`}</div>
     <div class="card"><h3>Marcatori</h3>${scorers(Wd, c.teams)}</div></div></div>`;
  } else if (c.t === 'S') body = `<h2>${esc(c.n)}</h2><p class="mut">La penultima di ogni divisione sfida la seconda della divisione sotto, andata e ritorno: l'andata si gioca in casa della squadra della divisione inferiore. Con il risultato complessivo in parità si tirano i rigori. Chi vince gioca la prossima stagione nella divisione superiore.</p>${koView(Wd, [{ n: 'Spareggi', ties: c.ko[0].ties }], true)}`;
  else if (c.t === 'K') body = `<h2>${esc(c.n)}</h2><p class="mut">Tutti i ${c.teams.length} club della regione, gara secca e sorteggio libero: gioca in casa la squadra di divisione più bassa. Le ultime 16 partono dal turno preliminare.</p>${koView(Wd, c.rounds.slice().reverse(), true)}`;
  else {
    body = `<h2>${esc(c.n)}</h2><h3>Fase a gironi</h3><div class="grid g3">${c.groups.map((gr, i) => `<div class="card" style="padding:10px"><h4>Gruppo ${String.fromCharCode(65 + i)}</h4>${leagueTable(Wd, { ...gr, div: -1 }, null, true)}</div>`).join('')}</div><h3>Eliminazione diretta</h3>${koView(Wd, c.ko)}`;
    if (c.nat) body += `<h3>Le nazionali</h3><div class="grid g4">${Wd.nat.map(t => `<button class="card" style="text-align:left;cursor:pointer" data-act="natTeam" data-id="${t.id}"><div class="row">${crest(t, 30)}<b>${esc(t.n)}</b></div><span class="mut">Forza ${t.rep} · ${esc(t.tac.f)}</span></button>`).join('')}</div>`;
  }
  return head('Competizioni') + tabs + body;
};
A.round = el => { const g = G(), c = W().comps[g.arg || leagueId(userTeam(W())?.reg || 'Kanto', userTeam(W())?.div || 0)]; const n = c.rounds.length; const cur = g.round ?? Math.max(0, c.res.filter(r => r && r.length).length - 1); g.round = Math.max(0, Math.min(n - 1, cur + +el.dataset.d)); rerender(); };
A.natTeam = el => {
  const Wd = W(), t = team(Wd, +el.dataset.id), sl = slotsOf(t.tac.f);
  modal(`<div class="row">${crest(t, 48)}<h2>${esc(t.n)}</h2></div><p class="mut">Modulo ${esc(t.tac.f)} · forza ${t.rep}</p><div class="tw"><table><thead><tr><th>Pokémon</th><th>Club</th><th>Ruolo</th><th class="c">Val</th></tr></thead><tbody>${t.pl.map(id => Wd.players[id]).filter(Boolean).map(p => { const i = t.xi.indexOf(p.id); return `<tr class="click" data-act="player" data-id="${p.id}"><td><span class="pn">${sprite(p.sp)}<b>${esc(pName(p))}</b>${i >= 0 ? ' <span class="tag" style="background:#1d5f32">XI</span>' : ''}</span></td><td>${esc(tName(Wd, p.team))}</td><td>${roleTag(i >= 0 ? sl[i][0] : natRole(p))}</td><td class="c">${ovrBox(i >= 0 ? ovrAt(p, sl[i][0]) : ovr(p))}</td></tr>`; }).join('')}</tbody></table></div>`);
};

// ---------- MERCATO ----------
SCREENS.mercato = g => {
  const Wd = g.W, u = userTeam(Wd), f = g.mf || (g.mf = { reg: 'Tutte', role: 'Tutti', max: Math.max(1, Math.round(u.bal)), min: 0, age: 40, fa: false, q: '' });
  let l = (f.fa ? Wd.fa : Wd.teams.filter(t => t !== u && (f.reg === 'Tutte' || t.reg === f.reg)).flatMap(t => t.pl)).map(id => Wd.players[id]).filter(p => p && p.team !== u.id);
  if (f.fa && f.reg !== 'Tutte') l = l.filter(p => p.from === f.reg);
  if (f.ls) l = l.filter(p => p.list || p.loanList);
  if (f.role !== 'Tutti') l = l.filter(p => natRole(p) === f.role);
  if (f.q) { const q = f.q.toLowerCase(); l = l.filter(p => SPECIES[p.sp].n.toLowerCase().includes(q)); }
  l = l.filter(p => p.age <= f.age && value(p) <= f.max && ovr(p) >= f.min);
  l.sort((a, b) => ovr(b) - ovr(a)); const total = l.length; l = l.slice(0, 120);
  const listed = u.pl.map(id => Wd.players[id]).filter(p => p.list);
  return head('Mercato', `<span class="pill ${windowOpen(Wd) ? 'good' : 'bad'}">${windowOpen(Wd) ? 'Finestra aperta' : 'Finestra chiusa'}</span><span class="pill">Budget mercato <b>${money(Wd.user.tb ?? u.bal)}</b></span><span class="pill">Stipendi ${money(wageBill(Wd, u))} su ${money(Wd.user.wb ?? 0)}</span><span class="pill">Rosa ${u.pl.length}/${SQUAD_MAX}</span>`) +
    `<div class="card row" style="align-items:flex-end">
      <label class="f">Cerca<input type="text" value="${esc(f.q)}" data-ch="mfq" placeholder="Nome del Pokémon"></label>
      <label class="f">Regione${sel('mf', [['Tutte', 'Tutte'], ...REGIONS.map(r => [r, r + ` (osservatori ${Math.round(Wd.user.kn[r])}%)`])], f.reg, 'data-k="reg"')}</label>
      <label class="f">Ruolo${sel('mf', [['Tutti', 'Tutti'], ...ROLES.map(r => [r, ROLE_NAME[r]])], f.role, 'data-k="role"')}</label>
      <label class="f">Valore max (M)<input type="number" min="0" value="${f.max}" data-ch="mf" data-k="max"></label>
      <label class="f">Valutazione min<input type="number" min="0" max="99" value="${f.min}" data-ch="mf" data-k="min"></label>
      <label class="f">Età max<input type="number" min="15" max="45" value="${f.age}" data-ch="mf" data-k="age"></label>
      <button class="btn ${f.fa ? 'pri' : ''}" data-act="mfa">Solo svincolati</button><button class="btn ${f.ls ? 'pri' : ''}" data-act="mfl">Solo in vendita</button><button class="btn ghost" data-act="nav" data-v="trasferimenti">Centro trasferimenti</button></div>
    <p class="mut" style="margin:0">${total} giocatori trovati${total > 120 ? ', mostro i primi 120' : ''}. Nelle regioni poco osservate la valutazione è una forbice: manda l'osservatore dalla schermata Staff.</p>
    <div class="tw" style="max-height:640px"><table><thead><tr><th>Pokémon</th><th>Club</th><th>Ruolo</th><th class="r">Età</th><th class="c">Val</th><th>Pot</th><th class="r">Valore</th><th class="r">Stip.</th></tr></thead><tbody>${l.map(p => `<tr class="click" data-act="player" data-id="${p.id}"><td><span class="pn">${sprite(p.sp)}<b>${esc(pName(p))}</b></span></td><td>${p.team >= 0 ? esc(tName(Wd, p.team)) : '<span class="mut">Svincolato</span>'}</td><td>${roleTag(natRole(p))}</td><td class="r">${p.age}</td><td class="c">${ovrShown(Wd, p)}</td><td>${potShown(Wd, p)}</td><td class="r">${know(Wd, p) >= 40 ? money(value(p)) : '?'}</td><td class="r">${money(p.con.w)}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><h3>I tuoi giocatori in vendita</h3>${listed.length ? listed.map(p => `<span class="pill" data-act="player" data-id="${p.id}" style="cursor:pointer">${esc(pName(p))} · ${money(p.list)}</span>`).join(' ') : '<p class="mut" style="margin:0">Nessuno. Metti in vendita un giocatore dalla sua scheda: le offerte arriveranno nella posta.</p>'}</div>`;
};
A.mf = el => { const f = G().mf; const k = el.dataset.k; f[k] = ['max', 'min', 'age'].includes(k) ? +el.value : el.value; rerender(); };
A.mfq = el => { G().mf.q = el.value.trim(); rerender(); };
A.mfa = () => { G().mf.fa = !G().mf.fa; rerender(); };
A.mfl = () => { G().mf.ls = !G().mf.ls; rerender(); };

// ---------- CENTRO TRASFERIMENTI ----------
const TXK = { t: 'Trasferimento', f: 'Svincolato', l: 'Prestito', r: 'Fine prestito', x: 'Svincolato dal club' };
SCREENS.trasferimenti = g => {
  const Wd = g.W, f = g.tc || (g.tc = { tab: 'uff', reg: 'Tutte' });
  const inReg = id => f.reg === 'Tutte' || (id >= 0 && Wd.teams[id]?.reg === f.reg);
  const tn = id => id >= 0 ? tLink(Wd, id, Wd.user.team) : '<span class="mut">svincolati</span>';
  const pl = (id, sp) => { const p = Wd.players[id]; return p && !p.retired ? `<span class="pn" data-act="player" data-id="${id}" style="cursor:pointer">${sprite(sp)}<b>${esc(SPECIES[sp].n)}</b></span>` : `<span class="pn">${sprite(sp)}<b>${esc(SPECIES[sp].n)}</b></span>`; };
  const tx = (Wd.tx || []).filter(e => e.s === Wd.season && (inReg(e.from) || inReg(e.to)));
  let body = '';
  if (f.tab === 'uff' || f.tab === 'pre') {
    const l = tx.filter(e => f.tab === 'uff' ? (e.k === 't' || e.k === 'f') : (e.k === 'l' || e.k === 'r')).slice(0, 200);
    body = `<div class="tw" style="max-height:640px"><table><thead><tr><th>Quando</th><th>Pokémon</th><th class="c">Val</th><th>Da</th><th>A</th><th class="r">Cifra</th></tr></thead><tbody>${l.map(e => `<tr><td class="mut">${esc(slotLabel(Wd.calendar[e.w] || ''))}</td><td>${pl(e.p, e.sp)}</td><td class="c num">${e.o ?? ''}</td><td>${tn(e.from)}</td><td>${tn(e.to)}</td><td class="r">${e.k === 't' ? money(e.fee) : e.k === 'l' ? (e.fee ? 'prestito · ' + money(e.fee) : 'prestito') : TXK[e.k]}</td></tr>`).join('') || '<tr><td colspan="6" class="mut">Nessun movimento.</td></tr>'}</tbody></table></div>`;
  } else if (f.tab === 'voci') {
    const l = (Wd.rum || []).filter(r => r.s === Wd.season && (inReg(r.from) || inReg(r.to))).slice(0, 100);
    const st = { voce: '<span class="tag" style="background:#8a6d00">Trattativa in corso</span>', fatto: '<span class="tag" style="background:var(--good)">Affare fatto</span>', saltato: '<span class="tag" style="background:var(--bad)">Saltato</span>' };
    body = `<div class="tw" style="max-height:640px"><table><thead><tr><th>Quando</th><th>Voce</th><th class="r">Cifra</th><th>Esito</th></tr></thead><tbody>${l.map(r => { const p = Wd.players[r.p]; return `<tr><td class="mut">${esc(slotLabel(Wd.calendar[r.w] || ''))}</td><td>${p ? pl(r.p, p.sp) : '?'} <span class="mut">da</span> ${tn(r.from)} <span class="mut">a</span> ${tn(r.to)}</td><td class="r">${money(r.fee)}</td><td>${st[r.st]}</td></tr>`; }).join('') || '<tr><td colspan="4" class="mut">Nessuna voce.</td></tr>'}</tbody></table></div>`;
  } else {
    const all = (Wd.tx || []).filter(e => e.k === 't' && (inReg(e.from) || inReg(e.to))).sort((a, b) => b.fee - a.fee).slice(0, 30);
    const spent = {}; for (const e of tx) if (e.k === 't') { spent[e.to] = (spent[e.to] || 0) + e.fee; spent[e.from] = (spent[e.from] || 0) - e.fee; }
    const top = Object.entries(spent).sort((a, b) => b[1] - a[1]);
    body = `<div class="grid g2"><div class="card"><h3>Gli acquisti più cari</h3><div class="tw"><table><tbody>${all.map(e => `<tr><td class="mut">${e.s}</td><td>${pl(e.p, e.sp)}</td><td>${tn(e.to)}</td><td class="r">${money(e.fee)}</td></tr>`).join('')}</tbody></table></div></div>
      <div class="card"><h3>Saldo del mercato in stagione</h3><div class="tw"><table><tbody>${[...top.slice(0, 8), ...top.slice(-8).reverse()].map(([id, v]) => `<tr><td>${tn(+id)}</td><td class="r ${v > 0 ? 'bad' : 'good'}">${v > 0 ? 'spesi ' + money(v) : 'incassati ' + money(-v)}</td></tr>`).join('')}</tbody></table></div></div></div>`;
  }
  const n = k => tx.filter(e => k.includes(e.k)).length;
  return head('Centro trasferimenti', `<span class="pill ${windowOpen(Wd) ? 'good' : 'bad'}">${windowOpen(Wd) ? 'Finestra aperta' : 'Finestra chiusa'}</span>`) +
    `<div class="row">${[['uff', `Ufficiali (${n('tf')})`], ['voci', 'Voci di mercato'], ['pre', `Prestiti (${n('l')})`], ['rec', 'Record']].map(([k, l]) => `<button class="btn sm ${f.tab === k ? 'pri' : ''}" data-act="tcTab" data-k="${k}">${l}</button>`).join('')}
    <label class="f" style="margin-left:auto">Regione${sel('tcReg', [['Tutte', 'Tutte'], ...REGIONS.map(r => [r, r])], f.reg)}</label></div>
    <p class="mut" style="margin:0">I club si muovono nelle finestre di mercato: precampionato e giornate 9-11. I colpi più grossi passano prima dalle voci e si chiudono, o saltano, la settimana dopo. I prestiti durano fino a fine stagione.</p>${body}`;
};
A.tcTab = el => { G().tc.tab = el.dataset.k; rerender(); };
A.tcReg = el => { G().tc.reg = el.value; rerender(); };

// ---------- STAFF ----------
SCREENS.staff = g => {
  const Wd = g.W, st = Wd.user.staff;
  const desc = { vice: 'Rende l’allenamento più efficace; se specialista, ancora di più nel suo focus.', prep: 'Aiuta la crescita fisica e il recupero.', fisio: 'Riduce la durata degli infortuni e accelera il recupero.', scout: 'Ogni settimana aumenta la conoscenza della regione osservata.', giov: 'Migliora la qualità dei nuovi arrivi nelle giovanili e la loro crescita.' };
  return head('Staff') + `<div class="grid g3">${Object.entries(STAFF_ROLES).map(([k, n]) => `<div class="card"><h4>${n}</h4><h3>${esc(st[k].n)}</h3><p style="margin:4px 0"><span class="stars">${'★'.repeat(st[k].st)}</span><span class="mut">${'☆'.repeat(5 - st[k].st)}</span>${st[k].spec ? ` · specialista ${esc(FOCUS[st[k].spec]?.n || st[k].spec)}` : ''}</p><p class="mut" style="margin:0;font-size:14px">${desc[k]}</p><p class="mut" style="margin:4px 0 0">Stipendio ${money(st[k].w)}/anno</p>${courseBox(Wd, k)}</div>`).join('')}</div>
   <div class="card"><h3>Osservatori</h3><div class="row"><label class="f">Regione da osservare${sel('scoutReg', REGIONS.map(r => [r, r]), Wd.user.scoutReg)}</label></div>
   <div class="grid g4" style="margin-top:10px">${REGIONS.map(r => `<div><div class="row sp"><span>${r}</span><b>${Math.round(Wd.user.kn[r])}%</b></div>${bar(Wd.user.kn[r])}</div>`).join('')}</div></div>
   <div class="card"><h3>Mercato dello staff</h3><p class="mut" style="margin:0 0 8px">Assumere un nuovo membro sostituisce l'attuale, con una buonuscita pari a metà del suo stipendio.</p><div class="tw"><table><thead><tr><th>Nome</th><th>Ruolo</th><th>Qualità</th><th>Specialità</th><th class="r">Stipendio</th><th></th></tr></thead><tbody>${Wd.user.staffMarket.map((s, i) => `<tr><td>${esc(s.n)}</td><td>${STAFF_ROLES[s.role]}</td><td class="stars">${'★'.repeat(s.st)}</td><td>${s.spec ? esc(FOCUS[s.spec]?.n || s.spec) : ''}</td><td class="r">${money(s.w)}</td><td><button class="btn sm" data-act="hire" data-i="${i}">Assumi</button></td></tr>`).join('')}</tbody></table></div></div>`;
};
function courseBox(Wd, k) {
  const s = Wd.user.staff[k], c = Wd.user.course;
  if (c && c.role === k) return `<div style="margin-top:8px"><div class="row sp"><small>Corso di aggiornamento</small><small>${c.left} sett. alla fine</small></div>${bar(c.tot - c.left, c.tot, 'var(--acc)')}</div>`;
  if (s.st >= 5) return '<p class="mut" style="margin:6px 0 0"><small>Già al massimo livello.</small></p>';
  return `<div class="row" style="margin-top:8px"><button class="btn sm" data-act="course" data-k="${k}" ${c ? 'disabled title="C’è già un corso in corso"' : ''}>Corso di aggiornamento · ${money(courseCost(s.st))}</button><small class="mut">${courseWeeks(s.st)} sett., poi ${'★'.repeat(s.st + 1)}</small></div>`;
}
A.course = el => {
  const Wd = W(), u = userTeam(Wd), k = el.dataset.k, s = Wd.user.staff[k], cost = courseCost(s.st);
  if (Wd.user.course) return toast('C’è già un membro dello staff in formazione');
  if (u.bal < cost) return toast('Non hai abbastanza soldi in cassa');
  u.bal -= cost; u.season.exp.Staff = (u.season.exp.Staff || 0) + cost;
  Wd.user.course = { role: k, left: courseWeeks(s.st), tot: courseWeeks(s.st), cost };
  toast(`${s.n} parte per il corso: ${courseWeeks(s.st)} settimane`); rerender();
};
A.scoutReg = el => { W().user.scoutReg = el.value; toast('Osservatore inviato in ' + el.value); };
A.hire = el => {
  const Wd = W(), s = Wd.user.staffMarket[+el.dataset.i], u = userTeam(Wd), old = Wd.user.staff[s.role];
  const cost = old.w * .5; u.bal -= cost; u.season.exp.Staff = (u.season.exp.Staff || 0) + cost;
  Wd.user.staff[s.role] = s; Wd.user.staffMarket.splice(+el.dataset.i, 1, makeStaff(s.role, Math.max(1, Math.min(5, s.st + (Math.random() < .5 ? -1 : 0)))));
  toast(`${s.n} è il nuovo ${STAFF_ROLES[s.role].toLowerCase()}`); rerender();
};

// ---------- FINANZE ----------
SCREENS.finanze = g => {
  const Wd = g.W, u = userTeam(Wd), inc = u.season.inc, exp = u.season.exp;
  const ti = Object.values(inc).reduce((a, b) => a + b, 0), te = Object.values(exp).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...Object.values(inc), ...Object.values(exp));
  const rows = (o, col) => Object.entries(o).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="attr" style="grid-template-columns:110px 1fr 80px"><span>${esc(k)}</span>${bar(v, max, col)}<b class="r num">${money(v)}</b></div>`).join('') || '<p class="mut">Nulla finora.</p>';
  const wages = u.pl.concat(u.yth || []).reduce((s, id) => s + Wd.players[id].con.w, 0), staff = Object.values(Wd.user.staff).reduce((s, x) => s + x.w, 0);
  return head('Finanze', `<span class="pill">Saldo <b class="${u.bal < 0 ? 'bad' : ''}">${money(u.bal)}</b></span>`) + `<div class="grid g2">
    <div class="card"><h3>Entrate della stagione · ${money(ti)}</h3>${rows(inc, 'var(--good)')}</div>
    <div class="card"><h3>Uscite della stagione · ${money(te)}</h3>${rows(exp, 'var(--bad)')}</div>
    <div class="card"><h3>Previsioni annue</h3><p style="margin:0">Diritti TV ${money(TV[u.div])} · sponsor ${money(Wd.user.sponsor ? Wd.user.sponsor.fixed : u.sponsor)}${Wd.user.sponsor?.bonus ? ` (+${money(Wd.user.sponsor.bonus)} ${esc(Wd.user.sponsor.cond)})` : ''}<br>Stipendi giocatori ${money(wages)} · staff ${money(staff)}</p><p class="mut" style="margin:8px 0 0">Con il saldo sotto zero si pagano interessi ogni settimana e la dirigenza perde pazienza.</p></div>
    <div class="card"><h3>Budget della dirigenza</h3><p style="margin:0">Mercato <b>${money(Wd.user.tb ?? 0)}</b> · stipendi <b>${money(wageBill(Wd, u))}</b> su <b>${money(Wd.user.wb ?? 0)}</b> l’anno</p>
      <p class="mut" style="margin:6px 0">La dirigenza fissa i due budget a inizio stagione. Il 75% di ogni cessione torna sul budget del mercato. Puoi spostare fondi: 1 M di mercato vale 300 mila ₽ l’anno di stipendi.</p>
      <div class="row"><button class="btn sm" data-act="shiftB" data-d="1">Mercato → stipendi</button><button class="btn sm" data-act="shiftB" data-d="-1">Stipendi → mercato</button></div></div>
    <div class="card"><h3>Prestito bancario</h3>${u.debt ? `<p style="margin:0">Da restituire <b>${money(u.debt.left)}</b>, rata settimanale ${money(u.debt.rate)}.</p><div class="row" style="margin-top:8px"><button class="btn sm" data-act="repay" ${u.bal < u.debt.left ? 'disabled' : ''}>Estingui ora</button></div>` : `<p class="mut" style="margin:0 0 8px">La banca presta fino a ${money(loanMax(u))}, da restituire in una stagione con l’8% di interessi. Il prestito va in cassa, non nel budget del mercato: serve a uscire dal rosso o a pagare i lavori.</p><div class="row">${[1, 3, 5, 10, 20, 40].filter(v => v <= loanMax(u)).map(v => `<button class="btn sm" data-act="borrow" data-v="${v}">${money(v)}</button>`).join('')}</div>`}</div>
    ${prizeCard(Wd, u)}
    <div class="card"><h3>Strutture</h3><p style="margin:0">Manutenzione ${money(upkeepYear(u))} l’anno · merchandising circa ${money(merchYear(Wd, u))} l’anno${u.proj ? `<br>Cantiere aperto: <b>${FAC[u.proj.k].n}</b>, ancora ${u.proj.left} settimane` : ''}</p><div class="row" style="margin-top:8px"><button class="btn sm" data-act="nav" data-v="societa">Vai alle strutture</button></div></div></div>`;
};

// premi in palio e contributo della società
function prizeCard(Wd, u) {
  const d = u.div, c = Wd.comps[leagueId(u.reg, d)], pos = c ? sortTable(c.tab, c.teams).indexOf(u.id) + 1 : 0;
  const P = PRIZE_POS[d], cells = P.map((v, i) => `<td class="num ${i + 1 === pos ? 'good' : ''}" title="${i + 1}° posto"><small class="mut">${i + 1}°</small><br>${money(v)}</td>`).join('');
  const parach = d < DIVS - 1 ? Math.round((TV[d] - TV[d + 1]) * .5 * 10) / 10 : 0;
  const euro = id => `${money(EURO_PRIZE[id].join)} per l’accesso, ${money(EURO_PRIZE[id].win)} a vittoria nei gironi, poi ${EURO_PRIZE[id].ko.map(money).join(' / ')} per quarti, semifinale e finale vinti (${money(EURO_RUNNER[id])} al finalista)`;
  return `<div class="card" style="grid-column:1/-1"><h3>Premi e contributi</h3>
    <p style="margin:0">Contributo della società quest’anno: <b>${money(u.grant || 0)}</b>. In ${DIV_NAME[d]} va da ${money(boardGrant(d, 10))} a ${money(boardGrant(d, 1))} secondo il piazzamento dell’anno prima${pos ? ` · con il ${pos}° posto attuale sarebbe ${money(boardGrant(d, pos))}` : ''}.</p>
    <p class="mut" style="margin:4px 0 8px"><small>Contributo massimo per divisione: ${BOARD.slice(0, DIVS).map((v, i) => `${DIV_NAME[i]} ${money(boardGrant(i, 1))}`).join(' · ')}</small></p>
    <b>Premi per il piazzamento in ${DIV_NAME[d]}</b> <small class="mut">(pagati a fine campionato)</small>
    <div style="overflow-x:auto"><table><tbody><tr>${cells}</tr></tbody></table></div>
    <p style="margin:8px 0 0"><small>${d > 0 ? `Promozione: bonus di ${money(PROMO_BONUS[d - 1])}. ` : ''}${parach ? `Retrocessione: paracadute di ${money(parach)}. ` : ''}</small></p>
    <p style="margin:6px 0 0"><small><b>Coppa di ${esc(u.reg)}</b>: ${CUP_PRIZE.map((v, i) => `${esc(['preliminare', 'sedicesimi', 'ottavi', 'quarti', 'semifinale', 'finale'][i])} ${money(v)}`).join(' · ')} per ogni turno superato (${money(CUP_RUNNER)} al finalista)<br>
    <b>${esc(Wd.comps[CL]?.n || 'Lega dei Campioni')}</b>: ${euro(CL)}<br><b>${esc(Wd.comps[EL]?.n || 'Coppa delle Regioni')}</b>: ${euro(EL)}</small></p></div>`;
}
const loanMax = u => Math.max(1, Math.round(TV[u.div] * .6 + u.rep / 10));
A.shiftB = el => { const Wd = W(); if (Wd.user.tb == null) return; if (!shiftBudget(Wd, +el.dataset.d)) return toast(+el.dataset.d > 0 ? 'Il budget del mercato è sotto 1 M' : 'Gli stipendi attuali superano già quel limite'); rerender(); };
A.borrow = el => {
  const Wd = W(), u = userTeam(Wd), v = +el.dataset.v;
  if (u.debt) return; const tot = Math.round(v * 1.08 * 100) / 100;
  u.bal += v; u.season.inc.Prestiti = (u.season.inc.Prestiti || 0) + v; u.debt = { left: tot, rate: Math.round(tot / 45 * 1000) / 1000 };
  msg(Wd, 'board', 'Prestito bancario ottenuto', `La banca ha versato ${money(v)}. Restituirai ${money(tot)} in rate settimanali.`); toast('Prestito ottenuto'); rerender();
};
A.repay = () => { const Wd = W(), u = userTeam(Wd); if (!u.debt || u.bal < u.debt.left) return; u.bal -= u.debt.left; u.season.exp['Rate del prestito'] = (u.season.exp['Rate del prestito'] || 0) + u.debt.left; u.debt = null; toast('Prestito estinto'); rerender(); };

// ---------- STRUTTURE ----------
const facLvl = (t, k) => `<span class="lvl">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= t.fac[k] ? 'on' : ''}"></i>`).join('')}</span>`;
function facEffect(t, k, l) {
  switch (k) {
    case 'st': return `${l === t.fac.st ? `${t.stad.toLocaleString('it-IT')} posti` : `almeno ${Math.max(t.stad, CAP[l - 1]).toLocaleString('it-IT')} posti`} · biglietti +${(l - 1) * 6}%`;
    case 'tr': return `crescita in allenamento ×${(.85 + l / 5 * .45).toFixed(2)} · infortuni in allenamento ×${(1.3 - .1 * l).toFixed(1)}`;
    case 'md': return `durata infortuni ×${(1.12 - .04 * l).toFixed(2)} · recupero +${l * 5}%`;
    case 'yo': return `giovani più forti (+${l * 2} di qualità) · ${l >= 4 ? 'fino a 4' : l >= 2 ? 'fino a 3' : 'fino a 2'} arrivi l’anno`;
    case 'lab': return `conoscenza degli osservatori ×${(.7 + l * .12).toFixed(2)} a settimana`;
    case 'mkt': return `vendite ×${l} rispetto al livello 1`;
  }
}
SCREENS.societa = g => {
  const Wd = g.W, u = userTeam(Wd);
  const cards = FAC_KEYS.map(k => {
    const l = u.fac[k], to = l + 1, why = canBuild(u, k), here = u.proj && u.proj.k === k;
    const pr = here ? `<div style="margin-top:8px"><div class="row sp"><small>Cantiere: livello ${u.proj.to}</small><small>${u.proj.left} sett. alla fine</small></div>${bar(u.proj.tot - u.proj.left, u.proj.tot, 'var(--acc)')}</div>` : '';
    const next = l < 5 ? `<p class="mut" style="margin:6px 0 0"><small>Livello ${to}: ${facEffect(u, k, to)}<br>Costo ${money(facCost(k, to))} · ${facWeeks(k, to)} settimane · manutenzione ${money(facUpkeep(k, to))} l’anno</small></p>` : '<p class="mut" style="margin:6px 0 0"><small>Livello massimo raggiunto.</small></p>';
    return `<div class="card fac"><div class="row sp"><h3 style="margin:0">${FAC[k].ic} ${FAC[k].n}</h3>${facLvl(u, k)}</div>
      <p style="margin:6px 0 0"><small>${FAC[k].d}</small></p>
      <p style="margin:6px 0 0"><small>Ora: ${facEffect(u, k, l)}${k === 'st' && here ? ` (${seats(u).toLocaleString('it-IT')} durante i lavori)` : ''}</small></p>${next}${pr}
      ${l < 5 && !here ? `<div class="row" style="margin-top:8px"><button class="btn sm ${why ? '' : 'pri'}" data-act="build" data-k="${k}" ${why ? `disabled title="${esc(why)}"` : ''}>${why && why !== 'Budget insufficiente' ? esc(why) : 'Avvia lavori · ' + money(facCost(k, to))}</button></div>` : ''}</div>`;
  }).join('');
  return head('Strutture', `<span class="pill">Saldo <b class="${u.bal < 0 ? 'bad' : ''}">${money(u.bal)}</b></span><span class="pill">Manutenzione ${money(upkeepYear(u))}/anno</span>`) +
    `<p class="mut" style="margin:0">Un cantiere per volta: si paga all’avvio e la struttura sale di livello a lavori finiti. Ogni livello costa anche in manutenzione, ogni settimana. Durante i lavori allo stadio entra solo l’80% del pubblico.</p><div class="grid g3">${cards}</div>`;
};
A.build = el => {
  const Wd = W(), u = userTeam(Wd), k = el.dataset.k, why = canBuild(u, k);
  if (why) return toast(why);
  const to = u.fac[k] + 1;
  modal(`<h3>${FAC[k].ic} ${FAC[k].n}: livello ${to}</h3><p>Costo <b>${money(facCost(k, to))}</b>, pagati subito. Lavori per <b>${facWeeks(k, to)} settimane</b>. Poi la manutenzione sale a ${money(facUpkeep(k, to))} l’anno.</p><p class="mut">${facEffect(u, k, to)}</p><div class="row"><button class="btn pri" data-act="buildOk" data-k="${k}">Avvia i lavori</button><button class="btn" data-act="close">Annulla</button></div>`);
};
A.buildOk = el => {
  const Wd = W(), u = userTeam(Wd), k = el.dataset.k;
  if (canBuild(u, k)) { closeModal(); return toast(canBuild(u, k)); }
  startProj(u, k); closeModal();
  msg(Wd, 'board', `Cantiere aperto: ${FAC[k].n}`, `I lavori dureranno ${u.proj.tot} settimane.`);
  toast('Lavori avviati'); rerender();
};

// ---------- CLUB ----------
SCREENS.club = g => {
  const Wd = g.W, id = g.arg != null && Wd.teams[+g.arg] ? +g.arg : Wd.user.team;
  const t = Wd.teams[id]; if (!t) return SCREENS.lavoro(g);
  const mine = id === Wd.user.team;
  const tro = [...Wd.hist.champions, ...Wd.hist.cups, ...Wd.hist.euro].filter(e => e.w === id);
  return head(`<span class="row">${crest(t, 56)} ${esc(t.n)}</span>`) + `<div class="grid g2"><div class="card row" style="align-items:flex-start">${kit(t, 56)}<p style="margin:0">${DIV_NAME[t.div]} di ${t.reg} · ${esc(t.city)}<br>${esc(t.sn || 'Stadio')} da ${t.stad.toLocaleString('it-IT')} posti${t.fy ? ` · fondato nel ${t.fy}` : ''} · reputazione ${t.rep} · allenatore ${esc(t.mgr?.n || '—')}<br>Forza ${teamOvr(Wd, t)} · modulo ${esc(t.tac.f)}${mine ? '' : ` · budget ${money(t.bal)}`}</p></div>
    <div class="card"><h3>Strutture</h3>${FAC_KEYS.map(k => `<div class="row sp"><span>${FAC[k].ic} ${FAC[k].n}${t.proj && t.proj.k === k ? ' <small class="mut">(lavori in corso)</small>' : ''}</span>${facLvl(t, k)}</div>`).join('')}</div>
    <div class="card"><h3>Bacheca</h3>${tro.length ? tro.map(e => `<span class="pill">🏆 ${esc(e.n)} ${e.s}</span>`).join(' ') : '<p class="mut" style="margin:0">Ancora nessun trofeo.</p>'}</div></div>` +
    (mine ? '' : squadTable(Wd, t.pl, { team: t }));
};
A.club = el => { G().view = 'club'; G().arg = el.dataset.id; closeModal(); rerender(); };

// ---------- CARRIERA E LAVORO ----------
SCREENS.lavoro = g => {
  const Wd = g.W, u = Wd.user;
  const vac = Wd.vac.filter(v => !v.pending || Wd.week - v.since > 0).map(v => Wd.teams[v.team]).filter(t => t && !(t.mgr && t.mgr.user));
  return head('Carriera') + `<div class="grid g2"><div class="card"><h3>${esc(u.name)}</h3><p style="margin:0">Reputazione <b>${u.rep}</b>/99 ${bar(u.rep, 99)}</p>${u.team == null ? '<p class="bad">Sei senza squadra: candidati per una panchina libera e premi Continua per far passare le settimane.</p>' : ''}
    <h4 style="margin-top:12px">Storico</h4>${u.hist.length ? `<table><tbody>${u.hist.map(h => `<tr><td>S${h.s}</td><td>${esc(h.n)}</td><td>${h.pos ? h.pos + 'º · ' + esc(h.obj) : ''}</td><td class="${h.ok ? 'good' : h.end ? 'bad' : ''}">${h.end || (h.ok ? 'obiettivo raggiunto' : 'obiettivo mancato')}</td></tr>`).join('')}</tbody></table>` : '<p class="mut">La prima stagione è in corso.</p>'}</div>
    <div class="card"><h3>Panchine libere</h3>${vac.length ? vac.map(t => `<div class="row sp" style="padding:6px 0;border-bottom:1px solid var(--ln)"><span class="row">${crest(t, 26)}<span><b>${esc(t.n)}</b><br><small class="mut">${DIV_NAME[t.div]} di ${t.reg} · reputazione ${t.rep}</small></span></span>${u.apps.some(a => a.team === t.id) ? '<span class="tag">Candidato</span>' : `<button class="btn sm" data-act="apply" data-id="${t.id}">Candidati</button>`}</div>`).join('') : '<p class="mut" style="margin:0">Nessuna panchina libera al momento.</p>'}
    ${u.team != null ? `<button class="btn sm danger" data-act="resign" style="margin-top:10px">Dimettiti</button>` : ''}</div></div>`;
};
A.apply = el => { applyJob(W(), +el.dataset.id); toast('Candidatura inviata: la risposta arriverà nella posta'); rerender(); };
A.resign = () => modal(`<h3>Dimettersi?</h3><p>Lascerai la panchina subito e perderai un po' di reputazione.</p><div class="row"><button class="btn danger" data-act="resignOk">Mi dimetto</button><button class="btn" data-act="close">Annulla</button></div>`);
A.resignOk = () => { const Wd = W(); sack(Wd, 'Hai rassegnato le dimissioni.'); Wd.user.hist.at(-1).end = 'dimesso'; closeModal(); G().view = 'lavoro'; rerender(); };

// ---------- ALBO D'ORO ----------
SCREENS.mondo = g => {
  const Wd = g.W, h = Wd.hist;
  const last = (l, n = 30) => l.slice(-n).reverse();
  const row = e => `<tr><td>S${e.s}</td><td>${esc(e.n)}</td><td>${tLink(Wd, e.w, Wd.user.team)}</td><td class="mut">${e.r != null ? esc(tName(Wd, e.r)) : ''}</td></tr>`;
  const awards = last(h.awards, 40);
  return head('Albo d’oro') + (h.champions.length ? '' : '<p class="mut">Le prime vincitrici arriveranno a fine stagione.</p>') + `<div class="grid g2">
   <div class="card"><h3>Coppe internazionali</h3><table><tbody>${last(h.euro).map(row).join('')}${last(h.types).map(e => `<tr><td>S${e.s}</td><td>${esc(e.n)}</td><td><b>${esc(e.wn || '')}</b></td><td></td></tr>`).join('')}</tbody></table></div>
   <div class="card"><h3>Premi individuali</h3><table><tbody>${awards.map(a => `<tr><td>S${a.s}</td><td>${esc(a.k)}</td><td><span class="pn">${sprite(a.sp)}<b>${esc(spName(a.sp))}</b></span></td><td class="mut">${a.g ? a.g + ' gol' : ''}</td></tr>`).join('')}</tbody></table></div>
   <div class="card"><h3>Campioni nazionali</h3><table><tbody>${last(h.champions.filter(e => e.c.endsWith(':0')), 40).map(row).join('')}</tbody></table></div>
   <div class="card"><h3>Coppe nazionali</h3><table><tbody>${last(h.cups, 40).map(row).join('')}</tbody></table></div></div>`;
};

// ---------- FINE STAGIONE ----------
SCREENS.fine = g => {
  const Wd = g.W, S = Wd.summary; if (!S) return SCREENS.home(g);
  const aw = S.awards.map(a => `<div class="card row">${sprite(Wd.players[a.id]?.sp ?? 0, 'mid')}<div><h4>${esc(a.k)}</h4><b>${esc(spName(Wd.players[a.id]?.sp ?? 0))}</b><br><small class="mut">${esc(tName(Wd, a.t))}${a.g ? ` · ${a.g} gol` : ''}</small></div></div>`).join('');
  const champs = S.champs.filter(e => e.c.endsWith(':0'));
  return head(`Stagione ${S.s}: il verdetto`) + (S.user ? `<div class="card"><h2 class="${S.user.ok ? 'good' : 'bad'}">${S.user.pos}º posto · obiettivo ${S.user.ok ? 'raggiunto' : 'mancato'}</h2><p class="mut" style="margin:4px 0 0">L'obiettivo era ${esc(S.user.obj.txt)}.${S.promo.includes(S.user.team) ? ' Promozione conquistata!' : S.rele.includes(S.user.team) ? ' Retrocessione.' : ''}</p></div>` : '') +
    `<div class="grid g4">${aw}</div><div class="grid g2"><div class="card"><h3>Campioni</h3><table><tbody>${champs.map(e => `<tr><td>${esc(e.n)}</td><td>${tLink(Wd, e.w, Wd.user.team)}</td></tr>`).join('')}${S.euro.map(e => `<tr><td>${esc(e.n)}</td><td><b>${esc(e.wn || tName(Wd, e.w))}</b></td></tr>`).join('')}${S.cups.map(e => `<tr><td>${esc(e.n)}</td><td>${tLink(Wd, e.w, Wd.user.team)}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><h3>Promosse</h3><p>${S.promo.map(id => esc(tName(Wd, id))).join(', ')}</p><h3>Retrocesse</h3><p>${S.rele.map(id => esc(tName(Wd, id))).join(', ')}</p></div></div>
    <button class="btn pri" data-act="cont">Inizia la stagione ${S.s + 1}</button>`;
};

// ---------- IMPOSTAZIONI ----------
SCREENS.impostazioni = g => head('Impostazioni') + `<div class="grid g2"><div class="card" style="display:grid;gap:10px"><h3>Salvataggio</h3><p class="mut" style="margin:0">La carriera si salva da sola a ogni settimana in questo browser. Per spostarla altrove copia il salvataggio e incollalo in un file .json, poi importalo dalla schermata iniziale.</p>
  <div class="row"><button class="btn pri" data-act="save">Salva ora</button><button class="btn" data-act="copySave">Copia salvataggio</button><button class="btn ghost" data-act="toTitle">Menu principale</button></div></div>
  <div class="card"><h3>Partita in diretta</h3><label class="f">Velocità predefinita${sel('liveSpeed', [[600, 'Lenta'], [250, 'Normale'], [90, 'Veloce'], [25, 'Velocissima']], g.speed || 250)}</label></div></div>`;
A.copySave = async () => { try { await navigator.clipboard.writeText(pack(W())); toast('Salvataggio copiato negli appunti'); } catch { toast('Il browser non permette di copiare'); } };
A.liveSpeed = el => { G().speed = +el.value; };
