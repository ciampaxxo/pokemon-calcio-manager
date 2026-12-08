// Mercato attivo, sull'idea di Openfoot Manager: i club del computer comprano, vendono e si prestano
// giocatori fra loro, con voci, trattative che possono saltare, prestiti che tornano a fine stagione e
// un registro di tutti i movimenti (il Centro trasferimenti). Le rose partono da 15 e arrivano a 24.
// Ogni club rispetta un minimo di giocatori per reparto; la dirigenza dell'utente fissa un budget per
// il mercato e uno per gli stipendi.
import { SPECIES, ROLES, ROLE_LINE } from './data.js';
import { ovr, natRole, value, askWage, joinBlock, levelPremium, AI_PREMIUM_MAX, legCount, LEG_MAX, SQUAD_MIN, SQUAD_MAX, SQUAD, teamOvr } from './world.js';
import { rnd, ri, pick, clamp, shuffle } from './rng.js';
import { ticketMult, merchYear } from './facilities.js';
import { TV, TICKET, moveTo, sellerMin, evaluateBid, wageAsk, news, msg, userTeam, money } from './season.js';
import { windowOpen } from './comps.js';

export const SQUAD_START = 15;
const LINE_MIN = { P: 2, D: 4, C: 4, A: 2 };
// quanti giocatori vuole avere un club del computer
export const aiTarget = t => [21, 20, 19, 18, 18, 18][t.div] ?? 18;
const isUser = (W, t) => !!(t.mgr && t.mgr.user);
const pn = (W, p) => SPECIES[p.sp].n;

// ---------- regole della rosa ----------
export function lineCount(W, t, line) { return t.pl.filter(id => W.players[id] && ROLE_LINE[natRole(W.players[id])] === line).length; }
// può privarsene senza scendere sotto il minimo (in tutto e per reparto)?
export function canLose(W, t, p) {
  if (p.yt) return true;
  if (t.pl.length - 1 < SQUAD_MIN) return false;
  const l = ROLE_LINE[natRole(p)];
  return lineCount(W, t, l) - 1 >= LINE_MIN[l];
}
export const wageBill = (W, t) => t.pl.concat(t.yth || []).reduce((s, id) => s + (W.players[id] ? W.players[id].con.w : 0), 0);
// entrate annue stimate: diritti TV, sponsor, botteghino (circa 10 partite in casa), merchandising
export function incomeYear(W, t) {
  return TV[t.div] + (t.grant || 0) + (t.sponsor || 0) + t.stad * .7 * TICKET[t.div] * ticketMult(t) * 10 / 1e6 + merchYear(W, t);
}

// ---------- registro, voci e notizie ----------
export function logTx(W, e) {
  (W.tx ||= []).unshift({ s: W.season, w: W.week, ...e });
  if (W.tx.length > 2500) W.tx = W.tx.filter(e => e.s >= W.season - 1 || e.k === 't' && e.fee >= 20).slice(0, 2500);
}
function rumour(W, p, to, fee, st) {
  (W.rum ||= []).unshift({ s: W.season, w: W.week, p: p.id, from: p.team, to: to.id, fee, st });
  if (W.rum.length > 120) W.rum.length = 120;
}
// un trasferimento a titolo definitivo fra due club (o da svincolato)
export function transfer(W, p, to, fee, wage, years) {
  const from = p.team >= 0 ? W.teams[p.team] : null;
  moveTo(W, p, to, fee, wage, years);
  logTx(W, { p: p.id, sp: p.sp, from: from ? from.id : -1, to: to.id, fee, k: from ? 't' : 'f', o: ovr(p) });
  const big = fee >= 4 || ovr(p) >= 72 || SPECIES[p.sp].leg;
  if (big) news(W, 'transfer', from ? `${to.n} acquista ${pn(W, p)} (${ovr(p)}) da ${from.n} per ${money(fee)}.` : `${to.n} ingaggia lo svincolato ${pn(W, p)} (${ovr(p)}).`, [p.id]);
}
// prestito fino a fine stagione: il contratto resta quello del club proprietario, lo stipendio lo paga chi lo riceve
export function loanMove(W, p, to, fee = 0) {
  const from = W.teams[p.team], con = p.con;
  moveTo(W, p, to, fee, con.w, con.y);
  p.con = con; p.loan = { from: from.id, fee }; p.loanList = null;
  logTx(W, { p: p.id, sp: p.sp, from: from.id, to: to.id, fee, k: 'l', o: ovr(p) });
}
export function returnLoans(W) {
  for (const p of Object.values(W.players)) {
    if (!p.loan || p.retired) continue;
    const home = W.teams[p.loan.from], cur = p.team >= 0 ? W.teams[p.team] : null;
    const con = p.con;
    if (cur) moveTo(W, p, home, 0, con.w, con.y); p.con = con;
    logTx(W, { p: p.id, sp: p.sp, from: cur ? cur.id : -1, to: home.id, fee: 0, k: 'r', o: ovr(p) });
    delete p.loan;
    if (isUser(W, home)) msg(W, 'board', `Rientro dal prestito: ${pn(W, p)}`, `${pn(W, p)} torna dal prestito${cur ? ` a ${cur.n}` : ''}: ${p.st.ap} presenze e ${p.st.g} gol in stagione.`);
  }
}

// ---------- il mercato della settimana ----------
export function aiMarket(W) {
  W.rum ||= []; W.tx ||= [];
  settlePending(W);
  const ai = W.teams.filter(t => !isUser(W, t));
  for (const t of ai) listSurplus(W, t);
  const listed = Object.values(W.players).filter(p => p.list && p.team >= 0 && !p.loan);
  // l'archivio degli osservatori: tutti i giocatori acquistabili, per ruolo, dal più forte
  const idx = {};
  for (const t of ai) for (const id of t.pl) { const p = W.players[id]; if (p && !p.loan && !p.inj) (idx[natRole(p)] ||= []).push([ovr(p), p]); }
  for (const id of W.fa) { const p = W.players[id]; if (p && !p.inj) (idx[natRole(p)] ||= []).push([ovr(p), p]); }
  for (const r in idx) idx[r].sort((a, b) => b[0] - a[0]);
  for (const t of shuffle(ai.slice())) {
    const want = aiTarget(t) - t.pl.length;
    const chance = want > 2 ? .9 : want > 0 ? .6 : .2 + (t.bal > 40 ? .2 : 0);
    if (rnd() < chance) tryBuy(W, t, listed, idx);
    if (want > 1 && rnd() < .8) tryBuy(W, t, listed, idx);
    if (want > 4) tryBuy(W, t, listed, idx);
    // i club di vertice cercano ogni settimana un titolare migliore, anche nelle divisioni minori
    if (t.div <= 1 && rnd() < (t.div ? .35 : .55)) tryBuy(W, t, listed, idx, true);
  }
  aiLoans(W, ai);
  userOffers(W);
}
// i club mettono in lista chi è di troppo o non serve più
function listSurplus(W, t) {
  const ps = t.pl.map(id => W.players[id]).filter(p => p && !p.loan).sort((a, b) => ovr(b) - ovr(a));
  const target = aiTarget(t);
  // in rosso: si vende chi costa di più, a prezzo di saldo
  if (t.bal < 0 && rnd() < .3) {
    const rich = ps.filter(p => !p.list && canLose(W, t, p)).sort((a, b) => b.con.w - a.con.w)[0];
    if (rich) rich.list = Math.max(.05, Math.round(value(rich) * .8 * 10) / 10);
  }
  // chi è troppo forte per la squadra chiede di andare via: il club lo mette in vendita
  const lvl = teamOvr(W, t);
  for (const p of ps) if (!p.list && p.age <= 30 && ovr(p) >= lvl + 8 && rnd() < .12 && canLose(W, t, p)) p.list = Math.max(.05, Math.round(value(p) * 1.05 * 10) / 10);
  ps.forEach((p, i) => {
    if (p.list) { if (rnd() < .1) p.list = Math.max(.05, Math.round(p.list * .9 * 10) / 10); return; }
    const surplus = i >= target - 1 || (p.age >= 31 && i >= 13) || (ps.length > target && i === ps.length - 1);
    if (surplus && rnd() < .25 && canLose(W, t, p)) p.list = Math.max(.05, Math.round(value(p) * (1 + rnd() * .2) * 10) / 10);
  });
}
// cosa serve: il reparto più scoperto rispetto alla rosa ideale, altrimenti il titolare più debole
function needOf(W, t, up = false) {
  const target = aiTarget(t), cnt = {};
  for (const id of t.pl) { const p = W.players[id]; if (p) cnt[natRole(p)] = (cnt[natRole(p)] || 0) + 1; }
  let best = null, bd = 0;
  for (const r of ROLES) { const d = Math.round(SQUAD[r] * target / SQUAD_START) - (cnt[r] || 0); if (d > bd) { bd = d; best = r; } }
  const xi = t.xi.filter(id => id != null && W.players[id]).map(id => W.players[id]);
  const weakest = xi.sort((a, b) => ovr(a) - ovr(b))[0];
  // i club ricchi con un titolare debole preferiscono un rinforzo vero anche con la rosa corta
  const rich = t.bal > incomeYear(W, t) * .4 && weakest && ovr(weakest) < teamOvr(W, t) - 3;
  if (!up && best && t.pl.length < target && !(rich && rnd() < .5)) {
    const same = t.pl.map(id => W.players[id]).filter(p => p && natRole(p) === best).map(ovr);
    const lvl = teamOvr(W, t);
    return { role: best, min: Math.min(lvl - 22, same.length ? Math.max(...same) : 0), upgrade: false };
  }
  if (!weakest) return null;
  return { role: natRole(weakest), min: ovr(weakest) + 3, upgrade: true, out: weakest };
}
function tryBuy(W, t, listed, idx, up = false) {
  const need = needOf(W, t, up); if (!need) return;
  const inc = incomeYear(W, t), feeW = 1.5 * clamp(40 / inc, .25, 1.5);
  const budget = Math.max(0, Math.min(t.bal * .45, inc * (t.bal > inc * 1.5 ? 1.3 : .8))), wages = wageBill(W, t), cap = incomeYear(W, t) * .95;
  const pool = new Set();
  for (const p of listed) if (natRole(p) === need.role) pool.add(p);
  // dall'archivio: chi è sopra la soglia, fino a 15 punti oltre (i più forti costano troppo per i più)
  const reach = need.upgrade ? 15 + Math.max(0, 2 - t.div) * 5 : 15;
  const band = (idx?.[need.role] || []).filter(([o]) => o >= need.min && o <= need.min + reach);
  for (const [, p] of band.length > 60 ? shuffle(band.slice()).slice(0, 60) : band) pool.add(p);
  for (let k = 0; k < 20; k++) { const o = pick(W.teams); if (o !== t && !isUser(W, o) && o.rep <= t.rep + 8) { const p = W.players[pick(o.pl)]; if (p) pool.add(p); } }
  for (let k = 0; k < 25 && W.fa.length; k++) { const p = W.players[pick(W.fa)]; if (p) pool.add(p); }
  let best = null, bs = -1e9;
  for (const p of pool) {
    if (!p || p.inj || p.loan || p.yt || natRole(p) !== need.role || p.team === t.id) continue;
    if ((W.pend || []).some(d => d.p === p.id)) continue;
    if (p.team >= 0 && isUser(W, W.teams[p.team])) continue;
    const o = ovr(p); if (o < need.min) continue;
    if (joinBlock(W, t, p) && !(t.pl.length >= SQUAD_MAX)) continue;
    if (levelPremium(W, t, p) > AI_PREMIUM_MAX) continue;
    if (SPECIES[p.sp].leg && legCount(W, t) >= LEG_MAX) continue;
    const from = p.team >= 0 ? W.teams[p.team] : null;
    if (from && !canLose(W, from, p)) continue;
    // per allungare la rosa non si svuota quella di un altro: si pesca fra gli svincolati o fra chi è in lista
    if (from && !need.upgrade && !p.list && from.pl.length <= aiTarget(from) - 2) continue;
    const fee = from ? (p.list || sellerMin(W, p, t)) : 0;
    if (fee > budget) continue;
    const w = wageAsk(W, p, t);
    if (t.pl.length >= SQUAD_MIN && wages + w > cap) continue;
    if (from && from.rep > t.rep + 15 && !p.list) continue;
    const s = o * 2 - fee * feeW - w * 4 * feeW / 1.5 - Math.max(0, p.age - 29) * 2 + (p.list ? 2 : 0) + (!from && !need.upgrade ? 6 : 0) + rnd() * 4;
    if (s > bs) { bs = s; best = { p, fee, w }; }
  }
  if (!best) return;
  const { p } = best, from = p.team >= 0 ? W.teams[p.team] : null;
  if (!from) { makeRoom(W, t); transfer(W, p, t, 0, best.w, ri(1, 3)); return; }
  // trattativa: offerta un po' sotto o sopra il prezzo; il venditore può rilanciare
  let fee = Math.round(best.fee * (.85 + rnd() * .3) * 10) / 10;
  let r = evaluateBid(W, t, p, fee);
  if (r.res === 'counter' && r.ask <= budget && rnd() < .65) { fee = r.ask; r = { res: 'ok' }; }
  if (r.res !== 'ok') { if (ovr(p) >= 72 && rnd() < .5) rumour(W, p, t, fee, 'saltato'); return; }
  // i colpi grossi passano dalle voci: si chiudono (o saltano) la settimana dopo
  if ((fee >= 3 || ovr(p) >= 70) && rnd() < .7 && nextWeekOpen(W)) {
    rumour(W, p, t, fee, 'voce');
    (W.pend ||= []).push({ p: p.id, to: t.id, fee, w: best.w });
    return;
  }
  makeRoom(W, t); transfer(W, p, t, fee, best.w, ri(2, 4));
}
function nextWeekOpen(W) { W.week++; const o = windowOpen(W); W.week--; return o; }
function settlePending(W) {
  for (const d of (W.pend || []).splice(0)) {
    const p = W.players[d.p], t = W.teams[d.to];
    const rum = W.rum.find(r => r.p === d.p && r.to === d.to && r.st === 'voce');
    const from = p && p.team >= 0 ? W.teams[p.team] : null;
    const ok = p && from && !p.loan && !isUser(W, from) && t.bal >= d.fee && canLose(W, from, p) && !joinBlock(W, t, p) && rnd() < .78;
    if (!ok) { if (rum) rum.st = 'saltato'; continue; }
    makeRoom(W, t); transfer(W, p, t, d.fee, d.w, ri(2, 4));
    if (rum) rum.st = 'fatto';
  }
}
// rosa piena: per far posto va via il più debole (in lista o svincolato)
function makeRoom(W, t) {
  if (t.pl.length < SQUAD_MAX) return;
  const w = t.pl.map(id => W.players[id]).filter(p => p && !p.loan).sort((a, b) => ovr(a) - ovr(b))[0];
  if (w) { logTx(W, { p: w.id, sp: w.sp, from: t.id, to: -1, fee: 0, k: 'x', o: ovr(w) }); moveTo(W, w, null, 0, 0, 0); }
}
// prestiti fra club del computer: i giovani che non giocano vanno a farsi le ossa in una divisione più bassa
function aiLoans(W, ai) {
  for (const t of ai) {
    if (rnd() > .12 || t.pl.length <= SQUAD_MIN + 2) continue;
    const young = t.pl.map(id => W.players[id]).filter(p => p && !p.loan && p.age <= 22 && !t.xi.includes(p.id) && canLose(W, t, p));
    if (!young.length) continue;
    const p = pick(young);
    const to = shuffle(ai.filter(o => o !== t && o.div > t.div && o.pl.length < SQUAD_MAX && (o.reg === t.reg || rnd() < .3) && ovr(p) >= teamOvr(W, o) - 4 && !joinBlock(W, o, p)))[0];
    if (to) loanMove(W, p, to, 0);
  }
  // i giocatori che l'utente offre in prestito
  const u = userTeam(W); if (!u) return;
  for (const id of u.pl) {
    const p = W.players[id]; if (!p || !p.loanList || rnd() > .4) continue;
    const to = shuffle(ai.filter(o => o.pl.length < SQUAD_MAX && !joinBlock(W, o, p) && ovr(p) >= teamOvr(W, o) - 6))[0];
    if (!to) continue;
    msg(W, 'offer', `Richiesta di prestito per ${pn(W, p)}`, `${to.n} (${['Prima', 'Seconda', 'Terza', 'Quarta'][to.div] || ''} Divisione di ${to.reg}) vorrebbe ${pn(W, p)} in prestito fino a fine stagione e si farebbe carico dello stipendio.`, [{ l: 'Accetta', a: 'acceptLoan', d: { p: p.id, t: to.id } }, { l: 'Rifiuta', a: 'dismiss' }], `loan-${p.id}-${W.season}-${W.week}`);
  }
}
// offerte spontanee per i giocatori dell'utente
function userOffers(W) {
  const u = userTeam(W); if (!u || rnd() > .3) return;
  const ps = u.pl.map(id => W.players[id]).filter(p => p && !p.loan && !p.list && canLose(W, u, p)).sort((a, b) => ovr(b) - ovr(a)).slice(0, 10);
  if (!ps.length) return;
  const p = pick(ps), v = value(p);
  const buyers = W.teams.filter(t => !isUser(W, t) && t.rep >= u.rep - 5 && t.bal * .5 >= v && !joinBlock(W, t, p) && teamOvr(W, t) <= ovr(p) + 6);
  if (!buyers.length) return;
  const b = pick(buyers), fee = Math.round(v * (1 + rnd() * .4) * 10) / 10;
  msg(W, 'offer', `${b.n} vuole ${pn(W, p)}`, `${b.n} offre ${money(fee)} per ${pn(W, p)} (valore stimato ${money(v)}). Il giocatore non è in vendita, ma l'offerta è sul tavolo.`, [{ l: 'Accetta', a: 'acceptBid', d: { p: p.id, t: b.id, fee } }, { l: 'Rifiuta', a: 'dismiss' }], `bid-${p.id}-${W.season}-${W.week}`);
}
export function acceptLoan(W, d) {
  const p = W.players[d.p], t = W.teams[d.t], u = userTeam(W);
  if (!p || p.team !== u?.id) return 'Il giocatore non è più nella tua rosa.';
  if (!windowOpen(W)) return 'La finestra di mercato è chiusa.';
  if (!canLose(W, u, p)) return 'Resteresti con la rosa troppo corta.';
  if (joinBlock(W, t, p)) return `${t.n} non può più accoglierlo.`;
  loanMove(W, p, t, 0);
  return `${pn(W, p)} va in prestito a ${t.n} fino a fine stagione.`;
}
// prestito chiesto dall'utente: il club lo concede se il giocatore non è un titolare e gli avanza
export function evaluateLoan(W, u, p) {
  const t = W.teams[p.team];
  if (!t || isUser(W, t)) return { ok: false, why: 'Non disponibile.' };
  if (p.loan) return { ok: false, why: `${pn(W, p)} è già in prestito.` };
  const blk = joinBlock(W, u, p); if (blk) return { ok: false, why: blk };
  if (t.xi.includes(p.id) && p.age > 21) return { ok: false, why: `${t.n} non presta un titolare.` };
  if (!canLose(W, t, p)) return { ok: false, why: `${t.n} ha la rosa troppo corta per prestarlo.` };
  if (u.rep < t.rep - 30) return { ok: false, why: `${t.n} preferisce mandarlo in un club più importante.` };
  const fee = Math.round(value(p) * .08 * 10) / 10;
  return { ok: true, fee };
}

// ---------- budget della dirigenza (utente) ----------
export function setBudgets(W) {
  const u = userTeam(W); if (!u) return;
  const share = W.user.fnd === u.id ? .8 : .5;
  W.user.tb = Math.round(Math.max(0, u.bal) * share * 10) / 10;
  W.user.wb = Math.round(Math.max(wageBill(W, u) * 1.08, incomeYear(W, u) * .7) * 100) / 100;
}
export function budgetCheck(W, u, fee, wage, oldWage = 0) {
  if (fee > 0 && fee > (W.user.tb ?? u.bal) + 1e-9) return `Il budget per il mercato è di ${money(W.user.tb ?? u.bal)}.`;
  if (fee > u.bal + 1e-9) return 'Non hai abbastanza soldi in cassa.';
  if (u.pl.length >= SQUAD_MIN && W.user.wb != null && wageBill(W, u) - oldWage + wage > W.user.wb + 1e-9) return `La dirigenza non approva: il monte stipendi supererebbe il budget di ${money(W.user.wb)} l'anno.`;
  return null;
}
// spostare fondi fra mercato e stipendi: 1 M di mercato vale 0,3 M l'anno di stipendi
export function shiftBudget(W, dir) {
  if (dir > 0) { if (W.user.tb < 1) return false; W.user.tb = Math.round((W.user.tb - 1) * 10) / 10; W.user.wb = Math.round((W.user.wb + .3) * 100) / 100; }
  else { const u = userTeam(W); if (W.user.wb - .3 < wageBill(W, u)) return false; W.user.wb = Math.round((W.user.wb - .3) * 100) / 100; W.user.tb = Math.round((W.user.tb + 1) * 10) / 10; }
  return true;
}
