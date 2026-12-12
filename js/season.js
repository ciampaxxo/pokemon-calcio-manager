// Avanzamento della carriera: slot di gioco, effetti settimanali, finanze, dirigenza, mercato, fine stagione.
import { REGIONS, homeOf, SPECIES, REGION_WEATHER, ATTR, ROLES } from './data.js';
import { bestFormation, recount, legendaries, rebornAsYouth, isUnique, isLimited, capOf, joinBlock, levelPremium, AI_PREMIUM_MAX, legCount, SQUAD_MAX, SQUAD_MIN, LEG_MAX, DIVS, DIV_NAME, available, slotsOf, autoPick, teamOvr, ovr, ovrAt, natRole, value, askWage, makeYouth, makePlayer, pickSpecies, newStats, trSum, personName, attrs } from './world.js';
import { Match, shootout, pname, analysis } from './engine.js';
import { buildCalendar, setupComps, computeQual, fixturesFor, record, needsShootout, afterSlot, setupTypeCup, userSide, userNatId, userCT, natAllowed, NAT_MIN, NAT_MAX, team, leagueId, cupId, CL, EL, TC, COMP_NAME, sortTable, compWinner, compRunnerUp, windowOpen, slotLabel, playoffId } from './comps.js';
import { rnd, ri, pick, chance, clamp, shuffle, gauss } from './rng.js';
import { aiMarket, returnLoans, setBudgets, logTx, aiTarget, SQUAD_START, wageBill, acceptLoan, incomeYear } from './market.js';
import { dayTick, windowClosed, payDues, preContracts } from './deals.js';
import { FAC, facWeek, ticketMult, seats, injMult, recMult, trInjMult, labMult } from './facilities.js';

// ---------- economia ----------
export const TV = [34, 19, 10, 6, 4, 3];          // milioni a stagione per divisione
export const TICKET = [45, 30, 20, 14, 10, 8];     // prezzo medio del biglietto (₽)
export const SPONSOR = [12, 5, 2, 1, .6, .4];
export const PRIZE_POS = [[25, 18, 14, 11, 9, 7, 5, 4, 3, 2], [8, 6, 4, 3, 2.5, 2, 1.5, 1, .8, .6], [3, 2.2, 1.6, 1.2, 1, .8, .6, .5, .4, .3], [1.5, 1.1, .8, .6, .5, .4, .3, .25, .2, .15], [.8, .6, .4, .3, .25, .2, .15, .1, .1, .1], [.5, .4, .3, .2, .15, .1, .1, .1, .1, .1]];
export const EURO_PRIZE = { [CL]: { join: 10, win: 1.5, ko: [7, 10, 20] }, [EL]: { join: 4, win: .6, ko: [3, 4, 8] } };
export const CUP_PRIZE = [.15, .3, .6, 1.2, 2.5, 5];
export const CUP_RUNNER = 2;                          // finalista sconfitto della coppa nazionale
export const EURO_RUNNER = { [CL]: 9, [EL]: 3 };      // finalista sconfitto delle coppe internazionali
// contributo della società a inizio stagione, per divisione: va dal 70% (ultimo posto) al 130% (primo posto)
export const BOARD = [12, 5, 2, .8, .5, .3];
export const PROMO_BONUS = [10, 4, 1.5, .6, .3, .2];  // premio a chi sale nella divisione indicata
export function boardGrant(div, pos, n = 10) { return Math.round(BOARD[div] * (1.3 - .6 * (pos - 1) / Math.max(1, n - 1)) * 10) / 10; }
export const FOCUS = {
  equilibrato: { n: 'Equilibrato', at: ATTR, m: .6 },
  fisico: { n: 'Fisico', at: ['VEL', 'FIS', 'RES'], m: 1 },
  tecnico: { n: 'Tecnico', at: ['PAS', 'DRI', 'TIR'], m: 1 },
  tattico: { n: 'Tattico', at: ['PAS', 'DIF'], m: 1 },
  difesa: { n: 'Difesa', at: ['DIF', 'FIS', 'PAR'], m: 1 },
  attacco: { n: 'Attacco', at: ['TIR', 'DRI', 'VEL'], m: 1 },
  recupero: { n: 'Recupero', at: [], m: 0 }
};
export const INTENSITY = [{ n: 'Bassa', g: .5, cost: 3 }, { n: 'Media', g: 1, cost: 6 }, { n: 'Alta', g: 1.5, cost: 10 }];
export const STAFF_ROLES = { vice: 'Allenatore in seconda', prep: 'Preparatore atletico', fisio: 'Fisioterapista', scout: 'Osservatore', giov: 'Responsabile giovanili' };
const SPEC = { vice: ['tecnico', 'tattico', 'attacco', 'difesa'], prep: ['fisico'], fisio: [], scout: [], giov: [] };

const ageFactor = a => a <= 21 ? 1.5 : a <= 25 ? 1.2 : a <= 29 ? 1 : a <= 33 ? .6 : .3;
const slotsInSeason = () => buildCalendar().length;
export const slotCode = W => W.calendar[W.week];

// ---------- inizio carriera ----------
export function startCareer(W, opt) {
  W.user = {
    name: opt.name || 'Allenatore', team: opt.team, rep: opt.rep ?? clamp(W.teams[opt.team].rep - 8, 10, 80), conf: 60, obj: null,
    train: { focus: 'equilibrato', int: 1 }, staff: makeStaffSet(opt.team != null ? W.teams[opt.team].rep : 40),
    since: W.season, staffMarket: [], kn: Object.fromEntries(REGIONS.map(r => [r, 15])), scoutReg: null, apps: [], hist: [], natType: opt.natType || null, seen: {}
  };
  if (opt.team != null) { const t = W.teams[opt.team]; W.user.kn[t.reg] = 70; W.user.scoutReg = t.reg; t.mgr = { n: W.user.name, rep: W.user.rep, user: true }; }
  if (opt.founded) W.user.fnd = opt.team;
  W.inbox = []; W.news = []; W.vac = []; W.sent = {}; W.deals = []; W.dues = [];
  // a inizio carriera tutti i contratti durano cinque stagioni
  for (const p of Object.values(W.players)) if (p.team >= 0 && !p.yt) p.con.y = 5;
  newSeason(W, true);
  if (opt.founded) msg(W, 'board', `È nato ${W.teams[opt.team].n}`, `Il club che hai fondato prende il posto di ${opt.founded}, fallito in estate: i suoi giocatori sono ora svincolati. Si parte da ${DIV_NAME[DIVS - 1]}, con strutture al livello 1 e un budget di ${money(W.teams[opt.team].bal)}. I soci fondatori chiedono la promozione entro tre stagioni. Le strutture si migliorano dalla pagina Strutture.`);
  if (opt.founded) news(W, 'club', `${opt.founded} fallisce: al suo posto in ${DIV_NAME[DIVS - 1]} di ${W.teams[opt.team].reg} nasce ${W.teams[opt.team].n}, fondato da ${W.user.name}.`, [opt.team]);
  else msg(W, 'board', 'Benvenuto in panchina', `La dirigenza di ${W.teams[opt.team].n} ti dà il benvenuto. Obiettivo della stagione: ${W.user.obj.txt}. La dirigenza ti mette a disposizione ${money(W.user.tb)} per il mercato e ${money(W.user.wb)} l’anno per gli stipendi.`);
}
export function makeStaffSet(rep) {
  const o = {};
  for (const r of Object.keys(STAFF_ROLES)) o[r] = makeStaff(r, clamp(Math.round(rep / 25 + gauss() * .7), 1, 5));
  return o;
}
export const staffWage = st => Math.round((.15 + st * st * .12) * 100) / 100;
export const courseCost = st => Math.round((.3 + st * st * .2) * 10) / 10;
export const courseWeeks = st => 4 + st * 2;
export function makeStaff(role, st) {
  return { n: personName(), role, st, spec: SPEC[role].length ? pick(SPEC[role]) : null, w: staffWage(st) };
}
export const money = v => (Math.abs(v) >= 1 ? (Math.round(v * 100) / 100).toLocaleString('it-IT') + ' M ₽' : Math.round(v * 1000).toLocaleString('it-IT') + ' mila ₽');

// ---------- posta e notizie ----------
export function msg(W, k, t, b, act, key) {
  if (key) { if (W.sent[key]) return; W.sent[key] = 1; }
  W.msgId = (W.msgId || 0) + 1;
  W.inbox.unshift({ id: W.msgId, s: W.season, w: W.week, k, t, b, act: act || null, read: false, done: false });
  if (W.inbox.length > 150) W.inbox.length = 150;
}
export function news(W, k, t, ids) {
  W.news.unshift({ s: W.season, w: W.week, k, t, ids: ids || [] });
  if (W.news.length > 250) W.news.length = 250;
}
export const userTeam = W => W.user && W.user.team != null ? W.teams[W.user.team] : null;

// ---------- nuova stagione ----------
export function newSeason(W, first) {
  if (!first) W.season++;
  W.qual = first ? computeQual(W) : W.qual;
  setupComps(W, W.qual);
  W.calendar = buildCalendar(); W.week = 0; W.phase = 'pre'; W.nat = W.nat || [];
  for (const t of W.teams) {
    t.season = { inc: {}, exp: {} };
    // la società versa il contributo: dipende dalla divisione in cui si gioca e dal piazzamento dell'anno prima
    { const L = first ? null : t.last, pos = first || !L ? divRank(W, t) : L.div > t.div ? 1 : L.div < t.div ? L.n : L.pos; t.grant = boardGrant(t.div, pos, L?.n || 10); earn(t, 'Contributo società', t.grant); }
    t.sponsor = Math.round(SPONSOR[t.div] * (.7 + t.rep / 120) * 10) / 10;
    if (t.mgr && t.mgr.user && !first) fixXI(W, t); else autoPick(W, t, t.mgr && t.mgr.user);
  }
  if (!first) checkPromises(W);
  if (!first) payDues(W);
  W.day = 0;
  for (const p of Object.values(W.players)) { p.st = newStats(); p.ycAcc = 0; }
  // numeri di maglia
  for (const t of W.teams) assignNumbers(W, t);
  const u = userTeam(W);
  W.fr = []; W.pend = [];
  if (u && u.grant) msg(W, 'board', `Contributo della società: ${money(u.grant)}`, `La società ha versato ${money(u.grant)} per la nuova stagione in ${DIV_NAME[u.div]}${u.last ? `, dopo il ${u.last.pos}° posto dell'anno scorso` : ''}. Il contributo cresce con la divisione e con il piazzamento.`);
  if (u) { fillSquad(W, u, SQUAD_START); fixXI(W, u); setObjective(W); offerSponsors(W); setBudgets(W); }
  W.user && (W.user.staffMarket = Object.keys(STAFF_ROLES).flatMap(r => [makeStaff(r, ri(1, 5)), makeStaff(r, ri(1, 4))]));
  natInvite(W);
  news(W, 'season', `Inizia la stagione ${W.season}: in palio ${REGIONS.length * DIVS} campionati, ${REGIONS.length} coppe nazionali aperte a tutti i club, la Lega dei Campioni, la Coppa delle Regioni e la Coppa dei Tipi.`);
}
export function assignNumbers(W, t) {
  const used = new Set();
  const pref = { POR: [1, 12, 22], DC: [4, 5, 6, 15], TER: [2, 3, 13, 14], MED: [8, 16, 18], CC: [8, 6, 16, 20], TRQ: [10, 7, 21], ALA: [7, 11, 17, 19], ATT: [9, 11, 99, 23] };
  for (const id of t.pl) { const p = W.players[id]; if (p.sh && !used.has(p.sh)) used.add(p.sh); else p.sh = 0; }
  for (const id of t.pl.concat(t.yth || [])) {
    const p = W.players[id]; if (p.sh) continue;
    p.sh = (pref[natRole(p)] || []).find(n => !used.has(n)) || [...Array(60).keys()].map(i => i + 24).find(n => !used.has(n));
    used.add(p.sh);
  }
}
function divRank(W, t) {
  const ids = W.regions[t.reg].divs[t.div];
  return ids.slice().sort((a, b) => teamOvr(W, W.teams[b]) - teamOvr(W, W.teams[a])).indexOf(t.id) + 1;
}
export function setObjective(W) {
  const t = userTeam(W), r = divRank(W, t);
  let o;
  if (t.fnd != null && t.div === DIVS - 1 && W.season < t.fnd + 3) o = W.season < t.fnd + 2 ? [7, `crescere: la promozione è attesa entro la stagione ${t.fnd + 2}`] : [2, 'ottenere la promozione, come promesso alla fondazione'];
  else if (t.div === 0) o = r <= 1 ? [1, 'vincere il campionato'] : r <= 3 ? [3, 'qualificarsi per la Lega dei Campioni'] : r <= 6 ? [7, 'chiudere in zona europea'] : [8, 'evitare la retrocessione'];
  else o = r <= 1 ? [1, 'vincere il campionato e salire'] : r <= 2 ? [2, 'arrivare almeno allo spareggio promozione'] : r <= 5 ? [4, 'lottare per la promozione'] : r <= 7 ? [7, 'chiudere a metà classifica'] : t.div < DIVS - 1 ? [8, 'evitare la retrocessione'] : [9, 'non chiudere ultimi'];
  W.user.obj = { pos: o[0], txt: o[1], rank: r };
}
function offerSponsors(W) {
  const t = userTeam(W);
  const base = SPONSOR[t.div] * (.7 + t.rep / 120);
  const names = ['Silph S.p.A.', 'Devon Corporation', 'Poké Mart', 'Macro Cosmos', 'Lega Pokémon Assicurazioni', 'Galactic Energia', 'Aether Foundation', 'Rotom Phone', 'Bici Ciclamino', 'Pasticceria Lumiose', 'Cantiere Libecciopoli', 'Pokéball Factory'];
  const offers = shuffle(names.slice()).slice(0, 3).map((n, i) => {
    const fixed = Math.round(base * [1.1, .8, .55][i] * 10) / 10;
    const bonus = Math.round(base * [0, .5, 1][i] * 10) / 10;
    return { n, fixed, bonus, cond: ['', 'se raggiungi l’obiettivo', 'se finisci tra le prime 3'][i] };
  });
  msg(W, 'sponsor', 'Proposte di sponsorizzazione', 'Tre aziende vogliono il loro marchio sulla maglia. Scegli una proposta: la quota fissa si incassa durante la stagione, il premio a fine stagione.', offers.map((o, i) => ({ l: `${o.n}: ${money(o.fixed)}${o.bonus ? ` + ${money(o.bonus)} ${o.cond}` : ''}`, a: 'sponsor', d: o })));
}

// ---------- uno slot ----------
export function weatherFor(W, h) { const t = team(W, h); return pick(REGION_WEATHER[t.reg] || ['sereno', 'pioggia', 'sole', 'nebbia']); }
export function prepareSlot(W) {
  const slot = slotCode(W);
  if (!slot) return null;
  if (slot[0] === 'P' && (W.fr || []).length && !W.comps.F) W.comps.F = { id: 'F', t: 'F', n: 'Amichevole', teams: [] };
  if (slot === 'T1' && !W.comps[TC]) setupTypeCup(W);
  const fx = fixturesFor(W, slot);
  // formazione e tattica solo per chi gioca questa settimana
  const busy = new Set(fx.flatMap(f => [f.h, f.a]));
  for (const t of W.teams) if (busy.has(t.id) && !(t.mgr && t.mgr.user)) { aiTactics(W, t); autoPick(W, t); }
  for (const f of fx) f.weather = weatherFor(W, f.h);
  const u = W.user && W.user.team;
  if (u != null) fixXI(W, W.teams[u]);
  const nid = userNatId(W);
  if (nid != null && slot[0] === 'T') fixXI(W, team(W, nid));
  const userFx = fx.find(f => userSide(W, f) != null) || null;
  return { slot, fx, userFx };
}
// sistema la formazione dell'utente: chi è infortunato o squalificato lascia il posto al migliore disponibile
export function fixXI(W, t) {
  const ok = id => id != null && available(W, id) && t.pl.includes(id);
  const slots = slotsOf(t.tac.f);
  if (t.xi.length !== slots.length) t.xi = slots.map((_, i) => t.xi[i] ?? null);
  const used = new Set(t.xi.filter(ok));
  const changed = [];
  t.xi = t.xi.map((id, i) => {
    if (ok(id)) return id;
    const role = slots[i][0];
    const c = t.pl.filter(x => !used.has(x) && available(W, x)).map(x => W.players[x]).sort((a, b) => ovrAt(b, role) - ovrAt(a, role))[0];
    if (!c) return null;
    used.add(c.id); if (id != null) changed.push([id, c.id]);
    return c.id;
  });
  const bench = (t.bench || []).filter(x => ok(x) && !used.has(x));
  for (const p of t.pl.filter(x => available(W, x) && !used.has(x) && !bench.includes(x)).map(x => W.players[x]).sort((a, b) => ovr(b) - ovr(a))) { if (bench.length >= 9) break; bench.push(p.id); }
  t.bench = bench.slice(0, 9);
  if (!t.xi.includes(t.tac.pen) || !t.xi.includes(t.tac.fk) || !t.xi.includes(t.tac.cap)) {
    const xs = t.xi.filter(Boolean).map(x => W.players[x]).sort((a, b) => attrs(b).TIR - attrs(a).TIR);
    if (!t.xi.includes(t.tac.pen)) t.tac.pen = xs[0] ? xs[0].id : null;
    if (!t.xi.includes(t.tac.fk)) t.tac.fk = xs[1] ? xs[1].id : t.tac.pen;
    if (!t.xi.includes(t.tac.cap)) { const c = xs.slice().sort((a, b) => b.age - a.age)[0]; t.tac.cap = c ? c.id : null; }
  }
  return changed;
}
// la dirigenza non lascia la squadra senza giocatori: promuove i giovani e prende svincolati a poco
export function fillSquad(W, t, min) {
  const got = [];
  for (const id of (t.yth || []).slice().sort((a, b) => ovr(W.players[b]) - ovr(W.players[a]))) {
    if (t.pl.length >= min) break;
    const p = W.players[id]; if (p.age < 17) continue;
    t.yth = t.yth.filter(x => x !== id); t.pl.push(id); p.yt = 0; p.con = { w: askWage(p, t.rep), y: 2 }; got.push(p);
  }
  while (t.pl.length < min && W.fa.length) {
    const need = ROLES.map(r => [r, t.pl.filter(id => natRole(W.players[id]) === r).length]).sort((a, b) => a[1] - b[1])[0][0];
    const c = W.fa.map(id => W.players[id]).filter(p => p && !p.inj && !joinBlock(W, t, p) && levelPremium(W, t, p) <= 1 && natRole(p) === need && wageAsk(W, p, t) < Math.max(.2, t.bal * .02)).sort((a, b) => ovr(b) - ovr(a))[0]
      || W.fa.map(id => W.players[id]).filter(p => p && !p.inj && !joinBlock(W, t, p)).sort((a, b) => wageAsk(W, a, t) - wageAsk(W, b, t))[0];
    if (!c) break;
    moveTo(W, c, t, 0, wageAsk(W, c, t), 1); got.push(c);
  }
  if (got.length) { assignNumbers(W, t); msg(W, 'board', 'Rosa ridotta all’osso', `La rosa era troppo corta: la dirigenza ha aggiunto ${got.map(p => pname(W, p.id)).join(', ')}. Rinnova i contratti in tempo e rinforza la squadra dal mercato.`); }
}
function aiTactics(W, t) {
  if (rnd() < .04) bestFormation(W, t);
  // anche i club del computer preparano le partite: una o due sessioni a caso
  if (!t.prep || rnd() < .25) t.prep = shuffle(['pos', 'def', 'set']).slice(0, ri(1, 2));
}
// gioca (o registra, se già giocata in diretta) una partita
export function playFixture(W, f, result) {
  const H = team(W, f.h), A = team(W, f.a);
  let r = result;
  if (!r) {
    // le partite dell'utente registrano le azioni: servono all'analisi del dopo partita
    const mine = userSide(W, f) != null;
    const m = new Match(W, H, A, { weather: f.weather, neutral: f.neutral, trace: mine }); m.run(); r = m.result(); r.ev = m.ev;
    if (mine) r.an = analysis(m);
  }
  let pen = null;
  if (needsShootout(W, f, r)) pen = r.pen || shootout(W, H, A);
  r.pen = pen;
  record(W, f, r, pen);
  settle(W, f, r);
  return r;
}
export function runSlot(W, userResult) {
  const P = prepareSlot(W); if (!P) return null;
  const results = [];
  for (const f of P.fx) {
    const r = playFixture(W, f, P.userFx === f ? userResult : null);
    results.push({ f, r });
  }
  finishSlot(W, P, results);
  return { ...P, results };
}

// effetti di una partita su giocatori, finanze, dirigenza
function settle(W, f, r) {
  const comp = W.comps[f.c], isNat = comp && comp.nat, league = comp && comp.t === 'L';
  const H = team(W, f.h), A = team(W, f.a);
  for (const [id, mins] of Object.entries(r.played)) {
    const p = W.players[id]; if (!p) continue;
    if (isNat) { p.car.nat = (p.car.nat || 0) + 1; continue; }
    p.st.ap++; p.car.ap++; p.st.rt += r.rt[id] || 6; p.st.mins = (p.st.mins || 0) + mins;
    p.xp = (p.xp || 0) + mins;
  }
  for (const g of r.goals) {
    const p = W.players[g.id]; if (!p) continue;
    if (isNat) { p.car.ng = (p.car.ng || 0) + 1; continue; }
    p.st.g++; p.car.g++; if (league) p.st.lg = (p.st.lg || 0) + 1;
    if (g.as) { const a = W.players[g.as]; if (a) { a.st.a++; a.car.a++; } }
  }
  if (!isNat && r.motm && W.players[r.motm]) W.players[r.motm].st.mvp++;
  for (const c of r.cards) {
    const p = W.players[c.id]; if (!p || isNat || comp?.t === 'F') continue;
    if (c.c === 'y') { p.st.yc++; p.ycAcc++; if (p.ycAcc >= 6) { p.ban = (p.ban || 0) + 1; p.ycAcc = 0; } }
    else { p.st.rc++; p.ban = (p.ban || 0) + 1; }
  }
  const u = W.user && W.user.team;
  for (const i of r.inj) {
    const p = W.players[i.id]; if (!p) continue;
    let w = i.w;
    const pt = W.teams[p.team];
    if (pt) w = Math.max(1, Math.round(w * injMult(pt) * (p.team === u ? 1.15 - W.user.staff.fisio.st * .07 : 1)));
    p.inj = Math.max(p.inj, w);
    if (p.team === u) msg(W, 'inj', `Infortunio: ${pname(W, p.id)}`, `Il fisioterapista comunica che ${pname(W, p.id)} resterà fuori per circa ${w} ${w === 1 ? 'settimana' : 'settimane'}.`);
  }
  if (isNat) {
    // la nazionale allenata dall'utente: notizia e analisi come per il club
    const n = userNatId(W);
    if (n != null && (f.h === n || f.a === n)) {
      news(W, 'mine', `${H.n} ${r.hg}-${r.ag} ${A.n} (${comp.n})` + (r.pen ? `, ai rigori ${r.pen[0]}-${r.pen[1]}` : ''), []);
      if (r.an) W.user.lastAn = { s: W.season, c: f.c, cn: comp.n, h: f.h, a: f.a, hg: r.hg, ag: r.ag, pen: r.pen || null, an: r.an };
    }
    return;
  }
  // morale
  for (const [tm, my, ot] of [[H, r.hg, r.ag], [A, r.ag, r.hg]]) {
    const d = Math.sign(my - ot);
    for (const id of tm.pl) { const p = W.players[id]; if (!p) continue; p.mor = clamp(p.mor + (r.played[id] != null ? d * 4 : (ovr(p) > 70 ? -1.5 : 0)), 10, 100); }
  }
  // incasso del botteghino per la squadra di casa
  if (!f.neutral && H && !H.nat) {
    const fill = clamp(.55 + H.rep / 220 + (A.rep - 50) / 400 + (f.ko ? .12 : 0), .3, 1);
    const price = TICKET[H.div] * ticketMult(H) * (f.c.startsWith('E:') ? 1.5 : f.c === 'F' ? .4 : 1);
    earn(H, 'Biglietti', seats(H) * fill * price / 1e6);
  }
  // fiducia della dirigenza
  if (u != null && (f.h === u || f.a === u) && league) {
    const me = W.teams[u], op = f.h === u ? A : H, my = f.h === u ? r.hg : r.ag, ot = f.h === u ? r.ag : r.hg;
    const pts = my > ot ? 3 : my === ot ? 1 : 0;
    const exp = clamp(1.35 + (teamOvr(W, me) - teamOvr(W, op)) * .07 + (f.h === u ? .2 : -.2), .3, 2.6);
    W.user.conf = clamp(W.user.conf + (pts - exp) * (W.season === (W.user.since ?? 1) ? 2.2 : 3.2), 0, 100);
  }
  if (u != null && (f.h === u || f.a === u)) {
    const me = W.teams[u], my = f.h === u ? r.hg : r.ag, ot = f.h === u ? r.ag : r.hg, op = f.h === u ? A : H;
    news(W, 'mine', `${H.n} ${r.hg}-${r.ag} ${A.n} (${comp.n})` + (r.pen ? `, ai rigori ${r.pen[0]}-${r.pen[1]}` : ''), [f.h, f.a]);
    if (!league && comp.t !== 'L' && comp.t !== 'F' && W.user) W.user.conf = clamp(W.user.conf + (my > ot ? 1 : my < ot ? -1 : 0), 0, 100);
    me.last = { op: op.id, my, ot, c: comp.n };
    (W.user.res ||= []).push({ s: W.season, w: W.week, c: f.c, cn: comp.n, h: f.h, a: f.a, hg: r.hg, ag: r.ag, pen: r.pen || null, g: r.goals.map(g => ({ s: g.side, id: g.id, m: g.m })) });
    if (W.user.res.length > 200) W.user.res.shift();
    // l'analisi dell'ultima partita resta consultabile dalla home
    if (r.an) W.user.lastAn = { s: W.season, c: f.c, cn: comp.n, h: f.h, a: f.a, hg: r.hg, ag: r.ag, pen: r.pen || null, an: r.an };
  }
}
export function earn(t, k, v) { t.bal += v; t.season.inc[k] = (t.season.inc[k] || 0) + v; }
export function spend(t, k, v) { t.bal -= v; t.season.exp[k] = (t.season.exp[k] || 0) + v; }

function finishSlot(W, P, results) {
  const slot = P.slot;
  afterSlot(W, slot);
  // spareggi: avviso all'utente
  const uu = userTeam(W);
  if (slot === 'L18' && uu) { const u = uu, po = W.comps[playoffId(u.reg)]; const tie = po && po.ko[0].ties.find(t => t.a === u.id || t.b === u.id);
    if (tie) { const up = tie.b === u.id, opp = W.teams[up ? tie.a : tie.b]; msg(W, 'board', up ? 'Spareggio per restare in categoria' : 'Spareggio per la promozione', `Il campionato è finito: ${up ? 'il penultimo posto' : 'il secondo posto'} vale lo spareggio contro ${opp.n}, andata e ritorno (${up ? 'ritorno in casa nostra' : 'andata in casa nostra'}). ${up ? 'Chi vince resta in' : 'Chi vince sale in'} ${DIV_NAME[tie.d]}.`); } }
  const played = new Set(); for (const { f } of results) { played.add(f.h); played.add(f.a); }
  const u = userTeam(W);
  const nSlots = slotsInSeason();
  // squalifiche scontate
  for (const tid of played) { const t = team(W, tid); if (!t || t.nat) continue; for (const id of t.pl) { const p = W.players[id]; if (p && p.ban > 0 && !results.some(x => x.r.played[id] != null)) p.ban--; } }
  // allenamento, recupero, infortuni
  for (const t of W.teams) {
    const isU = t === u;
    const tr = isU ? W.user.train : { focus: 'equilibrato', int: 1 };
    const F = FOCUS[tr.focus] || FOCUS.equilibrato, I = INTENSITY[tr.int];
    const coach = isU ? .8 + (W.user.staff.vice.st / 5) * .35 + (t.fac.tr / 5) * .25 : .62 + (t.fac.tr / 5) * .7;
    const spec = isU && (W.user.staff.vice.spec === tr.focus || W.user.staff.prep.spec === tr.focus) ? 1.25 : 1;
    const physio = (isU ? 1 + W.user.staff.fisio.st / 5 * .4 : 1 + t.fac.tr / 5 * .15) * recMult(t);
    const busy = played.has(t.id);
    for (const id of t.pl.concat(t.yth || [])) {
      const p = W.players[id]; if (!p) continue;
      if (p.inj > 0) { p.inj--; p.fit = Math.min(100, p.fit + 5 * physio); if (p.inj === 0 && isU) msg(W, 'inj', `${pname(W, id)} è di nuovo disponibile`, `${pname(W, id)} ha recuperato dall'infortunio.`); continue; }
      const rest = p.fit < 40 || tr.focus === 'recupero';
      const cost = rest ? 0 : I.cost * (busy ? .5 : 1);
      p.fit = Math.round(clamp(p.fit + (rest ? 28 : 21) * physio * (.5 + attrs(p).RES / 200) - cost, 5, 100) * 10) / 10;
      if (!rest && F.m > 0) {
        const cap = p.pot * 3 + 4;
        if (trSum(p) < cap) {
          const g = .12 * F.m * I.g * ageFactor(p.age) * coach * spec * (p.yt ? (isU && W.user.staff.giov ? .8 + W.user.staff.giov.st * .1 : 1) : 1);
          for (const k of F.at) if (rnd() < g / F.at.length * 2.2) p.tr[ATTR.indexOf(k)]++;
        }
      }
      if (!rest && tr.int === 2 && rnd() < .004 * trInjMult(t)) { p.inj = ri(1, 3); if (isU) msg(W, 'inj', `Infortunio in allenamento: ${pname(W, id)}`, `${pname(W, id)} si è fatto male in allenamento: fuori ${p.inj} ${p.inj === 1 ? 'settimana' : 'settimane'}.`); }
    }
  }
  // svincolati: recupero
  for (const id of W.fa) { const p = W.players[id]; if (p) { p.fit = Math.min(100, p.fit + 20); if (p.inj > 0) p.inj--; } }
  // finanze settimanali
  for (const t of W.teams) {
    const wages = t.pl.concat(t.yth || []).reduce((s, id) => s + (W.players[id] ? W.players[id].con.w : 0), 0);
    spend(t, 'Stipendi', wages / nSlots);
    if (t === u) spend(t, 'Staff', Object.values(W.user.staff).reduce((s, x) => s + x.w, 0) / nSlots);
    earn(t, 'Diritti TV', TV[t.div] / nSlots);
    earn(t, 'Sponsor', (t === u && W.user.sponsor ? W.user.sponsor.fixed : t.sponsor) / nSlots);
    if (t.bal < 0) spend(t, 'Interessi', -t.bal * .004);
  }
  if (u) {
    // prestito bancario: una rata a settimana
    const d = u.debt;
    if (d) { const r = Math.min(d.left, d.rate); spend(u, 'Rate del prestito', r); d.left = Math.round((d.left - r) * 1000) / 1000; if (d.left <= 0.0005) { u.debt = null; msg(W, 'board', 'Prestito restituito', 'Hai pagato l’ultima rata del prestito bancario.'); } }
    // corso di aggiornamento dello staff
    const c = W.user.course;
    if (c && --c.left <= 0) {
      const s = W.user.staff[c.role]; s.st = Math.min(5, s.st + 1); s.w = staffWage(s.st);
      W.user.course = null;
      msg(W, 'board', `${s.n} ha finito il corso`, `${s.n} (${STAFF_ROLES[c.role].toLowerCase()}) ora vale ${'★'.repeat(s.st)}. Con la qualifica in più, il suo stipendio sale a ${money(s.w)} l'anno.`);
    }
  }
  // strutture: cantieri, manutenzione, merchandising
  facWeek(W, nSlots, (t, k, to) => {
    if (t === u) msg(W, 'board', `Lavori finiti: ${FAC[k].n} al livello ${to}`, k === 'st' ? `Il nuovo ${t.sn || 'stadio'} ha ${t.stad.toLocaleString('it-IT')} posti.` : `La struttura è pronta ed è già in funzione.`);
    else if (k === 'st' && to >= 4) news(W, 'club', `${t.n} inaugura il nuovo stadio da ${t.stad.toLocaleString('it-IT')} posti`, [t.id]);
  });
  // premi coppe a eliminazione e internazionali
  prizes(W, slot, results);
  // mercato
  const wasOpen = windowOpen(W);
  if (wasOpen) aiMarket(W);
  if (u) preContracts(W);
  freeAgentMarket(W);
  // osservatori
  if (W.user) {
    const sr = W.user.scoutReg; if (sr) W.user.kn[sr] = Math.min(100, W.user.kn[sr] + W.user.staff.scout.st * 1.6 * (u ? labMult(u) : 1));
    if (W.user.apps.length) jobReplies(W);
  }
  if (u && u.pl.length < SQUAD_MIN) fillSquad(W, u, SQUAD_MIN);
  if (u) boardCheck(W);
  if (W.week === Math.floor(W.calendar.length * .72)) retirePlans(W);
  if (userTeam(W)) weeklyMessages(W, slot);
  if (W.user) natReminder(W);
  vacancies(W);
  W.week++; W.day = 0;
  if (W.week === 4) W.phase = 'season';
  // trattative: la finestra che chiude fa saltare quelle aperte; il lunedì porta le risposte attese
  if (wasOpen && !windowOpen(W) && W.week < W.calendar.length) windowClosed(W);
  if (userTeam(W) && W.week < W.calendar.length) dayTick(W);
  if (W.week >= W.calendar.length) endSeason(W);
}

function prizes(W, slot, results) {
  for (const { f } of results) {
    const c = W.comps[f.c]; if (!c || c.nat) continue;
    if (c.t === 'G' && f.g != null) {
      const P = EURO_PRIZE[c.id]; const r = results.find(x => x.f === f).r;
      if (f.r === 0) { earn(team(W, f.h), 'Coppe', P.join); earn(team(W, f.a), 'Coppe', P.join); }
      if (r.hg > r.ag) earn(team(W, f.h), 'Coppe', P.win); else if (r.ag > r.hg) earn(team(W, f.a), 'Coppe', P.win);
    }
  }
  const k = slot[0], n = +slot.slice(1);
  if (k === 'C') for (const c of Object.values(W.comps)) if (c && c.t === 'K') {
    const R = c.rounds[n - 1]; if (!R) continue;
    for (const t of R.ties) if (t.w != null) {
      earn(W.teams[t.w], 'Coppe', CUP_PRIZE[n - 1]);
      if (n === c.names.length) earn(W.teams[t.w === t.a ? t.b : t.a], 'Coppe', CUP_RUNNER);
    }
  }
  if (k === 'E' && [8, 10, 11].includes(n)) for (const id of [CL, EL]) {
    const c = W.comps[id]; const ri2 = [8, 10, 11].indexOf(n); const R = c.ko[ri2]; if (!R) continue;
    for (const t of R.ties) if (t.w != null) {
      earn(W.teams[t.w], 'Coppe', EURO_PRIZE[id].ko[ri2]);
      if (ri2 === 2) earn(W.teams[t.w === t.a ? t.b : t.a], 'Coppe', EURO_RUNNER[id]);
    }
  }
}

// ---------- dirigenza e lavoro ----------
function boardCheck(W) {
  const u = W.user, s = slotCode(W);
  const t = userTeam(W), L = W.comps[leagueId(t.reg, t.div)];
  const pos = L ? sortTable(L.tab, L.teams).indexOf(t.id) + 1 : 1;
  const first = W.season === (u.since ?? 1);
  // i conti in rosso pesano sulla fiducia; un buco pari a più di un anno di entrate costa la panchina
  if (t.bal < 0) {
    const inc = Math.max(1, incomeYear(W, t)), r = -t.bal / inc;
    u.conf = clamp(u.conf - Math.min(2.5, r * 4), 0, 100);
    if (r > .25) msg(W, 'board', 'I conti preoccupano la dirigenza', `Il club è in rosso di ${money(-t.bal)}, ${Math.round(r * 100)}% delle entrate di un anno. Vendi qualcuno, taglia gli stipendi o chiedi un prestito alla banca: con un buco di oltre un anno di entrate la dirigenza ti esonera.`, null, `debt_${W.season}_${Math.floor(W.week / 10)}`);
    if (r > 1) return sack(W, `Il club è in rosso di ${money(-t.bal)}: più di un anno di entrate.`);
  }
  // l'esonero a stagione in corso arriva solo con fiducia a terra e classifica lontana dall'obiettivo
  if (u.conf < 12 && W.week > (first ? 22 : 12) && s && s[0] === 'L' && pos >= (u.obj?.pos ?? 5) + 3 && !founderSafe(W)) sack(W, 'La dirigenza ha perso la fiducia nel tuo lavoro.');
  else if (u.conf < 25) msg(W, 'board', 'La dirigenza è preoccupata', 'I risultati non sono all’altezza delle aspettative. Serve una svolta nelle prossime partite.', null, `warn_${W.season}_${Math.floor(W.week / 8)}`);
}
// chi ha fondato il club non può essere esonerato prima della scadenza promessa (tre stagioni)
const founderSafe = W => { const t = userTeam(W); return !!t && W.user.fnd === t.id && t.fnd != null && W.season < t.fnd + 2; };
export function sack(W, why) {
  const t = userTeam(W); if (!t) return;
  news(W, 'mgr', `${t.n} esonera ${W.user.name}.`, [t.id]);
  msg(W, 'board', 'Sei stato esonerato', `${why} Il tuo rapporto con ${t.n} è terminato. Puoi candidarti per le panchine libere dalla sezione Lavoro.`);
  W.user.hist.push({ s: W.season, team: t.id, n: t.n, end: 'esonerato' });
  W.user.rep = clamp(W.user.rep - 6, 5, 99);
  t.mgr = { n: personName(), rep: clamp(t.rep + ri(-10, 5), 5, 95) };
  W.vac.push({ team: t.id, since: W.week, s: W.season, pending: true });
  W.user.team = null;
}
function vacancies(W) {
  // esoneri del computer a metà stagione
  const s = slotCode(W);
  if (s === 'L9' || s === 'L14') {
    for (const c of Object.values(W.comps)) {
      if (!c || c.t !== 'L') continue;
      const order = sortTable(c.tab, c.teams);
      const last = W.teams[order[order.length - 1]];
      if (!last.mgr.user && rnd() < .35 && divRank(W, last) <= 6) fire(W, last);
    }
  }
  // le panchine libere si riempiono dopo qualche settimana
  W.vac = W.vac.filter(v => {
    if (v.s !== W.season) return false;
    const t = W.teams[v.team];
    if (t.mgr && t.mgr.user) return false;
    if (W.week - v.since >= 3 && rnd() < .5 && !(W.user && W.user.apps.some(a => a.team === v.team))) {
      t.mgr = { n: personName(), rep: clamp(t.rep + ri(-8, 8), 5, 95) };
      news(W, 'mgr', `${t.n} ha un nuovo allenatore: ${t.mgr.n}.`, [t.id]);
      return false;
    }
    return true;
  });
  // offerte spontanee per l'allenatore disoccupato
  if (W.user && W.user.team == null) for (const v of W.vac) {
    const t = W.teams[v.team];
    if (t.rep <= W.user.rep + 6 && !v.offered && rnd() < .25) {
      v.offered = true;
      msg(W, 'job', `Offerta di lavoro: ${t.n}`, `${t.n} (${DIV_NAME[t.div]} di ${t.reg}) ti offre la panchina.`, [{ l: 'Accetta', a: 'takeJob', d: { team: t.id } }, { l: 'Rifiuta', a: 'dismiss' }]);
    }
  }
}
function fire(W, t) {
  news(W, 'mgr', `${t.n} esonera ${t.mgr.n}.`, [t.id]);
  t.mgr = { n: '—', rep: 0, none: true };
  W.vac.push({ team: t.id, since: W.week, s: W.season });
}
export function applyJob(W, tid) {
  if (W.user.apps.some(a => a.team === tid)) return;
  W.user.apps.push({ team: tid, w: W.week });
}
function jobReplies(W) {
  W.user.apps = W.user.apps.filter(a => {
    if (W.week - a.w < 1) return true;
    const t = W.teams[a.team];
    const p = clamp(.25 + (W.user.rep - t.rep + 12) / 40, .05, .95);
    if (W.user.team == null && rnd() < p) msg(W, 'job', `${t.n} ti vuole`, `La dirigenza di ${t.n} ha valutato la tua candidatura e ti offre la panchina.`, [{ l: 'Accetta', a: 'takeJob', d: { team: t.id } }, { l: 'Rifiuta', a: 'dismiss' }]);
    else msg(W, 'job', `${t.n}: candidatura respinta`, `${t.n} ha scelto un altro profilo.`);
    return false;
  });
}
export function takeJob(W, tid) {
  const t = W.teams[tid];
  const prev = userTeam(W);
  if (prev) { prev.mgr = { n: personName(), rep: prev.rep }; W.user.hist.push({ s: W.season, team: prev.id, n: prev.n, end: 'dimesso' }); }
  W.user.team = tid; W.user.since = W.season + (W.phase === 'end' ? 1 : 0); t.mgr = { n: W.user.name, rep: W.user.rep, user: true };
  W.user.conf = 55; W.vac = W.vac.filter(v => v.team !== tid);
  W.user.kn[t.reg] = Math.max(W.user.kn[t.reg], 60); W.user.scoutReg = t.reg;
  W.user.staff = makeStaffSet(t.rep);
  setObjective(W);
  news(W, 'mgr', `${t.n} affida la panchina a ${W.user.name}.`, [tid]);
  setBudgets(W);
  msg(W, 'board', `Benvenuto a ${t.n}`, `Obiettivo della stagione: ${W.user.obj.txt}. Budget per il mercato ${money(W.user.tb)}, per gli stipendi ${money(W.user.wb)} l’anno.`);
}

// ---------- posta settimanale ----------
// Coppa dei Tipi: a inizio stagione si sceglie la nazionale da allenare, due settimane prima arrivano le convocazioni
const NAT_GO = [{ l: 'Vai alla nazionale', a: 'goto', d: { v: 'nazionale' } }];
export function natInvite(W) {
  if (!W.user || !natAllowed(W)) return;
  msg(W, 'nat', 'Coppa dei Tipi: scegli una nazionale', `A fine stagione si gioca la Coppa dei Tipi fra le 18 nazionali, una per ogni tipo principale. Da allenatore di un club di prima divisione puoi allenarne una: scegli il tipo e convoca da ${NAT_MIN} a ${NAT_MAX} Pokémon di quel tipo, da qualsiasi club. Puoi cambiare idea fino all'inizio del torneo.`, NAT_GO, `natinv_${W.season}`);
}
function natReminder(W) {
  const t1 = W.calendar.indexOf('T1');
  if (W.week !== t1 - 3 || W.comps[TC] || !natAllowed(W)) return;
  const ct = userCT(W);
  if (!ct) msg(W, 'nat', 'Coppa dei Tipi fra tre settimane', 'Non hai ancora scelto una nazionale da allenare. Se non lo fai, il torneo si gioca senza di te.', NAT_GO, `natrem_${W.season}`);
  else {
    const n = (ct.pl || []).filter(id => W.players[id] && !W.players[id].inj).length;
    msg(W, 'nat', `Convocazioni della Nazionale ${ct.ty}`, `Fra tre settimane comincia la Coppa dei Tipi. Hai convocato ${n} giocatori disponibili${n < NAT_MIN ? `: ne servono almeno ${NAT_MIN}, gli altri li sceglierà il tuo vice` : ''}. Chi si infortuna prima del torneo verrà sostituito con il migliore rimasto.`, NAT_GO, `natrem_${W.season}`);
  }
}
function weeklyMessages(W, slot) {
  const t = userTeam(W);
  const tired = t.pl.map(id => W.players[id]).filter(p => p && !p.inj && p.fit < 40);
  if (tired.length >= 3) msg(W, 'fit', 'Squadra stanca', `Il preparatore segnala ${tired.length} giocatori sotto il 40% di condizione (${tired.slice(0, 4).map(p => pname(W, p.id)).join(', ')}). Valuta un allenamento di recupero o qualche rotazione.`, null, `fit_${W.season}_${W.week}`);
  // contratti in scadenza: avviso a inizio stagione, a gennaio (da lì gli altri club possono fare pre-contratti) e verso la fine
  if ([1, 21, 34].includes(W.week)) {
    const exp = t.pl.map(id => W.players[id]).filter(p => p && !p.yt && !p.loan && p.con.y <= 1 && p.pre == null && p.ret !== 1);
    if (exp.length) msg(W, 'contract', W.week === 34 ? 'Ultimo avviso: contratti in scadenza' : 'Contratti in scadenza', `A fine stagione scadono i contratti di ${exp.map(p => `${pname(W, p.id)} (${money(p.con.w)} l'anno)`).join(', ')}. ${W.week >= 21 ? 'Da ora gli altri club possono convincerli a firmare un pre-contratto e portarli via a parametro zero. ' : ''}Tratta il rinnovo dalla scheda del giocatore o dalla pagina Trattative.`, null, `exp_${W.season}_${W.week}`);
    const two = W.week === 1 ? t.pl.map(id => W.players[id]).filter(p => p && !p.yt && !p.loan && p.con.y === 2 && ovr(p) >= teamOvr(W, t)) : [];
    if (two.length) msg(W, 'contract', 'Contratti da rinnovare per tempo', `Fra un anno e mezzo scadono i contratti di ${two.map(p => pname(W, p.id)).join(', ')}, fra i migliori della rosa. Rinnovare in anticipo evita sorprese.`, null, `exp2_${W.season}`);
  }
  for (const id of t.yth || []) {
    const p = W.players[id];
    if (p && p.pot >= 11 && !W.sent['wk_' + id]) msg(W, 'youth', `Un talento nelle giovanili: ${pname(W, id)}`, `Il responsabile delle giovanili è entusiasta di ${pname(W, id)} (${p.age} anni): potrebbe diventare un campione.`, null, 'wk_' + id);
  }
}

// promesse fatte alla firma: chi si aspettava di giocare e non ha giocato è scontento
// a primavera i giocatori anziani decidono se smettere a fine stagione; quelli della tua rosa lo annunciano
function retirePlans(W) {
  for (const p of Object.values(W.players)) {
    if (p.retired || p.yt || p.ret != null) continue;
    const age = p.age + 1;   // l'età che avrà a fine stagione
    p.ret = age >= 33 && rnd() < (age - 32) * .2 ? 1 : 0;
  }
  const u = userTeam(W); if (!u) return;
  const l = u.pl.map(id => W.players[id]).filter(p => p && p.ret === 1);
  if (l.length) msg(W, 'squad', l.length === 1 ? `${pname(W, l[0].id)} annuncia il ritiro` : `${l.length} giocatori annunciano il ritiro`,
    `${l.map(p => `${pname(W, p.id)} (${p.age} anni, ${p.car.ap || 0} presenze e ${p.car.g || 0} gol in carriera)`).join(', ')} ${l.length === 1 ? 'ha deciso' : 'hanno deciso'} di smettere a fine stagione. Non rinnoveranno il contratto: pensa per tempo ai sostituti.`, null, `ret_${W.season}`);
}
// nuovi svincolati: soprattutto giocatori fatti; i giovanissimi sono pochi e meno pronti
function newFA(W, C) {
  const role = pick(ROLES), young = rnd() < .12, age = young ? ri(18, 20) : ri(21, 33);
  return makePlayer(W, pickSpecies(role, (young ? 36 : 38) + rnd() * (young ? 14 : 22), age, pick(REGIONS), C), age, { rep: 20 });
}
function checkPromises(W) {
  const u = userTeam(W); if (!u) return;
  const ps = u.pl.map(id => W.players[id]).filter(Boolean);
  const S = W.season - 1, all = (W.user.res || []).filter(x => x.s === S).length;
  for (const p of ps) {
    if (!p.prom) continue;
    // promessa fatta per la stagione che inizia ora: si giudicherà alla fine di questa
    if (p.prom.s > S) continue;
    // contano solo le partite giocate dalla squadra dopo la firma (vecchie promesse senza dati: tutta la stagione)
    const avail = all - (p.prom.n0 || 0), ap = p.st.ap - (p.prom.ap0 || 0);
    const r = p.prom.r, sh = ap / Math.max(1, avail), broken = avail >= 6 && (r === 'tit' ? sh < .5 : r === 'rot' ? sh < .25 : false);
    if (broken && !p.inj) {
      p.mor = clamp(p.mor - 30, 10, 100);
      msg(W, 'squad', `${pname(W, p.id)} è deluso`, `Alla firma ti eri impegnato a dargli un ruolo da ${ROLE_PROM[r].n.toLowerCase()}, ma dal suo arrivo ha giocato ${ap} partite su ${avail}. Il morale è crollato.`);
    }
    delete p.prom;
  }
}
// ---------- mercato ----------
export function sellerMin(W, p, buyer) {
  const t = W.teams[p.team]; if (!t) return value(p) * .8;
  // titolari un po' sopra il valore, riserve un po' sotto; il contratto corto abbassa il prezzo
  const key = t.xi.includes(p.id) ? 1.15 : .95;
  const repGap = buyer ? clamp((t.rep - buyer.rep) / 100, -.2, .25) : 0;
  const yrs = p.con.y <= 1 ? .7 : p.con.y === 2 ? .88 : 1;
  return Math.max(.01, Math.round(value(p) * key * (1 + repGap) * yrs * 100) / 100);
}
export function evaluateBid(W, buyer, p, fee) {
  if (p.team < 0) return { res: 'ok', ask: 0 };
  const t = W.teams[p.team];
  if (p.loan) return { res: 'no', why: `${pname(W, p.id)} è in prestito: a fine stagione torna al suo club.` };
  if (t.pl.length <= SQUAD_MIN) return { res: 'no', why: `${t.n} non può privarsi di altri giocatori.` };
  const blk = joinBlock(W, buyer, p); if (blk) return { res: 'no', why: blk };
  const top3 = t.pl.map(id => W.players[id]).sort((a, b) => ovr(b) - ovr(a)).slice(0, 3);
  // cedere uno dei migliori a un club meno prestigioso si fa solo a peso d'oro
  const star = top3.includes(p) && buyer.rep < t.rep - 12;
  const min = Math.round(sellerMin(W, p, buyer) * (star ? 1.5 : 1) * 100) / 100;
  if (fee >= min) return { res: 'ok', ask: min };
  const ask = Math.round(min * 1.05 * 100) / 100;
  if (fee >= min * .75) return { res: 'counter', ask, why: `${t.n} chiede ${money(ask)}.` };
  return { res: 'no', ask, low: fee < min * .4, why: `${t.n} considera l'offerta troppo bassa${star ? ': è uno dei suoi migliori' : ''}. Per trattare chiede ${money(ask)}.` };
}
export function wageAsk(W, p, buyer, lvl) {
  const cur = W.teams[p.team];
  let ask = askWage(p, buyer.rep);
  if (cur && cur.rep > buyer.rep) ask *= 1 + (cur.rep - buyer.rep) / 100;
  // scendere di livello si paga
  ask *= levelPremium(W, buyer, p, lvl);
  return Math.round(ask * 100) / 100;
}
// ruolo promesso alla firma (le richieste dei giocatori sono in deals.js)
export const ROLE_PROM = { tit: { n: 'Titolare', f: .9 }, rot: { n: 'Rotazione', f: 1 }, ris: { n: 'Riserva', f: 1.15 } };
export function moveTo(W, p, to, fee, wage, years) {
  const from = p.team >= 0 ? W.teams[p.team] : null;
  // percentuale sulla rivendita al club che l'aveva ceduto
  if (from && p.so && fee > 0 && W.teams[p.so.t] && p.so.t !== to?.id) {
    const c = Math.round(fee * p.so.pct) / 100, o = W.teams[p.so.t];
    spend(from, 'Percentuali di rivendita', c); earn(o, 'Percentuali di rivendita', c);
    if (o.mgr && o.mgr.user) msg(W, 'offer', `Percentuale sulla rivendita: ${pname(W, p.id)}`, `${from.n} ha ceduto ${pname(W, p.id)} per ${money(fee)}: ti spetta il ${p.so.pct}%, cioè ${money(c)}.`);
  }
  if (from) { delete p.so; delete p.rc; delete p.pre; delete p.prom; }
  if (from) {
    from.pl = from.pl.filter(x => x !== p.id); from.yth = (from.yth || []).filter(x => x !== p.id);
    from.xi = from.xi.map(x => x === p.id ? null : x); from.bench = from.bench.filter(x => x !== p.id);
    earn(from, 'Cessioni', fee);
    if (!(from.mgr && from.mgr.user)) autoPick(W, from);
  } else W.fa = W.fa.filter(x => x !== p.id);
  if (to) {
    spend(to, 'Acquisti', fee);
    to.pl.push(p.id); p.team = to.id; p.yt = 0; p.sh = 0; p.mor = clamp(p.mor + 10, 10, 100);
    p.con = { w: wage, y: years }; p.list = null;
    assignNumbers(W, to);
    if (!(to.mgr && to.mgr.user)) autoPick(W, to);
  } else { p.team = -1; p.list = null; W.fa.push(p.id); }
}
export function release(W, p) {
  const t = W.teams[p.team];
  const cost = Math.round(p.con.w * p.con.y * .5 * 100) / 100;
  spend(t, 'Buonuscite', cost);
  moveTo(W, p, null, 0, 0, 0);
  return cost;
}
// gli svincolati firmano con chi è sotto le 15 unità (la crescita della rosa passa dal mercato)
function freeAgentMarket(W) {
  for (const t of W.teams) {
    if (t.mgr && t.mgr.user) continue;
    while (t.pl.length < SQUAD_START && W.fa.length) {
      // i migliori fra chi accetta il livello della squadra (i più forti aspettano un club all'altezza)
      const c = W.fa.map(id => W.players[id]).filter(p => p && !p.inj && !joinBlock(W, t, p) && levelPremium(W, t, p) <= AI_PREMIUM_MAX).sort((a, b) => ovr(b) - ovr(a)).slice(0, 30);
      if (!c.length) { const any = W.fa.map(id => W.players[id]).filter(p => p && !p.inj && !joinBlock(W, t, p)).sort((a, b) => ovr(a) - ovr(b))[0]; if (!any) break; c.push(any); }
      const p = pick(c);
      moveTo(W, p, t, 0, wageAsk(W, p, t), ri(1, 2));
    }
  }
}
// rilancio sull'offerta ricevuta: il club accetta se resta sotto il suo tetto, altrimenti si ritira
export function counterBid(W, d) {
  const b = W.teams[d.t];
  if (d.fee > d.m) return `${b.n} non alza l'offerta e si ritira dalla trattativa.`;
  return acceptBid(W, d);
}
export function acceptBid(W, d) {
  const p = W.players[d.p], b = W.teams[d.t];
  if (!p || p.team !== W.user.team) return 'Il giocatore non è più nella tua rosa.';
  if (!windowOpen(W)) return 'La finestra di mercato è chiusa.';
  const from = W.teams[p.team];
  if (p.loan) return `${pname(W, p.id)} è in prestito da un altro club.`;
  if (b.bal < d.fee) return `${b.n} non ha più i soldi per l'operazione.`;
  moveTo(W, p, b, d.fee, wageAsk(W, p, b), ri(2, 4));
  logTx(W, { p: p.id, sp: p.sp, from: from.id, to: b.id, fee: d.fee, k: 't', o: ovr(p) });
  if (W.user.tb != null) W.user.tb = Math.round((W.user.tb + d.fee * .75) * 10) / 10;
  news(W, 'transfer', `${from.n} cede ${SPECIES[p.sp].n} a ${b.n} per ${money(d.fee)}.`, [p.id]);
  return `${pname(W, p.id)} ceduto a ${b.n} per ${money(d.fee)}.`;
}

// ---------- fine stagione ----------
export function endSeason(W) {
  W.phase = 'end';
  const sum = { s: W.season, champs: [], cups: [], euro: [], awards: [], promo: [], rele: [], retired: [], user: null };
  // campioni e albo d'oro
  for (const c of Object.values(W.comps)) {
    if (!c) continue;
    const w = compWinner(c), r = compRunnerUp(c);
    if (w == null) continue;
    const e = { s: W.season, c: c.id, n: c.n, w, r, wn: team(W, w)?.n };
    if (c.t === 'L') { W.hist.champions.push(e); sum.champs.push(e); }
    else if (c.t === 'K') { W.hist.cups.push(e); sum.cups.push(e); }
    else if (c.nat) { W.hist.types.push(e); sum.euro.push(e); }
    else { W.hist.euro.push(e); sum.euro.push(e); }
    if (W.user && (w === W.user.team || (c.nat && w === userNatId(W)))) (W.user.tro ||= []).push({ s: W.season, c: c.id, n: c.n, w });
    const wt = team(W, w); if (wt && !wt.nat) wt.rep = clamp(wt.rep + (c.t === 'L' && c.div === 0 ? 4 : c.t === 'G' ? 6 : 2), 5, 99);
  }
  // com'è andata la nazionale dell'utente
  { const n = userNatId(W), c = W.comps[TC];
    if (n != null && c) {
      const w = compWinner(c), r = compRunnerUp(c), nt = team(W, n);
      const ko = c.ko.findIndex(R => R.ties.some(t => (t.a === n || t.b === n) && t.w != null && t.w !== n));
      const how = w === n ? 'ha vinto la Coppa dei Tipi' : r === n ? 'ha perso la finale della Coppa dei Tipi' : ko >= 0 ? `è uscita ai ${c.names[ko].toLowerCase()} della Coppa dei Tipi` : 'è uscita ai gironi della Coppa dei Tipi';
      const bonus = w === n ? 6 : r === n ? 3 : ko === 1 ? 1 : 0;
      W.user.rep = clamp(W.user.rep + bonus, 5, 99);
      (W.user.natHist ||= []).push({ s: W.season, ty: nt.ty, res: how });
      msg(W, 'nat', `${nt.n}: ${w === n ? 'campioni!' : 'il torneo è finito'}`, `La ${nt.n} che hai allenato ${how}.${bonus ? ` La tua reputazione da allenatore sale di ${bonus} punti.` : ''}`);
    }
  }
  // premi individuali
  const players = Object.values(W.players).filter(p => p.team >= 0 && p.st.ap >= 10);
  const score = p => (p.st.rt / p.st.ap) * 10 + p.st.g * .6 + p.st.a * .4 + p.st.mvp * .5;
  const best = players.slice().sort((a, b) => score(b) - score(a));
  if (best[0]) sum.awards.push({ k: 'Pallone d’Oro Pokémon', id: best[0].id, t: best[0].team });
  const young = best.find(p => p.age <= 21); if (young) sum.awards.push({ k: 'Miglior giovane', id: young.id, t: young.team });
  const tops = players.slice().sort((a, b) => (b.st.g - a.st.g) || (b.st.a - a.st.a));
  if (tops[0]) sum.awards.push({ k: 'Capocannoniere assoluto', id: tops[0].id, t: tops[0].team, g: tops[0].st.g });
  const gk = players.filter(p => natRole(p) === 'POR').sort((a, b) => b.st.rt / b.st.ap - a.st.rt / a.st.ap)[0];
  if (gk) sum.awards.push({ k: 'Miglior portiere', id: gk.id, t: gk.team });
  for (const a of sum.awards) W.hist.awards.push({ s: W.season, ...a, sp: W.players[a.id].sp });
  // premi in denaro per la classifica
  for (const reg of REGIONS) for (let d = 0; d < DIVS; d++) {
    const c = W.comps[leagueId(reg, d)];
    sortTable(c.tab, c.teams).forEach((id, i) => { const t = W.teams[id]; earn(t, 'Premi campionato', PRIZE_POS[d][i] || 0); t.last = { s: W.season, div: d, pos: i + 1, n: c.teams.length }; });
  }
  // i soci dei club del computer non lasciano ferme in cassa troppe riserve: oltre un anno e mezzo di entrate
  // ne ritirano una parte (dividendi), così il denaro non si accumula all'infinito
  for (const t of W.teams) {
    if (t.nat || (t.mgr && t.mgr.user)) continue;
    const over = t.bal - incomeYear(W, t) * 1.5;
    if (over > 0) spend(t, 'Dividendi ai soci', Math.round(over * .35 * 10) / 10);
  }
  // valutazione dell'utente
  const u = userTeam(W);
  if (u) {
    const c = W.comps[leagueId(u.reg, u.div)];
    const pos = sortTable(c.tab, c.teams).indexOf(u.id) + 1;
    const ok = pos <= W.user.obj.pos;
    sum.user = { team: u.id, pos, obj: W.user.obj, ok };
    if (W.user.sponsor && W.user.sponsor.bonus) {
      const won = W.user.sponsor.cond.includes('3') ? pos <= 3 : ok;
      if (won) earn(u, 'Sponsor', W.user.sponsor.bonus);
    }
    W.user.rep = clamp(W.user.rep + (ok ? 4 : -3) + (pos === 1 ? 6 : 0) + (sum.euro.some(e => e.w === u.id) ? 8 : 0), 5, 99);
    W.user.conf = clamp(W.user.conf + (ok ? 20 : -15 - (pos - W.user.obj.pos) * 4), 0, 100);
    W.user.hist.push({ s: W.season, team: u.id, n: u.n, pos, div: u.div, obj: W.user.obj.txt, ok });
    const firstYear = W.season === (W.user.since ?? 1);
    if (W.user.conf < 22 && !founderSafe(W) && !(firstYear && pos < W.user.obj.pos + 3)) sack(W, `Il ${pos}° posto non basta: l'obiettivo era ${W.user.obj.txt}.`);
  }
  // esoneri del computer
  for (const reg of REGIONS) for (let d = 0; d < DIVS; d++) {
    const c = W.comps[leagueId(reg, d)];
    sortTable(c.tab, c.teams).forEach((id, i) => { const t = W.teams[id]; if (!t.mgr.user && i + 1 - divRank(W, t) >= 4 && rnd() < .5) fire(W, t); });
  }
  W.qual = computeQual(W);
  // promozioni e retrocessioni
  for (const reg of REGIONS) {
    const divs = W.regions[reg].divs;
    const orders = divs.map((ids, d) => sortTable(W.comps[leagueId(reg, d)].tab, ids));
    for (let d = 0; d < DIVS - 1; d++) {
      // l'ultima retrocede e la prima della divisione sotto sale; la penultima e la seconda di sotto si giocano lo spareggio
      const down = [orders[d].at(-1)], up = [orders[d + 1][0]];
      const po = W.comps[playoffId(reg)], tie = po && po.ko[0].ties.find(t => t.d === d);
      if (tie) { if (tie.w != null && tie.w === tie.a) { down.push(tie.b); up.push(tie.a); } }
      else { down.push(orders[d].at(-2)); up.push(orders[d + 1][1]); } // carriere salvate a metà stagione con le regole vecchie
      divs[d] = divs[d].filter(id => !down.includes(id)).concat(up);
      divs[d + 1] = divs[d + 1].filter(id => !up.includes(id)).concat(down);
      for (const id of up) { earn(W.teams[id], 'Bonus promozione', PROMO_BONUS[d]); W.teams[id].div = d; W.teams[id].rep = clamp(W.teams[id].rep + 6, 5, 99); sum.promo.push(id); }
      for (const id of down) { earn(W.teams[id], 'Paracadute', Math.round((TV[d] - TV[d + 1]) * .5 * 10) / 10); W.teams[id].div = d + 1; W.teams[id].rep = clamp(W.teams[id].rep - 6, 5, 99); sum.rele.push(id); }
    }
  }
  // resoconto dei premi per l'utente
  if (u && W.user.team === u.id) {
    const I = u.season.inc, L = u.last, v = k => I[k] || 0;
    const lines = [`Piazzamento in campionato (${L.pos}°): ${money(v('Premi campionato'))}`];
    if (v('Coppe')) lines.push(`Coppe nel corso della stagione: ${money(v('Coppe'))}`);
    if (v('Bonus promozione')) lines.push(`Bonus per la promozione: ${money(v('Bonus promozione'))}`);
    if (v('Paracadute')) lines.push(`Paracadute per la retrocessione: ${money(v('Paracadute'))}`);
    const next = boardGrant(u.div, L.div > u.div ? 1 : L.div < u.div ? L.n : L.pos, L.n);
    lines.push(`A inizio stagione la società verserà un contributo di ${money(next)} (${DIV_NAME[u.div]})`);
    msg(W, 'board', 'Premi di fine stagione', lines.join('\n'));
  }
  // i prestiti finiscono: tutti tornano al club proprietario
  returnLoans(W);
  // età, contratti, ritiri, crescita di fine stagione
  for (const p of Object.values(W.players)) {
    if (p.retired) continue;
    p.age++;
    if (p.age > 30 && rnd() < .5) p.tr[ri(0, ATTR.length - 1)]--;
    p.car.s++;
    const t = p.team >= 0 ? W.teams[p.team] : null;
    // chi ha annunciato il ritiro smette; per chi non ha deciso (arrivato dopo la primavera) si tira a sorte come prima
    const retire = p.ret != null ? p.ret === 1 : p.age >= 33 && rnd() < (p.age - 32) * .2;
    delete p.ret;
    if (retire) { if (t && t.id === W.user?.team) sum.retired.push(p.id); retirePlayer(W, p); continue; }
    if (!t || p.yt) continue;
    p.con.y--;
    // i club del computer rinnovano in anticipo una parte dei titolari: le scadenze non arrivano tutte insieme
    if (!(t.mgr && t.mgr.user) && p.con.y >= 1 && p.con.y <= 3 && p.age < 31 && rnd() < .2 && t.xi.includes(p.id)) p.con = { w: Math.max(p.con.w, askWage(p, t.rep)), y: ri(3, 5) };
    if (p.con.y <= 0) {
      const pre = p.pre != null ? W.teams[p.pre] : null;
      if (pre && pre.pl.length < SQUAD_MAX && !joinBlock(W, pre, p)) { news(W, 'transfer', `${SPECIES[p.sp].n} lascia ${t.n} a parametro zero e passa a ${pre.n}.`, [p.id]); moveTo(W, p, null, 0, 0, 0); moveTo(W, p, pre, 0, askWage(p, pre.rep), ri(2, 4)); logTx(W, { p: p.id, sp: p.sp, from: t.id, to: pre.id, fee: 0, k: 'f', o: ovr(p) }); continue; }
      if (t.mgr && t.mgr.user) { news(W, 'transfer', `${SPECIES[p.sp].n} lascia ${t.n} a parametro zero.`, [p.id]); moveTo(W, p, null, 0, 0, 0); }
      else {
        const rank = t.pl.map(id => W.players[id]).sort((a, b) => ovr(b) - ovr(a)).indexOf(p);
        // chi è molto più forte della sua squadra spesso non rinnova: cerca un club più ambizioso
        const ambit = p.age < 31 && ovr(p) >= teamOvr(W, t) + 10 && rnd() < .5;
        if (ambit) { news(W, 'transfer', `${SPECIES[p.sp].n} lascia ${t.n} a parametro zero: cerca una squadra più ambiziosa.`, [p.id]); moveTo(W, p, null, 0, 0, 0); }
        else if (p.age < 33 && rank < aiTarget(t) && rnd() < .8) p.con = { w: askWage(p, t.rep), y: ri(1, 4) };
        else moveTo(W, p, null, 0, 0, 0);
      }
    }
  }
  // i conteggi servono a rispettare l'unicità dei nuovi arrivi
  const C = recount(W);
  if (sum.retired.length && W.user) {
    const l = sum.retired.map(id => W.players[id]).filter(Boolean);
    msg(W, 'squad', l.length === 1 ? `Si ritira ${pname(W, l[0].id)}` : `Si ritirano ${l.length} giocatori`,
      `Lasciano il calcio giocato: ${l.map(p => `${pname(W, p.id)} (${p.age} anni, ${p.car.ap || 0} presenze, ${p.car.g || 0} gol)`).join(', ')}. ${l.length === 1 ? 'Non fa' : 'Non fanno'} più parte della rosa: grazie di tutto.`);
  }
  // un leggendario che non esiste (mai comparso o ritirato) può arrivare, giovanissimo, nelle giovanili
  for (const sp of legendaries()) {
    if (C['s' + sp] || rnd() > .03) continue;
    const r = rebornAsYouth(W, sp); if (!r) continue;
    C['s' + sp] = 1;
    news(W, 'youth', `Un leggendario nelle giovanili: ${SPECIES[sp].n} si è unito ai ragazzi di ${r.t.n}!`, [r.p.id]);
    if (r.t.mgr && r.t.mgr.user) msg(W, 'youth', `Un leggendario nelle tue giovanili!`, `${SPECIES[sp].n} (${r.p.age} anni) è arrivato nel settore giovanile. È l'unico esemplare al mondo: tienilo stretto.`);
  }
  // giovanili: promozioni, svincoli, nuovi arrivi
  for (const t of W.teams) {
    const isU = t.mgr && t.mgr.user;
    for (const id of (t.yth || []).slice()) {
      const p = W.players[id]; if (!p) continue;
      if (p.age >= 18 && !isU) {
        // promosso solo se serve o se vale almeno quanto la metà bassa della rosa
        const sq = t.pl.map(x => W.players[x]).sort((a, b) => ovr(a) - ovr(b)), worst = sq[0], mid = sq[Math.floor(sq.length / 2)];
        // i talenti (potenziale alto) restano al club anche se non sono ancora pronti: si svincola solo chi promette poco
        const prospect = p.pot >= 7 && worst && worst.age >= 24;
        if (t.pl.length < SQUAD_START || prospect || (mid && ovr(p) >= ovr(mid) - 6 && (t.pl.length < aiTarget(t) || ovr(p) > ovr(worst) + 2))) {
          if (t.pl.length >= aiTarget(t)) moveTo(W, worst, null, 0, 0, 0);
          t.yth = t.yth.filter(x => x !== id); t.pl.push(id); p.yt = 0; p.con = { w: askWage(p, t.rep), y: 3 };
        }
        else { t.yth = t.yth.filter(x => x !== id); p.yt = 0; moveTo(W, p, null, 0, 0, 0); }
      }
    }
    const q = isU && W.user.staff.giov ? W.user.staff.giov.st - 3 : 0;
    t.yth = (t.yth || []).concat(makeYouth(W, t, Math.max(isU ? 2 : 1, Math.min(ri(0, 1) + (t.fac.yo >= 3 ? 1 : 0) + (t.fac.yo >= 5 && rnd() < .5 ? 1 : 0), 6 - (t.yth || []).length)), q));
    if (isU) {
      msg(W, 'youth', 'Nuovi arrivi nelle giovanili', `Sono arrivati ${t.yth.slice(-4).map(id => pname(W, id)).join(', ')}. Li trovi nella sezione Giovanili.`);
      const wk = t.yth.slice(-4).map(id => W.players[id]).filter(p => p && p.pot >= 11);
      if (wk.length) msg(W, 'youth', `Un possibile fenomeno: ${wk.map(p => pname(W, p.id)).join(', ')}`, `Il responsabile delle giovanili è entusiasta: ${wk.map(p => `${pname(W, p.id)} (${p.age} anni, potenziale ${p.pot >= 13 ? 'eccezionale' : 'altissimo'})`).join(', ')}. Fallo crescere con pazienza.`);
    }
  }
  // svincolati: tolti i più vecchi, aggiunti nuovi
  const FA_MIN = W.teams.length * 2, FA_MAX = W.teams.length * 3.5;
  W.fa = W.fa.filter(id => { const p = W.players[id]; if (!p || p.age > 35) { if (p) retirePlayer(W, p); return false; } return true; });
  if (W.fa.length > FA_MAX) { const keep = W.fa.map(id => W.players[id]).sort((a, b) => ovr(b) - ovr(a)); for (const p of keep.slice(FA_MAX)) retirePlayer(W, p); }
  while (W.fa.length < FA_MIN) W.fa.push(newFA(W, C).id);
  // a chi resta con la rosa corta
  for (const t of W.teams) if (!(t.mgr && t.mgr.user)) while (t.pl.length < SQUAD_START && W.fa.length) {
    const ok = W.fa.map(id => W.players[id]).filter(p => p && !joinBlock(W, t, p));
    const fit = ok.filter(p => levelPremium(W, t, p) <= AI_PREMIUM_MAX);
    const c = (fit.length ? fit : ok).sort((a, b) => fit.length ? ovr(b) - ovr(a) : ovr(a) - ovr(b)).slice(0, 20);
    if (!c.length) break;
    const p = pick(c); moveTo(W, p, t, 0, wageAsk(W, p, t), ri(1, 3));
  }
  while (W.fa.length < FA_MIN) W.fa.push(newFA(W, C).id);
  if (u && userTeam(W)) msg(W, 'board', `Fine della stagione ${W.season}`, `${u.n} chiude ${sum.user.pos}° in ${DIV_NAME[sum.user.obj ? u.div : 0]}. Obiettivo (${W.user.obj.txt}) ${sum.user.ok ? 'raggiunto' : 'mancato'}.`);
  // i Pokémon unici ritirati quest'anno rinascono nelle giovanili: la specie non sparisce dal mondo
  const C2 = recount(W);
  for (const sp of W.reborn || []) {
    if ((C2['s' + sp] || 0) >= capOf(sp)) continue;
    const r = rebornAsYouth(W, sp); if (!r) continue;
    C2['s' + sp] = (C2['s' + sp] || 0) + 1;
    if (r.t.mgr && r.t.mgr.user) msg(W, 'youth', `Un ritorno nelle giovanili: ${SPECIES[sp].n}`, `Un giovane ${SPECIES[sp].n} (${r.p.age} anni) è entrato nel tuo settore giovanile, dopo il ritiro di un esemplare in attività.`);
  }
  W.reborn = [];
  W.summary = sum;
  // pulizia: i ritirati restano solo se compaiono nell'albo d'oro
  const keep = new Set(W.hist.awards.map(a => a.id));
  for (const [id, p] of Object.entries(W.players)) if (p.retired && !keep.has(+id)) delete W.players[id];
}
function retirePlayer(W, p) {
  const t = p.team >= 0 ? W.teams[p.team] : null;
  if (t) { t.pl = t.pl.filter(x => x !== p.id); t.yth = (t.yth || []).filter(x => x !== p.id); t.xi = t.xi.map(x => x === p.id ? null : x); t.bench = t.bench.filter(x => x !== p.id); }
  W.fa = W.fa.filter(x => x !== p.id);
  p.retired = 1; p.team = -2;
  if (isLimited(p.sp) && !SPECIES[p.sp].leg) (W.reborn ||= []).push(p.sp);
}
export { slotLabel, windowOpen };
