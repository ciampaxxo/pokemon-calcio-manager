// Creazione del mondo: regioni, divisioni, club, giocatori. Più le funzioni sui giocatori.
import { REGIONS, HOME, homeOf, ROLES, ATTR, FORMATIONS, SPECIES, roleFit, roleOvr, TYPES } from './data.js';
import { rnd, ri, pick, chance, clamp, shuffle, gauss, wpick } from './rng.js';
import { ensureFac } from './facilities.js';

export let DIVS = +(globalThis.PCM_DIVS || 4);
export const TEAMS_PER_DIV = 10;
export const DIV_NAME = ['Prima Divisione', 'Seconda Divisione', 'Terza Divisione', 'Quarta Divisione', 'Quinta Divisione', 'Sesta Divisione'];
// OVR medio dei titolari per divisione
export const DIV_Q = [66, 60, 54, 48, 43, 39];
export const DIV_REP = [78, 58, 42, 30, 20, 12];

// città e luoghi delle regioni, con i nomi dei giochi in italiano (Galar, Alola e Paldea li tengono originali)
export const CITIES = {
  Kanto: ['Biancavilla', 'Smeraldopoli', 'Plumbeopoli', 'Celestopoli', 'Aranciopoli', 'Lavandonia', 'Azzurropoli', 'Zafferanopoli', 'Fucsiapoli', 'Isola Cannella', 'Altopiano Blu', 'Monte Luna', 'Bosco Smeraldo', 'Isole Spumarine'],
  Johto: ['Borgo Foglianova', 'Fiorpescopoli', 'Violapoli', 'Azalina', 'Fiordoropoli', 'Amarantopoli', 'Olivinopoli', 'Fiorlisopoli', 'Mogania', 'Ebanopoli', 'Monte Argento', "Lago d'Ira", "Rovine d'Alfa", 'Bosco di Lecci'],
  Hoenn: ['Albanova', 'Solarosa', 'Petalipoli', 'Ferrugipoli', 'Bluruvia', 'Porto Selcepoli', 'Ciclamipoli', 'Brunifoglia', 'Mentania', 'Cuordilava', 'Forestopoli', 'Porto Alghepoli', 'Verdeazzupoli', 'Ceneride', 'Orocea', 'Iridopoli', 'Monte Camino', 'Monte Pira'],
  Sinnoh: ['Duefoglie', 'Sabbiafine', 'Giubilopoli', 'Mineropoli', 'Giardinfiorito', 'Evopoli', 'Cuoripoli', 'Rupepoli', 'Pratopoli', 'Memoride', 'Canalipoli', 'Nevepoli', 'Arenipoli', 'Monte Corona', 'Lago Verità', 'Lago Valore'],
  Unima: ['Soffiolieve', 'Quattroventi', 'Levantopoli', 'Zefiropoli', 'Austropoli', 'Sciroccopoli', 'Libecciopoli', 'Ponentopoli', 'Mistralopoli', 'Boreduopoli', 'Spiraria', 'Ondoso', 'Alisopoli'],
  Kalos: ['Borgo Bozzetto', 'Borgo Acquarello', 'Novartopoli', 'Luminopoli', 'Castel Vanità', 'Petroglifari', 'Cromleburgo', 'Yantaropoli', 'Fluxopoli', 'Romantopoli', 'Frescovilla', 'Altoripoli', 'Batikopoli', 'Fractalopoli'],
  Alola: ['Iki', "Hau'oli", 'Heahea', 'Paniola', 'Konikoni', 'Malie', 'Po', 'Hano', 'Poni', 'Melemele', 'Akala', "Ula'ula"],
  Galar: ['Postwick', 'Wedgehurst', 'Motostoke', 'Turffield', 'Hulbury', 'Hammerlocke', 'Stow-on-Side', 'Ballonlea', 'Circhester', 'Spikemuth', 'Wyndon', 'Freezington'],
  Paldea: ['Mesagoza', 'Cabo Poco', 'Los Platos', 'Cortondo', 'Artazon', 'Levincia', 'Cascarrafa', 'Porto Marinada', 'Medali', 'Montenevera', 'Alfornada', 'Zapapico', 'Glaseado'],
  Insubria: ['Belgiro', 'Vergate', 'Nebbiate', 'Valforno', 'Borgo Gran cima', 'ValSonda', 'Borgo Olona', 'Cerchia', 'Verde Pista', 'Borgo Mosto', 'Mediolanum']
};
export const PATTERNS = ['AC {c}', 'Atletico {c}', 'Real {c}', 'Sporting {c}', 'Dinamo {c}', 'US {c}', 'Olimpica {c}', 'Pro {c}', 'Polisportiva {c}', 'Inter {c}', 'Unione {c}', '{c} FC', 'Calcio {c}', 'Vis {c}', 'Virtus {c}', 'Audace {c}'];
export const COLORS = ['#c8102e', '#0b3d91', '#1d7a3e', '#111111', '#6c2a8c', '#e86f1c', '#f2c230', '#5b9bd5', '#7a1f2b', '#0e7c7b', '#ffffff', '#8a8d91', '#d6336c', '#2f4f4f'];
const FIRST = ['Ash', 'Brock', 'Misty', 'Gary', 'Erika', 'Koga', 'Blaine', 'Sabrina', 'Bruno', 'Lance', 'Karen', 'Will', 'Clair', 'Jasmine', 'Pryce', 'Morty', 'Chuck', 'Norman', 'Flannery', 'Wallace', 'Winona', 'Roxanne', 'Wattson', 'Sidney', 'Phoebe', 'Drake', 'Glacia', 'Cynthia', 'Roark', 'Gardenia', 'Maylene', 'Fantina', 'Byron', 'Candice', 'Volkner', 'Aaron', 'Bertha', 'Flint', 'Lucian', 'Cheren', 'Roxie', 'Burgh', 'Elesa', 'Clay', 'Skyla', 'Drayden', 'Marlon', 'Viola', 'Grant', 'Korrina', 'Ramos', 'Clemont', 'Valerie', 'Olympia', 'Wulfric', 'Hala', 'Olivia', 'Nanu', 'Hapu', 'Kukui', 'Milo', 'Nessa', 'Kabu', 'Bea', 'Allister', 'Opal', 'Gordie', 'Melony', 'Piers', 'Raihan', 'Leon', 'Katy', 'Brassius', 'Iono', 'Kofu', 'Larry', 'Ryme', 'Tulip', 'Grusha', 'Geeta', 'Rika', 'Poppy', 'Hassel'];
const LAST = ['Oak', 'Elm', 'Birch', 'Rowan', 'Juniper', 'Sycamore', 'Magnolia', 'Sada', 'Turo', 'Kukui', 'Ivy', 'Willow', 'Cedar', 'Hawthorn', 'Bellis', 'Redwood', 'Holloway', 'Marsh', 'Stone', 'Brook', 'Field', 'Ridge', 'Vale', 'Crest', 'Harbor', 'Glen', 'Moor', 'Ash'];

// sigla di tre lettere: nei nomi composti si salta la parola generica (Borgo Olona → OLO, Isola Cannella → CAN)
const GENERIC = /^(borgo|porto|lago|monte|isola|isole|bosco|rovine|altopiano|castel|cabo|los|di|d'|verde|val)$/i;
export function shortOf(city) {
  const w = city.split(/[\s']+/).filter(Boolean), main = w.find(x => !GENERIC.test(x) && x.length > 2) || w[0];
  return main.normalize('NFD').replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase();
}
export function personName() { return pick(FIRST) + ' ' + pick(LAST); }

// ---------- giocatori ----------
export function ageMult(age) {
  if (age < 23) return .92 + .012 * (age - 16);
  if (age <= 29) return 1;
  return Math.max(.75, 1 - .02 * (age - 29));
}
// cache delle caratteristiche e delle valutazioni: si ricalcola solo se cambia qualcosa che le determina
// (specie, età, talento, valori innati o allenati). Non finisce nei salvataggi.
const CACHE = new WeakMap();
function sig(p) {
  let h = (p.sp * 131 + p.age * 7919 + Math.round(p.tal * 1e4) * 3) | 0;
  for (let i = 0; i < p.tr.length; i++) h = (Math.imul(h, 31) + p.tr[i] * 97 + p.iv[i]) | 0;
  return h;
}
function cached(p) {
  const s = sig(p); let e = CACHE.get(p);
  if (!e || e.s !== s || e.sp !== p.sp) { e = { s, sp: p.sp, a: null, o: {} }; CACHE.set(p, e); }
  return e;
}
export function attrs(p) { const e = cached(p); return e.a || (e.a = Object.freeze(calcAttrs(p))); }
function calcAttrs(p) {
  const s = SPECIES[p.sp].a, m = ageMult(p.age) * p.tal, o = {};
  for (let i = 0; i < ATTR.length; i++) {
    const k = ATTR[i];
    let v = s[k] * m + p.iv[i] + p.tr[i];
    if (k === 'VEL' && p.age > 30) v -= (p.age - 30) * 1.5;
    o[k] = Math.round(clamp(v, 5, 99));
  }
  return o;
}
// scala con gli estremi compressi: sopra 80 e sotto 30 ogni punto vale la metà,
// così i fuoriclasse restano rari (90 e oltre) e i più deboli non scendono a una cifra
const soft = x => x > 80 ? 80 + (x - 80) * .5 : x < 30 ? 30 - (30 - x) * .5 : x;
export function ovrAt(p, role) {
  const e = cached(p), c = e.o[role];
  if (c !== undefined) return c;
  const sp = SPECIES[p.sp];
  return e.o[role] = Math.round(clamp(soft(roleOvr(attrs(p), role) * roleFit(sp.role, sp.role2, role)), 1, 99));
}
export const natRole = p => SPECIES[p.sp].role;
export const ovr = p => ovrAt(p, natRole(p));
export function value(p) {
  const o = ovr(p);
  const af = p.age <= 20 ? 1.6 : p.age <= 23 ? 1.35 : p.age <= 27 ? 1.1 : p.age <= 30 ? .85 : p.age <= 32 ? .55 : .3;
  const pf = 1 + Math.max(0, p.pot * 3 - trSum(p)) / 60 + (isUnique(p.sp) ? .15 : isLimited(p.sp) ? .07 : 0) + (SPECIES[p.sp].shy ? .1 : 0);
  return Math.max(.05, Math.round(Math.pow(Math.max(o - 38, 1) / 10, 2.7) * af * pf * 10) / 10);
}
export function askWage(p, rep = 50) {
  return Math.max(.02, Math.round((value(p) * .09 + .03) * (0.8 + rep / 250) * 100) / 100);
}

export function makePlayer(W, sp, age, opts = {}) {
  const p = {
    id: W.nextId++, sp, age, tal: Math.round(clamp(1 + gauss() * .035, .9, 1.1) * 1000) / 1000,
    iv: ATTR.map(() => ri(-3, 3)), tr: ATTR.map(() => 0), pot: Math.round(clamp(3 + gauss() * 3 + (age < 21 ? 2 : 0), 0, 12)),
    fit: 100, mor: 65, inj: 0, ban: 0, ycAcc: 0, team: -1, yt: 0, sh: 0,
    con: { w: 0, y: ri(1, 4) },
    st: newStats(), car: { ap: 0, g: 0, a: 0, s: 0 }, xp: 0, from: opts.reg || SPECIES[sp].reg
  };
  if (opts.pr) for (let i = 0; i < opts.pr; i++) p.tr[ri(0, ATTR.length - 1)]++;
  W.players[p.id] = p;
  p.con.w = askWage(p, opts.rep || 40);
  return p;
}
export const trSum = p => p.tr.reduce((a, b) => a + Math.max(0, b), 0);
export const newStats = () => ({ ap: 0, g: 0, a: 0, yc: 0, rc: 0, rt: 0, mvp: 0, cs: 0 });

// indice: specie per regione e ruolo naturale
let IDX = null;
function index() {
  if (IDX) return IDX;
  IDX = { reg: {}, role: {}, all: [], copies: {} };
  for (const s of SPECIES) {
    if (s.leg) continue;
    IDX.all.push(s.id);
    (IDX.reg[homeOf(s.reg) + '|' + s.role] ||= []).push(s.id);
    (IDX.role[s.role] ||= []).push(s.id);
    if (!isLimited(s.id)) (IDX.copies[s.role] ||= []).push(s.id);
  }
  return IDX;
}

// ---------- esemplari per forma ----------
// Ogni forma è un Pokémon a sé. Leggendari, ultra creature, forme paradosso e versioni shiny esistono in un
// solo esemplare al mondo; le forme con BST (Pokémon Essentials) da 500 in su in 2, quelle da 400 a 499 in 3.
// Le forme più deboli hanno più copie, quante ne servono a riempire le rose, e popolano le divisioni basse.
export const UNIQUE_BST = 400, TWO_BST = 500;
export const COPY_CAP = 6;
const fixedCap = s => s.leg || s.px || s.shy ? 1 : (s.bst || 0) >= TWO_BST ? 2 : (s.bst || 0) >= UNIQUE_BST ? 3 : 0;
// le forme con un numero fisso di esemplari (unici, 2 o 3)
export const isLimited = sp => fixedCap(SPECIES[sp]) > 0;
export const isUnique = sp => fixedCap(SPECIES[sp]) === 1;
// il tetto di copie delle forme deboli si ricava dai posti da riempire (rose, giovanili, svincolati),
// ruolo per ruolo, tolti gli esemplari delle forme limitate
let CAPS = null;
function copyCaps() {
  if (CAPS) return CAPS;
  const I = index(), teams = REGIONS.length * DIVS * TEAMS_PER_DIV;
  CAPS = {};
  for (const r of ROLES) {
    const u = I.role[r].reduce((n, id) => n + fixedCap(SPECIES[id]), 0), c = (I.copies[r] || []).length || 1;
    CAPS[r] = Math.max(COPY_CAP, Math.ceil((teams * SQUAD[r] * 2.2 - u) / c));
  }
  return CAPS;
}
export const capOf = sp => fixedCap(SPECIES[sp]) || copyCaps()[SPECIES[sp].role];
// rosa: al massimo 15 giocatori, al massimo 2 leggendari per club
export const SQUAD_MAX = 24, SQUAD_MIN = 13, LEG_MAX = 2;
export const legCount = (W, t) => t.pl.concat(t.yth || []).filter(id => W.players[id] && SPECIES[W.players[id].sp].leg).length;
// può il club `t` prendere `p` in prima squadra? null se sì, altrimenti il motivo
export function joinBlock(W, t, p) {
  if (t.pl.length >= SQUAD_MAX) return `La rosa di ${t.n} è al completo (${SQUAD_MAX} giocatori).`;
  if (SPECIES[p.sp].leg && !t.pl.concat(t.yth || []).includes(p.id) && legCount(W, t) >= LEG_MAX) return `${t.n} ha già ${LEG_MAX} leggendari.`;
  return null;
}
// quanti esemplari di ogni forma esistono adesso (giocatori in attività)
export function recount(W) {
  const c = {};
  for (const p of Object.values(W.players)) if (!p.retired) c['s' + p.sp] = (c['s' + p.sp] || 0) + 1;
  W.spc = c;
  return c;
}
export function legendaries(reg) { return SPECIES.filter(s => s.leg && (!reg || s.reg === reg)).map(s => s.id); }

// sceglie una specie con ruolo naturale `role` che a quell'età renda vicino a `target`;
// con `C` (esemplari per forma) rispetta l'unicità e distribuisce le copie
export function pickSpecies(role, target, age, reg, C) {
  const I = index();
  const pool = (reg && chance(.75) && I.reg[reg + '|' + role]) || I.role[role];
  const m = ageMult(age);
  const free = id => !C || (C['s' + id] || 0) < capOf(id);
  let best = null, bs = 1e9;
  for (let k = 0; k < 40; k++) {
    const id = pick(pool);
    if (!free(id)) continue;
    const n = C ? C['s' + id] || 0 : 0;
    // le forme uniche ancora libere hanno la precedenza; le copie si spargono
    const crowd = C ? (isLimited(id) ? n * 1.5 - 3 : n * .9) : 0;
    const d = Math.abs(roleOvr(SPECIES[id].a, role) * m - target) + crowd + rnd() * 3;
    if (d < bs) { bs = d; best = id; }
  }
  if (best == null) {
    const all = I.role[role].filter(free);
    best = all.length ? all.reduce((a, b) => Math.abs(roleOvr(SPECIES[a].a, role) * m - target) <= Math.abs(roleOvr(SPECIES[b].a, role) * m - target) ? a : b) : pick(I.copies[role]);
  }
  if (C) C['s' + best] = (C['s' + best] || 0) + 1;
  return best;
}

export function makeLegend(W, sp, age) {
  const p = makePlayer(W, sp, age, { reg: SPECIES[sp].reg, rep: 90 });
  p.leg = 1; p.pot = Math.max(p.pot, 6);
  return p;
}
// un club della regione di casa della specie che può accogliere un giovane (e un leggendario, se lo è)
export function youthHome(W, sp) {
  const reg = homeOf(SPECIES[sp].reg);
  let ts = W.teams.filter(t => t.reg === reg && (!SPECIES[sp].leg || legCount(W, t) < LEG_MAX));
  if (!ts.length) ts = W.teams.filter(t => !SPECIES[sp].leg || legCount(W, t) < LEG_MAX);
  // i vivai migliori e i club più prestigiosi attirano i talenti
  return ts.length ? W.teams[wpick(ts.map(t => t.id), ts.map(t => (t.fac.yo + 1) ** 2 * (1 + t.rep / 40)))] : null;
}
// un Pokémon unico che si ritira torna, giovanissimo, nelle giovanili di un club
export function rebornAsYouth(W, sp) {
  const t = youthHome(W, sp); if (!t) return null;
  const p = SPECIES[sp].leg ? makeLegend(W, sp, ri(15, 17)) : makePlayer(W, sp, ri(15, 17), { reg: t.reg, rep: 10 });
  p.pot = Math.round(clamp(Math.max(p.pot, 5 + gauss() * 3 + t.fac.yo), 1, 14));
  p.team = t.id; p.yt = 1; p.con = { w: SPECIES[sp].leg ? .05 : .02, y: 3 };
  t.yth = (t.yth || []).concat(p.id);
  return { p, t };
}

export const SQUAD = { POR: 2, DC: 3, TER: 2, MED: 1, CC: 2, TRQ: 1, ALA: 2, ATT: 2 };

export function makeYouth(W, team, n, qual = 0) {
  const ids = [], C = W.spc || recount(W);
  for (let i = 0; i < n; i++) {
    const role = pick(['POR', 'DC', 'DC', 'TER', 'MED', 'CC', 'CC', 'TRQ', 'ALA', 'ATT', 'ATT']);
    const age = ri(15, 17);
    // la qualità dei giovani segue il livello della divisione, più la Pensione e il responsabile delle giovanili
    const sp = pickSpecies(role, DIV_Q[Math.min(team.div ?? DIVS - 1, DIV_Q.length - 1)] - 26 + team.fac.yo * 2 + qual * 2 + gauss() * 5, age, team.reg, C);
    const p = makePlayer(W, sp, age, { reg: team.reg, rep: 10 });
    p.pot = Math.round(clamp(5 + gauss() * 3 + team.fac.yo + qual, 1, 14));
    p.team = team.id; p.yt = 1; p.con = { w: .02, y: 3 };
    ids.push(p.id);
  }
  return ids;
}

// all'inizio esiste circa un leggendario ogni quattro club, in un club della sua regione (più spesso
// in prima divisione); gli altri compariranno negli anni nelle giovanili
function placeLegends(W) {
  for (const sp of shuffle(legendaries()).filter(sp => !W.spc['s' + sp]).slice(0, Math.round(W.teams.length / 4))) {
    const reg = homeOf(SPECIES[sp].reg);
    const ids = W.regions[reg].divs.flatMap((ids, d) => ids.map(id => [id, [6, 3, .5, .2, .1, .1][d]])).filter(([id]) => legCount(W, W.teams[id]) === 0);
    const p = makeLegend(W, sp, ri(22, 29));
    W.spc['s' + sp] = 1;
    if (!ids.length || rnd() < .12) { W.fa.push(p.id); continue; }
    const t = W.teams[wpick(ids.map(x => x[0]), ids.map(x => x[1] * (W.teams[x[0]].rep / 50)))];
    // il leggendario prende il posto del giocatore più debole del suo ruolo
    const out = t.pl.map(id => W.players[id]).filter(x => natRole(x) === SPECIES[sp].role).sort((a, b) => ovr(a) - ovr(b))[0];
    if (out) { t.pl = t.pl.filter(id => id !== out.id); out.team = -1; W.fa.push(out.id); }
    p.team = t.id; p.con.y = ri(2, 4); t.pl.push(p.id);
  }
}
// Le rose iniziali: per ogni ruolo si ordinano i posti (dalla prima divisione in giù, titolari prima delle
// riserve) e gli esemplari disponibili (ogni forma unica una volta, le forme deboli in più copie) dal più
// forte al più debole, con un po' di rumore; poi si abbinano, preferendo Pokémon della regione del club.
function fillSquads(W) {
  const C = W.spc;
  const I = index();
  for (const role of ROLES) {
    const n = SQUAD[role];
    const slots = [];
    for (const t of W.teams) for (let i = 0; i < n; i++) slots.push({ t, i, k: t._q + (i < Math.ceil(n / 2) ? 2 : -2) + gauss() * 3 });
    slots.sort((a, b) => b.k - a.k);
    const uniq = shuffle(I.role[role].filter(isLimited).flatMap(id => Array(fixedCap(SPECIES[id])).fill(id)));
    // una piccola parte delle forme uniche parte dalle giovanili o dagli svincolati
    const spare = uniq.splice(0, Math.round(uniq.length * .1));
    const copies = I.copies[role] || [];
    const need = Math.max(0, slots.length - uniq.length);
    const byStr = copies.slice().sort((a, b) => roleOvr(SPECIES[b].a, role) - roleOvr(SPECIES[a].a, role));
    const inst = uniq.slice();
    for (let j = 0; j < need; j++) inst.push(byStr[j % byStr.length]);
    const ranked = inst.map(id => [id, roleOvr(SPECIES[id].a, role) + gauss() * 4]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
    for (const sl of slots) {
      const w = ranked.slice(0, 6);
      let j = w.findIndex(id => homeOf(SPECIES[id].reg) === sl.t.reg);
      if (j < 0) j = 0;
      const sp = ranked.splice(j, 1)[0];
      const age = sl.i === 0 ? ri(23, 31) : ri(18, 33);
      const p = makePlayer(W, sp, age, { reg: sl.t.reg, rep: sl.t.rep, pr: ri(0, 3) });
      p.team = sl.t.id; sl.t.pl.push(p.id);
      C['s' + sp] = (C['s' + sp] || 0) + 1;
    }
    spare.forEach((sp, j) => {
      if (j % 3 === 0) { const p = makePlayer(W, sp, ri(20, 31), { rep: 20 }); W.fa.push(p.id); C['s' + sp] = (C['s' + sp] || 0) + 1; }
      else { const r = rebornAsYouth(W, sp); if (r) C['s' + sp] = (C['s' + sp] || 0) + 1; }
    });
  }
}
function teamColors() { const c = shuffle(COLORS.slice()); return [c[0], c[1] === c[0] ? c[2] : c[1]]; }

export function makeWorld(seedVal) {
  const W = { v: 6, spc: {}, seed: seedVal, nextId: 1, season: 1, week: 0, phase: 'pre', players: {}, teams: [], regions: {}, comps: {}, news: [], hist: { champions: [], cups: [], euro: [], types: [], awards: [] }, fa: [], user: null, nat: {}, calendar: [] };
  let tid = 0;
  for (const reg of REGIONS) {
    const cities = Object.keys(HOME).filter(r => HOME[r] === reg).flatMap(r => CITIES[r]);
    const names = [];
    const usedPat = new Set();
    for (let c = 0; names.length < DIVS * TEAMS_PER_DIV; c++) {
      const j = c % cities.length, k = Math.floor(c / cities.length);
      const n = PATTERNS[(j * 7 + k * 5) % PATTERNS.length].replace('{c}', cities[j]);
      if (!usedPat.has(n)) { usedPat.add(n); names.push([n, cities[j]]); }
    }
    shuffle(names);
    W.regions[reg] = { divs: [] };
    for (let d = 0; d < DIVS; d++) {
      const ids = [];
      for (let i = 0; i < TEAMS_PER_DIV; i++) {
        const [n, city] = names[d * TEAMS_PER_DIV + i];
        const [c1, c2] = teamColors();
        const rep = Math.round(clamp(DIV_REP[d] + gauss() * 6, 5, 98));
        const t = {
          id: tid++, n, city, sh: shortOf(city), reg, div: d, c1, c2,
          crest: ri(0, 5), rep, bal: Math.round([140, 45, 16, 7, 4, 3][d] * (0.6 + rnd() * .8) * 10) / 10,
          stad: Math.round((DIV_REP[d] * 600 + ri(-3000, 3000)) / 500) * 500,
          fac: { st: clamp(5 - d + ri(-1, 0), 1, 5), tr: clamp(5 - d + ri(-1, 0), 1, 5), yo: clamp(ri(1, 5) - (d > 2 ? 1 : 0), 1, 5) },
          tac: { f: pick(Object.keys(FORMATIONS)), style: pick(['equilibrato', 'equilibrato', 'offensivo', 'difensivo', 'possesso', 'contropiede', 'pressing']), tempo: 1, line: 1, press: 1, pen: null, fk: null, cap: null },
          mgr: { n: personName(), rep: Math.round(clamp(DIV_REP[d] + gauss() * 8, 5, 95)) },
          pl: [], yth: [], xi: [], bench: []
        };
        t.stad = Math.max(1500, t.stad);
        t._q = DIV_Q[d] + gauss() * 2 + (i < 2 ? 2 : 0);
        W.teams.push(t);
        ids.push(t.id);
      }
      W.regions[reg].divs.push(ids);
    }
  }
  fillSquads(W);
  for (const t of W.teams) { delete t._q; t.yth = (t.yth || []).concat(makeYouth(W, t, Math.max(0, ri(2, 4) - (t.yth || []).length))); }
  placeLegends(W);
  // svincolati
  for (let i = 0; i < REGIONS.length * DIVS * TEAMS_PER_DIV * 3; i++) {
    const role = pick(ROLES), age = ri(18, 34);
    const p = makePlayer(W, pickSpecies(role, 40 + rnd() * 25, age, pick(REGIONS), W.spc), age, { rep: 20 });
    W.fa.push(p.id);
  }
  ensureFac(W);
  for (const t of W.teams) bestFormation(W, t);
  return W;
}

// ---------- formazioni ----------
export function available(W, id) { const p = W.players[id]; return p && !p.inj && !p.ban; }
export function slotsOf(f) { return FORMATIONS[f] || FORMATIONS['4-4-2']; }
export function autoPick(W, t, keepUser) {
  const slots = slotsOf(t.tac.f);
  const avail = t.pl.filter(id => available(W, id)).map(id => W.players[id]);
  const used = new Set();
  const xi = slots.map(() => null);
  // prima chi è nel suo ruolo, poi chi rende meglio, ordinando gli slot per scarsità
  const order = slots.map((s, i) => i).sort((a, b) => (slots[a][0] === 'POR' ? -1 : 0) - (slots[b][0] === 'POR' ? -1 : 0));
  for (const pass of [0, 1]) {
    for (const i of order) {
      if (xi[i] != null) continue;
      const role = slots[i][0];
      let best = null, bs = -1;
      for (const p of avail) {
        if (used.has(p.id)) continue;
        if (pass === 0 && natRole(p) !== role && SPECIES[p.sp].role2 !== role) continue;
        const s = ovrAt(p, role) * (.75 + .25 * p.fit / 100);
        if (s > bs) { bs = s; best = p; }
      }
      if (best) { xi[i] = best.id; used.add(best.id); }
    }
  }
  t.xi = xi;
  t.bench = avail.filter(p => !used.has(p.id)).sort((a, b) => ovr(b) - ovr(a)).slice(0, 9).map(p => p.id);
  const pens = xi.filter(Boolean).map(id => W.players[id]).sort((a, b) => attrs(b).TIR - attrs(a).TIR);
  if (!keepUser || !t.tac.pen || !xi.includes(t.tac.pen)) t.tac.pen = pens[0] ? pens[0].id : null;
  if (!keepUser || !t.tac.fk || !xi.includes(t.tac.fk)) t.tac.fk = pens[1] ? pens[1].id : t.tac.pen;
  if (!keepUser || !t.tac.cap || !xi.includes(t.tac.cap)) {
    const c = xi.filter(Boolean).map(id => W.players[id]).sort((a, b) => b.age - a.age)[0];
    t.tac.cap = c ? c.id : null;
  }
}
// il modulo che rende di più con la rosa a disposizione (fra i tre migliori, uno a caso)
export function bestFormation(W, t) {
  const r = Object.keys(FORMATIONS).map(f => { t.tac.f = f; autoPick(W, t); return [f, teamOvr(W, t) + rnd() * 1.5]; }).sort((a, b) => b[1] - a[1]);
  t.tac.f = pick(r.slice(0, 2))[0]; autoPick(W, t);
}
export function teamOvr(W, t) {
  const slots = slotsOf(t.tac.f);
  const v = t.xi.map((id, i) => id == null ? 20 : ovrAt(W.players[id], slots[i][0]));
  return Math.round(v.reduce((a, b) => a + b, 0) / v.length);
}
export function primaryType(p) { return SPECIES[p.sp].ty[0]; }
export { TYPES };

// ---------- un club nuovo ----------
// il club più debole dell'ultima divisione della regione fallisce: i suoi giocatori si svincolano
// e il nuovo club ne prende il posto, con una rosa giovane da ultima divisione
export function weakestLast(W, reg) {
  return W.regions[reg].divs[DIVS - 1].map(id => W.teams[id]).sort((a, b) => teamOvr(W, a) - teamOvr(W, b))[0];
}
// scendere di livello costa: un giocatore molto più forte della formazione che lo vuole chiede uno stipendio
// più alto, tanto più alto quanto più è ampio il divario (a fine carriera è più disponibile).
// Con l'ingaggio giusto accetta anche una squadra più scarsa.
export const levelGap = p => 6 + Math.max(0, p.age - 29) * 3;
export function levelPremium(W, t, p, lvl = teamOvr(W, t)) {
  const gap = ovr(p) - lvl - levelGap(p);
  return gap > 0 ? Math.round((1 + gap * .08) * 100) / 100 : 1;
}
// i club del computer non pagano sovrapprezzi alti: oltre questo limite il giocatore resta fuori portata
export const AI_PREMIUM_MAX = 1.5;
export function foundClub(W, o) {
  const t = weakestLast(W, o.reg), old = t.n;
  for (const id of t.pl.concat(t.yth || [])) { const p = W.players[id]; if (!p) continue; p.team = -1; p.yt = 0; p.sh = 0; p.con = { w: askWage(p, 20), y: 1 }; W.fa.push(id); }
  Object.assign(t, {
    n: o.n, sh: o.sh, city: o.city, sn: o.sn, c1: o.c1, c2: o.c2, kit: o.kit || 0, crest: o.cr.p || 0, cr: { ...o.cr }, fy: o.fy,
    rep: 15, bal: 2.5, stad: CAP0, fnd: W.season,
    fac: { st: 1, tr: 1, md: 1, yo: 1, lab: 1, mkt: 1, _v: 1 }, proj: null,
    tac: { f: '4-4-2', style: 'equilibrato', tempo: 1, line: 1, press: 1, pen: null, fk: null, cap: null },
    pl: [], yth: [], xi: [], bench: []
  });
  const C = W.spc || recount(W), q = DIV_Q[DIVS - 1] - 14;
  for (const [role, n] of Object.entries(SQUAD)) for (let i = 0; i < n; i++) {
    const age = ri(18, 27);
    let sp = null;
    for (let k = 0; k < 6 && (sp == null || SPECIES[sp].leg); k++) sp = pickSpecies(role, q + gauss() * 3, age, t.reg, C);
    const p = makePlayer(W, sp, age, { reg: t.reg, rep: 20 });
    p.team = t.id; p.con.y = ri(1, 3); t.pl.push(p.id);
  }
  t.yth = makeYouth(W, t, 3);
  bestFormation(W, t);
  return { t, old };
}
const CAP0 = 3000;
