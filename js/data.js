// Dati di base: tipi, ruoli, attributi calcistici ricavati dalle statistiche Pokérole.
// Le statistiche di ogni specie sono [Forza, Destrezza, Vitalità, Speciale, Intuito] + PS.

// le regioni con un campionato; le specie delle altre regioni giocano nel campionato "di casa" più vicino
// dieci campionati regionali: ogni specie gioca soprattutto nella sua regione; l'Insubria non ha Pokémon
// propri e accoglie specie di tutte le regioni
export const ALL_REGIONS = ['Kanto', 'Johto', 'Hoenn', 'Sinnoh', 'Unima', 'Kalos', 'Alola', 'Galar', 'Paldea', 'Insubria'];
export const REGIONS = ALL_REGIONS;
export const HOME = Object.fromEntries(ALL_REGIONS.map(r => [r, r]));
export const homeOf = reg => HOME[reg] || reg;

export const TYPES = ['Normale', 'Fuoco', 'Acqua', 'Erba', 'Elettro', 'Ghiaccio', 'Lotta', 'Veleno', 'Terra',
  'Volante', 'Psico', 'Coleottero', 'Roccia', 'Spettro', 'Drago', 'Buio', 'Acciaio', 'Folletto'];

export const TYPE_COL = {
  Normale: '#a8a77a', Fuoco: '#ee8130', Acqua: '#6390f0', Erba: '#7ac74c', Elettro: '#f7d02c', Ghiaccio: '#96d9d6',
  Lotta: '#c22e28', Veleno: '#a33ea1', Terra: '#e2bf65', Volante: '#a98ff3', Psico: '#f95587', Coleottero: '#a6b91a',
  Roccia: '#b6a136', Spettro: '#735797', Drago: '#6f35fc', Buio: '#705746', Acciaio: '#b7b7ce', Folletto: '#d685ad'
};

// Efficacia: righe = attaccante. Solo le voci diverse da 1.
const SE = {
  Normale: { Roccia: .5, Spettro: 0, Acciaio: .5 },
  Fuoco: { Fuoco: .5, Acqua: .5, Erba: 2, Ghiaccio: 2, Coleottero: 2, Roccia: .5, Drago: .5, Acciaio: 2 },
  Acqua: { Fuoco: 2, Acqua: .5, Erba: .5, Terra: 2, Roccia: 2, Drago: .5 },
  Erba: { Fuoco: .5, Acqua: 2, Erba: .5, Veleno: .5, Terra: 2, Volante: .5, Coleottero: .5, Roccia: 2, Drago: .5, Acciaio: .5 },
  Elettro: { Acqua: 2, Erba: .5, Elettro: .5, Terra: 0, Volante: 2, Drago: .5 },
  Ghiaccio: { Fuoco: .5, Acqua: .5, Erba: 2, Ghiaccio: .5, Terra: 2, Volante: 2, Drago: 2, Acciaio: .5 },
  Lotta: { Normale: 2, Ghiaccio: 2, Veleno: .5, Volante: .5, Psico: .5, Coleottero: .5, Roccia: 2, Spettro: 0, Buio: 2, Acciaio: 2, Folletto: .5 },
  Veleno: { Erba: 2, Veleno: .5, Terra: .5, Roccia: .5, Spettro: .5, Acciaio: 0, Folletto: 2 },
  Terra: { Fuoco: 2, Erba: .5, Elettro: 2, Veleno: 2, Volante: 0, Coleottero: .5, Roccia: 2, Acciaio: 2 },
  Volante: { Erba: 2, Elettro: .5, Lotta: 2, Coleottero: 2, Roccia: .5, Acciaio: .5 },
  Psico: { Lotta: 2, Veleno: 2, Psico: .5, Buio: 0, Acciaio: .5 },
  Coleottero: { Fuoco: .5, Erba: 2, Lotta: .5, Veleno: .5, Volante: .5, Psico: 2, Spettro: .5, Buio: 2, Acciaio: .5, Folletto: .5 },
  Roccia: { Fuoco: 2, Ghiaccio: 2, Lotta: .5, Terra: .5, Volante: 2, Coleottero: 2, Acciaio: .5 },
  Spettro: { Normale: 0, Psico: 2, Spettro: 2, Buio: .5 },
  Drago: { Drago: 2, Acciaio: .5, Folletto: 0 },
  Buio: { Lotta: .5, Psico: 2, Spettro: 2, Buio: .5, Folletto: .5 },
  Acciaio: { Fuoco: .5, Acqua: .5, Elettro: .5, Ghiaccio: 2, Roccia: 2, Acciaio: .5, Folletto: 2 },
  Folletto: { Fuoco: .5, Lotta: 2, Veleno: .5, Drago: 2, Buio: 2, Acciaio: .5 }
};
export function eff(att, defTypes) {
  let m = 1;
  for (const d of defTypes) m *= (SE[att] && SE[att][d] !== undefined) ? SE[att][d] : 1;
  return m;
}

// Meteo: chi ne trae vantaggio
export const WEATHER = {
  sereno: { n: 'Sereno', up: [], down: [] },
  sole: { n: 'Sole forte', up: ['Fuoco', 'Erba'], down: ['Acqua'] },
  pioggia: { n: 'Pioggia', up: ['Acqua', 'Elettro'], down: ['Fuoco'] },
  neve: { n: 'Neve', up: ['Ghiaccio'], down: ['Drago', 'Erba'] },
  sabbia: { n: 'Tempesta di sabbia', up: ['Roccia', 'Terra', 'Acciaio'], down: ['Volante'] },
  nebbia: { n: 'Nebbia', up: ['Spettro', 'Buio', 'Psico'], down: [] }
};
export const REGION_WEATHER = {
  Kanto: ['sereno', 'sereno', 'pioggia', 'sole'], Johto: ['sereno', 'pioggia', 'nebbia', 'sole'],
  Hoenn: ['sole', 'pioggia', 'pioggia', 'sabbia', 'sereno'], Sinnoh: ['neve', 'neve', 'sereno', 'nebbia'],
  Unima: ['sereno', 'sabbia', 'pioggia', 'sole'], Kalos: ['sereno', 'sole', 'nebbia', 'pioggia'],
  Alola: ['sole', 'sole', 'sereno', 'pioggia'], Galar: ['pioggia', 'pioggia', 'nebbia', 'neve', 'sereno'],
  Paldea: ['sole', 'sereno', 'sabbia', 'neve'], Insubria: ['nebbia', 'nebbia', 'pioggia', 'sereno', 'neve']
};

// Ruoli in campo
export const ROLES = ['POR', 'DC', 'TER', 'MED', 'CC', 'TRQ', 'ALA', 'ATT'];
export const ROLE_NAME = { POR: 'Portiere', DC: 'Difensore centrale', TER: 'Terzino', MED: 'Mediano', CC: 'Centrocampista', TRQ: 'Trequartista', ALA: 'Ala', ATT: 'Attaccante' };
export const ROLE_LINE = { POR: 'P', DC: 'D', TER: 'D', MED: 'C', CC: 'C', TRQ: 'C', ALA: 'A', ATT: 'A' };
// quota di specie per ruolo naturale: i portieri sono pochi
export const ROLE_SHARE = { POR: .12, DC: .17, TER: .13, MED: .09, CC: .13, TRQ: .09, ALA: .13, ATT: .14 };

// Attributi calcistici
export const ATTR = ['VEL', 'FIS', 'RES', 'TIR', 'PAS', 'DRI', 'DIF', 'PAR'];
export const ATTR_NAME = { VEL: 'Velocità', FIS: 'Fisico', RES: 'Resistenza', TIR: 'Tiro', PAS: 'Passaggio', DRI: 'Dribbling', DIF: 'Difesa', PAR: 'Parate' };
export const ROLE_W = {
  POR: { PAR: .72, FIS: .1, PAS: .08, DIF: .1 },
  DC: { DIF: .45, FIS: .3, VEL: .1, PAS: .15 },
  TER: { DIF: .3, VEL: .3, RES: .2, PAS: .2 },
  MED: { DIF: .35, PAS: .25, FIS: .2, RES: .2 },
  CC: { PAS: .4, RES: .2, DRI: .2, DIF: .2 },
  TRQ: { PAS: .35, DRI: .35, TIR: .3 },
  ALA: { VEL: .4, DRI: .35, PAS: .15, TIR: .1 },
  ATT: { TIR: .5, FIS: .15, VEL: .2, DRI: .15 }
};
// somiglianza tra ruoli: quanto rende un giocatore fuori dal suo ruolo naturale
const NEAR = {
  POR: { POR: 1 }, DC: { DC: 1, TER: .9, MED: .9, CC: .8 }, TER: { TER: 1, DC: .9, ALA: .9, MED: .85, CC: .82 },
  MED: { MED: 1, CC: .94, DC: .9, TER: .85, TRQ: .82 }, CC: { CC: 1, MED: .94, TRQ: .92, ALA: .85, TER: .82 },
  TRQ: { TRQ: 1, CC: .92, ATT: .88, ALA: .88, MED: .82 }, ALA: { ALA: 1, TRQ: .88, ATT: .88, TER: .88, CC: .84 },
  ATT: { ATT: 1, TRQ: .88, ALA: .88, CC: .8 }
};
export function roleFit(natural, second, role) {
  if (natural === role) return 1;
  if (second === role) return .95;
  if (role === 'POR' || natural === 'POR') return .45;
  return (NEAR[natural] && NEAR[natural][role]) || .74;
}

// Moduli: lista di slot dal basso verso l'alto, con coordinate x (0-100) e y (0 porta - 100 attacco)
export const FORMATIONS = {
  '4-4-2': [['POR', 50, 4], ['TER', 12, 24], ['DC', 37, 20], ['DC', 63, 20], ['TER', 88, 24], ['ALA', 12, 56], ['CC', 37, 50], ['CC', 63, 50], ['ALA', 88, 56], ['ATT', 37, 82], ['ATT', 63, 82]],
  '4-3-3': [['POR', 50, 4], ['TER', 12, 24], ['DC', 37, 20], ['DC', 63, 20], ['TER', 88, 24], ['MED', 50, 42], ['CC', 28, 54], ['CC', 72, 54], ['ALA', 14, 78], ['ATT', 50, 84], ['ALA', 86, 78]],
  '4-2-3-1': [['POR', 50, 4], ['TER', 12, 24], ['DC', 37, 20], ['DC', 63, 20], ['TER', 88, 24], ['MED', 37, 42], ['MED', 63, 42], ['ALA', 14, 66], ['TRQ', 50, 64], ['ALA', 86, 66], ['ATT', 50, 86]],
  '3-5-2': [['POR', 50, 4], ['DC', 26, 20], ['DC', 50, 18], ['DC', 74, 20], ['TER', 10, 50], ['MED', 50, 40], ['CC', 32, 54], ['CC', 68, 54], ['TER', 90, 50], ['ATT', 37, 82], ['ATT', 63, 82]],
  '3-4-3': [['POR', 50, 4], ['DC', 26, 20], ['DC', 50, 18], ['DC', 74, 20], ['TER', 10, 48], ['CC', 37, 48], ['CC', 63, 48], ['TER', 90, 48], ['ALA', 16, 78], ['ATT', 50, 84], ['ALA', 84, 78]],
  '5-3-2': [['POR', 50, 4], ['TER', 8, 32], ['DC', 30, 20], ['DC', 50, 18], ['DC', 70, 20], ['TER', 92, 32], ['CC', 28, 52], ['MED', 50, 46], ['CC', 72, 52], ['ATT', 37, 82], ['ATT', 63, 82]],
  '4-1-4-1': [['POR', 50, 4], ['TER', 12, 24], ['DC', 37, 20], ['DC', 63, 20], ['TER', 88, 24], ['MED', 50, 38], ['ALA', 12, 60], ['CC', 37, 56], ['CC', 63, 56], ['ALA', 88, 60], ['ATT', 50, 84]],
  '4-3-1-2': [['POR', 50, 4], ['TER', 12, 24], ['DC', 37, 20], ['DC', 63, 20], ['TER', 88, 24], ['CC', 26, 48], ['MED', 50, 42], ['CC', 74, 48], ['TRQ', 50, 64], ['ATT', 37, 84], ['ATT', 63, 84]]
};

// forme paradosso (Scarlatto e Violetto): non leggendarie, ma in un solo esemplare come i leggendari
export const PARADOX = new Set([984, 985, 986, 987, 988, 989, 990, 991, 992, 993, 994, 995, 1005, 1006, 1009, 1010, 1020, 1021, 1022, 1023]);
export const SHINY_BONUS = 2;
// Specie: attributi derivati e ruolo naturale (bilanciato sulle quote di ROLE_SHARE)
export let SPECIES = [];
export let SPRITES = {};
const sc = v => Math.max(1, Math.min(10, v));
// statistica base di Pokémon Essentials (5-255) sulla scala Pokérole (1-10): sui dati delle due fonti
// la regressione dà Pokérole ≈ stat / 25 + 1,8 per tutte le statistiche; sopra 130 la crescita rallenta,
// perché pochi valori estremi (Deoxys Attacco, Shuckle) non dominino da soli una partita
const ess = v => Math.max(1, Math.min(10, v <= 130 ? v / 25 + 1.8 : 7 + (v - 130) / 50));
function baseAttrs(p) {
  // Forza = Attacco, Destrezza = Velocità, Vitalità = Difesa, Speciale = Att. Sp., Intuito = Dif. Sp.
  const b = p.bs;
  const [S, D, V, Sp, I] = b ? [b[1], b[3], b[2], b[4], b[5]].map(ess) : p.st.map(sc), H = b ? ess(b[0]) : sc(p.hp);
  const wb = Math.max(-1, Math.min(1.6, Math.log10(Math.max(p.w, .1) / 40))); // peso
  const hb = Math.max(-1, Math.min(1.5, (p.h - 1.1) * 1.1)); // altezza
  const raw = {
    VEL: D + (p.ty.includes('Volante') || p.ty.includes('Elettro') ? .4 : 0) - Math.max(0, wb) * .5,
    FIS: .5 * S + .3 * V + .2 * H + wb * .9,
    RES: .5 * V + .5 * H,
    TIR: .55 * S + .45 * Sp,
    PAS: .6 * I + .4 * Sp,
    DRI: .6 * D + .4 * I - Math.max(0, wb) * .4,
    DIF: .4 * V + .3 * S + .3 * I + wb * .3,
    PAR: .35 * D + .35 * I + .3 * V + hb * .9
  };
  const a = {};
  for (const k of ATTR) a[k] = Math.round(Math.max(8, Math.min(97, 50 + (14 + raw[k] * 7.2 - 50) * 1.55)));
  return a;
}
const RW = {};
export function roleScore(a, r) { const E = RW[r] || (RW[r] = Object.entries(ROLE_W[r])); let s = 0; for (let i = 0; i < E.length; i++) s += a[E[i][0]] * E[i][1]; return s; }
// normalizzazione per ruolo (vedi initSpecies)
export const ROLE_NORM = {};
export function roleOvr(a, r) { const n = ROLE_NORM[r]; return 35 + (roleScore(a, r) - n.lo) / n.s * 45; }

export function initSpecies(list, sprites) {
  SPECIES = list.map((p, i) => ({ ...p, id: i, a: baseAttrs(p) }));
  SPRITES = sprites || {};
  // z-score per ruolo, poi assegnazione con quote
  const stat = {};
  for (const r of ROLES) {
    const v = SPECIES.map(p => roleScore(p.a, r) - avg(p.a));
    const m = v.reduce((x, y) => x + y, 0) / v.length;
    const sd = Math.sqrt(v.reduce((x, y) => x + (y - m) ** 2, 0) / v.length) || 1;
    stat[r] = { m, sd };
  }
  const z = SPECIES.map(p => Object.fromEntries(ROLES.map(r => [r, (roleScore(p.a, r) - avg(p.a) - stat[r].m) / stat[r].sd])));
  // quote per ruolo calcolate a parte per le forme forti (uniche) e per quelle deboli (con copie):
  // così ogni divisione trova portieri, difensori e attaccanti
  const tier = p => p.leg || (p.bst || 0) >= 400 ? 1 : 0;
  for (const tr of [1, 0]) {
    const group = SPECIES.filter(p => tier(p) === tr);
    const cap = Object.fromEntries(ROLES.map(r => [r, Math.round(ROLE_SHARE[r] * group.length)]));
    const pairs = [];
    group.forEach(p => ROLES.forEach(r => pairs.push([z[p.id][r], p.id, r])));
    pairs.sort((x, y) => y[0] - x[0]);
    const used = {}; for (const r of ROLES) used[r] = 0;
    for (const [, i, r] of pairs) {
      const p = SPECIES[i];
      if (p.role || used[r] >= cap[r]) continue;
      p.role = r; used[r]++;
    }
  }
  for (const p of SPECIES) if (!p.role) p.role = ROLES.slice().sort((x, y) => z[p.id][y] - z[p.id][x])[0];
  // valutazione lineare per ruolo: tra le forme non leggendarie il 10° percentile vale 35, il 90° vale 80
  for (const r of ROLES) {
    const v = SPECIES.filter(p => p.role === r && !p.leg).map(p => roleScore(p.a, r)).sort((x, y) => x - y);
    const lo = v[Math.floor(v.length * .1)], hi = v[Math.floor(v.length * .9)];
    ROLE_NORM[r] = { lo, s: Math.max(5, hi - lo) };
  }
  for (const p of SPECIES) {
    const order = ROLES.filter(r => r !== p.role && r !== 'POR' && p.role !== 'POR').sort((x, y) => z[p.id][y] - z[p.id][x]);
    p.role2 = order[0] || null;
    p.pow = Math.round(ATTR.reduce((s, k) => s + p.a[k], 0) / ATTR.length);
    if (PARADOX.has(p.num)) p.px = 1;
  }
  // le versioni shiny: una forma in più per ogni Pokémon, in un solo esemplare e un po' più forte
  // (attributi +SHINY_BONUS); stanno dopo le forme normali, così gli indici di queste non cambiano
  const n = SPECIES.length;
  for (let i = 0; i < n; i++) {
    const b = SPECIES[i];
    const a = Object.fromEntries(ATTR.map(k => [k, Math.min(99, b.a[k] + SHINY_BONUS)]));
    SPECIES.push({ ...b, id: n + i, n: b.n + ' ★', shy: 1, base: i, a, evo: (b.evo || []).map(e => e + n), fa: b.fs || b.fa, fp: b.fs ? 'shiny' : 'atlas', fs: null, pow: Math.round(ATTR.reduce((s, k) => s + a[k], 0) / ATTR.length) });
  }
  return SPECIES;
}
const avg = a => ATTR.reduce((s, k) => s + a[k], 0) / ATTR.length;

// fotogramma frontale dello sprite Followers: per le shiny fa da ritratto (non c'è l'icona piccola)
export function frameSVG(sp) {
  const s = SPECIES[sp], fa = s && s.fa; if (!fa) return '';
  const f = fa[3] / 4;
  return `<svg viewBox="${fa[1]} ${fa[2] + f * .08} ${f} ${f * .84}" preserveAspectRatio="xMidYMid meet"><image href="data/followers/${s.fp || 'atlas'}${fa[0]}.png" width="2048" height="2048" preserveAspectRatio="xMinYMin meet" style="image-rendering:pixelated"/></svg>`;
}
export function spriteURL(sp) {
  const s = SPECIES[sp]; const b = s && !s.shy && SPRITES[s.k];
  return b ? 'data:image/webp;base64,' + b : '';
}
