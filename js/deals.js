// Trattative dell'utente, giorno per giorno, come in Football Manager e FIFA.
// Con i club: cifra, pagamento a rate, percentuale sulla futura rivendita, contropartita tecnica.
// Il club risponde dopo uno o due giorni: accetta, rilancia o rifiuta; dopo troppe offerte basse chiude.
// Con i giocatori (acquisti, svincolati, rinnovi): stipendio, durata, premio alla firma, ruolo promesso,
// clausola rescissoria. Ogni giocatore ha le sue richieste: accontentarlo abbassa il prezzo per giocare
// in una squadra più debole di lui. Poi le visite mediche e l'annuncio ufficiale.
import { SPECIES } from './data.js';
import { ovr, value, natRole, teamOvr, joinBlock, levelPremium, askWage, legCount, SQUAD_MAX, LEG_MAX } from './world.js';
import { windowOpen, leagueId, sortTable } from './comps.js';
import { rnd, ri, pick, clamp } from './rng.js';
import { userTeam, msg, news, moveTo, sellerMin, money, spend, earn, ROLE_PROM } from './season.js';
import { budgetCheck, logTx, canLose, wageBill } from './market.js';
import { pname } from './engine.js';

export const DAYS = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];
export const MATCH_DAY = 6;
export const now = W => W.week * 7 + (W.day || 0);
export const dayName = (W, d) => d - now(W) === 0 ? 'oggi' : d - now(W) === 1 ? 'domani' : DAYS[((d % 7) + 7) % 7].toLowerCase();
// valore per chi incassa: le rate valgono un po' meno di un pagamento subito
export const INST = { 1: 1, 2: .94, 3: .88 };
export const SELL_ON = [0, 10, 15, 20, 25, 30];
// cifre arrotondate a 10 mila ₽ (trasferimenti) e a mille ₽ (stipendi)
const r1 = v => Math.round(v * 100) / 100, r2 = v => Math.round(v * 1000) / 1000;
const pn = (W, id) => pname(W, id);
// la settimana dopo il mercato è chiuso? (il precampionato finisce con la quarta settimana, come in runSlot)
const lastWeekOfWindow = W => { const ph = W.phase; W.week++; if (W.week === 4 && ph === 'pre') W.phase = 'season'; const o = windowOpen(W); W.week--; W.phase = ph; return !o; };

export const active = W => (W.deals ||= []).filter(d => !d.end);
export const dealOf = (W, pid) => active(W).find(d => d.p === pid);
export const dealById = (W, id) => (W.deals || []).find(d => d.id === id);
export const waitingYou = W => active(W).filter(d => d.wait === 'you' && d.side !== 'renew').length;
function newDeal(W, o) {
  W.dealId = (W.dealId || 0) + 1;
  const d = { id: W.dealId, s: W.season, t0: now(W), log: [], wait: 'you', pat: 3, ...o };
  W.deals.push(d);
  if (W.deals.length > 80) W.deals = W.deals.filter(x => !x.end || x.s === W.season).slice(-80);
  return d;
}
const say = (W, d, w, t) => d.log.push({ d: now(W), w, t });
function close(W, d, how, why, cool = 0) { d.end = how; d.wait = null; if (why) say(W, d, 'sys', why); if (cool) d.cool = now(W) + cool; }
export function describe(W, o) {
  return `${money(o.fee)}${o.inst > 1 ? ` in ${o.inst} rate annuali` : ''}${o.sell ? `, ${o.sell}% sulla rivendita` : ''}${o.swap != null ? `, più ${pn(W, o.swap)}` : ''}`;
}

// ---------- con il club che vende ----------
// prezzo minimo segreto del club: valore, importanza in squadra, prestigio di chi compra
function reserve(W, u, p) {
  const t = W.teams[p.team];
  const top3 = t.pl.map(id => W.players[id]).sort((a, b) => ovr(b) - ovr(a)).slice(0, 3);
  const star = top3.includes(p) && u.rep < t.rep - 12;
  let r = sellerMin(W, p, u) * (star ? 1.5 : 1) * (.92 + rnd() * .16);
  if (p.list) r = Math.min(r, p.list * (.88 + rnd() * .12));
  return r1(Math.max(.05, r));
}
// quanto vale un giocatore offerto in cambio per il club che lo riceve
export function swapInterest(W, t, s) {
  const lvl = teamOvr(W, t), o = ovr(s);
  return o < lvl - 12 ? .15 : o < lvl - 5 ? .5 : o >= lvl + 3 ? .95 : .85;
}
function offerValue(W, d, o) {
  const p = W.players[d.p], t = W.teams[d.club];
  let v = o.fee * INST[o.inst || 1] + (o.sell || 0) / 100 * value(p) * (p.age <= 24 ? .7 : .45);
  if (o.swap != null) v += value(W.players[o.swap]) * swapInterest(W, t, W.players[o.swap]);
  return v;
}
export function swapBlock(W, t, s, p) {
  if (!s) return 'Giocatore non valido.';
  if (s.loan) return `${pn(W, s.id)} è in prestito.`;
  if (s.id === p.id) return 'Non puoi offrire lo stesso giocatore.';
  if (levelPremium(W, t, s) > 1.6) return `${pn(W, s.id)} non vuole scendere al livello di ${t.n}.`;
  if (SPECIES[s.sp].leg && !SPECIES[p.sp].leg && legCount(W, t) >= LEG_MAX) return `${t.n} ha già ${LEG_MAX} leggendari.`;
  return null;
}
// l'utente apre una trattativa per un giocatore di un altro club (o uno svincolato)
export function startIn(W, p) {
  const u = userTeam(W);
  if (!windowOpen(W)) return { why: 'La finestra di mercato è chiusa.' };
  const old = (W.deals || []).find(d => d.p === p.id && d.cool > now(W));
  if (old) return { why: `${old.club >= 0 ? W.teams[old.club].n : pn(W, p.id)} non vuole riaprire la trattativa prima di ${dayName(W, old.cool)}.` };
  if (dealOf(W, p.id)) return { d: dealOf(W, p.id) };
  const blk = joinBlock(W, u, p); if (blk) return { why: blk };
  if (p.pre != null && p.pre !== u.id) return { why: `${pn(W, p.id)} ha già firmato un pre-contratto con ${W.teams[p.pre].n}.` };
  if (p.team < 0) { const d = newDeal(W, { p: p.id, side: 'in', club: -1, st: 'player' }); openTalks(W, d); return { d }; }
  const t = W.teams[p.team];
  if (p.loan) return { why: `${pn(W, p.id)} è in prestito: a fine stagione torna al suo club.` };
  if (t.pl.length <= 13) return { why: `${t.n} non può privarsi di altri giocatori.` };
  const d = newDeal(W, { p: p.id, side: 'in', club: t.id, st: 'club', res: reserve(W, u, p) });
  return { d };
}
export function sendOffer(W, d, o) {
  const u = userTeam(W), p = W.players[d.p], t = W.teams[d.club];
  if (d.end || d.wait !== 'you' || d.st !== 'club') return 'Ora non è il tuo turno.';
  o = { fee: Math.max(0, r1(o.fee)), inst: clamp(o.inst | 0 || 1, 1, 3), sell: o.sell | 0, swap: o.swap ?? null };
  if (o.swap != null) { const s = W.players[o.swap]; if (!s || s.team !== u.id) return 'Giocatore non valido.'; const b = swapBlock(W, t, s, p); if (b) return b; if (!canLose(W, u, s)) return `Senza ${pn(W, s.id)} la tua rosa resterebbe scoperta.`; }
  const why = budgetCheck(W, u, o.fee / o.inst, 0); if (why) return why;
  d.off = o; d.mine = o;
  say(W, d, 'you', `Offerta: ${describe(W, o)}.`);
  d.wait = 'them'; d.due = now(W) + (lastWeekOfWindow(W) && (W.day || 0) >= 4 ? 1 : ri(1, 2));
  return null;
}
function clubReply(W, d) {
  const p = W.players[d.p], t = W.teams[d.club], o = d.off;
  if (p.team !== t.id) return close(W, d, 'dead', `${pn(W, p.id)} non è più di ${t.n}.`);
  const V = offerValue(W, d, o), R = d.res;
  d.wait = 'you'; d.exp = now(W) + 4;
  // sotto il minimo dichiarato c'è un margine nascosto: più ampio se il club ha bisogno di soldi,
  // se il giocatore vuole partire o se il contratto sta per scadere. Si concede solo dopo almeno un giro.
  if (d.floor == null) d.floor = r1(R * (1 - Math.min(.22, .06 + rnd() * .06 + .06 * windowProgress(W) + (t.bal < 0 ? .05 : 0) + (p.mor < 45 ? .03 : 0) + (p.con.y <= 1 ? .04 : 0) + (p.list ? .03 : 0))));
  d.round = (d.round || 0) + 1;
  const prevV = d.lastV ?? 0; d.lastV = V;
  if (V >= R || (d.round > 1 && V >= d.floor)) return agreeClub(W, d, o, V >= R ? `${t.n} accetta: ${describe(W, o)}.` : `${t.n} ci pensa a lungo, poi accetta: ${describe(W, o)}.`);
  // un rilancio vero (almeno un quarto della distanza) non consuma la pazienza del club
  const goodFaith = d.round > 1 && d.ask && V - prevV >= (d.ask - prevV) * .25;
  if (V < R * .5) d.pat -= 2; else if (!goodFaith) d.pat -= 1;
  if (d.pat <= 0) { close(W, d, 'dead', `${t.n} interrompe la trattativa: ne riparliamo fra una settimana.`, 7); return note(W, d, `${t.n} chiude la trattativa per ${pn(W, p.id)}`); }
  // la richiesta scende verso la tua offerta: di più se hai rilanciato, e dal secondo giro anche sotto il minimo
  const old = d.ask;
  if (!old) d.ask = R * (V >= R * .85 ? 1.02 + rnd() * .05 : 1.05 + rnd() * .08);
  else {
    const raise = Math.max(0, V - prevV), gap = Math.max(1e-6, old - prevV);
    const k = Math.min(.8, .45 + rnd() * .1 + .4 * Math.min(1, raise / gap));
    d.ask = Math.max(d.floor, old - (old - V) * k);
    // vicini: si chiude a metà strada
    if ((d.ask - V) / d.ask < .06) d.ask = Math.max(d.floor, (d.ask + V) / 2);
  }
  const other = V - o.fee * INST[o.inst || 1];
  const c = { ...o, fee: r1(Math.max(o.fee, (d.ask - other) / INST[o.inst || 1])) };
  if (old && d.ask < old) c.down = r1(old - d.ask);
  // ai giovani il club tiene volentieri una percentuale sulla rivendita
  if (d.wantSell == null) d.wantSell = p.age <= 23 && rnd() < .35;
  if (!o.sell && d.wantSell) { c.sell = 15; c.fee = r1(Math.max(o.fee, c.fee - .15 * value(p) * .7 / INST[o.inst || 1])); }
  d.counter = c;
  const move = c.down ? ` Abbassa la richiesta di ${money(c.down)}.` : old && d.ask <= d.floor + .005 ? ' Più di così non scende.' : '';
  const txt = V < R * .5 ? `${t.n} giudica l'offerta irrisoria e si irrita.${move} Per trattare chiede ${describe(W, c)}.` : V < R * .75 ? `${t.n} rifiuta: siamo lontani.${move} Chiede ${describe(W, c)}.` : `${t.n} ${c.down ? 'si avvicina.' : 'resta ferma.'}${move} Chiede ${describe(W, c)}.`;
  delete c.down;
  say(W, d, 'them', txt);
  note(W, d, `${t.n} risponde per ${pn(W, p.id)}`, txt);
}
function agreeClub(W, d, o, txt) {
  d.deal = o; d.counter = null; d.st = 'player'; d.wait = 'you'; d.exp = now(W) + 4;
  say(W, d, 'them', txt);
  openTalks(W, d);
  note(W, d, `Accordo con ${W.teams[d.club].n} per ${pn(W, d.p)}`, `${txt} Ora c'è da convincere il giocatore.`);
}
export function acceptCounter(W, d) {
  if (!d.counter || d.wait !== 'you' || d.st !== 'club') return 'Non c\'è una richiesta da accettare.';
  const u = userTeam(W), o = d.counter;
  const why = budgetCheck(W, u, o.fee / o.inst, 0); if (why) return why;
  if (o.swap != null) { const s = W.players[o.swap]; if (!s || s.team !== u.id) return 'Il giocatore offerto non è più tuo.'; }
  say(W, d, 'you', `Accettiamo: ${describe(W, o)}.`);
  agreeClub(W, d, o, `${W.teams[d.club].n} conferma: affare fatto con il club.`);
  return null;
}
export function quit(W, d) { if (d.end) return; close(W, d, 'quit', d.side === 'out' ? 'Hai chiuso la trattativa.' : 'Ti sei ritirato dalla trattativa.'); }

// ---------- con il giocatore ----------
// come un giocatore vede il livello del club al tavolo: dai risultati, non dalla forza della rosa.
// Base: la forza tipica della divisione; poi conta dove sta in classifica (questa stagione, man mano che si gioca)
// e, a inizio stagione, dove ha chiuso l'anno scorso. Il numero è sulla stessa scala della valutazione dei giocatori.
const levelCache = new Map();
export function clubLevel(W, t) {
  const key = `${W.season}:${W.week}:${t.id}`;
  if (levelCache.has(key)) return levelCache.get(key);
  if (levelCache.size > 500) levelCache.clear();
  const ids = W.regions[t.reg].divs[t.div], ovs = ids.map(id => teamOvr(W, W.teams[id])).sort((a, b) => a - b);
  const med = ovs[Math.floor(ovs.length / 2)], spread = clamp((ovs.at(-1) - ovs[0]) / 2, 4, 10);
  const L = W.comps[leagueId(t.reg, t.div)], row = L && L.tab[t.id], n = ids.length;
  const score = pos => n > 1 ? (n - pos) / (n - 1) * 2 - 1 : 0;   // da +1 (primo) a −1 (ultimo)
  const ls = t.last && t.last.pos != null && t.last.s === W.season - 1 ? t.last : null;
  // senza la stagione scorsa (prima stagione) conta il prestigio del club rispetto agli altri della divisione
  const reps = ids.map(id => W.teams[id].rep), rAvg = reps.reduce((x, y) => x + y, 0) / reps.length, rSpan = Math.max(6, (Math.max(...reps) - Math.min(...reps)) / 2);
  const prior = !ls ? clamp((t.rep - rAvg) / rSpan, -1, 1) : ls.div > t.div ? -.3 : ls.div < t.div ? .5 : score(ls.pos);
  const played = row ? row.p : 0, w = Math.min(1, played / 12);
  const now = played ? score(sortTable(L.tab, L.teams).indexOf(t.id) + 1) : 0;
  const lvl = Math.round(med + (prior * (1 - w) + now * w) * spread);
  levelCache.set(key, lvl);
  return lvl;
}
// le richieste: ruolo in squadra, clausola rescissoria (se scende di livello), durata, premio alla firma (svincolati)
export function demands(W, p, t, renew) {
  const prem = levelPremium(W, t, p, clubLevel(W, t));
  const same = t.pl.filter(id => id !== p.id).map(id => W.players[id]).filter(q => q && !q.yt && natRole(q) === natRole(p));
  const starter = same.filter(q => ovr(q) > ovr(p)).length < (natRole(p) === 'POR' ? 1 : 2);
  const dem = { role: prem > 1.05 || starter ? 'tit' : ovr(p) < clubLevel(W, t) - 8 || p.age >= 32 ? 'ris' : 'rot' };
  if (prem > 1.15) dem.rc = r1(value(p) * (1.25 + Math.min(.75, (prem - 1) * .15)));
  dem.yr = p.age >= 31 ? [2, 3] : p.age >= 29 ? [2, 4] : prem > 1.15 ? [1, 3] : p.age <= 22 ? [3, 5] : [2, 5];
  // gli svincolati non costano un cartellino, ma il loro agente chiede un premio alla firma legato al valore;
  // man mano che il mercato va avanti senza una squadra, le pretese calano
  if (!renew && p.team < 0) dem.bonus = r2(Math.max(baseWage(W, p, t, renew) * (.6 + rnd() * .5), value(p) * (.25 + rnd() * .15)) * faFade(W));
  return dem;
}
function baseWage(W, p, t, renew) {
  let b = askWage(p, t.rep);
  const cur = !renew && p.team >= 0 ? W.teams[p.team] : null;
  if (cur && cur.rep > t.rep) b *= 1 + (cur.rep - t.rep) / 100;
  if (renew && p.mor < 45) b *= 1.25;
  if (!renew && p.team < 0) b *= 1.15 * faFade(W);
  return b;
}
// quanto è avanti la finestra di mercato (0 al primo giorno, 1 all'ultimo)
const weekOpen = (W, w) => w < 4 || ['L9', 'L10', 'E5', 'L11'].includes(W.calendar[w]);
export function windowProgress(W) {
  if (!windowOpen(W)) return 1;
  let a = W.week, b = W.week;
  while (a > 0 && weekOpen(W, a - 1)) a--;
  while (b + 1 < W.calendar.length && weekOpen(W, b + 1)) b++;
  return clamp(((W.week - a) * 7 + (W.day || 0)) / Math.max(1, (b - a + 1) * 7 - 1), 0, 1);
}
// le pretese di uno svincolato: piene a inizio finestra, fino a un quarto in meno alla fine
export const faFade = W => 1 - .25 * windowProgress(W);
// la proposta o = { w, y, b, role, rc }: quanto chiede il giocatore con queste condizioni
export function evalTerms(W, p, t, o, dem, renew) {
  const prem = levelPremium(W, t, p, clubLevel(W, t));
  let met = 0, mult = 1; const notes = [];
  if (dem.role === 'tit') { if (o.role === 'tit') met++; else { mult *= o.role === 'rot' ? 1.12 : 1.25; notes.push('vuole il posto da titolare'); } }
  else if (o.role === 'tit') mult *= .95;
  else if (dem.role === 'rot' && o.role === 'ris') { mult *= 1.15; notes.push('non accetta di fare la riserva'); }
  if (dem.rc) { if (o.rc > 0 && o.rc <= dem.rc + 1e-9) met++; else { mult *= 1.08; notes.push(`vuole una clausola rescissoria di al massimo ${money(dem.rc)}, per poter partire se chiama un grande club`); } }
  else if (o.rc > 0 && o.rc < value(p) * 1.6) mult *= .97;
  const [y0, y1] = dem.yr;
  if (o.y >= y0 && o.y <= y1) met++; else { mult *= 1.07; notes.push(`vuole un contratto da ${y0} a ${y1} anni`); }
  // scendere di livello si paga; ogni richiesta accolta toglie un quinto del sovrapprezzo
  const lvl = prem > 1 ? 1 + (prem - 1) * (1 - .2 * met) : 1;
  // give: quanto il giocatore ha già concesso al tavolo
  const need = baseWage(W, p, t, renew) * lvl * mult * (1 - (dem.give || 0));
  const bonusNeed = dem.bonus || 0;
  if (bonusNeed && (o.b || 0) < bonusNeed) notes.push(`chiede un premio alla firma di ${money(bonusNeed)}`);
  const eff = o.w + ((o.b || 0) - bonusNeed) / Math.max(1, o.y);
  return { need: r2(need), wage: r2(need - ((o.b || 0) - bonusNeed) / Math.max(1, o.y)), ok: eff >= need * .97, ratio: eff / need, notes, met, prem };
}
function openTalks(W, d) {
  const p = W.players[d.p], u = userTeam(W), renew = d.side === 'renew';
  d.dem = demands(W, p, u, renew);
  d.cpat = renew && p.mor < 45 ? 2 : 3;
  // margine di trattativa del giocatore: chi sale di livello, gli svincolati e chi sta bene da noi concedono di più
  { const prem = levelPremium(W, u, p, clubLevel(W, u)); d.dem.flex = r2(Math.min(.3, .11 + rnd() * .07 + (prem < 1 ? (1 - prem) * .4 : 0) + (p.team < 0 ? .05 : 0) + (renew && p.mor > 70 ? .04 : 0) - (renew && p.mor < 45 ? .04 : 0))); d.dem.give = 0; }
  const r = evalTerms(W, p, u, { w: 0, y: d.dem.yr[0], b: d.dem.bonus || 0, role: d.dem.role, rc: d.dem.rc || 0 }, d.dem, renew);
  d.ask = r.need;
  say(W, d, 'pl', `${pn(W, p.id)} e il suo agente: ${demandText(W, d.dem)} Con queste condizioni chiede ${money(r.need)} l'anno.`);
}
export function demandText(W, dem) {
  const a = [`ruolo da ${ROLE_PROM[dem.role].n.toLowerCase()}`, `contratto da ${dem.yr[0]} a ${dem.yr[1]} anni`];
  if (dem.rc) a.push(`clausola rescissoria di al massimo ${money(dem.rc)}`);
  if (dem.bonus) a.push(`premio alla firma di ${money(dem.bonus)}`);
  return `chiede ${a.join(', ')}.`;
}
export function proposeTerms(W, d, o) {
  const p = W.players[d.p], u = userTeam(W), renew = d.side === 'renew';
  if (d.end || d.st !== 'player' || d.wait !== 'you') return 'Ora non è il momento.';
  o = { w: Math.max(0, r2(o.w)), y: clamp(o.y | 0 || 1, 1, 5), b: Math.max(0, r2(o.b || 0)), role: ROLE_PROM[o.role] ? o.role : 'rot', rc: Math.max(0, r1(o.rc || 0)) };
  const fee = d.deal ? d.deal.fee / d.deal.inst : 0;
  const why = budgetCheck(W, u, fee + o.b, o.w, renew ? p.con.w : 0); if (why) return why;
  d.terms = o;
  say(W, d, 'you', `Proposta: ${money(o.w)} l'anno per ${o.y} ${o.y === 1 ? 'anno' : 'anni'}${o.b ? `, premio alla firma ${money(o.b)}` : ''}, ruolo da ${ROLE_PROM[o.role].n.toLowerCase()}${o.rc ? `, clausola rescissoria ${money(o.rc)}` : ', nessuna clausola'}.`);
  const r = evalTerms(W, p, u, o, d.dem, renew);
  d.last = r;
  if (r.ok) {
    say(W, d, 'pl', renew ? `${pn(W, p.id)} firma il rinnovo.` : `${pn(W, p.id)} accetta. Domani le visite mediche.`);
    if (renew) { doRenew(W, d); return null; }
    d.st = 'medical'; d.wait = 'them'; d.due = now(W) + 1;
    return null;
  }
  // un rilancio vero (almeno un quarto della distanza dalla sua ultima richiesta) non consuma la pazienza
  const effW = o.w + ((o.b || 0) - (d.dem.bonus || 0)) / Math.max(1, o.y), prevW = d.lastW;
  const goodFaith = prevW != null && d.ask && effW - prevW >= (d.ask - prevW) * .25;
  d.lastW = effW;
  d.cpat -= r.ratio < .75 ? 2 : goodFaith ? 0 : 1;
  if (d.cpat <= 0) {
    close(W, d, 'dead', `${pn(W, p.id)} si alza dal tavolo: ${renew ? 'del rinnovo si riparlerà più avanti' : 'la trattativa salta'}.`, renew ? 14 : 7);
    return null;
  }
  // il giocatore si avvicina alla tua offerta, fino al suo margine: di più se le altre richieste sono accolte
  const dem = d.dem, prevAsk = d.ask;
  if (dem.flex && r.ratio < 1) {
    const gap = 1 - r.ratio, k = (.32 + rnd() * .13) * (r.ratio < .75 ? .5 : 1) * (1 + .15 * r.met);
    dem.give = r2(Math.min(dem.flex, (dem.give || 0) + gap * k));
  }
  const r2b = evalTerms(W, p, u, o, dem, renew);
  if (r2b.ok) { say(W, d, 'pl', `${pn(W, p.id)} ci pensa e accetta: ${renew ? 'firma il rinnovo' : 'domani le visite mediche'}.`); if (renew) { doRenew(W, d); return null; } d.st = 'medical'; d.wait = 'them'; d.due = now(W) + 1; return null; }
  d.ask = r2b.wage;
  const moved = prevAsk && r2b.wage < prevAsk - .001 ? `Scende di ${money(r2(prevAsk - r2b.wage))}: ` : dem.give >= dem.flex ? 'Più di così non scende: ' : '';
  say(W, d, 'pl', `${r.ratio < .75 ? 'L\'agente è offeso. ' : ''}${moved}${moved ? 'c' : 'C'}on queste condizioni chiede ${money(r2b.wage)} l'anno.${r2b.notes.length ? ' Inoltre ' + r2b.notes.join('; ') + '.' : ''}`);
  return null;
}
// accogliere tutte le richieste del giocatore
export function meetAll(W, d) {
  const p = W.players[d.p], u = userTeam(W), dem = d.dem, renew = d.side === 'renew';
  const y = d.terms && d.terms.y >= dem.yr[0] && d.terms.y <= dem.yr[1] ? d.terms.y : Math.min(dem.yr[1], Math.max(dem.yr[0], 3));
  const o = { y, b: dem.bonus || 0, role: dem.role, rc: dem.rc || 0, w: 0 };
  o.w = evalTerms(W, p, u, o, dem, renew).wage;
  return proposeTerms(W, d, o);
}
// la promessa vale per le partite che restano da qui a fine stagione: si segna quante ne ha già giocate la squadra
// (a stagione finita vale per la prossima)
function promise(W, p, r) {
  if (W.phase === 'end') return { r, s: W.season + 1, n0: 0, ap0: 0 };
  return { r, s: W.season, n0: (W.user.res || []).filter(x => x.s === W.season).length, ap0: p.st.ap };
}
function doRenew(W, d) {
  const p = W.players[d.p], o = d.terms;
  if (o.b) { spend(userTeam(W), 'Premi alla firma', o.b); if (W.user.tb != null) W.user.tb = Math.max(0, r1(W.user.tb - o.b)); }
  p.con = { w: o.w, y: o.y }; p.rc = o.rc || null; p.mor = clamp(p.mor + 8, 10, 100);
  if (o.role !== 'ris') p.prom = promise(W, p, o.role);
  close(W, d, 'done', `Rinnovo firmato: ${o.y} ${o.y === 1 ? 'stagione' : 'stagioni'} a ${money(o.w)} l'anno.`);
}
// rinnovo: si tratta in qualsiasi momento, anche a mercato chiuso
export function startRenew(W, p) {
  const u = userTeam(W);
  if (p.team !== u.id || p.yt || p.loan) return { why: 'Non è un tuo giocatore.' };
  if (p.pre != null) return { why: `${pn(W, p.id)} ha già firmato un pre-contratto con ${W.teams[p.pre].n}: a fine stagione se ne va.` };
  const old = (W.deals || []).find(d => d.p === p.id && d.side === 'renew' && d.cool > now(W));
  if (old) return { why: `${pn(W, p.id)} non vuole parlare di rinnovo per ora: riprova fra qualche settimana.` };
  if (p.ret === 1) return { why: `${pn(W, p.id)} ha deciso di ritirarsi a fine stagione: non rinnova.` };
  if (p.con.y > 3) return { why: `${pn(W, p.id)} ha ancora ${p.con.y} anni di contratto: non c'è fretta di rinnovare.` };
  if (p.mor < 25) return { why: `${pn(W, p.id)} è scontento e non vuole rinnovare.` };
  const cur = dealOf(W, p.id); if (cur) return cur.side === 'renew' ? { d: cur } : { why: 'C\'è già una trattativa in corso per lui.' };
  const d = newDeal(W, { p: p.id, side: 'renew', club: u.id, st: 'player' });
  openTalks(W, d);
  return { d };
}

// visite mediche e annuncio ufficiale
function complete(W, d) {
  const p = W.players[d.p], u = userTeam(W), o = d.deal || { fee: 0, inst: 1, sell: 0, swap: null }, c = d.terms;
  const from = d.club >= 0 ? W.teams[d.club] : null;
  if (from && p.team !== from.id) return close(W, d, 'dead', `${pn(W, p.id)} non è più di ${from.n}: affare saltato.`);
  if (!from && p.team >= 0) return close(W, d, 'dead', `${pn(W, p.id)} ha firmato con un altro club.`);
  if (p.inj >= 4 && rnd() < .5) { close(W, d, 'dead', `Visite mediche non superate: ${pn(W, p.id)} ha un infortunio serio. Affare saltato.`); return note(W, d, `Visite mediche: ${pn(W, p.id)} bocciato`); }
  const up = r2(o.fee / o.inst);
  const why = budgetCheck(W, u, up + c.b, c.w); if (why) { close(W, d, 'dead', `La dirigenza blocca l'operazione: ${why}`); return note(W, d, `Saltato l'acquisto di ${pn(W, p.id)}`); }
  const swap = o.swap != null ? W.players[o.swap] : null;
  if (u.pl.length >= SQUAD_MAX && !swap) { close(W, d, 'dead', `La rosa è al completo (${SQUAD_MAX}): libera un posto e riprova.`); return note(W, d, `Saltato l'acquisto di ${pn(W, p.id)}`); }
  moveTo(W, p, u, up, c.w, c.y);
  if (c.b) spend(u, 'Premi alla firma', c.b);
  for (let i = 1; i < o.inst; i++) (W.dues ||= []).push({ f: u.id, t: from.id, a: up, s: W.season + i, p: p.id });
  if (o.sell && from) p.so = { t: from.id, pct: o.sell };
  p.rc = c.rc || null;
  if (c.role !== 'ris') p.prom = promise(W, p, c.role);
  logTx(W, { p: p.id, sp: p.sp, from: from ? from.id : -1, to: u.id, fee: o.fee, k: from ? 't' : 'f', o: ovr(p) });
  if (W.user.tb != null) W.user.tb = Math.max(0, r1(W.user.tb - up - c.b));
  if (swap && swap.team === u.id && from) {
    moveTo(W, swap, from, 0, swap.con.w, swap.con.y);
    logTx(W, { p: swap.id, sp: swap.sp, from: u.id, to: from.id, fee: 0, k: 't', o: ovr(swap) });
  }
  const txt = `${u.n} ufficializza ${SPECIES[p.sp].n}${from ? ` da ${from.n} per ${money(o.fee)}${o.inst > 1 ? ` (in ${o.inst} rate)` : ''}${swap ? ` più ${SPECIES[swap.sp].n}` : ''}` : ' a parametro zero'}.`;
  news(W, 'transfer', txt, [p.id]);
  close(W, d, 'done', `Ufficiale: ${pn(W, p.id)} è un tuo giocatore. Contratto di ${c.y} anni a ${money(c.w)} l'anno.`);
  note(W, d, `Ufficiale: ${pn(W, p.id)}`, txt);
}

// ---------- offerte dei club per i giocatori dell'utente ----------
function aiBid(W, b, p, fee) {
  const u = userTeam(W);
  if (dealOf(W, p.id) || (W.deals || []).some(d => d.p === p.id && d.club === b.id && d.cool > now(W))) return 0;
  const o = { fee: r1(fee), inst: rnd() < .3 ? 2 : 1, sell: 0 };
  const max = r1(Math.min(b.bal * .55, Math.max(fee * 1.08, value(p) * (1.1 + rnd() * .35))));
  const d = newDeal(W, { p: p.id, side: 'out', club: b.id, st: 'club', off: o, max, exp: now(W) + 3 });
  const txt = `${b.n} offre ${describe(W, o)} per ${pn(W, p.id)} (valore stimato ${money(value(p))}${p.list ? `, prezzo richiesto ${money(p.list)}` : ', non è in vendita'}).`;
  say(W, d, 'them', txt);
  msg(W, 'offer', `${b.n} vuole ${pn(W, p.id)}`, txt + ' Puoi accettare, rifiutare o fare una controproposta: hai tempo fino a ' + dayName(W, d.exp) + '.', [{ l: 'Apri la trattativa', a: 'openDeal', d: { id: d.id } }]);
  return 1;
}
const costFor = (W, d, o) => o.fee * INST[o.inst || 1] + (o.sell || 0) / 100 * value(W.players[d.p]) * .5;
export function counterOut(W, d, o) {
  if (d.end || d.wait !== 'you' || d.side !== 'out') return 'Ora non è il tuo turno.';
  o = { fee: Math.max(0, r1(o.fee)), inst: clamp(o.inst | 0 || 1, 1, 3), sell: o.sell | 0 };
  d.mine = o;
  say(W, d, 'you', `Controproposta: ${describe(W, o)}.`);
  d.wait = 'them'; d.due = now(W) + ri(1, 2);
  return null;
}
export function acceptOut(W, d) {
  if (d.end || d.wait !== 'you' || d.side !== 'out') return 'Ora non è il tuo turno.';
  const p = W.players[d.p], u = userTeam(W);
  if (!canLose(W, u, p)) return 'Senza di lui la rosa resterebbe scoperta.';
  say(W, d, 'you', `Accettiamo: ${describe(W, d.off)}.`);
  d.st = 'player'; d.wait = 'them'; d.due = now(W) + 1;
  return null;
}
export function rejectOut(W, d) {
  if (d.end || d.side !== 'out') return;
  const p = W.players[d.p], b = W.teams[d.club], u = userTeam(W);
  close(W, d, 'dead', 'Hai rifiutato l\'offerta.', 7);
  // dire no a un club più importante delude il giocatore
  if (b.rep > u.rep + 8 && d.off.fee >= value(p) * .9) {
    p.mor = clamp(p.mor - 12, 10, 100);
    msg(W, 'squad', `${pn(W, p.id)} è deluso`, `${pn(W, p.id)} sperava di andare a ${b.n} e non ha preso bene il tuo no. Il morale è calato.`);
  }
}
function outReply(W, d) {
  const p = W.players[d.p], b = W.teams[d.club], u = userTeam(W);
  if (p.team !== u.id) return close(W, d, 'dead', `${pn(W, p.id)} non è più tuo.`);
  if (d.st === 'player') {
    // il giocatore decide: livello del club, prestigio, morale
    const prem = levelPremium(W, b, p);
    const yes = prem <= 1.6 && (b.rep >= u.rep - 10 || p.mor < 45 || rnd() < .55);
    if (!yes) { close(W, d, 'dead', `${pn(W, p.id)} non vuole trasferirsi a ${b.n}: resta con noi.`); return note(W, d, `${pn(W, p.id)} rifiuta ${b.n}`); }
    return sell(W, d);
  }
  const o = d.mine, cost = costFor(W, d, o);
  d.wait = 'you'; d.exp = now(W) + 3;
  if (cost <= d.max) { d.off = o; say(W, d, 'them', `${b.n} accetta la controproposta. Ora parla con il giocatore: risposta domani.`); d.st = 'player'; d.wait = 'them'; d.due = now(W) + 1; return note(W, d, `${b.n} accetta per ${pn(W, p.id)}`); }
  // se insisti di poco sopra il loro massimo, a volte il club fa lo sforzo finale
  if (cost <= d.max * 1.07 && (d.round || 0) >= 1 && rnd() < .5) { d.off = o; say(W, d, 'them', `${b.n} fa uno sforzo e accetta la controproposta. Ora parla con il giocatore: risposta domani.`); d.st = 'player'; d.wait = 'them'; d.due = now(W) + 1; return note(W, d, `${b.n} accetta per ${pn(W, p.id)}`); }
  d.round = (d.round || 0) + 1;
  if (cost > d.max * 1.6) d.pat -= 2; else d.pat -= 1;
  if (d.pat <= 0) { close(W, d, 'dead', `${b.n} si ritira dalla trattativa.`, 7); return note(W, d, `${b.n} si ritira per ${pn(W, p.id)}`); }
  // il club si muove sempre verso di te: tanto se la richiesta è ragionevole, poco se è esagerata
  const theirs = costFor(W, d, d.off), far = cost > d.max * 1.4;
  let nc = Math.min(d.max, theirs + (Math.min(cost, d.max * 1.4) - theirs) * (far ? .15 + rnd() * .1 : .45 + rnd() * .25));
  if (!far && (d.max - nc) / d.max < .05) nc = d.max;
  const sellC = (o.sell || 0) / 100 * value(p) * .5, before = d.off.fee;
  d.off = { ...o, fee: r1(Math.max(d.off.fee, (nc - sellC) / INST[o.inst])) };
  if (d.off.fee > before) say(W, d, 'them', far ? `${b.n} trova la richiesta eccessiva, ma alza di poco: ${describe(W, d.off)}.` : nc >= d.max ? `${b.n} arriva al massimo: ${describe(W, d.off)}. Dicono che oltre non possono andare.` : `${b.n} alza l'offerta: ${describe(W, d.off)}.`);
  else say(W, d, 'them', `${b.n} è già al massimo e resta sulla sua offerta: ${describe(W, d.off)}.`);
  note(W, d, `${b.n} risponde per ${pn(W, p.id)}`, d.log.at(-1).t);
}
function sell(W, d) {
  const p = W.players[d.p], b = W.teams[d.club], u = userTeam(W), o = d.off;
  if (b.bal < o.fee / o.inst) return close(W, d, 'dead', `${b.n} non ha più i soldi per l'operazione.`);
  const up = r2(o.fee / o.inst);
  moveTo(W, p, b, up, Math.max(p.con.w, askWage(p, b.rep)), ri(2, 4));
  for (let i = 1; i < o.inst; i++) (W.dues ||= []).push({ f: b.id, t: u.id, a: up, s: W.season + i, p: p.id });
  if (o.sell) p.so = { t: u.id, pct: o.sell };
  logTx(W, { p: p.id, sp: p.sp, from: u.id, to: b.id, fee: o.fee, k: 't', o: ovr(p) });
  if (W.user.tb != null) W.user.tb = r1(W.user.tb + up * .75);
  const txt = `${u.n} cede ${SPECIES[p.sp].n} a ${b.n} per ${money(o.fee)}${o.inst > 1 ? ` (in ${o.inst} rate)` : ''}${o.sell ? ` con il ${o.sell}% sulla rivendita` : ''}.`;
  news(W, 'transfer', txt, [p.id]);
  close(W, d, 'done', 'Ufficiale: ' + txt);
  note(W, d, `Ceduto: ${pn(W, p.id)}`, txt);
}
// i club si fanno avanti durante la finestra: per chi è in vendita e, più di rado, per i migliori
function aiInterest(W) {
  const u = userTeam(W); let n = 0;
  for (const id of u.pl) {
    const p = W.players[id];
    if (!p || !p.list || p.loan || rnd() > .1) continue;
    const buyers = W.teams.filter(t => t !== u && !(t.mgr && t.mgr.user) && t.bal * .5 >= p.list * .8 && t.rep >= ovr(p) - 40 && !joinBlock(W, t, p) && levelPremium(W, t, p) <= 1.5);
    if (!buyers.length) continue;
    const b = pick(buyers);
    const fee = Math.min(p.list * (.8 + rnd() * .25), b.bal * .5);
    if (fee >= value(p) * .5) n += aiBid(W, b, p, fee);
  }
  if (rnd() < .07) {
    const ps = u.pl.map(id => W.players[id]).filter(p => p && !p.loan && !p.list && canLose(W, u, p)).sort((a, b) => ovr(b) - ovr(a)).slice(0, 10);
    if (ps.length) {
      const p = pick(ps), v = value(p);
      const buyers = W.teams.filter(t => !(t.mgr && t.mgr.user) && t.rep >= u.rep - 5 && t.bal * .5 >= v && !joinBlock(W, t, p) && teamOvr(W, t) <= ovr(p) + 6 && levelPremium(W, t, p) <= 1.5);
      if (buyers.length) n += aiBid(W, pick(buyers), p, v * (.85 + rnd() * .35));
    }
  }
  return n;
}
// clausola rescissoria: un club più importante può pagarla e portarsi via il giocatore
function clauses(W) {
  const u = userTeam(W); let n = 0;
  for (const id of u.pl.slice()) {
    const p = W.players[id];
    if (!p || !p.rc || p.loan || rnd() > .025 || dealOf(W, p.id)) continue;
    const b = W.teams.filter(t => !(t.mgr && t.mgr.user) && t.rep > u.rep + 5 && t.bal * .6 >= p.rc && !joinBlock(W, t, p) && levelPremium(W, t, p) <= 1)[0];
    if (!b || !canLose(W, u, p)) continue;
    const fee = p.rc;
    moveTo(W, p, b, fee, Math.max(p.con.w, askWage(p, b.rep)), ri(3, 5));
    logTx(W, { p: p.id, sp: p.sp, from: u.id, to: b.id, fee, k: 't', o: ovr(p) });
    if (W.user.tb != null) W.user.tb = r1(W.user.tb + fee * .75);
    news(W, 'transfer', `${b.n} paga la clausola rescissoria di ${SPECIES[p.sp].n} (${money(fee)}) e lo strappa a ${u.n}.`, [p.id]);
    msg(W, 'offer', `${b.n} paga la clausola di ${pn(W, p.id)}`, `${b.n} ha versato i ${money(fee)} della clausola rescissoria: ${pn(W, p.id)} lascia la squadra e tu non puoi opporti.`);
    n++;
  }
  return n;
}
const note = (W, d, t, b) => msg(W, 'offer', t, b || d.log.at(-1)?.t || '', [{ l: 'Apri la trattativa', a: 'openDeal', d: { id: d.id } }]);

// ---------- il calendario dei giorni ----------
// un giorno di mercato: risposte attese, offerte nuove, clausole, scadenze
export function dayTick(W) {
  const u = userTeam(W); if (!u) return 0;
  let n = 0;
  for (const d of active(W)) {
    if (d.wait === 'them' && d.due <= now(W)) {
      n++;
      if (d.side === 'out') outReply(W, d);
      else if (d.st === 'medical') complete(W, d);
      else clubReply(W, d);
    } else if (d.wait === 'you' && d.exp && now(W) > d.exp && d.side !== 'renew') {
      n++;
      close(W, d, 'dead', d.side === 'out' ? `${W.teams[d.club].n} ritira l'offerta: nessuna risposta.` : 'Senza una tua risposta, la trattativa si è arenata.');
      note(W, d, `Trattativa scaduta: ${pn(W, d.p)}`);
    }
  }
  if (windowOpen(W)) { n += aiInterest(W); n += clauses(W); n += deadline(W); }
  return n;
}
// avvisi di chiusura del mercato: all'inizio dell'ultima settimana e il giorno prima della chiusura
function deadline(W) {
  if (!lastWeekOfWindow(W)) return 0;
  const day = W.day || 0, key = `${W.season}:${W.week}:${day}`;
  if ((day !== 1 && day !== MATCH_DAY - 1) || W.mkWarn === key) return 0;
  W.mkWarn = key;
  const open = active(W).filter(d => d.side !== 'renew'), mine = open.filter(d => d.wait === 'you').length;
  const last = day === MATCH_DAY - 1;
  const t = last ? 'Ultimo giorno di mercato' : 'Ultima settimana di mercato';
  const txt = (last ? `Oggi è l'ultimo giorno utile: il mercato chiude con la partita di ${DAYS[MATCH_DAY].toLowerCase()}. Le trattative non concluse entro la chiusura saltano; chi ha già superato le visite mediche firma comunque.` : `Il mercato chiude ${DAYS[MATCH_DAY].toLowerCase()}, dopo la partita. I club rispondono in uno o due giorni: le offerte vanno fatte adesso.`)
    + (open.length ? ` Hai ${open.length} ${open.length === 1 ? 'trattativa aperta' : 'trattative aperte'}${mine ? `, ${mine} in attesa di una tua risposta` : ''}.` : ' Non hai trattative aperte.');
  msg(W, 'board', t, txt, [{ l: 'Vai alle trattative', a: 'goto', d: { v: 'trattative' } }, { l: 'Vai al mercato', a: 'goto', d: { v: 'mercato' } }]);
  return 1;
}
// Continua: si avanza di giorno in giorno fino a una novità o al giorno della partita
export function advance(W, one = false) {
  let n = 0;
  while ((W.day || 0) < MATCH_DAY) { W.day = (W.day || 0) + 1; n += dayTick(W); if (n || one) break; }
  return n;
}
// la finestra chiude: chi ha già superato le visite firma, il resto salta
export function windowClosed(W) {
  for (const d of active(W)) {
    if (d.side === 'renew') continue;
    if (d.st === 'medical') { complete(W, d); continue; }
    if (d.side === 'out' && d.st === 'player') { sell(W, d); continue; }
    close(W, d, 'dead', 'Il mercato ha chiuso: trattativa saltata.');
  }
}
// rate dei trasferimenti: si pagano all'inizio di ogni stagione
export function payDues(W) {
  const left = [];
  for (const x of W.dues || []) {
    if (x.s > W.season) { left.push(x); continue; }
    const f = W.teams[x.f], t = W.teams[x.t];
    spend(f, 'Rate trasferimenti', x.a); earn(t, 'Rate trasferimenti', x.a);
  }
  W.dues = left;
}
// pre-contratti: nell'ultima stagione di contratto un club può accordarsi con un tuo giocatore
export function preContracts(W) {
  const u = userTeam(W); if (!u || W.week < 22) return;
  for (const id of u.pl) {
    const p = W.players[id];
    if (!p || p.con.y !== 1 || p.pre != null || p.loan || p.yt || rnd() > .05) continue;
    if (ovr(p) < teamOvr(W, u) - 6 || dealOf(W, p.id)) continue;
    const b = W.teams.filter(t => !(t.mgr && t.mgr.user) && t.rep >= u.rep - 5 && levelPremium(W, t, p) <= 1.2 && t.pl.length < SQUAD_MAX - 1)[0];
    if (!b) continue;
    p.pre = b.id;
    msg(W, 'contract', `${pn(W, p.id)} ha firmato con ${b.n}`, `Il contratto di ${pn(W, p.id)} scade a fine stagione e non è stato rinnovato: ha firmato un pre-contratto con ${b.n} e a giugno se ne andrà a parametro zero.`);
    news(W, 'transfer', `${SPECIES[p.sp].n} firma un pre-contratto con ${b.n}: lascerà ${u.n} a parametro zero.`, [p.id]);
  }
}
export const wageRoom = (W, u) => W.user.wb != null ? r2(W.user.wb - wageBill(W, u)) : null;

// ---------- i consigli dello staff durante la trattativa ----------
// L'osservatore stima il margine del club (più preciso con una regione ben osservata e un osservatore bravo);
// con il giocatore, l'allenatore in seconda dice quanto chiederebbe accogliendo tutte le richieste.
function noise(W, d, spread) {
  const st = W.user.staff && W.user.staff.scout ? W.user.staff.scout.st : 2;
  const p = W.players[d.p], t = p.team >= 0 ? W.teams[p.team] : null;
  const kn = t ? (W.user.kn[t.reg] ?? 15) : 70;
  const e = clamp((100 - kn) / 400 + (5 - st) * .025, .03, .25) * spread;
  // errore fisso per trattativa: rivedere la stima non la cambia
  const h = ((d.id * 9301 + 49297) % 233280) / 233280;
  return { e, bias: (h - .5) * e };
}
export function advice(W, d) {
  if (d.end) return null;
  const p = W.players[d.p];
  if (d.side === 'in' && d.st === 'club' && d.res) {
    const { e, bias } = noise(W, d, 1), mid = d.res * (1 + bias);
    const lo = r1(mid * (1 - e)), hi = r1(mid * (1 + e));
    const last = d.counter ? ` La loro richiesta di ${money(d.counter.fee)} è ${d.counter.fee > hi ? 'sopra' : 'dentro'} la nostra stima.` : '';
    return `Il tuo osservatore stima che ${W.teams[d.club].n} accetterebbe fra ${money(lo)} e ${money(hi)} (con pagamento subito). Un'offerta sensata parte da ${money(r1(lo * .95))}; sotto ${money(r1(mid * .5))} il club si irrita.${last}`;
  }
  if (d.side === 'out' && d.st === 'club' && d.max) {
    const { e, bias } = noise(W, d, .8), mid = d.max * (1 + bias);
    return `Secondo il tuo staff ${W.teams[d.club].n} potrebbe spingersi fino a circa ${money(r1(mid * (1 - e / 2)))}-${money(r1(mid * (1 + e / 2)))}. Chiedere di più rischia di farli ritirare. Valore stimato del giocatore: ${money(value(p))}.`;
  }
  if (d.st === 'player' && d.dem) {
    const u = userTeam(W), renew = d.side === 'renew', dem = d.dem;
    const all = evalTerms(W, p, u, { w: 0, y: Math.min(dem.yr[1], Math.max(dem.yr[0], 3)), b: dem.bonus || 0, role: dem.role, rc: dem.rc || 0 }, dem, renew);
    const tips = [];
    if (all.prem > 1.04) tips.push(`per lui scendere di livello si paga: accogliendo ruolo, durata${dem.rc ? ' e clausola' : ''} il sovrapprezzo cala`);
    if (dem.role === 'tit') tips.push('promettergli il posto da titolare vale molto, ma se poi non gioca il morale crolla');
    if (p.team < 0 && windowOpen(W)) tips.push(windowProgress(W) < .9 ? `è svincolato: più il mercato va avanti senza una squadra, più abbassa le pretese (oggi ${Math.round(25 * windowProgress(W))}% in meno, fino al 25% a fine finestra), ma nel frattempo un altro club potrebbe prenderlo` : 'è svincolato e il mercato sta per chiudere: ha già abbassato le pretese al minimo')
    return `L'allenatore in seconda: accogliendo tutte le richieste chiederebbe circa ${money(all.need)} l'anno${dem.bonus ? `, più ${money(dem.bonus)} alla firma` : ''}.${tips.length ? ' ' + tips.join('; ') + '.' : ''}`;
  }
  return null;
}
