// Modalità Draft: a ogni turno scegli un Pokémon fra tre e lo metti in un posto del modulo, indovinando il ruolo giusto.
import { SPECIES, FORMATIONS, ROLES } from './data.js';
import { makePlayer, ovrAt, natRole, pickSpecies, autoPick, teamOvr } from './world.js';
import { Match } from './engine.js';
import { rnd, pick, shuffle } from './rng.js';

export const DIFF = { facile: 'Facile: vedi gli attributi calcistici', normale: 'Normale: vedi le statistiche Pokémon e i tipi', difficile: 'Difficile: solo nome, tipi e aspetto' };

export function newDraft(f, diff) {
  const D = { f, diff, W: { players: {}, nextId: 1, teams: [] }, slots: FORMATIONS[f].map(s => s[0]), xi: FORMATIONS[f].map(() => null), round: 0, offer: [], log: [], done: false, games: [] };
  nextOffer(D);
  return D;
}
function mk(D, sp) { const p = makePlayer(D.W, sp, 26); p.tal = 1; p.iv = p.iv.map(() => 0); p.pot = 0; return p; }
function randomSpecies() {
  const leg = rnd() < .05;
  for (let k = 0; k < 200; k++) { const s = pick(SPECIES); if (!s.evo.length && !!s.leg === leg) return s.id; }
  return pick(SPECIES).id;
}
export function nextOffer(D) {
  if (D.round >= D.slots.length) { D.offer = []; D.done = true; return; }
  // tre proposte di ruoli diversi, così la scelta non è ovvia
  const seen = new Set(), out = [];
  for (let k = 0; out.length < 3 && k < 400; k++) { const sp = randomSpecies(); const r = SPECIES[sp].role; if (seen.has(r) && k < 300) continue; seen.add(r); out.push(mk(D, sp).id); }
  D.offer = out;
}
// piazza il giocatore scelto nello slot i; restituisce l'esito da mostrare
export function place(D, pid, i) {
  if (D.xi[i] != null || !D.offer.includes(pid)) return null;
  const p = D.W.players[pid];
  D.xi[i] = pid;
  const got = ovrAt(p, D.slots[i]);
  const bestRole = ROLES.reduce((a, r) => ovrAt(p, r) > ovrAt(p, a) ? r : a, ROLES[0]);
  const free = D.slots.map((r, j) => [r, j]).filter(([, j]) => D.xi[j] == null || j === i);
  const bestFree = free.reduce((a, [r]) => Math.max(a, ovrAt(p, r)), 0);
  const res = { pid, slot: i, role: D.slots[i], got, best: ovrAt(p, bestRole), bestRole, bestFree, nat: natRole(p) };
  D.log.push(res);
  D.round++;
  nextOffer(D);
  return res;
}
// assegnazione ottima (metodo ungherese) per confrontare la tua squadra con la migliore possibile
export function hungarian(cost) {
  const n = cost.length, INF = 1e9, u = Array(n + 1).fill(0), v = Array(n + 1).fill(0), p = Array(n + 1).fill(0), way = Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0; const minv = Array(n + 1).fill(INF), used = Array(n + 1).fill(false);
    do {
      used[j0] = true; const i0 = p[j0]; let delta = INF, j1 = 0;
      for (let j = 1; j <= n; j++) if (!used[j]) {
        const cur = cost[i0 - 1][j - 1] - u[i0] - v[j];
        if (cur < minv[j]) { minv[j] = cur; way[j] = j0; }
        if (minv[j] < delta) { delta = minv[j]; j1 = j; }
      }
      for (let j = 0; j <= n; j++) if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
      j0 = j1;
    } while (p[j0] !== 0);
    do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
  }
  const ans = Array(n); for (let j = 1; j <= n; j++) ans[p[j] - 1] = j - 1;
  return ans; // ans[giocatore] = slot
}
export function score(D) {
  const ps = D.xi.map(id => D.W.players[id]);
  const mine = ps.reduce((s, p, i) => s + ovrAt(p, D.slots[i]), 0);
  const asg = hungarian(ps.map(p => D.slots.map(r => -ovrAt(p, r))));
  const opt = ps.reduce((s, p, k) => s + ovrAt(p, D.slots[asg[k]]), 0);
  const optXi = D.slots.map(() => null); ps.forEach((p, k) => optXi[asg[k]] = p.id);
  return { mine, opt, pct: Math.round(mine / opt * 1000) / 10, avg: Math.round(mine / ps.length), optAvg: Math.round(opt / ps.length), optXi };
}
// la tua squadra del draft come squadra giocabile
export function draftTeam(D, name) {
  const pool = Object.values(D.W.players).filter(p => !D.xi.includes(p.id) && !D.offer.includes(p.id));
  const bench = shuffle(pool).slice(0, 7).map(p => p.id);
  return { id: 0, n: name || 'La tua squadra', sh: 'TUA', reg: 'Kanto', c1: '#f5c400', c2: '#111', crest: 0, rep: 60, pl: [...D.xi, ...bench], xi: D.xi.slice(), bench, tac: { f: D.f, style: 'equilibrato', tempo: 1, line: 1, press: 1 } };
}
export const CHALLENGE = [{ n: 'Sfidante di Bronzo', q: 56 }, { n: 'Sfidante d’Argento', q: 63 }, { n: 'Sfidante d’Oro', q: 69 }, { n: 'Campione della Lega', q: 75 }];
export function rival(D, k) {
  const c = CHALLENGE[k], f = pick(Object.keys(FORMATIONS));
  const ids = [];
  for (const [role] of FORMATIONS[f]) ids.push(mk(D, pickSpecies(role, c.q, 26)).id);
  for (const role of ['POR', 'DC', 'CC', 'ATT', 'ALA', 'TER', 'MED']) ids.push(mk(D, pickSpecies(role, c.q - 6, 26)).id);
  const t = { id: k + 1, n: c.n, sh: c.n.split(' ')[0].slice(0, 3).toUpperCase(), reg: 'Kanto', c1: ['#b87333', '#c0c0c0', '#e6b422', '#7b2cbf'][k], c2: '#111', crest: 2, rep: 60, pl: ids, xi: [], bench: [], tac: { f, style: 'equilibrato', tempo: 1, line: 1, press: 1 } };
  autoPick(D.W, t);
  return t;
}
export function playChallenge(D, k, me) {
  const R = rival(D, k);
  for (const id of me.pl) { const p = D.W.players[id]; p.fit = 100; p.inj = 0; p.ban = 0; }
  const m = new Match(D.W, me, R, { neutral: true, log: true }); m.run();
  const r = m.result(); r.ev = m.ev; r.rival = R; r.ovr = [teamOvr(D.W, me), teamOvr(D.W, R)];
  D.games[k] = r;
  return r;
}
