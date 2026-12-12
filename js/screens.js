// Le schermate della carriera, in stile Football Manager.
import { SPECIES, REGIONS, ROLES, ROLE_NAME, ATTR, ATTR_NAME, FORMATIONS, TYPES, WEATHER } from './data.js';
import { DIV_NAME, DIVS, SQUAD_MAX, SQUAD_MIN, isUnique, isLimited, capOf, joinBlock, ovr, ovrAt, natRole, value, attrs, teamOvr, autoPick, slotsOf, available, trSum } from './world.js';
import { STYLES, DIALS, traitsOf, TRAITS } from './engine.js';
import { team, leagueId, cupId, playoffId, CL, EL, TC, userNatId, sortTable, fixturesFor, slotLabel, windowOpen, compWinner, weekDate, dateText, MONTHS, slotKind, isWindowSlot, todayText } from './comps.js';
import { userTeam, slotCode, FOCUS, INTENSITY, STAFF_ROLES, makeStaff, evaluateBid, wageAsk, counterBid, moveTo, release, acceptBid, takeJob, applyJob, msg, news, sellerMin, fixXI, assignNumbers, TV, sack, PRIZE_POS, CUP_PRIZE, CUP_RUNNER, EURO_PRIZE, EURO_RUNNER, BOARD, PROMO_BONUS, boardGrant, courseCost, courseWeeks } from './season.js';
import { notesHTML } from './patchnotes.js';
import { analysisView } from './analysis.js';
import { trophy, cabinet, trophyStyle } from './trophies.js';
import { esc, kit, sprite, types, typeTag, ovrBox, ovrShown, potShown, money, stars, crest, tLink, tName, know, roleTag, status, bar, fitCol, modal, closeModal, toast, pName, spName, mIn, readMoney, icon, boardName } from './ui.js';
import { pack } from './store.js';
import { evaluateLoan, loanMove, acceptLoan, budgetCheck, shiftBudget, wageBill, incomeYear, canLose, logTx, transfer } from './market.js';
import { FAC, FAC_KEYS, CAP, facCost, facWeeks, facUpkeep, upkeepYear, canBuild, startProj, merchYear, seats } from './facilities.js';

export const A = {};
export const SCREENS = {};
// il menu è diviso in gruppi: la barra laterale li mostra con il titolo, sul telefono ogni gruppo ha le sue schede in alto
export const NAV = [
  { sep: 1, l: 'Ufficio' }, { v: 'home', l: 'Home', need: 1 }, { v: 'inbox', l: 'Posta' }, { v: 'notizie', l: 'Notizie' },
  { sep: 1, l: 'Squadra' }, { v: 'squadra', l: 'Rosa', need: 1 }, { v: 'tattiche', l: 'Tattiche', need: 1 }, { v: 'allenamento', l: 'Allenamento', need: 1 }, { v: 'giovanili', l: 'Giovanili', need: 1 },
  { sep: 1, l: 'Stagione' }, { v: 'calendario', l: 'Calendario', need: 1 }, { v: 'competizioni', l: 'Competizioni' }, { v: 'nazionale', l: 'Nazionale' }, { v: 'mondo', l: 'Albo d’oro' },
  { sep: 1, l: 'Mercato' }, { v: 'mercato', l: 'Mercato', need: 1 }, { v: 'trattative', l: 'Trattative', need: 1 }, { v: 'trasferimenti', l: 'Trasferimenti' },
  { sep: 1, l: 'Società' }, { v: 'staff', l: 'Staff', need: 1 }, { v: 'finanze', l: 'Finanze', need: 1 }, { v: 'societa', l: 'Strutture', need: 1 }, { v: 'club', l: 'Club', need: 1 }, { v: 'lavoro', l: 'Carriera' },
  { sep: 1, l: 'Gioco' }, { v: 'impostazioni', l: 'Impostazioni' }
];
// i gruppi del menu, con le voci visibili (senza squadra spariscono quelle del club)
export function navGroups(hasTeam) {
  const out = [];
  for (const n of NAV) { if (n.sep) out.push({ l: n.l, items: [] }); else if (!n.need || hasTeam) out.at(-1).items.push(n); }
  return out.filter(g => g.items.length);
}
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
  const nx = upcoming(Wd, 5);
  const L = Wd.comps[leagueId(u.reg, u.div)];
  const order = sortTable(L.tab, L.teams), mi = order.indexOf(u.id);
  const near = order.slice(Math.max(0, Math.min(mi - 3, order.length - 7)), Math.max(7, Math.min(order.length, mi + 4)));
  const pl = u.pl.map(id => Wd.players[id]);
  const inj = pl.filter(p => p.inj || p.ban);
  const fit = Math.round(pl.reduce((s, p) => s + p.fit, 0) / pl.length);
  const last = (Wd.user.res || []).slice(-5).reverse();
  const conf = Wd.user.conf;
  const nf = nx[0], pos = mi + 1, pts = L.tab[u.id]?.pts ?? 0, unread = unreadCount(Wd);
  const la = Wd.user.lastAn && Wd.user.lastAn.s === Wd.season ? Wd.user.lastAn : null;
  const when = f => f.w === Wd.week ? 'Questa settimana' : f.w - Wd.week === 1 ? 'Fra una settimana' : `Fra ${f.w - Wd.week} settimane`;
  const hero = nf ? (() => { const H = team(Wd, nf.h), Aw = team(Wd, nf.a); return `<div class="card hero">
    <div class="hk"><span class="tag acc">${esc(when(nf))}</span><span class="mut">${esc(Wd.comps[nf.c]?.n || 'Amichevole')} · ${esc(dateText(weekDate(Wd.season, nf.w, 6)))}</span></div>
    <div class="hv"><div class="ht">${crest(H, 64)}<b>${esc(H.n)}</b><small class="mut">${nf.h === u.id ? 'In casa' : 'Fuori casa'}</small></div><div class="vs">VS</div><div class="ht">${crest(Aw, 64)}<b>${esc(Aw.n)}</b><small class="mut">Forza ${teamOvr(Wd, Aw)} · noi ${teamOvr(Wd, u)}</small></div></div>
    <div class="row hb"><button class="btn" data-act="nav" data-v="tattiche">${icon('tattiche')} Tattiche</button><button class="btn" data-act="nav" data-v="squadra">${icon('squadra')} Rosa</button><button class="btn pri" data-act="cont">Continua ▸</button></div></div>`; })() : '';
  const tile = (l, v, sub, act, c = '') => `<button class="tile" ${act}><small>${l}</small><b class="${c}">${v}</b>${sub ? `<span class="mut">${sub}</span>` : ''}</button>`;
  const tiles = `<div class="tiles">
    ${tile('Classifica', `${pos}°`, `${pts} punti`, `data-act="nav" data-v="competizioni" data-arg="${L.id}"`)}
    ${tile('Fiducia', `${Math.round(conf)}%`, 'della dirigenza', `data-act="nav" data-v="club"`, conf >= 60 ? 'good' : conf >= 30 ? 'midc' : 'bad')}
    ${tile('Condizione', `${fit}%`, inj.length ? `${inj.length} indisponibili` : 'tutti disponibili', `data-act="nav" data-v="allenamento"`, fit >= 80 ? 'good' : fit >= 55 ? 'midc' : 'bad')}
    ${tile('Saldo', money(u.bal), `mercato ${money(Wd.user.tb ?? 0)}`, `data-act="nav" data-v="finanze"`)}
    ${tile('Posta', unread, unread === 1 ? 'messaggio nuovo' : 'messaggi nuovi', `data-act="nav" data-v="inbox"`, unread ? 'acc' : '')}
  </div>`;
  return head(esc(u.n), `<button class="btn" data-act="save">Salva</button>`) + hero + tiles + `<div class="grid g2">
    <div class="card"><h3>Prossime partite</h3>${nx.length ? `<div class="fxl">${nx.map(f => {
    const op = f.h === u.id ? f.a : f.h;
    const dd = weekDate(Wd.season, f.w, 6);
    return `<div class="fx"><span class="fd"><b>${dd.getUTCDate()}</b> ${MONTHS[dd.getUTCMonth()].slice(0, 3)}</span>${crest(team(Wd, op), 26)}<span class="fo"><b>${esc(tName(Wd, op))}</b> <span class="mut">${f.h === u.id ? 'casa' : 'trasferta'}</span><small class="mut">${esc((Wd.comps[f.c]?.n || 'Amichevole'))}</small></span></div>`;
  }).join('')}</div>` : '<p class="mut">Nessuna partita in programma per ora.</p>'}<button class="btn sm ghost" data-act="nav" data-v="calendario" style="margin-top:8px">${icon('calendario')} Calendario</button></div>
    ${la ? `<div class="card"><h3>Ultima partita</h3><div class="board sm"><div class="tm">${crest(team(Wd, la.h), 32)}${boardName(team(Wd, la.h))}</div><div class="sc">${la.hg}-${la.ag}</div><div class="tm r">${boardName(team(Wd, la.a))}${crest(team(Wd, la.a), 32)}</div></div><p class="mut" style="margin:6px 0">${esc(la.cn)}${la.pen ? ` · rigori ${la.pen[0]}-${la.pen[1]}` : ''}</p><button class="btn" data-act="lastAn">Analisi della partita</button></div>` : ''}
    <div class="card"><h3>${esc(L.n)}</h3>${leagueTable(Wd, L, near, true)}<button class="btn sm ghost" data-act="nav" data-v="competizioni" data-arg="${L.id}" style="margin-top:8px">Classifica completa</button></div>
    <div class="card"><h3>Dirigenza</h3><p style="margin:0 0 6px">Obiettivo: <b>${esc(Wd.user.obj?.txt || '—')}</b></p>
      <div class="row sp"><span class="mut">Fiducia</span><b class="${conf >= 60 ? 'good' : conf >= 30 ? 'midc' : 'bad'}">${Math.round(conf)}%</b></div>${bar(conf, 100, conf >= 60 ? 'var(--good)' : conf >= 30 ? 'var(--mid)' : 'var(--bad)')}
      <div class="row" style="margin-top:10px">${last.map(r => { const my = r.h === u.id ? r.hg : r.ag, ot = r.h === u.id ? r.ag : r.hg; const c = my > ot ? 'var(--good)' : my < ot ? 'var(--bad)' : '#888'; return `<span class="tag" style="background:${c};color:#111" title="${esc(tName(Wd, r.h))} ${r.hg}-${r.ag} ${esc(tName(Wd, r.a))}">${my}-${ot}</span>`; }).join('')}</div></div>
    <div class="card"><h3>Stato della rosa</h3><div class="row sp"><span class="mut">Condizione media</span><b>${fit}%</b></div>${bar(fit, 100, fitCol(fit))}
      <p style="margin:10px 0 0">${inj.length ? inj.map(p => `<span class="pill" data-act="player" data-id="${p.id}" style="cursor:pointer">${esc(pName(p))} ${status(p)}</span>`).join(' ') : '<span class="mut">Tutti disponibili.</span>'}</p>
      <p class="mut" style="margin:10px 0 0">Forza dell'undici: <b class="num">${teamOvr(Wd, u)}</b> · modulo ${esc(u.tac.f)} · ${esc(STYLES[u.tac.style]?.n || '')}</p></div>
  </div><div class="card"><h3>Ultime notizie</h3>${newsList(Wd.news.slice(0, 8))}</div>`;
};
A.lastAn = () => { const Wd = W(), la = Wd.user.lastAn; if (!la) return; modal(analysisView(Wd, { h: la.h, a: la.a }, la) + '<div class="row"><button class="btn pri" data-act="close">Chiudi</button></div>'); };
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
  if (a.a === 'openDeal') { m.read = true; return A.openDeal({ dataset: { id: a.d.id } }); }
  if (a.a === 'goto') { m.read = true; m.done = true; return A.nav({ dataset: { v: a.d.v } }); }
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
      ${p.ret === 1 ? '<p class="bad" style="margin:0">Ha annunciato il ritiro: smette a fine stagione.</p>' : ''}
      <div class="row">${p.pre != null ? `<span class="bad">Ha firmato un pre-contratto con ${esc(Wd.teams[p.pre].n)}: a fine stagione se ne va.</span>` : `<button class="btn ghost" data-act="similar" data-id="${p.id}">Trova giocatori simili</button><button class="btn" data-act="renewTalk" data-id="${p.id}">${A.dealOf && A.dealOf(p.id)?.side === 'renew' ? 'Riprendi il rinnovo' : 'Tratta il rinnovo'}</button><span class="mut">Contratto: ${p.con.y === 1 ? 'scade a fine stagione' : `ancora ${p.con.y} stagioni`}${p.con.y <= 1 ? '' : ''}${p.rc ? ` · clausola ${money(p.rc)}` : ''}</span>`}</div>
      ${A.dealOf && A.dealOf(p.id)?.side === 'out' ? `<div class="row"><span class="acc">C'è un'offerta di ${esc(Wd.teams[A.dealOf(p.id).club].n)} per lui.</span><button class="btn sm pri" data-act="openDeal" data-id="${A.dealOf(p.id).id}">Apri la trattativa</button></div>` : ''}
      ${p.loan ? `<p class="mut" style="margin:0">In prestito da ${esc(Wd.teams[p.loan.from].n)} fino a fine stagione: non si può vendere né svincolare.</p>` : `<div class="row">${p.loanList ? '<span>Offerto in prestito: le richieste arriveranno nella posta.</span><button class="btn sm" data-act="loanList" data-id="' + p.id + '">Ritira l’offerta</button>' : `<button class="btn sm" data-act="loanList" data-id="${p.id}">Offri in prestito</button><span class="mut">Un altro club lo farà giocare fino a fine stagione, pagandogli lo stipendio.</span>`}</div>`}
      ${p.loan ? '' : `<div class="row">${p.list ? `<span>In vendita a <b>${money(p.list)}</b></span><button class="btn sm" data-act="unlist" data-id="${p.id}">Togli dal mercato</button>` : `${mIn('lp', 'Prezzo richiesto', value(p) * 1.2)}<button class="btn" data-act="list" data-id="${p.id}" style="align-self:end">Metti in vendita</button>`}</div>`}`}
      <div class="row">${inXi ? `<button class="btn sm" data-act="setRole" data-r="cap" data-id="${p.id}">Capitano</button><button class="btn sm" data-act="setRole" data-r="pen" data-id="${p.id}">Rigorista</button><button class="btn sm" data-act="setRole" data-r="fk" data-id="${p.id}">Punizioni</button>` : ''}
      ${p.loan ? '' : `<button class="btn sm danger" data-act="release" data-id="${p.id}">Svincola (${money(Math.round(p.con.w * p.con.y * .5 * 100) / 100)})</button>`}</div></div></div>`;
  } else if (u && !t?.nat) {
    const open = windowOpen(Wd);
    const neg = G().neg && G().neg.id === p.id ? G().neg : null;
    const dl = A.dealOf ? A.dealOf(p.id) : null;
    actions = `<div class="card"><h3>${p.team >= 0 ? 'Trattativa' : 'Svincolato'}</h3>${!open ? '<p class="mut">La finestra di mercato è chiusa: riapre in precampionato e a metà stagione (giornate 9-11).</p>' :
      `<div class="row">${dl ? `<span>Trattativa in corso${dl.wait === 'them' ? ': aspetti una risposta' : dl.wait === 'you' ? ': <b class="acc">tocca a te</b>' : ''}.</span><button class="btn pri" data-act="openDeal" data-id="${dl.id}">Apri la trattativa</button>` : `<button class="btn pri" data-act="startDeal" data-id="${p.id}">${p.team >= 0 ? `Tratta con ${esc(t.n)}` : 'Proponi un contratto'}</button>`}<button class="btn ghost" data-act="similar" data-id="${p.id}">Trova giocatori simili</button></div><p class="mut" style="margin:6px 0 0">Valore stimato ${money(value(p))} · budget mercato ${money(Wd.user.tb ?? u.bal)} · cassa ${money(u.bal)}${p.pre != null ? ` · <span class="bad">pre-contratto con ${esc(Wd.teams[p.pre].n)}</span>` : ''}${p.ret === 1 ? ' · <span class="bad">ha annunciato il ritiro a fine stagione</span>' : ''}</p>
      ${p.team >= 0 && !p.loan ? `<div class="row" style="margin-top:8px"><button class="btn" data-act="askLoan" data-id="${p.id}">Chiedi in prestito</button><span class="mut">Fino a fine stagione, con un piccolo indennizzo e lo stipendio a tuo carico.</span></div>` : ''}${p.loan ? `<p class="mut">In prestito a ${esc(t.n)} da ${esc(Wd.teams[p.loan.from].n)}.</p>` : ''}`}
      ${neg && neg.txt ? `<p class="acc" id="negtxt">${esc(neg.txt)}</p>` : ''}</div>`;
  }
  modal(`<div class="row" style="align-items:flex-start;gap:18px">${sprite(p.sp, 'big')}<div style="flex:1;display:grid;gap:6px">
      <h2>${esc(spName(p.sp))} ${p.sh ? `<span class="mut">#${p.sh}</span>` : ''}</h2>
      <div class="row">${types(p.sp)} ${roleTag(sp.role)} ${sp.role2 ? `<span class="mut">alt. ${sp.role2}</span>` : ''} ${sp.shy ? '<span class="tag" style="background:#d4a100;color:#111">Shiny</span>' : ''}${sp.leg ? '<span class="tag" style="background:#7b2cbf">Leggendario</span>' : sp.px ? '<span class="tag" style="background:#b5485d">Paradosso</span>' : isUnique(p.sp) ? '' : isLimited(p.sp) ? `<span class="tag" style="background:#8a6d00">Rara (${capOf(p.sp)} esemplari)</span>` : ''}</div>
      <div class="row">${t ? tLink(Wd, t.id) : t === null && p.team === -1 ? '<span class="mut">Svincolato</span>' : ''}<span class="mut">${p.age} anni · da ${esc(p.from)} · ${sp.h} m · ${sp.w} kg</span></div>
      <div class="row"><span>Valutazione ${ovrShown(Wd, p)}</span><span>Potenziale ${potShown(Wd, p)}</span><span class="mut">Valore ${k >= 60 ? money(value(p)) : '?'}</span>${p.team >= 0 && !p.yt ? `<span class="mut">Contratto ${money(p.con.w)} × ${p.con.y} anni</span>` : ''}</div>
      ${status(p) ? `<div>${status(p)}</div>` : ''}<div class="mut">${isUnique(p.sp) ? `<b class="acc">Esemplare unico al mondo</b>${sp.shy ? ' · versione shiny, un po’ più forte della forma normale' : ''}` : isLimited(p.sp) ? `Forma rara: ne esistono al massimo ${capOf(p.sp)} esemplari` : 'Forma comune: ne esistono più esemplari'}</div>
    </div></div>${note ? `<div class="reveal">${esc(note)}</div>` : ''}
    <div class="grid g2"><div class="card"><h3>Attributi</h3>${ATTR.map(x => `<div class="attr"><span>${ATTR_NAME[x]}</span>${bar(a[x], 99, a[x] >= 75 ? 'var(--good)' : a[x] >= 55 ? 'var(--acc)' : 'var(--mid)')}<b class="num r">${fuzzy(a[x])}</b></div>`).join('')}
      ${tr.length ? `<div class="row" style="margin-top:8px">${tr.map(x => `<span class="tag" title="${esc(TRAITS[x].d || '')}">${esc(TRAITS[x].n || x)}</span>`).join('')}</div>` : ''}
      ${mine ? `<p class="mut" style="margin:8px 0 0">Crescita in allenamento: ${trSum(p)}/${p.pot * 3 + 4} punti</p>` : ''}</div>
    <div class="card"><h3>Rendimento per ruolo</h3><div class="roles">${ROLES.map(r => `<div class="${r === sp.role ? 'nat' : ''}" title="${ROLE_NAME[r]}">${r}<b>${k >= 60 ? ovrAt(p, r) : '?'}</b></div>`).join('')}</div>
      ${sp.bs ? `<h4 style="margin-top:12px">Statistiche base · BST ${sp.bst}</h4><div class="roles" style="grid-template-columns:repeat(6,1fr)">${sp.bs.map((v, i) => `<div>${['PS', 'Att', 'Dif', 'Vel', 'AtS', 'DiS'][i]}<b>${v}</b></div>`).join('')}</div>` : `<h4 style="margin-top:12px">Statistiche Pokérole</h4><div class="roles" style="grid-template-columns:repeat(5,1fr)">${sp.st.map((v, i) => `<div>${statNames[i].slice(0, 3)}<b>${v}</b></div>`).join('')}</div>`}</div></div>
    <div class="card"><h3>Statistiche</h3><div class="row" style="gap:18px"><span>Stagione: <b>${st.ap}</b> presenze, <b>${st.g}</b> gol, <b>${st.a}</b> assist, voto <b>${st.ap ? (st.rt / st.ap).toFixed(2) : '—'}</b>, ${st.mvp} volte migliore in campo, ${st.yc} gialli, ${st.rc} rossi</span><span class="mut">Carriera: ${p.car.ap} presenze, ${p.car.g} gol, ${p.car.a} assist${p.car.nat ? `, ${p.car.nat} in nazionale (${p.car.ng || 0} gol)` : ''}</span></div></div>
    ${actions}`);
}
A.list = el => { const p = W().players[+el.dataset.id]; p.list = Math.max(.01, Math.round((readMoney('lp') || value(p)) * 100) / 100); openPlayer(p.id, 'Messo in vendita: le offerte arriveranno nella posta quando il mercato è aperto.'); };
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
// le tattiche valgono per il club o, durante la Coppa dei Tipi, per la nazionale allenata
export const tacTeam = Wd => { const n = userNatId(Wd), u = userTeam(Wd); return n != null && (G().tnat || !u) ? team(Wd, n) : u; };
A.tnatSet = el => { G().tnat = +el.dataset.v; G().tsel = null; rerender(); };
SCREENS.tattiche = g => {
  const Wd = g.W, u = tacTeam(Wd), slots = slotsOf(u.tac.f);
  if (u.xi.length !== slots.length) fixXI(Wd, u);
  const selI = g.tsel ?? null, role = selI != null ? slots[selI][0] : null;
  const pitch = `<div class="pitch"><div class="box" style="top:0"></div><div class="box" style="bottom:0"></div>${slots.map(([r, x, y], i) => {
    const p = Wd.players[u.xi[i]];
    return `<button class="slot ${selI === i ? 'sel' : ''} ${p ? '' : 'empty'}" style="left:${x}%;top:${93 - y * .95}%" data-act="tslot" data-i="${i}" data-dropk="s:${i}" ${p ? `data-drag="s:${i}"` : ''}>${p ? sprite(p.sp) : '<span class="spr"></span>'}<span class="nm">${p ? esc(pName(p)) : 'Vuoto'}</span><span class="rl">${r} ${p ? ovrAt(p, r) : ''}${p && (p.inj || p.ban) ? ' ⚠' : ''}</span>${p ? `<span class="sfit" title="Condizione ${Math.round(p.fit)}%"><i style="width:${Math.round(p.fit)}%;background:${fitCol(p.fit)}"></i></span>` : ''}</button>`;
  }).join('')}</div>`;
  const others = u.pl.filter(id => !u.xi.includes(id)).map(id => Wd.players[id]).sort((a, b) => (role ? ovrAt(b, role) - ovrAt(a, role) : ovr(b) - ovr(a)));
  const xiP = u.xi.filter(Boolean).map(id => Wd.players[id]);
  const opt = xiP.map(p => [p.id, pName(p)]);
  const nid = userNatId(Wd), sw = nid != null && userTeam(Wd) ? `<span class="row" style="gap:4px"><button class="btn sm ${u.nat ? '' : 'pri'}" data-act="tnatSet" data-v="0">Club</button><button class="btn sm ${u.nat ? 'pri' : ''}" data-act="tnatSet" data-v="1">Nazionale</button></span>` : '';
  return head(u.nat ? `Tattiche · ${esc(u.n)}` : 'Tattiche', `${sw}<span class="pill">Forza ${teamOvr(Wd, u)}</span><button class="btn" data-act="tauto">Formazione consigliata</button>`) + `<div class="grid g2">
    <div class="card" style="display:grid;gap:10px"><div class="row">
      <label class="f">Modulo${sel('tform', Object.keys(FORMATIONS).map(f => [f, f]), u.tac.f)}</label>
      <label class="f">Stile${sel('tstyle', Object.entries(STYLES).map(([k, v]) => [k, v.n]), u.tac.style)}</label></div>
      <div class="row">${Object.entries(DIALS).map(([k, v]) => `<label class="f">${{ tempo: 'Ritmo', line: 'Linea difensiva', press: 'Pressione' }[k]}${sel('tdial', v.map((l, i) => [i, l]), u.tac[k] ?? 1, `data-k="${k}"`)}</label>`).join('')}</div>
      ${pitch}<p class="mut" style="margin:0">Trascina un giocatore su un altro per scambiarli (anche dall'elenco con la maniglia ⠿), oppure tocca un posto e poi un giocatore. I numeri sono il rendimento in quel ruolo.</p></div>
    <div class="card" style="display:grid;gap:10px;align-content:start">
      <div class="row"><label class="f">Capitano${sel('trole', opt, u.tac.cap, 'data-r="cap"')}</label><label class="f">Rigori${sel('trole', opt, u.tac.pen, 'data-r="pen"')}</label><label class="f">Punizioni${sel('trole', opt, u.tac.fk, 'data-r="fk"')}</label></div>
      ${selI == null ? `<h3>In campo</h3><div class="tw"><table><thead><tr><th>Pokémon</th><th>Posto</th><th class="c">Val</th><th>Cond</th><th class="r">Mor</th><th></th></tr></thead><tbody>${slots.map(([r], i) => { const p = Wd.players[u.xi[i]]; return p ? `<tr class="click" data-act="tslot" data-i="${i}" data-dropk="s:${i}"><td><span class="pn"><span class="dh" data-drag="s:${i}" title="Trascina">⠿</span>${sprite(p.sp)}<b>${esc(pName(p))}</b></span></td><td>${roleTag(r)}</td><td class="c">${ovrBox(ovrAt(p, r))}</td><td style="min-width:60px">${bar(p.fit, 100, fitCol(p.fit))}</td><td class="r ${p.mor < 40 ? 'bad' : p.mor > 75 ? 'good' : ''}">${Math.round(p.mor)}</td><td>${status(p)}</td></tr>` : ''; }).join('')}</tbody></table></div>` : ''}
      <h3>${selI != null ? `Chi mettere come ${ROLE_NAME[role]}?` : 'Panchina e riserve'}</h3>
      <div class="tw" style="max-height:560px"><table><thead><tr><th>Pokémon</th><th>Ruolo</th><th class="c">${role || 'Val'}</th><th>Cond</th><th></th></tr></thead><tbody>${others.map(p => {
    const onB = u.bench.includes(p.id);
    return `<tr class="${selI != null ? 'click' : ''}" ${selI != null ? `data-act="tpick" data-id="${p.id}"` : ''} data-dropk="p:${p.id}"><td><span class="pn">${available(Wd, p.id) ? `<span class="dh" data-drag="p:${p.id}" title="Trascina sul campo">⠿</span>` : ''}${sprite(p.sp)}<b>${esc(pName(p))}</b></span></td><td>${roleTag(natRole(p))}</td><td class="c">${ovrBox(role ? ovrAt(p, role) : ovr(p))}</td><td style="min-width:60px">${bar(p.fit, 100, fitCol(p.fit))}</td><td>${status(p)} ${selI == null ? `<button class="btn sm ${onB ? 'pri' : ''}" data-act="tbench" data-id="${p.id}" ${!available(Wd, p.id) ? 'disabled' : ''}>${onB ? '✓ Pan' : 'Pan'}</button>` : ''}</td></tr>`;
  }).join('')}</tbody></table></div><p class="mut" style="margin:0">Panchina: ${u.bench.length}/9</p></div></div>`;
};
// trascinamento: posto ↔ posto scambia i titolari, elenco → posto (o posto → elenco) fa entrare il giocatore
function putIn(u, i, id) {
  const old = u.xi[i];
  u.xi[i] = id; u.bench = u.bench.filter(x => x !== id);
  if (old != null && u.bench.length < 9 && available(W(), old)) u.bench.push(old);
}
function dropOn(src, dst) {
  const u = tacTeam(W()), [a, x] = src.split(':'), [b, y] = dst.split(':');
  if (a === 's' && b === 's') { const i = +x, j = +y; if (i === j) return false; [u.xi[i], u.xi[j]] = [u.xi[j], u.xi[i]]; return true; }
  if (a === 'p' && b === 's') { putIn(u, +y, +x); return true; }
  if (a === 's' && b === 'p') { if (!available(W(), +y)) { toast('Non è disponibile.'); return false; } putIn(u, +x, +y); return true; }
  return false;
}
let DR = null, dragEnd = 0;
const dragClean = () => { if (!DR) return; DR.ghost && DR.ghost.remove(); document.querySelectorAll('.dragover').forEach(e => e.classList.remove('dragover')); document.body.classList.remove('dragging'); DR = null; };
const dropAt = (x, y) => { const el = document.elementFromPoint(x, y); return el && el.closest('[data-dropk]'); };
document.addEventListener('pointerdown', e => {
  const el = e.target.closest('[data-drag]'); if (!el || e.button > 0 || G().view !== 'tattiche') return;
  DR = { src: el.dataset.drag, el: el.closest('[data-dropk]') || el, x: e.clientX, y: e.clientY, on: false };
});
document.addEventListener('pointermove', e => {
  if (!DR) return;
  if (!DR.on) {
    if (Math.hypot(e.clientX - DR.x, e.clientY - DR.y) < 8) return;
    DR.on = true; document.body.classList.add('dragging');
    const spr = DR.el.querySelector('.spr'); DR.ghost = document.createElement('div'); DR.ghost.className = 'dghost';
    if (spr) DR.ghost.appendChild(spr.cloneNode(true)); document.body.appendChild(DR.ghost);
  }
  e.preventDefault();
  DR.ghost.style.transform = `translate(${e.clientX - 26}px,${e.clientY - 26}px)`;
  const t = dropAt(e.clientX, e.clientY);
  document.querySelectorAll('.dragover').forEach(x => x !== t && x.classList.remove('dragover'));
  if (t && t.dataset.dropk !== DR.src) t.classList.add('dragover');
}, { passive: false });
document.addEventListener('pointerup', e => {
  if (!DR) return;
  if (DR.on) { const t = dropAt(e.clientX, e.clientY), src = DR.src; dragEnd = Date.now(); dragClean(); if (t && dropOn(src, t.dataset.dropk)) { G().tsel = null; rerender(); } return; }
  DR = null;
});
document.addEventListener('pointercancel', dragClean);
// le immagini si trascinerebbero da sole (trascinamento nativo del browser), annullando il nostro
document.addEventListener('dragstart', e => { if (e.target.closest && e.target.closest('[data-drag]')) e.preventDefault(); });
// il clic che segue un trascinamento non deve selezionare il posto
document.addEventListener('click', e => { if (Date.now() - dragEnd < 300) { e.stopPropagation(); e.preventDefault(); } }, true);
A.tslot = el => { const g = G(), i = +el.dataset.i; g.tsel = g.tsel === i ? null : i; rerender(); };
A.tpick = el => {
  const g = G(), u = tacTeam(W()), id = +el.dataset.id;
  if (g.tsel == null) return;
  const old = u.xi[g.tsel];
  u.xi[g.tsel] = id; u.bench = u.bench.filter(x => x !== id);
  if (old != null && u.bench.length < 9 && available(W(), old)) u.bench.push(old);
  g.tsel = null; rerender();
};
A.tbench = (el, e) => { e.stopPropagation(); const u = tacTeam(W()), id = +el.dataset.id; if (u.bench.includes(id)) u.bench = u.bench.filter(x => x !== id); else if (u.bench.length < 9) u.bench.push(id); else toast('La panchina è piena (9).'); rerender(); };
A.tauto = () => { const Wd = W(), u = tacTeam(Wd); autoPick(Wd, u); G().tsel = null; toast('Il vice ha preparato la formazione migliore'); rerender(); };
A.tform = el => { const Wd = W(), u = tacTeam(Wd); u.tac.f = el.value; autoPick(Wd, u, true); G().tsel = null; rerender(); };
A.tstyle = el => { tacTeam(W()).tac.style = el.value; };
A.tdial = el => { tacTeam(W()).tac[el.dataset.k] = +el.value; };
A.trole = el => { tacTeam(W()).tac[el.dataset.r] = +el.value; };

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
  return head('Calendario') + seasonCal(Wd) + fr + `<div class="tw"><table><thead><tr><th>Turno</th><th>Competizione</th><th class="r">Casa</th><th class="c">Risultato</th><th>Trasferta</th></tr></thead><tbody>
   ${past.map(r => { const my = r.h === me ? r.hg : r.ag, ot = r.h === me ? r.ag : r.hg; return row(r.cn, slotLabel(Wd.calendar[r.w]), r.h, r.a, `<span class="${my > ot ? 'good' : my < ot ? 'bad' : ''}">${r.hg}-${r.ag}</span>${r.pen ? ` <small class="mut">(${r.pen[0]}-${r.pen[1]} rig.)</small>` : ''}`); }).join('')}
   ${next.map(f => row(Wd.comps[f.c]?.n || 'Amichevole', slotLabel(f.slot), f.h, f.a, 'vs', f.w === Wd.week ? 'me' : '')).join('')}</tbody></table></div><p class="mut" style="margin:0">Le partite delle coppe compaiono dopo ogni sorteggio.</p>`;
};

// la stagione a colpo d'occhio: mese per mese, una casella per settimana, colorata per competizione
const KIND = { pre: 'Precampionato', lg: 'Campionato', cup: 'Coppa nazionale', eu: 'Coppe internazionali', po: 'Spareggi', tc: 'Coppa dei Tipi' };
function seasonCal(Wd) {
  const me = Wd.user.team, mine = new Map();
  for (const r of (Wd.user.res || []).filter(r => r.s === Wd.season)) mine.set(r.w, r);
  for (const f of upcoming(Wd, 60)) if (!mine.has(f.w)) mine.set(f.w, f);
  const months = [];
  Wd.calendar.forEach((s, w) => {
    const d = weekDate(Wd.season, w), m = d.getUTCMonth();
    let M = months[months.length - 1];
    if (!M || M.m !== m) months.push(M = { m, y: d.getUTCFullYear(), w: [] });
    M.w.push([s, w, d]);
  });
  const cell = ([s, w, d]) => {
    const f = mine.get(w), opp = f ? (f.h === me ? f.a : f.h) : null;
    const res = f && f.hg != null ? (() => { const my = f.h === me ? f.hg : f.ag, ot = f.h === me ? f.ag : f.hg; return `<b class="${my > ot ? 'good' : my < ot ? 'bad' : ''}">${my}-${ot}</b>`; })() : '';
    const short = s[0] === 'L' ? 'G' + s.slice(1) : s[0] === 'P' ? 'Pre' : s[0] === 'C' ? 'Coppa' : s[0] === 'E' ? 'Int.' : s[0] === 'S' ? 'Spar.' : 'Tipi';
    return `<div class="wk k-${slotKind(s)}${w === Wd.week ? ' now' : ''}${w < Wd.week ? ' done' : ''}${isWindowSlot(s) ? ' mkt' : ''}" title="${esc(slotLabel(s))}${opp != null ? ' · ' + esc(tName(Wd, opp)) : ''}">
      <small>${d.getUTCDate()}</small><b>${short}</b>${opp != null ? `<small class="op">${f.h === me ? '' : '@'}${esc(team(Wd, opp)?.sh || '')}</small>${res}` : ''}</div>`;
  };
  return `<div class="card"><div class="row sp"><h3>Oggi: ${esc(todayText(Wd))}</h3><small class="mut">${esc(slotLabel(Wd.calendar[Math.min(Wd.week, Wd.calendar.length - 1)]))}</small></div>
    <div class="cal">${months.map(M => `<div class="mo"><h4>${MONTHS[M.m]} ${M.y}</h4><div class="wks">${M.w.map(cell).join('')}</div></div>`).join('')}</div>
    <div class="row legend">${Object.entries(KIND).map(([k, n]) => `<span><i class="wk k-${k}"></i>${n}</span>`).join('')}<span><i class="wk mkt"></i>Mercato aperto</span><span class="mut">@ = in trasferta</span></div></div>`;
}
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
// filtri del mercato: forbici per valutazione, età, prezzo e stipendio, più ordinamento e pagine
const MF0 = () => ({ reg: 'Tutte', div: 'Tutte', role: 'Tutti', ty: 'Tutti', rar: 'Tutte', min: 0, max: 99, amin: 15, amax: 45, pmin: 0, pmax: 0, wmax: 0, pot: 0, fa: false, ls: false, mine: false, exp: false, noleg: false, q: '', sort: 'ovr', dir: -1, pg: 0, per: 50, sim: null });
export const askPrice = (Wd, p, u) => p.team < 0 ? 0 : p.list || sellerMin(Wd, p, u);
// quanto due giocatori si somigliano: stesso ruolo, attributi vicini, età
function likeness(a, b) { const A = attrs(a), B = attrs(b); let d = 0; for (const k of ATTR) d += (A[k] - B[k]) ** 2; return Math.sqrt(d / ATTR.length) + (natRole(a) === natRole(b) ? 0 : 12) + Math.abs(a.age - b.age) * .3; }
SCREENS.mercato = g => {
  const Wd = g.W, u = userTeam(Wd), f = g.mf = { ...MF0(), ...(g.mf || {}) };
  const budget = Wd.user.tb ?? u.bal, room = Math.max(0, (Wd.user.wb ?? 0) - wageBill(Wd, u));
  const sim = f.sim != null ? Wd.players[f.sim] : null;
  let l = (f.fa ? Wd.fa : Wd.teams.filter(t => t !== u && (f.reg === 'Tutte' || t.reg === f.reg) && (f.div === 'Tutte' || t.div === +f.div)).flatMap(t => t.pl)).map(id => Wd.players[id]).filter(p => p && p.team !== u.id && !p.retired);
  if (f.fa && f.reg !== 'Tutte') l = l.filter(p => p.from === f.reg);
  if (f.ls) l = l.filter(p => p.list || p.loanList);
  if (f.role !== 'Tutti') l = l.filter(p => natRole(p) === f.role || (f.alt && SPECIES[p.sp].role2 === f.role));
  if (f.ty !== 'Tutti') l = l.filter(p => SPECIES[p.sp].ty.includes(f.ty));
  if (f.rar === 'shy') l = l.filter(p => SPECIES[p.sp].shy);
  else if (f.rar === 'uni') l = l.filter(p => isUnique(p.sp));
  else if (f.rar === 'rare') l = l.filter(p => isLimited(p.sp) && !isUnique(p.sp));
  else if (f.rar === 'com') l = l.filter(p => !isLimited(p.sp));
  if (f.noleg) l = l.filter(p => !SPECIES[p.sp].leg);
  if (f.exp) l = l.filter(p => p.team < 0 || p.con.y <= 1);
  if (f.q) { const q = f.q.toLowerCase(); l = l.filter(p => SPECIES[p.sp].n.toLowerCase().includes(q)); }
  l = l.filter(p => p.age >= f.amin && p.age <= f.amax && ovr(p) >= f.min && ovr(p) <= f.max && (!f.pot || p.pot >= f.pot));
  // prezzo richiesto e stipendio solo per chi è rimasto: sono i conti più lenti
  const price = new Map(l.map(p => [p, askPrice(Wd, p, u)]));
  if (f.pmin) l = l.filter(p => price.get(p) >= f.pmin);
  if (f.pmax) l = l.filter(p => price.get(p) <= f.pmax);
  const wage = new Map();
  const wOf = p => { if (!wage.has(p)) wage.set(p, wageAsk(Wd, p, u)); return wage.get(p); };
  if (f.wmax) l = l.filter(p => wOf(p) <= f.wmax);
  if (f.mine) l = l.filter(p => price.get(p) <= budget && wOf(p) <= room);
  if (sim) l = l.filter(p => p !== sim);
  const key = { ovr: p => ovr(p), price: p => price.get(p), age: p => p.age, pot: p => p.pot, wage: p => p.con.w, val: p => value(p), n: p => SPECIES[p.sp].n, sim: p => -likeness(p, sim) };
  const kf = key[sim && f.sort === 'sim' ? 'sim' : f.sort] || key.ovr, dir = f.dir;
  const dec = l.map(p => [kf(p), p]).sort((a, b) => (a[0] > b[0] ? 1 : a[0] < b[0] ? -1 : 0) * dir);
  l = dec.map(x => x[1]);
  const total = l.length, pages = Math.max(1, Math.ceil(total / f.per)); f.pg = Math.min(f.pg, pages - 1);
  const shown = l.slice(f.pg * f.per, (f.pg + 1) * f.per);
  const listed = u.pl.map(id => Wd.players[id]).filter(p => p.list);
  const num = (k, lab, min, max, step = 1) => `<label class="f">${lab}<input type="number" min="${min}" max="${max}" step="${step}" value="${f[k] || ''}" placeholder="—" data-ch="mf" data-k="${k}"></label>`;
  const rng = (a, b, lab, min, max, step = 1, ph = ['min', 'max']) => `<label class="f">${lab}<span class="mon"><input type="number" min="${min}" max="${max}" step="${step}" value="${f[a] || ''}" placeholder="${ph[0]}" data-ch="mf" data-k="${a}"><span class="mut" style="align-self:center">–</span><input type="number" min="${min}" max="${max}" step="${step}" value="${f[b] || ''}" placeholder="${ph[1]}" data-ch="mf" data-k="${b}"></span></label>`;
  const tog = (k, lab) => `<button class="btn sm ${f[k] ? 'pri' : ''}" data-act="mfT" data-k="${k}">${lab}</button>`;
  const active = ['reg', 'div', 'role', 'ty', 'rar'].filter(k => f[k] !== MF0()[k]).length + ['min', 'pmin', 'pmax', 'wmax', 'pot', 'fa', 'ls', 'mine', 'exp', 'noleg', 'q'].filter(k => f[k]).length + (f.max < 99) + (f.amin > 15) + (f.amax < 45);
  const th = (k, lab, c = '') => `<th class="${c}" data-act="mfS" data-k="${k}" style="cursor:pointer">${lab}${f.sort === k ? (f.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`;
  const pager = pages > 1 ? `<div class="row" style="justify-content:center;gap:6px"><button class="btn sm" data-act="mfP" data-v="0" ${f.pg ? '' : 'disabled'}>«</button><button class="btn sm" data-act="mfP" data-v="${f.pg - 1}" ${f.pg ? '' : 'disabled'}>‹</button><span class="mut">Pagina ${f.pg + 1} di ${pages}</span><button class="btn sm" data-act="mfP" data-v="${f.pg + 1}" ${f.pg < pages - 1 ? '' : 'disabled'}>›</button><button class="btn sm" data-act="mfP" data-v="${pages - 1}" ${f.pg < pages - 1 ? '' : 'disabled'}>»</button></div>` : '';
  return head('Mercato', `<span class="pill ${windowOpen(Wd) ? 'good' : 'bad'}">${windowOpen(Wd) ? 'Finestra aperta' : 'Finestra chiusa'}</span><span class="pill">Budget mercato <b>${money(budget)}</b></span><span class="pill">Stipendi ${money(wageBill(Wd, u))} su ${money(Wd.user.wb ?? 0)}</span><span class="pill">Rosa ${u.pl.length}/${SQUAD_MAX}</span>`) +
    (sim ? `<div class="card row sp"><span>Giocatori simili a <b>${esc(pName(sim))}</b> (${ROLE_NAME[natRole(sim)]}, ${sim.age} anni, valutazione ${ovr(sim)}): ordinati per somiglianza di attributi, ruolo ed età.</span><button class="btn sm" data-act="mfSimOff">Torna alla ricerca normale</button></div>` : '') +
    `<details class="card mfil" ${(g.mfOpen ?? (typeof innerWidth === 'undefined' || innerWidth > 700)) ? 'open' : ''}><summary data-act="mfOpen"><b>Filtri</b>${active ? ` <span class="pill">${active} attivi</span>` : ''}</summary>
      <div class="mgrid">
      <label class="f">Cerca<input type="text" value="${esc(f.q)}" data-ch="mfq" placeholder="Nome del Pokémon"></label>
      <label class="f">Regione${sel('mf', [['Tutte', 'Tutte'], ...REGIONS.map(r => [r, r + ` (osservatori ${Math.round(Wd.user.kn[r] ?? 15)}%)`])], f.reg, 'data-k="reg"')}</label>
      <label class="f">Divisione del club${sel('mf', [['Tutte', 'Tutte'], ...DIV_NAME.slice(0, DIVS).map((n, i) => [i, n])], f.div, 'data-k="div"')}</label>
      <label class="f">Ruolo${sel('mf', [['Tutti', 'Tutti'], ...ROLES.map(r => [r, ROLE_NAME[r]])], f.role, 'data-k="role"')}</label>
      <label class="f">Tipo${sel('mf', [['Tutti', 'Tutti'], ...TYPES.map(t => [t, t])], f.ty, 'data-k="ty"')}</label>
      <label class="f">Rarità${sel('mf', [['Tutte', 'Tutte'], ['uni', 'Unici'], ['shy', 'Solo shiny'], ['rare', 'Rari (2-3 esemplari)'], ['com', 'Comuni']], f.rar, 'data-k="rar"')}</label>
      ${rng('min', 'max', 'Valutazione', 0, 99)}
      ${rng('amin', 'amax', 'Età', 15, 45)}
      ${rng('pmin', 'pmax', 'Prezzo richiesto (M ₽)', 0, 999, .01)}
      ${num('wmax', 'Stipendio max (M ₽ l’anno)', 0, 99, .01)}
      <label class="f">Potenziale min${sel('mf', [[0, 'Qualsiasi'], [5, '★★ e oltre'], [7, '★★★ e oltre'], [10, '★★★★ e oltre'], [12, '★★★★★']], f.pot, 'data-k="pot"')}</label>
      <label class="f">Per pagina${sel('mf', [[25, 25], [50, 50], [100, 100], [200, 200]], f.per, 'data-k="per"')}</label>
      </div>
      <div class="row" style="margin-top:8px">${tog('mine', 'Alla mia portata')}${tog('fa', 'Solo svincolati')}${tog('ls', 'Solo in vendita')}${tog('exp', 'Contratto in scadenza')}${tog('noleg', 'Niente leggendari')}${f.role !== 'Tutti' ? tog('alt', 'Anche come ruolo alternativo') : ''}<button class="btn sm ghost" data-act="mfReset">Azzera filtri</button><button class="btn sm ghost" data-act="nav" data-v="trasferimenti">Centro trasferimenti</button></div>
    </details>
    <p class="mut" style="margin:0">${total} giocatori trovati${total ? `, mostro ${f.pg * f.per + 1}-${Math.min(total, (f.pg + 1) * f.per)}` : ''}. «Prezzo» è quanto chiede il club oggi, 0 per gli svincolati; «Alla mia portata» tiene conto del budget mercato e del margine stipendi. Nelle regioni poco osservate la valutazione è una forbice.</p>
    ${pager}
    <div class="tw" style="max-height:640px"><table><thead><tr>${th('n', 'Pokémon')}<th>Club</th><th>Ruolo</th>${th('age', 'Età', 'r')}${th('ovr', 'Val', 'c')}${th('pot', 'Pot')}${th('price', 'Prezzo', 'r')}${th('wage', 'Stip.', 'r')}${sim ? th('sim', 'Somiglianza', 'r') : ''}</tr></thead><tbody>${shown.map(p => `<tr class="click" data-act="player" data-id="${p.id}"><td><span class="pn">${sprite(p.sp)}<b>${esc(pName(p))}</b></span></td><td>${p.team >= 0 ? esc(tName(Wd, p.team)) : '<span class="mut">Svincolato</span>'}</td><td>${roleTag(natRole(p))}</td><td class="r">${p.age}</td><td class="c">${ovrShown(Wd, p)}</td><td>${potShown(Wd, p)}</td><td class="r ${price.get(p) > budget ? 'bad' : ''}">${p.team < 0 ? '<span class="mut">gratis</span>' : money(price.get(p))}</td><td class="r">${money(p.con.w)}</td>${sim ? `<td class="r">${Math.max(0, Math.round(100 - likeness(p, sim) * 3))}%</td>` : ''}</tr>`).join('')}</tbody></table></div>
    ${pager}
    <div class="card"><h3>I tuoi giocatori in vendita</h3>${listed.length ? listed.map(p => `<span class="pill" data-act="player" data-id="${p.id}" style="cursor:pointer">${esc(pName(p))} · ${money(p.list)}</span>`).join(' ') : '<p class="mut" style="margin:0">Nessuno. Metti in vendita un giocatore dalla sua scheda: le offerte arriveranno nella posta.</p>'}</div>`;
};
A.mf = el => { const f = G().mf; G().mfOpen = true; const k = el.dataset.k; f[k] = ['reg', 'role', 'ty', 'rar', 'div'].includes(k) ? el.value : (el.value === '' ? 0 : +el.value); if (k === 'max' && !el.value) f.max = 99; if (k === 'amax' && !el.value) f.amax = 45; if (k === 'amin' && !el.value) f.amin = 15; f.pg = 0; rerender(); };
A.mfq = el => { G().mfOpen = true; G().mf.q = el.value.trim(); G().mf.pg = 0; rerender(); };
A.mfT = el => { G().mfOpen = true; const f = G().mf, k = el.dataset.k; f[k] = !f[k]; f.pg = 0; rerender(); };
A.mfa = () => A.mfT({ dataset: { k: 'fa' } });
A.mfl = () => A.mfT({ dataset: { k: 'ls' } });
A.mfS = el => { const f = G().mf, k = el.dataset.k; if (f.sort === k) f.dir = -f.dir; else { f.sort = k; f.dir = ['n', 'age', 'price', 'wage'].includes(k) ? 1 : -1; } f.pg = 0; rerender(); };
A.mfP = el => { G().mf.pg = Math.max(0, +el.dataset.v); rerender(); document.querySelector('.main')?.scrollTo?.(0, 0); };
A.mfReset = () => { G().mf = MF0(); rerender(); };
A.mfOpen = el => { const d = el.closest('details'); setTimeout(() => { G().mfOpen = d.open; }, 0); };
A.mfSimOff = () => { const f = G().mf; f.sim = null; if (f.sort === 'sim') { f.sort = 'ovr'; f.dir = -1; } rerender(); };
// «Trova giocatori simili a…»: stesso ruolo, valutazione vicina, ordinati per somiglianza
A.similar = el => { const Wd = W(), p = Wd.players[+el.dataset.id]; const o = ovr(p); G().mf = { ...MF0(), role: natRole(p), min: Math.max(0, o - 8), max: Math.min(99, o + 8), sim: p.id, sort: 'sim', dir: -1 }; A.nav({ dataset: { v: 'mercato' } }); };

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
    <div class="card" style="grid-column:1/-1"><h3>Bacheca</h3>${cabinet(tro)}</div></div>` +
    (mine ? '' : squadTable(Wd, t.pl, { team: t }));
};
A.club = el => { G().view = 'club'; G().arg = el.dataset.id; closeModal(); rerender(); };

// ---------- CARRIERA E LAVORO ----------
SCREENS.lavoro = g => {
  const Wd = g.W, u = Wd.user;
  const vac = Wd.vac.filter(v => !v.pending || Wd.week - v.since > 0).map(v => Wd.teams[v.team]).filter(t => t && !(t.mgr && t.mgr.user));
  return head('Carriera') + `<div class="grid g2"><div class="card"><h3>${esc(u.name)}</h3><p style="margin:0">Reputazione <b>${u.rep}</b>/99 ${bar(u.rep, 99)}</p>${u.team == null ? '<p class="bad">Sei senza squadra: candidati per una panchina libera e premi Continua per far passare le settimane.</p>' : ''}
    <h4 style="margin-top:12px">Bacheca dell'allenatore</h4>${cabinet(u.tro || [], { size: 52, empty: 'Ancora nessun trofeo vinto da allenatore.' })}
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
  const row = e => `<tr><td>S${e.s}</td><td><span class="pn">${trophy(e.c, 26)}${esc(e.n)}</span></td><td>${tLink(Wd, e.w, Wd.user.team)}</td><td class="mut">${e.r != null ? esc(tName(Wd, e.r)) : ''}</td></tr>`;
  const awards = last(h.awards, 40);
  return head('Albo d’oro') + (h.champions.length ? '' : '<p class="mut">Le prime vincitrici arriveranno a fine stagione.</p>') + `<div class="grid g2">
   <div class="card"><h3>Coppe internazionali</h3><table><tbody>${last(h.euro).map(row).join('')}${last(h.types).map(e => `<tr><td>S${e.s}</td><td><span class="pn">${trophy(e.c, 26)}${esc(e.n)}</span></td><td><b>${esc(e.wn || '')}</b></td><td></td></tr>`).join('')}</tbody></table></div>
   <div class="card"><h3>Premi individuali</h3><table><tbody>${awards.map(a => `<tr><td>S${a.s}</td><td>${esc(a.k)}</td><td><span class="pn">${sprite(a.sp)}<b>${esc(spName(a.sp))}</b></span></td><td class="mut">${a.g ? a.g + ' gol' : ''}</td></tr>`).join('')}</tbody></table></div>
   <div class="card"><h3>Campioni nazionali</h3><table><tbody>${last(h.champions.filter(e => e.c.endsWith(':0')), 40).map(row).join('')}</tbody></table></div>
   <div class="card"><h3>Coppe nazionali</h3><table><tbody>${last(h.cups, 40).map(row).join('')}</tbody></table></div></div>
   <div class="card"><h3>I trofei</h3><p class="mut" style="margin:0 0 8px">Ogni regione ha i suoi trofei, nello stile del paese a cui si ispira. Il campionato di Prima Divisione si vince in oro, la Seconda in argento, la Terza in bronzo, la Quarta in acciaio.</p>
     <div class="cabinet">${[['E:CL', 'Lega dei Campioni'], ['E:EL', 'Coppa delle Regioni'], ['T', 'Coppa dei Tipi']].map(([c, n]) => `<div class="tro">${trophy(c, 64, n)}<b>${n}</b></div>`).join('')}</div>
     <div class="tgal">${REGIONS.map(r => `<div class="treg"><b>${esc(r)}</b><small class="mut">${esc(trophyStyle(r))}</small><div class="row" style="gap:6px;justify-content:center">${[0, 1, 2, 3].map(d => trophy(`L:${r}:${d}`, d ? 34 : 54, `${DIV_NAME[d]} di ${r}`)).join('')}${trophy('C:' + r, 54, 'Coppa di ' + r)}</div></div>`).join('')}</div></div>`;
};

// ---------- FINE STAGIONE ----------
SCREENS.fine = g => {
  const Wd = g.W, S = Wd.summary; if (!S) return SCREENS.home(g);
  const aw = S.awards.map(a => `<div class="card row">${sprite(Wd.players[a.id]?.sp ?? 0, 'mid')}<div><h4>${esc(a.k)}</h4><b>${esc(spName(Wd.players[a.id]?.sp ?? 0))}</b><br><small class="mut">${esc(tName(Wd, a.t))}${a.g ? ` · ${a.g} gol` : ''}</small></div></div>`).join('');
  const champs = S.champs.filter(e => e.c.endsWith(':0'));
  return head(`Stagione ${S.s}: il verdetto`) + (S.user ? `<div class="card"><h2 class="${S.user.ok ? 'good' : 'bad'}">${S.user.pos}º posto · obiettivo ${S.user.ok ? 'raggiunto' : 'mancato'}</h2><p class="mut" style="margin:4px 0 0">L'obiettivo era ${esc(S.user.obj.txt)}.${S.promo.includes(S.user.team) ? ' Promozione conquistata!' : S.rele.includes(S.user.team) ? ' Retrocessione.' : ''}</p></div>` : '') +
    `<div class="grid g4">${aw}</div><div class="grid g2"><div class="card"><h3>Campioni</h3><table><tbody>${champs.map(e => `<tr><td><span class="pn">${trophy(e.c, 26)}${esc(e.n)}</span></td><td>${tLink(Wd, e.w, Wd.user.team)}</td></tr>`).join('')}${S.euro.map(e => `<tr><td><span class="pn">${trophy(e.c, 26)}${esc(e.n)}</span></td><td><b>${esc(e.wn || tName(Wd, e.w))}</b></td></tr>`).join('')}${S.cups.map(e => `<tr><td><span class="pn">${trophy(e.c, 26)}${esc(e.n)}</span></td><td>${tLink(Wd, e.w, Wd.user.team)}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><h3>Promosse</h3><p>${S.promo.map(id => esc(tName(Wd, id))).join(', ')}</p><h3>Retrocesse</h3><p>${S.rele.map(id => esc(tName(Wd, id))).join(', ')}</p></div></div>
    <button class="btn pri" data-act="cont">Inizia la stagione ${S.s + 1}</button>`;
};

// ---------- IMPOSTAZIONI ----------
SCREENS.impostazioni = g => head('Impostazioni') + `<div class="grid g2"><div class="card" style="display:grid;gap:10px"><h3>Salvataggio</h3><p class="mut" style="margin:0">La carriera si salva da sola a ogni settimana in questo browser. Per spostarla altrove copia il salvataggio e incollalo in un file .json, poi importalo dalla schermata iniziale.</p>
  <div class="row"><button class="btn pri" data-act="save">Salva ora</button><button class="btn" data-act="copySave">Copia salvataggio</button><button class="btn ghost" data-act="toTitle">Menu principale</button></div></div>
  <div class="card" style="display:grid;gap:10px"><h3>Partita in diretta</h3><label class="f">Velocità predefinita${sel('liveSpeed', [[600, 'Lenta'], [250, 'Normale'], [90, 'Veloce'], [25, 'Velocissima']], g.speed || 250)}</label>
  <label class="f">Velocità dei sorteggi di coppa${sel('drawSpeed', [[1200, 'Lenta'], [550, 'Normale'], [180, 'Veloce'], [0, 'Istantanea']], g.drawSpeed ?? 550)}</label></div></div>
  <div class="card"><h3>Note di aggiornamento</h3><div class="pnotes">${notesHTML()}</div></div>`;
A.copySave = async () => { try { await navigator.clipboard.writeText(pack(W())); toast('Salvataggio copiato negli appunti'); } catch { toast('Il browser non permette di copiare'); } };
A.liveSpeed = el => { G().speed = +el.value; };
A.drawSpeed = el => { G().drawSpeed = +el.value; };
