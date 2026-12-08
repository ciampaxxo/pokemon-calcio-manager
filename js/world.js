// Creazione del mondo: regioni, divisioni, club, giocatori. Più le funzioni sui giocatori.
import { REGIONS, HOME, homeOf, ROLES, ATTR, FORMATIONS, SPECIES, roleFit, roleOvr, TYPES } from './data.js';
import { rnd, ri, pick, chance, clamp, shuffle, gauss, wpick } from './rng.js';

export let DIVS = +(globalThis.PCM_DIVS || 3);
export const TEAMS_PER_DIV = 10;
export const DIV_NAME = ['Prima Divisione', 'Seconda Divisione', 'Terza Divisione', 'Quarta Divisione', 'Quinta Divisione', 'Sesta Divisione'];
// OVR medio dei titolari per divisione
export const DIV_Q = [75, 67, 60, 53, 47, 42];
const DIV_REP = [78, 58, 42, 30, 20, 12];

export const CITIES = {
  Kanto: ['Pallet', 'Viridian', 'Pewter', 'Cerulean', 'Vermilion', 'Lavender', 'Celadon', 'Saffron', 'Fuchsia', 'Cinnabar', 'Indigo'],
  Johto: ['New Bark', 'Cherrygrove', 'Violet', 'Azalea', 'Goldenrod', 'Ecruteak', 'Olivine', 'Cianwood', 'Mahogany', 'Blackthorn'],
  Hoenn: ['Littleroot', 'Oldale', 'Petalburg', 'Rustboro', 'Dewford', 'Slateport', 'Mauville', 'Verdanturf', 'Fallarbor', 'Lavaridge', 'Fortree', 'Lilycove', 'Mossdeep', 'Sootopolis', 'Pacifidlog', 'Ever Grande'],
  Sinnoh: ['Twinleaf', 'Sandgem', 'Jubilife', 'Oreburgh', 'Floaroma', 'Eterna', 'Hearthome', 'Solaceon', 'Veilstone', 'Pastoria', 'Celestic', 'Canalave', 'Snowpoint', 'Sunyshore'],
  Unima: ['Nuvema', 'Accumula', 'Striaton', 'Nacrene', 'Castelia', 'Nimbasa', 'Driftveil', 'Mistralton', 'Icirrus', 'Opelucid', 'Lacunosa', 'Undella', 'Aspertia', 'Virbank', 'Humilau'],
  Kalos: ['Vaniville', 'Aquacorde', 'Santalune', 'Lumiose', 'Camphrier', 'Ambrette', 'Cyllage', 'Geosenge', 'Shalour', 'Coumarine', 'Laverre', 'Dendemille', 'Anistar', 'Couriway', 'Snowbelle'],
  Alola: ['Iki', "Hau'oli", 'Heahea', 'Paniola', 'Konikoni', 'Malie', 'Po', 'Tapu', 'Seafolk', 'Hano', 'Aether', 'Poni'],
  Galar: ['Postwick', 'Wedgehurst', 'Motostoke', 'Turffield', 'Hulbury', 'Hammerlocke', 'Stow-on-Side', 'Ballonlea', 'Circhester', 'Spikemuth', 'Wyndon', 'Freezington'],
  Paldea: ['Mesagoza', 'Cabo Poco', 'Los Platos', 'Cortondo', 'Artazon', 'Levincia', 'Cascarrafa', 'Porto Marinada', 'Medali', 'Montenevera', 'Alfornada', 'Zapapico', 'Glaseado']
};
const PATTERNS = ['{c} FC', 'Atletico {c}', 'Real {c}', 'Sporting {c}', 'Dinamo {c}', '{c} United', 'Olimpica {c}', 'Racing {c}', '{c} Rovers', 'Inter {c}', 'Union {c}', '{c} City', 'Calcio {c}', 'Vis {c}', 'Virtus {c}', '{c} Wanderers'];
const COLORS = ['#c8102e', '#0b3d91', '#1d7a3e', '#111111', '#6c2a8c', '#e86f1c', '#f2c230', '#5b9bd5', '#7a1f2b', '#0e7c7b', '#ffffff', '#8a8d91', '#d6336c', '#2f4f4f'];
const FIRST = ['Ash', 'Brock', 'Misty', 'Gary', 'Erika', 'Koga', 'Blaine', 'Sabrina', 'Bruno', 'Lance', 'Karen', 'Will', 'Clair', 'Jasmine', 'Pryce', 'Morty', 'Chuck', 'Norman', 'Flannery', 'Wallace', 'Winona', 'Roxanne', 'Wattson', 'Sidney', 'Phoebe', 'Drake', 'Glacia', 'Cynthia', 'Roark', 'Gardenia', 'Maylene', 'Fantina', 'Byron', 'Candice', 'Volkner', 'Aaron', 'Bertha', 'Flint', 'Lucian', 'Cheren', 'Roxie', 'Burgh', 'Elesa', 'Clay', 'Skyla', 'Drayden', 'Marlon', 'Viola', 'Grant', 'Korrina', 'Ramos', 'Clemont', 'Valerie', 'Olympia', 'Wulfric', 'Hala', 'Olivia', 'Nanu', 'Hapu', 'Kukui', 'Milo', 'Nessa', 'Kabu', 'Bea', 'Allister', 'Opal', 'Gordie', 'Melony', 'Piers', 'Raihan', 'Leon', 'Katy', 'Brassius', 'Iono', 'Kofu', 'Larry', 'Ryme', 'Tulip', 'Grusha', 'Geeta', 'Rika', 'Poppy', 'Hassel'];
const LAST = ['Oak', 'Elm', 'Birch', 'Rowan', 'Juniper', 'Sycamore', 'Magnolia', 'Sada', 'Turo', 'Kukui', 'Ivy', 'Willow', 'Cedar', 'Hawthorn', 'Bellis', 'Redwood', 'Holloway', 'Marsh', 'Stone', 'Brook', 'Field', 'Ridge', 'Vale', 'Crest', 'Harbor', 'Glen', 'Moor', 'Ash'];

export function personName() { return pick(FIRST) + ' ' + pick(LAST); }

// ---------- giocatori ----------
export function ageMult(age) {
  if (age < 23) return .86 + .02 * (age - 16);
  if (age <= 29) return 1;
  return Math.max(.6, 1 - .03 * (age - 29));
}
export function attrs(p) {
  const s = SPECIES[p.sp].a, m = ageMult(p.age) * p.tal, o = {};
  for (const k of ATTR) {
    const i = ATTR.indexOf(k);
    let v = s[k] * m + p.iv[i] + p.tr[i];
    if (k === 'VEL' && p.age > 30) v -= (p.age - 30) * 1.5;
    o[k] = Math.round(clamp(v, 5, 99));
  }
  return o;
}
export function ovrAt(p, role) {
  const sp = SPECIES[p.sp];
  return Math.round(clamp(roleOvr(attrs(p), role) * roleFit(sp.role, sp.role2, role), 1, 99));
}
export const natRole = p => SPECIES[p.sp].role;
export const ovr = p => ovrAt(p, natRole(p));
export function value(p) {
  const o = ovr(p);
  const af = p.age <= 20 ? 1.6 : p.age <= 23 ? 1.35 : p.age <= 27 ? 1.1 : p.age <= 30 ? .85 : p.age <= 32 ? .55 : .3;
  const pf = 1 + Math.max(0, p.pot * 3 - trSum(p)) / 60 + (SPECIES[p.sp].evo.length ? .25 : 0);
  return Math.max(.05, Math.round(Math.pow(Math.max(o - 30, 1) / 10, 2.6) * af * pf * 10) / 10);
}
export function askWage(p, rep = 50) {
  return Math.max(.02, Math.round((value(p) * .06 + .03) * (0.8 + rep / 250) * 100) / 100);
}

export function makePlayer(W, sp, age, opts = {}) {
  const p = {
    id: W.nextId++, sp, age, tal: clamp(1 + gauss() * .035, .9, 1.1),
    iv: ATTR.map(() => ri(-3, 3)), tr: ATTR.map(() => 0), pot: Math.round(clamp(3 + gauss() * 3 + (age < 21 ? 2 : 0), 0, 12)),
    fit: 100, mor: 65, inj: 0, ban: 0, ycAcc: 0, team: -1, yt: 0, sh: 0,
    con: { w: 0, y: ri(1, 4) }, evoAge: ri(17, 21) + (SPECIES[sp].sg === 2 ? ri(2, 4) : 0),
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
  IDX = { reg: {}, role: {}, all: [] };
  for (const s of SPECIES) {
    if (s.leg) continue;
    IDX.all.push(s.id);
    (IDX.reg[homeOf(s.reg) + '|' + s.role] ||= []).push(s.id);
    (IDX.role[s.role] ||= []).push(s.id);
  }
  return IDX;
}

// ---------- famiglie evolutive e rarità ----------
// Una famiglia è la linea evolutiva (Gible, Gabite, Garchomp). Le forme regionali sono famiglie a parte;
// le forme alternative dello stesso Pokémon (Deoxys, Ogerpon...) sono la stessa famiglia.
let FAM = null;
function families() {
  if (FAM) return FAM;
  const parent = {};
  for (const s of SPECIES) for (const e of s.evo) if (parent[e] == null) parent[e] = s.id;
  const root = id => { let r = id, k = 0; while (parent[r] != null && k++ < 5) r = parent[r]; return r; };
  FAM = { key: [], str: {}, finals: {}, cap: {} };
  for (const s of SPECIES) {
    const r = SPECIES[root(s.id)];
    const k = (r.num || 'id' + r.id) + (r.f ? '_' + r.f : '');
    FAM.key[s.id] = k;
    FAM.str[k] = Math.max(FAM.str[k] ?? -99, roleOvr(s.a, s.role));
    if (!s.evo.length) FAM.finals[k] = (FAM.finals[k] || 0) + 1;
  }
  // più la famiglia è forte, meno copie girano per il mondo
  // ruolo della famiglia = ruolo del suo membro più forte
  const role = {};
  for (const s of SPECIES) { const k = FAM.key[s.id]; if (roleOvr(s.a, s.role) >= FAM.str[k] - 1e-9) role[k] = s.role; }
  const base = {}, supply = {};
  for (const [k, v] of Object.entries(FAM.str)) { base[k] = rarityCap(v) * Math.min(2, FAM.finals[k] || 1); supply[role[k]] = (supply[role[k]] || 0) + base[k]; }
  // i ruoli molto richiesti (i portieri: 3 per rosa ma poche specie) hanno tetti più alti, in proporzione
  const total = Object.values(SQUAD).reduce((a, b) => a + b, 0);
  for (const [k, b] of Object.entries(base)) {
    const need = REGIONS.length * DIVS * TEAMS_PER_DIV * 1.45 * SQUAD[role[k]] / total * 24;
    FAM.cap[k] = Math.max(1, Math.round(b * clamp(need * 1.35 / (supply[role[k]] || 1), 1, 8)));
  }
  FAM.role = role;
  return FAM;
}
export function rarityCap(str) {
  return Math.round(clamp(16 * Math.exp(-(str - 60) / 9), 1, 40));
}
export const famKey = sp => families().key[sp];
export const famCap = sp => { const F = families(), k = F.key[sp]; return SPECIES[sp].leg ? 1 : F.cap[k]; };
const PRE = new Set();
function hasPre(id) { if (!PRE.size) for (const x of SPECIES) for (const e of x.evo) PRE.add(e); return PRE.has(id); }
export const famStr = sp => families().str[families().key[sp]];
// quante copie di ogni famiglia esistono adesso (giocatori in attività)
export function recount(W) {
  const c = {};
  for (const p of Object.values(W.players)) if (!p.retired) { const k = famKey(p.sp); c[k] = (c[k] || 0) + 1; c['s' + p.sp] = (c['s' + p.sp] || 0) + 1; }
  W.spc = c;
  return c;
}
export function legendaries(reg) { return SPECIES.filter(s => s.leg && (!reg || s.reg === reg)).map(s => s.id); }

// sceglie una specie con ruolo naturale `role` che a quell'età renda vicino a `target`;
// con `C` (copie per famiglia) rispetta il tetto di rarità e preferisce le famiglie meno diffuse
export function pickSpecies(role, target, age, reg, C) {
  const I = index(), F = C ? families() : null;
  let pool = (reg && chance(.8) && I.reg[reg + '|' + role]) || I.role[role];
  const m = ageMult(age);
  let best = null, bs = 1e9;
  for (let k = 0; k < 40; k++) {
    let id = pick(pool);
    if (C) { const fk = F.key[id]; if ((C[fk] || 0) >= F.cap[fk]) continue; }
    const s = SPECIES[id];
    // i giovani sono soprattutto forme non evolute: contano per quello che diventeranno dopo l'evoluzione
    const young = age <= 20;
    const o = young && s.evo.length ? famStr(id) * m - 6 : roleOvr(s.a, role) * m;
    const stagePen = young ? (s.evo.length ? -4 : hasPre(id) ? 8 : 0) : (s.evo.length && age >= 24 ? 10 : 0);
    const crowd = C ? ((C[F.key[id]] || 0) ? (C[F.key[id]] || 0) / F.cap[F.key[id]] * 5 : -3) + (C['s' + id] ? 0 : -4) : 0;
    const d = Math.abs(o - target) + stagePen + crowd + rnd() * 3;
    if (d < bs) { bs = d; best = id; }
  }
  if (best == null) {
    // tutte le estratte erano esaurite: la famiglia più debole ancora disponibile del ruolo
    const free = I.role[role].filter(id => !C || (C[F.key[id]] || 0) < F.cap[F.key[id]]);
    best = free.length ? free.reduce((a, b) => Math.abs(roleOvr(SPECIES[a].a, role) * m - target) < Math.abs(roleOvr(SPECIES[b].a, role) * m - target) ? a : b) : pick(pool);
  }
  if (C) { const fk = F.key[best]; C[fk] = (C[fk] || 0) + 1; C['s' + best] = (C['s' + best] || 0) + 1; }
  return best;
}

// i leggendari sono unici: ogni famiglia leggendaria esiste in un solo esemplare
export function legendaryFamilies() {
  const F = families(), out = {};
  for (const s of SPECIES) if (s.leg) (out[F.key[s.id]] ||= []).push(s.id);
  return out;
}
export function makeLegend(W, members, age) {
  const fin = members.filter(id => !SPECIES[id].evo.length);
  const base = members.filter(id => SPECIES[id].evo.length);
  const sp = age < 20 && base.length ? pick(base) : pick(fin.length ? fin : members);
  const p = makePlayer(W, sp, age, { reg: SPECIES[sp].reg, rep: 90 });
  p.leg = 1; p.pot = Math.max(p.pot, 6);
  return p;
}

const SQUAD = { POR: 3, DC: 4, TER: 4, MED: 2, CC: 3, TRQ: 2, ALA: 3, ATT: 3 };

function makeSquadPlayer(W, team, q, role, i, n) {
  const age = i === 0 ? ri(23, 31) : ri(17, 33);
  const starter = i < Math.ceil(n / 2);
  const target = q + (starter ? 2 : -5) + gauss() * 4 - (age < 21 ? 4 : 0);
  const sp = pickSpecies(role, target, age, team.reg, W.spc || (W.spc = {}));
  const p = makePlayer(W, sp, age, { reg: team.reg, rep: team.rep, pr: ri(0, 3) });
  p.team = team.id;
  return p.id;
}
export function makeSquad(W, team, q) {
  const C = W.spc || (W.spc = {});
  const out = [];
  for (const [role, n] of Object.entries(SQUAD)) {
    for (let i = 0; i < n; i++) {
      const age = i === 0 ? ri(23, 31) : ri(17, 33);
      const starter = i < Math.ceil(n / 2);
      const target = q + (starter ? 2 : -5) + gauss() * 4 - (age < 21 ? 4 : 0);
      const sp = pickSpecies(role, target, age, team.reg, C);
      const p = makePlayer(W, sp, age, { reg: team.reg, rep: team.rep, pr: ri(0, 3) });
      p.team = team.id; out.push(p.id);
    }
  }
  return out;
}

export function makeYouth(W, team, n, qual = 0) {
  const ids = [], C = W.spc || recount(W);
  for (let i = 0; i < n; i++) {
    const role = pick(['POR', 'DC', 'DC', 'TER', 'MED', 'CC', 'CC', 'TRQ', 'ALA', 'ATT', 'ATT']);
    const age = ri(15, 17);
    const sp = pickSpecies(role, 36 + team.fac.yo * 3 + qual * 2 + gauss() * 5, age, team.reg, C);
    const p = makePlayer(W, sp, age, { reg: team.reg, rep: 10 });
    p.pot = Math.round(clamp(5 + gauss() * 3 + team.fac.yo + qual, 1, 14));
    p.team = team.id; p.yt = 1; p.con = { w: .02, y: 3 };
    ids.push(p.id);
  }
  return ids;
}

// ogni leggendario va a un club della sua regione (più spesso in prima divisione), uno per club;
// quelli che avanzano restano svincolati
function placeLegends(W) {
  const fams = legendaryFamilies();
  const taken = new Set();
  // all'inizio ne esiste circa uno ogni quattro club: gli altri compariranno negli anni nelle giovanili
  for (const [k, members] of shuffle(Object.entries(fams)).slice(0, Math.round(W.teams.length / 4))) {
    const reg = homeOf(SPECIES[members[0]].reg);
    const ids = W.regions[reg].divs.flatMap((ids, d) => ids.map(id => [id, [6, 3, 1.5, 1, 1, 1][d]])).filter(([id]) => !taken.has(id));
    const p = makeLegend(W, members, ri(22, 29));
    W.spc[k] = 1;
    if (!ids.length || rnd() < .12) { W.fa.push(p.id); continue; }
    const t = W.teams[wpick(ids.map(x => x[0]), ids.map(x => x[1] * (W.teams[x[0]].rep / 50)))];
    taken.add(t.id);
    p.team = t.id; p.con.y = ri(2, 4); t.pl.push(p.id);
  }
}
function teamColors() { const c = shuffle(COLORS.slice()); return [c[0], c[1] === c[0] ? c[2] : c[1]]; }

export function makeWorld(seedVal) {
  const W = { v: 3, spc: {}, seed: seedVal, nextId: 1, season: 1, week: 0, phase: 'pre', players: {}, teams: [], regions: {}, comps: {}, news: [], hist: { champions: [], cups: [], euro: [], types: [], awards: [] }, fa: [], user: null, nat: {}, calendar: [] };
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
          id: tid++, n, city, sh: (city.replace(/[^A-Za-z]/g, '').slice(0, 3)).toUpperCase(), reg, div: d, c1, c2,
          crest: ri(0, 5), rep, bal: Math.round((DIV_Q[d] - 40) ** 1.8 / 4 * (0.6 + rnd() * .8) * 10) / 10,
          stad: Math.round((DIV_REP[d] * 600 + ri(-3000, 3000)) / 500) * 500,
          fac: { st: clamp(5 - d + ri(-1, 0), 1, 5), tr: clamp(5 - d + ri(-1, 0), 1, 5), yo: clamp(ri(1, 5) - (d > 2 ? 1 : 0), 1, 5) },
          tac: { f: pick(Object.keys(FORMATIONS)), style: pick(['equilibrato', 'equilibrato', 'offensivo', 'difensivo', 'possesso', 'contropiede', 'pressing']), tempo: 1, line: 1, press: 1, pen: null, fk: null, cap: null },
          mgr: { n: personName(), rep: Math.round(clamp(DIV_REP[d] + gauss() * 8, 5, 95)) },
          pl: [], yth: [], xi: [], bench: []
        };
        t.stad = Math.max(1500, t.stad);
        t._q = DIV_Q[d] + gauss() * 2.5 + (i < 2 ? 2 : 0);
        W.teams.push(t);
        ids.push(t.id);
      }
      W.regions[reg].divs.push(ids);
    }
  }
  // le rose si riempiono dalla prima divisione in giù, alternando le regioni: così i Pokémon più rari
  // finiscono soprattutto nei club migliori, senza favorire una regione
  for (let d = 0; d < DIVS; d++) {
    const ts = shuffle(W.teams.filter(t => t.div === d));
    for (const [role, n] of Object.entries(SQUAD)) for (let i = 0; i < n; i++) for (const t of ts) t.pl.push(makeSquadPlayer(W, t, t._q, role, i, n));
  }
  for (const t of W.teams) { delete t._q; t.yth = makeYouth(W, t, ri(3, 5)); }
  placeLegends(W);
  // svincolati
  for (let i = 0; i < REGIONS.length * DIVS * 5; i++) {
    const role = pick(ROLES), age = ri(18, 34);
    const p = makePlayer(W, pickSpecies(role, 40 + rnd() * 25, age, pick(REGIONS), W.spc), age, { rep: 20 });
    W.fa.push(p.id);
  }
  for (const t of W.teams) autoPick(W, t);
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
export function teamOvr(W, t) {
  const slots = slotsOf(t.tac.f);
  const v = t.xi.map((id, i) => id == null ? 20 : ovrAt(W.players[id], slots[i][0]));
  return Math.round(v.reduce((a, b) => a + b, 0) / v.length);
}
export function primaryType(p) { return SPECIES[p.sp].ty[0]; }
export { TYPES };
