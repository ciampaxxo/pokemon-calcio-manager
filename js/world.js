// Creazione del mondo: regioni, divisioni, club, giocatori. Più le funzioni sui giocatori.
import { REGIONS, ROLES, ATTR, FORMATIONS, SPECIES, roleFit, roleOvr, TYPES } from './data.js';
import { rnd, ri, pick, chance, clamp, shuffle, gauss } from './rng.js';

export const DIVS = 3, TEAMS_PER_DIV = 10;
export const DIV_NAME = ['Prima Divisione', 'Seconda Divisione', 'Terza Divisione'];
// OVR medio dei titolari per divisione
const DIV_Q = [75, 66, 57];
const DIV_REP = [78, 56, 36];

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
    (IDX.reg[s.reg + '|' + s.role] ||= []).push(s.id);
    (IDX.role[s.role] ||= []).push(s.id);
  }
  return IDX;
}
export function legendaries(reg) { return SPECIES.filter(s => s.leg && (!reg || s.reg === reg)).map(s => s.id); }

// sceglie una specie con ruolo naturale `role` che a quell'età renda vicino a `target`
export function pickSpecies(role, target, age, reg) {
  const I = index();
  let pool = (reg && chance(.8) && I.reg[reg + '|' + role]) || I.role[role];
  const m = ageMult(age);
  let best = null, bs = 1e9;
  for (let k = 0; k < 40; k++) {
    const id = pick(pool), s = SPECIES[id];
    const o = roleOvr(s.a, role) * m;
    // i giovani tendono a essere forme non evolute
    const stagePen = age <= 19 && s.sg === 3 && s.evo.length === 0 && (SPECIES.some(x => x.evo.includes(id))) ? 6 : 0;
    const d = Math.abs(o - target) + stagePen + rnd() * 3;
    if (d < bs) { bs = d; best = id; }
  }
  return best;
}

const SQUAD = { POR: 3, DC: 4, TER: 4, MED: 2, CC: 3, TRQ: 2, ALA: 3, ATT: 3 };

export function makeSquad(W, team, q) {
  const out = [];
  for (const [role, n] of Object.entries(SQUAD)) {
    for (let i = 0; i < n; i++) {
      const age = i === 0 ? ri(23, 31) : ri(17, 33);
      const starter = i < Math.ceil(n / 2);
      const target = q + (starter ? 2 : -5) + gauss() * 4 - (age < 21 ? 4 : 0);
      const sp = pickSpecies(role, target / 1.0, age, team.reg);
      const p = makePlayer(W, sp, age, { reg: team.reg, rep: team.rep, pr: ri(0, 3) });
      p.team = team.id; out.push(p.id);
    }
  }
  return out;
}

export function makeYouth(W, team, n, qual = 0) {
  const ids = [];
  for (let i = 0; i < n; i++) {
    const role = pick(['POR', 'DC', 'DC', 'TER', 'MED', 'CC', 'CC', 'TRQ', 'ALA', 'ATT', 'ATT']);
    const age = ri(15, 17);
    const sp = pickSpecies(role, 36 + team.fac.yo * 3 + qual * 2 + gauss() * 5, age, team.reg);
    const p = makePlayer(W, sp, age, { reg: team.reg, rep: 10 });
    p.pot = Math.round(clamp(5 + gauss() * 3 + team.fac.yo + qual, 1, 14));
    p.team = team.id; p.yt = 1; p.con = { w: .02, y: 3 };
    ids.push(p.id);
  }
  return ids;
}

function teamColors() { const c = shuffle(COLORS.slice()); return [c[0], c[1] === c[0] ? c[2] : c[1]]; }

export function makeWorld(seedVal) {
  const W = { v: 1, seed: seedVal, nextId: 1, season: 1, week: 0, phase: 'pre', players: {}, teams: [], regions: {}, comps: {}, news: [], hist: { champions: [], cups: [], euro: [], types: [], awards: [] }, fa: [], user: null, nat: {}, calendar: [] };
  let tid = 0;
  for (const reg of REGIONS) {
    const cities = CITIES[reg];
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
        const q = DIV_Q[d] + gauss() * 2.5 + (i < 2 ? 2 : 0);
        t.pl = makeSquad(W, t, q);
        t.yth = makeYouth(W, t, ri(3, 5));
        W.teams.push(t);
        ids.push(t.id);
      }
      W.regions[reg].divs.push(ids);
    }
    // i leggendari della regione: pochi, alle squadre migliori della prima divisione
    const legs = shuffle(legendaries(reg)).slice(0, 3);
    const top = W.regions[reg].divs[0].slice().sort((a, b) => W.teams[b].rep - W.teams[a].rep);
    legs.forEach((sp, i) => {
      const t = W.teams[top[i % 4]];
      const p = makePlayer(W, sp, ri(24, 30), { reg, rep: 90 });
      p.team = t.id; p.tal = .92; p.con.y = ri(2, 4); t.pl.push(p.id);
    });
  }
  // svincolati
  for (let i = 0; i < 400; i++) {
    const role = pick(ROLES), age = ri(18, 34);
    const p = makePlayer(W, pickSpecies(role, 40 + rnd() * 25, age, pick(REGIONS)), age, { rep: 20 });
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
