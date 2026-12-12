// Competizioni: campionati, coppe nazionali, coppe internazionali a gironi, Coppa dei Tipi.
// Calendario della stagione come lista di "slot" (una giornata di gioco ciascuno).
import { REGIONS, TYPES, FORMATIONS, SPECIES } from './data.js';
import { DIVS, DIV_NAME, autoPick, teamOvr, ovr, natRole } from './world.js';
import { shuffle, rnd } from './rng.js';

export const CL = 'E:CL', EL = 'E:EL', TC = 'T';
export const COMP_NAME = { [CL]: 'Lega dei Campioni', [EL]: 'Coppa delle Regioni', [TC]: 'Coppa dei Tipi' };
export const cupId = reg => 'C:' + reg;
export const leagueId = (reg, d) => 'L:' + reg + ':' + d;
export const playoffId = reg => 'S:' + reg;
export const LAST_ROUND = 18;
// spareggi di fine campionato: la penultima di ogni divisione contro la seconda della divisione sotto,
// andata in casa della squadra della divisione inferiore, ritorno in casa di quella superiore
export function setupPlayoffs(W) {
  for (const reg of REGIONS) {
    const ties = [];
    for (let d = 0; d < DIVS - 1; d++) {
      const up = W.comps[leagueId(reg, d)], lo = W.comps[leagueId(reg, d + 1)];
      if (!up || !lo) continue;
      const ou = sortTable(up.tab, up.teams), ol = sortTable(lo.tab, lo.teams);
      ties.push({ a: ol[1], b: ou[ou.length - 2], d });
    }
    W.comps[playoffId(reg)] = { id: playoffId(reg), t: 'S', n: `Spareggi di ${reg}`, reg, teams: ties.flatMap(t => [t.a, t.b]), ko: [{ n: 'Spareggio', legs: 2, ties }] };
  }
}

export function buildCalendar() {
  return ['P1', 'P2', 'P3', 'P4',
    'L1', 'L2', 'C1', 'E1', 'L3', 'L4', 'C2', 'E2', 'L5', 'L6', 'E3', 'L7', 'C3', 'L8', 'E4', 'L9', 'L10', 'E5', 'L11', 'C4', 'L12', 'E6',
    'L13', 'L14', 'E7', 'L15', 'E8', 'C5', 'L16', 'E9', 'L17', 'E10', 'L18', 'C6', 'E11', 'S1', 'S2',
    'T1', 'T2', 'T3', 'T4', 'T5', 'T6'];
}
export function slotLabel(s) {
  const n = +s.slice(1);
  switch (s[0]) {
    case 'P': return `Precampionato, settimana ${n}`;
    case 'L': return `Campionato, giornata ${n}`;
    case 'C': return 'Coppa nazionale, ' + CUP_ROUNDS[n - 1].toLowerCase();
    case 'E': return n <= 6 ? `Coppe internazionali, gironi ${n}ª giornata` : ['Quarti (andata)', 'Quarti (ritorno)', 'Semifinali (andata)', 'Semifinali (ritorno)', 'Finale'][n - 7] + ' delle coppe internazionali';
    case 'S': return `Spareggio promozione-retrocessione (${n === 1 ? 'andata' : 'ritorno'})`;
    case 'T': return n <= 3 ? `Coppa dei Tipi, gironi ${n}ª giornata` : ['Coppa dei Tipi, quarti', 'Coppa dei Tipi, semifinali', 'Coppa dei Tipi, finale'][n - 4];
  }
  return s;
}
// ---------- date ----------
// ogni turno del calendario è una settimana: la stagione parte il primo lunedì di luglio e finisce a giugno
export const MONTHS = ['gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno', 'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre'];
const WDAYS = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica'];
export function weekDate(season, week, day = 0) {
  const d = new Date(Date.UTC(2025 + season, 6, 1));
  d.setUTCDate(d.getUTCDate() + (8 - d.getUTCDay()) % 7 + week * 7 + day);
  return d;
}
export const dateText = (d, wd = true) => `${wd ? WDAYS[(d.getUTCDay() + 6) % 7] + ' ' : ''}${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
export const todayText = W => dateText(weekDate(W.season, Math.min(W.week, W.calendar.length - 1), W.day || 0)) + ' ' + weekDate(W.season, Math.min(W.week, W.calendar.length - 1), W.day || 0).getUTCFullYear();
// che tipo di turno è, per i colori del calendario
export const slotKind = s => ({ P: 'pre', L: 'lg', C: 'cup', E: 'eu', S: 'po', T: 'tc' })[s[0]] || 'lg';
export const isWindowSlot = s => s[0] === 'P' || ['L9', 'L10', 'E5', 'L11'].includes(s);
// finestre di mercato: precampionato e mercato invernale
export const windowOpen = W => { const s = W.calendar[W.week]; return W.phase === 'pre' || (s && ['L9', 'L10', 'E5', 'L11'].includes(s)); };
// coppa nazionale alla Copa del Rey: tutti i 40 club della regione, gara secca, sorteggio libero fra le divisioni;
// gioca in casa la squadra di divisione più bassa. Turno preliminare fra le 16 più deboli, poi dai sedicesimi.
export const CUP_ROUNDS = ['Turno preliminare', 'Sedicesimi', 'Ottavi', 'Quarti', 'Semifinali', 'Finale'];
export const CUP_BYES = 24;

export function team(W, id) { return id >= 1000 ? W.nat[id - 1000] : W.teams[id]; }

// girone all'italiana andata e ritorno (metodo del cerchio)
export function roundRobin(ids, double = true) {
  const t = ids.slice(); if (t.length % 2) t.push(null);
  const n = t.length, rounds = [];
  let arr = t.slice();
  for (let r = 0; r < n - 1; r++) {
    const m = [];
    for (let i = 0; i < n / 2; i++) { const a = arr[i], b = arr[n - 1 - i]; if (a != null && b != null) m.push(r % 2 ? [b, a] : [a, b]); }
    rounds.push(m);
    arr = [arr[0], arr[n - 1], ...arr.slice(1, n - 1)];
  }
  return double ? [...rounds, ...rounds.map(r => r.map(([a, b]) => [b, a]))] : rounds;
}
export const emptyRow = () => ({ p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, f: [] });
export function addResult(tab, h, a, hg, ag) {
  const H = tab[h] ||= emptyRow(), A = tab[a] ||= emptyRow();
  H.p++; A.p++; H.gf += hg; H.ga += ag; A.gf += ag; A.ga += hg;
  if (hg > ag) { H.w++; A.l++; H.pts += 3; H.f.push('V'); A.f.push('S'); }
  else if (hg < ag) { A.w++; H.l++; A.pts += 3; A.f.push('V'); H.f.push('S'); }
  else { H.d++; A.d++; H.pts++; A.pts++; H.f.push('N'); A.f.push('N'); }
  H.f = H.f.slice(-5); A.f = A.f.slice(-5);
}
export function sortTable(tab, ids) {
  return ids.slice().sort((x, y) => {
    const a = tab[x] || emptyRow(), b = tab[y] || emptyRow();
    return b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || x - y;
  });
}

// ---------- qualificazioni ----------
// a fine stagione si ricavano dalle classifiche; la prima stagione dalla reputazione
export const EURO_TEAMS = 16, EURO_GROUPS = 4;
export function computeQual(W) {
  const q = { cl: [], el: [], cup: {} };
  const orders = [];
  for (const reg of REGIONS) {
    const L = W.comps[leagueId(reg, 0)];
    const order = L ? sortTable(L.tab, L.teams) : W.regions[reg].divs[0].slice().sort((a, b) => W.teams[b].rep - W.teams[a].rep);
    const pts = id => L ? (L.tab[id] || emptyRow()).pts : W.teams[id].rep;
    orders.push([order, pts]);
    // coppa nazionale: tutti i club, in ordine di divisione e di classifica (le ultime 16 fanno il preliminare)
    q.cup[reg] = W.regions[reg].divs.flatMap((ids, d) => { const L = W.comps[leagueId(reg, d)]; return L ? sortTable(L.tab, ids.filter(id => L.tab[id])).concat(ids.filter(id => !L.tab[id])) : ids.slice().sort((a, b) => W.teams[b].rep - W.teams[a].rep); });
  }
  // si scorre la classifica posizione per posizione: a parità di posizione passa chi ha più punti
  const byPos = [];
  for (let i = 0; i < 10; i++) byPos.push(...orders.map(([o, pts]) => [o[i], pts(o[i]), i]).filter(x => x[0] != null).sort((a, b) => b[1] - a[1]));
  const ids = byPos.map(x => x[0]);
  q.cl = ids.slice(0, EURO_TEAMS);
  q.el = ids.slice(EURO_TEAMS, EURO_TEAMS * 2);
  return q;
}

// ---------- creazione delle competizioni della stagione ----------
export function setupComps(W, q) {
  W.comps = {};
  for (const reg of REGIONS) {
    for (let d = 0; d < DIVS; d++) {
      const ids = W.regions[reg].divs[d];
      W.comps[leagueId(reg, d)] = { id: leagueId(reg, d), t: 'L', n: `${DIV_NAME[d]} di ${reg}`, reg, div: d, teams: ids.slice(), rounds: roundRobin(shuffle(ids.slice())), res: [], tab: Object.fromEntries(ids.map(i => [i, emptyRow()])) };
    }
    // la qualificazione è dell'anno prima: le squadre promosse e retrocesse sono già nella divisione nuova
    const all = W.regions[reg].divs.flat();
    const order = q.cup[reg].filter(id => all.includes(id)).concat(all.filter(id => !q.cup[reg].includes(id)));
    const rk = new Map(order.map((id, i) => [id, i]));
    order.sort((a, b) => W.teams[a].div - W.teams[b].div || rk.get(a) - rk.get(b));
    const byes = order.slice(0, CUP_BYES), prelim = order.slice(CUP_BYES);
    W.comps[cupId(reg)] = { id: cupId(reg), t: 'K', n: `Coppa di ${reg}`, reg, teams: order, byes, rounds: [{ n: CUP_ROUNDS[0], ties: cupDraw(W, prelim) }], names: CUP_ROUNDS };
    noteDraw(W, W.comps[cupId(reg)], W.comps[cupId(reg)].rounds[0]);
  }
  for (const [id, list] of [[CL, q.cl], [EL, q.el]]) {
    const groups = drawGroups(W, list, EURO_GROUPS, 4);
    W.comps[id] = { id, t: 'G', n: COMP_NAME[id], teams: list.slice(), groups: groups.map(g => ({ teams: g, rounds: roundRobin(g), res: [], tab: Object.fromEntries(g.map(i => [i, emptyRow()])) })), ko: [], names: ['Quarti', 'Semifinali', 'Finale'] };
    noteDraw(W, W.comps[id], null, groups);
  }
  W.comps[TC] = null; // si crea all'inizio della Coppa dei Tipi, con le convocazioni del momento
}
// sorteggio libero: chi è in una divisione più bassa gioca in casa
export function cupDraw(W, ids) {
  return pairs(shuffle(ids.slice())).map(t => W.teams[t.b].div > W.teams[t.a].div ? { a: t.b, b: t.a } : t);
}
function pairs(ids) { const t = []; for (let i = 0; i + 1 < ids.length; i += 2) t.push({ a: ids[i], b: ids[i + 1] }); return t; }
// sorteggio a fasce, evitando dove si può due squadre della stessa regione nello stesso girone
function drawGroups(W, ids, ng, size) {
  const sorted = ids.slice().sort((a, b) => team(W, b).rep - team(W, a).rep);
  const groups = Array.from({ length: ng }, () => []);
  for (let pot = 0; pot < size; pot++) {
    const potIds = shuffle(sorted.slice(pot * ng, pot * ng + ng));
    for (const id of potIds) {
      const reg = team(W, id).reg;
      const free = groups.filter(g => g.length === pot);
      const ok = free.filter(g => !g.some(x => reg && team(W, x).reg === reg));
      (ok.length ? ok[0] : free[0]).push(id);
    }
  }
  return groups;
}

// ---------- Coppa dei Tipi ----------
// La nazionale allenata dall'utente: scelta a inizio stagione, con i convocati scelti da lui
export const NAT_MAX = 23, NAT_MIN = 16, NAT_GK = 2;
export const natPool = (W, ty) => Object.values(W.players).filter(p => p.team >= 0 && !p.yt && SPECIES[p.sp].ty[0] === ty);
// si sblocca solo allenando un club di prima divisione in quella stagione
export const natAllowed = W => { const u = W.user && W.user.team != null ? W.teams[W.user.team] : null; return !!u && u.div === 0; };
const rawCT = W => W.user && W.user.ct && W.user.ct.s === W.season && W.user.ct.ty ? W.user.ct : null;
export const userCT = W => natAllowed(W) ? rawCT(W) : null;
// id della nazionale dell'utente, quando la Coppa dei Tipi di questa stagione è già partita
export const userNatId = W => { const ct = rawCT(W); return ct && W.comps[TC] && W.nat[TYPES.indexOf(ct.ty)]?.mgr?.user ? 1000 + TYPES.indexOf(ct.ty) : null; };
// la squadra dell'utente in una partita: il club o la nazionale
export const userSide = (W, f) => { if (!W.user) return null; const u = W.user.team, n = userNatId(W); return u != null && (f.h === u || f.a === u) ? u : n != null && (f.h === n || f.a === n) ? n : null; };
// i convocati: quelli scelti dall'utente ancora disponibili, completati dal vice con i migliori rimasti
export function natSquad(W, ty, chosen) {
  const pool = natPool(W, ty).filter(p => !p.inj).sort((a, b) => ovr(b) - ovr(a));
  let pl = (chosen || []).map(id => W.players[id]).filter(p => p && pool.includes(p));
  const gk = () => pl.filter(p => natRole(p) === 'POR').length;
  for (const p of pool) { if (gk() >= NAT_GK) break; if (!pl.includes(p) && natRole(p) === 'POR') pl.push(p); }
  for (const p of pool) { if (pl.length >= NAT_MIN) break; if (!pl.includes(p)) pl.push(p); }
  return pl.slice(0, NAT_MAX);
}
export function setupTypeCup(W) {
  const ct = userCT(W);
  W.nat = TYPES.map((ty, i) => {
    let pl;
    const mine = ct && ct.ty === ty;
    if (mine) pl = natSquad(W, ty, ct.pl);
    else {
      const pool = natPool(W, ty).filter(p => !p.inj).sort((a, b) => ovr(b) - ovr(a));
      // 23 convocati con almeno 3 portieri
      const gks = pool.filter(p => natRole(p) === 'POR').slice(0, 3);
      pl = [...gks, ...pool.filter(p => !gks.includes(p)).slice(0, 23 - gks.length)];
    }
    const t = { id: 1000 + i, n: 'Nazionale ' + ty, sh: ty.slice(0, 3).toUpperCase(), ty, nat: true, c1: TYPE_COLORS[ty], c2: '#ffffff', crest: 6, rep: 60, pl: pl.map(p => p.id), tac: { f: '4-4-2', style: 'equilibrato', tempo: 1, line: 1, press: 1 }, xi: [], bench: [] };
    if (mine && ct.f && FORMATIONS[ct.f]) { t.tac.f = ct.f; if (ct.style) t.tac.style = ct.style; autoPick(W, t, true); t.rep = teamOvr(W, t); }
    else {
      let best = null, bo = -1;
      for (const f of Object.keys(FORMATIONS)) { t.tac.f = f; autoPick(W, t); const o = teamOvr(W, t); if (o > bo) { bo = o; best = f; } }
      t.tac.f = best; autoPick(W, t); t.rep = bo;
    }
    if (mine) {
      t.mgr = { n: W.user.name, user: true };
      const miss = (ct.pl || []).filter(id => !t.pl.includes(id)), add = t.pl.filter(id => !(ct.pl || []).includes(id));
      ct.miss = miss; ct.add = add;
    }
    return t;
  });
  const ids = W.nat.map(t => t.id).sort((a, b) => team(W, b).rep - team(W, a).rep);
  const groups = Array.from({ length: 6 }, () => []);
  for (let pot = 0; pot < 3; pot++) shuffle(ids.slice(pot * 6, pot * 6 + 6)).forEach((id, i) => groups[i].push(id));
  W.comps[TC] = { id: TC, t: 'G', n: COMP_NAME[TC], nat: true, teams: ids, groups: groups.map(g => ({ teams: g, rounds: [[[g[0], g[1]]], [[g[1], g[2]]], [[g[2], g[0]]]], res: [], tab: Object.fromEntries(g.map(i => [i, emptyRow()])) })), ko: [], names: ['Quarti', 'Semifinali', 'Finale'] };
}
import { TYPE_COL as TYPE_COLORS } from './data.js';

// ---------- partite di uno slot ----------
export function fixturesFor(W, slot) {
  const k = slot[0], n = +slot.slice(1), out = [];
  if (k === 'P') {
    // amichevoli di precampionato organizzate dall'allenatore
    for (const f of W.fr || []) if (f.slot === slot) out.push({ c: 'F', h: f.h, a: f.a });
  } else if (k === 'L') {
    for (const c of Object.values(W.comps)) if (c && c.t === 'L') for (const [h, a] of c.rounds[n - 1] || []) out.push({ c: c.id, h, a, r: n - 1 });
  } else if (k === 'C') {
    for (const c of Object.values(W.comps)) if (c && c.t === 'K') { const R = c.rounds[n - 1]; if (R) R.ties.forEach((t, i) => out.push({ c: c.id, h: t.a, a: t.b, ko: 1, ri: n - 1, ti: i, neutral: n === CUP_ROUNDS.length })); }
  } else if (k === 'S') {
    for (const c of Object.values(W.comps)) if (c && c.t === 'S') {
      const leg = n - 1;
      c.ko[0].ties.forEach((t, i) => out.push({ c: c.id, h: leg ? t.b : t.a, a: leg ? t.a : t.b, ko: 1, ri: 0, ti: i, leg, legs: 2 }));
    }
  } else if (k === 'E' || k === 'T') {
    const ids = k === 'E' ? [CL, EL] : [TC];
    const groupRounds = k === 'E' ? 6 : 3;
    for (const id of ids) {
      const c = W.comps[id]; if (!c) continue;
      if (n <= groupRounds) c.groups.forEach((g, gi) => (g.rounds[n - 1] || []).forEach(([h, a]) => out.push({ c: id, h, a, g: gi, r: n - 1, neutral: k === 'T' })));
      else {
        // fase a eliminazione: E7..E10 andata/ritorno (quarti, semifinali), E11 finale; T4..T6 gara secca
        const step = n - groupRounds - 1;
        const ri = k === 'E' ? Math.floor(step / 2) : step;
        const leg = k === 'E' && ri < 2 ? step % 2 : 0;
        const R = c.ko[ri]; if (!R) continue;
        R.ties.forEach((t, i) => out.push({ c: id, h: leg ? t.b : t.a, a: leg ? t.a : t.b, ko: 1, ri, ti: i, leg, legs: R.legs, neutral: k === 'T' || R.legs === 1 }));
      }
    }
  }
  return out;
}

// registra il risultato nella competizione; `pen` = [rigori casa, trasferta] se serviti
export function record(W, fx, r, pen) {
  const c = W.comps[fx.c]; if (!c || c.t === 'F') return;
  if (c.t === 'L') { (c.res[fx.r] ||= []).push({ h: fx.h, a: fx.a, hg: r.hg, ag: r.ag }); addResult(c.tab, fx.h, fx.a, r.hg, r.ag); return; }
  if (fx.g != null) { const g = c.groups[fx.g]; (g.res[fx.r] ||= []).push({ h: fx.h, a: fx.a, hg: r.hg, ag: r.ag }); addResult(g.tab, fx.h, fx.a, r.hg, r.ag); return; }
  const R = fx.c.startsWith('C:') ? c.rounds[fx.ri] : c.ko[fx.ri];
  const t = R.ties[fx.ti];
  if (!fx.legs || fx.legs === 1) {
    t.hg = r.hg; t.ag = r.ag; if (pen) { t.pa = pen[0]; t.pb = pen[1]; }
    t.w = r.hg > r.ag ? fx.h : r.hg < r.ag ? fx.a : (pen[0] > pen[1] ? fx.h : fx.a);
  } else if (fx.leg === 0) t.l1 = [r.hg, r.ag];
  else {
    t.l2 = [r.ag, r.hg]; // dal punto di vista di t.a
    const ga = t.l1[0] + t.l2[0], gb = t.l1[1] + t.l2[1];
    if (pen) { t.pa = pen[1]; t.pb = pen[0]; }
    t.w = ga > gb ? t.a : gb > ga ? t.b : (t.pa > t.pb ? t.a : t.b);
  }
}
// serve la lotteria dei rigori? (gara secca pari, o ritorno con aggregato pari)
export function needsShootout(W, fx, r) {
  if (!fx.ko) return false;
  if (!fx.legs || fx.legs === 1) return r.hg === r.ag;
  if (fx.leg === 0) return false;
  const t = (W.comps[fx.c].ko[fx.ri]).ties[fx.ti];
  return t.l1[0] + r.ag === t.l1[1] + r.hg;
}

// i sorteggi che coinvolgono la squadra dell'utente si mostrano uno alla volta (js/draw.js)
export function noteDraw(W, c, round, groups) {
  const me = W.user && W.user.team; if (me == null) return;
  const ids = groups ? groups.flat() : round.ties.flatMap(t => [t.a, t.b]);
  if (!ids.includes(me) && !(c.byes && c.byes.includes(me) && c.rounds.length === 1)) return;
  (W.drawQ ||= []).push(groups ? { c: c.id, n: 'Fase a gironi', groups: groups.map(g => g.slice()) } : { c: c.id, n: round.n, ties: round.ties.map(t => [t.a, t.b]) });
}
// sorteggi dopo uno slot
export function afterSlot(W, slot) {
  const k = slot[0], n = +slot.slice(1);
  if (k === 'L' && n === LAST_ROUND) setupPlayoffs(W);
  if (k === 'C') {
    for (const c of Object.values(W.comps)) if (c && c.t === 'K') {
      const R = c.rounds[n - 1]; if (!R || n >= CUP_ROUNDS.length) continue;
      const win = R.ties.map(t => t.w).concat(n === 1 ? c.byes || [] : []);
      c.rounds.push({ n: c.names[n], ties: cupDraw(W, win) });
      noteDraw(W, c, c.rounds.at(-1));
    }
  }
  if (k === 'E') {
    for (const id of [CL, EL]) {
      const c = W.comps[id]; if (!c) continue;
      if (n === 6) {
        const first = [], second = [];
        c.groups.forEach((g, gi) => { const o = sortTable(g.tab, g.teams); first.push([o[0], gi]); second.push([o[1], gi]); });
        shuffle(second);
        const ties = first.map(([a, gi]) => {
          let j = second.findIndex(([, gj]) => gj !== gi); if (j < 0) j = 0;
          const [b] = second.splice(j, 1)[0];
          return { a: b, b: a }; // la prima del girone gioca il ritorno in casa
        });
        c.ko.push({ n: 'Quarti', legs: 2, ties });
        noteDraw(W, c, c.ko.at(-1));
      } else if (n === 8 || n === 10) {
        const ri = (n - 8) / 2, win = shuffle(c.ko[ri].ties.map(t => t.w));
        c.ko.push({ n: c.names[ri + 1], legs: n === 10 ? 1 : 2, ties: pairs(win) });
        noteDraw(W, c, c.ko.at(-1));
      }
    }
  }
  if (k === 'T') {
    const c = W.comps[TC]; if (!c) return;
    if (n === 3) {
      const firsts = [], seconds = [];
      c.groups.forEach(g => { const o = sortTable(g.tab, g.teams); firsts.push(o[0]); seconds.push([o[1], g.tab[o[1]]]); });
      seconds.sort((x, y) => (y[1].pts - x[1].pts) || ((y[1].gf - y[1].ga) - (x[1].gf - x[1].ga)));
      const q = shuffle([...firsts, seconds[0][0], seconds[1][0]]);
      c.ko.push({ n: 'Quarti', legs: 1, ties: pairs(q) });
    } else if (n === 4 || n === 5) {
      const ri = n - 4, win = c.ko[ri].ties.map(t => t.w);
      c.ko.push({ n: c.names[ri + 1], legs: 1, ties: pairs(win) });
    }
  }
}
export function compWinner(c) {
  if (!c || c.t === 'F' || c.t === 'S') return null;
  if (c.t === 'L') return sortTable(c.tab, c.teams)[0];
  const R = c.t === 'K' ? c.rounds[c.rounds.length - 1] : c.ko[c.ko.length - 1];
  return R && R.ties.length === 1 && R.ties[0].w != null ? R.ties[0].w : null;
}
export function compRunnerUp(c) {
  if (!c || c.t === 'F' || c.t === 'S') return null;
  if (c.t === 'L') return sortTable(c.tab, c.teams)[1];
  const R = c.t === 'K' ? c.rounds[c.rounds.length - 1] : c.ko[c.ko.length - 1];
  if (!R || R.ties.length !== 1 || R.ties[0].w == null) return null;
  const t = R.ties[0]; return t.w === t.a ? t.b : t.a;
}
export { DIVS };
export const _r = rnd;
