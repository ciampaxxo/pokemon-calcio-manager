// Strutture della società: sei edifici a livelli 1-5, migliorati con cantieri che durano settimane,
// pagati all'avvio e mantenuti con una spesa settimanale. Anche i club della CPU costruiscono.
import { rnd, clamp } from './rng.js';
import { SPECIES } from './data.js';

export const FAC = {
  st: { n: 'Stadio', ic: '🏟️', f: 1.6, wk: 1.5, d: 'Più posti e biglietti più cari: incassi più alti nelle partite in casa.' },
  tr: { n: 'Palestra', ic: '🏋️', f: 1, wk: 1, d: 'Crescita più rapida in allenamento e meno infortuni durante le sedute.' },
  md: { n: 'Centro Pokémon', ic: '🏥', f: .8, wk: 1, d: 'Infortuni più brevi e recupero della condizione più rapido.' },
  yo: { n: 'Pensione Pokémon', ic: '🥚', f: .8, wk: 1, d: 'Giovani più forti e più numerosi; i Pokémon unici che rinascono la preferiscono.' },
  lab: { n: 'Laboratorio', ic: '🔬', f: .6, wk: 1, d: 'Gli osservatori conoscono più in fretta i giocatori delle altre regioni.' },
  mkt: { n: 'Poké Market', ic: '🛍️', f: .7, wk: 1, d: 'Vendita di maglie e gadget: rende di più con reputazione alta, Pokémon unici e leggendari.' }
};
export const FAC_KEYS = Object.keys(FAC);
export const CAP = [3000, 10000, 22000, 38000, 60000];
const BASE = [0, 0, 3, 8, 20, 50], WEEKS = [0, 0, 6, 10, 16, 24];

export const facCost = (k, to) => Math.round(BASE[to] * FAC[k].f * 10) / 10;
export const facWeeks = (k, to) => Math.round(WEEKS[to] * FAC[k].wk);
// manutenzione annua: il 5% di quanto costa il livello raggiunto (più una piccola quota fissa)
export const facUpkeep = (k, lvl) => Math.round((.05 * facCost(k, Math.max(2, lvl)) * (lvl > 1 ? 1 : .3)) * 100) / 100;
export const upkeepYear = t => FAC_KEYS.reduce((s, k) => s + facUpkeep(k, t.fac[k]), 0);

// livello dello stadio dedotto dalla capienza
export const stadLevel = stad => clamp(CAP.filter(c => c <= stad).length, 1, 5);

// carriere salvate prima delle nuove strutture
export function ensureFac(W) {
  for (const t of W.teams) {
    if (!t.fac) t.fac = { tr: 1, yo: 1 };
    const d = t.div ?? 3;
    if (!t.fac._v) {
      t.fac.st = stadLevel(t.stad);
      t.fac.md ??= clamp(t.fac.tr - (rnd() < .5 ? 1 : 0), 1, 5);
      t.fac.lab ??= clamp(4 - d + (rnd() < .5 ? -1 : 0), 1, 5);
      t.fac.mkt ??= clamp(5 - d + (rnd() < .5 ? -1 : 0), 1, 5);
      t.fac._v = 1;
    }
    t.sn ??= 'Stadio di ' + t.city;
    t.kit ??= 0;
    if (t.proj === undefined) t.proj = null;
  }
}

// effetti
export const ticketMult = t => 1 + .06 * (t.fac.st - 1);
export const seats = t => Math.round(t.stad * (t.proj && t.proj.k === 'st' ? .8 : 1));
export const injMult = t => 1.12 - .04 * t.fac.md;           // durata degli infortuni
export const recMult = t => 1 + t.fac.md * .05;               // recupero della condizione
export const trInjMult = t => 1.3 - .1 * t.fac.tr;            // infortuni in allenamento
export const labMult = t => .7 + t.fac.lab * .12;             // osservatori
export function merchYear(W, t) {
  const stars = t.pl.reduce((s, id) => { const p = W.players[id]; if (!p) return s; const S = SPECIES[p.sp]; return s + (S.leg ? 1 : (S.bst || 0) >= 400 ? .15 : 0); }, 0);
  return Math.round(t.fac.mkt * (.15 + Math.pow(t.rep / 50, 1.6) * .45) * (1 + stars * .12) * 100) / 100;
}

// avvio di un cantiere: un solo cantiere per volta, pagato subito
export function canBuild(t, k) {
  if (t.proj) return 'C’è già un cantiere aperto';
  if (t.fac[k] >= 5) return 'Livello massimo';
  if (t.bal < facCost(k, t.fac[k] + 1)) return 'Budget insufficiente';
  return null;
}
export function startProj(t, k) {
  const to = t.fac[k] + 1, cost = facCost(k, to), wk = facWeeks(k, to);
  t.bal -= cost; t.season.exp.Strutture = (t.season.exp.Strutture || 0) + cost;
  t.proj = { k, to, left: wk, tot: wk, cost };
  return t.proj;
}

// una settimana: avanzano i cantieri, si paga la manutenzione, la CPU decide se costruire
export function facWeek(W, nSlots, onDone) {
  const u = W.user && W.user.team != null ? W.user.team : -1;
  for (const t of W.teams) {
    const up = upkeepYear(t) / nSlots;
    t.bal -= up; t.season.exp.Manutenzione = (t.season.exp.Manutenzione || 0) + up;
    const m = merchYear(W, t) / nSlots;
    t.bal += m; t.season.inc.Merchandising = (t.season.inc.Merchandising || 0) + m;
    if (t.proj) {
      if (--t.proj.left <= 0) {
        const { k, to } = t.proj; t.fac[k] = to; t.proj = null;
        if (k === 'st') t.stad = Math.max(t.stad, CAP[to - 1]);
        onDone && onDone(t, k, to);
      }
    } else if (t.id !== u && rnd() < .04) aiBuild(t);
  }
}
// la CPU tiene un margine e preferisce le strutture più indietro rispetto alla sua divisione
function aiBuild(t) {
  const target = 5 - t.div * .8;
  let best = null, bs = -1e9;
  for (const k of FAC_KEYS) {
    if (t.fac[k] >= 5) continue;
    const c = facCost(k, t.fac[k] + 1);
    if (t.bal < c * 2.5) continue;
    const s = (target - t.fac[k]) * 2 + (k === 'tr' || k === 'yo' ? .6 : 0) + (k === 'st' && t.fac.st < 3 ? .4 : 0) + rnd();
    if (s > bs) { bs = s; best = k; }
  }
  if (best && bs > 0) startProj(t, best);
}
