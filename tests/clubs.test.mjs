// Strutture e club fondato: cantieri della CPU, manutenzione, club nuovo in ultima divisione
import fs from 'fs';
import assert from 'assert';
import { initSpecies, SPECIES } from '../js/data.js';
import { seed } from '../js/rng.js';
import { makeWorld, teamOvr, foundClub, weakestLast, DIVS, SQUAD_MAX, recount, isUnique } from '../js/world.js';
import { startCareer, runSlot, newSeason, userTeam } from '../js/season.js';
import { FAC_KEYS, canBuild, startProj, facCost, ensureFac } from '../js/facilities.js';
import { pack, unpack } from '../js/store.js';
initSpecies(JSON.parse(fs.readFileSync(new URL('../data/pokemon.json', import.meta.url))), {});
seed(4242);
const W = makeWorld(4242);
for (const t of W.teams) for (const k of FAC_KEYS) assert(t.fac[k] >= 1 && t.fac[k] <= 5, 'livelli iniziali');
const old = weakestLast(W, 'Hoenn'), oldPl = old.pl.slice();
const r = foundClub(W, { reg: 'Hoenn', n: 'Prova FC', sh: 'PRV', city: 'Ciclamipoli', sn: 'Arena Prova', c1: '#ff0000', c2: '#ffffff', kit: 2, fy: 2026, cr: { s: 3, p: 6, y: 'mon', m: 25, yr: 1 } });
const t = r.t;
assert.equal(t.id, old.id); assert.equal(t.div, DIVS - 1); assert.equal(t.stad, 3000);
assert(oldPl.every(id => W.players[id].team === -1 && W.fa.includes(id)), 'vecchi giocatori svincolati');
assert(t.pl.length === 15 && t.pl.length <= SQUAD_MAX, 'rosa di 15');
assert(t.pl.every(id => !SPECIES[W.players[id].sp].leg), 'niente leggendari nella rosa iniziale');
console.log('fondato', t.n, 'al posto di', r.old, 'forza', teamOvr(W, t), 'girone', W.regions.Hoenn.divs[DIVS - 1].map(id => teamOvr(W, W.teams[id])).sort((a, b) => b - a).join(' '));
startCareer(W, { name: 'Test', team: t.id, founded: r.old });
assert(/promozione/.test(W.user.obj.txt), 'obiettivo dei fondatori');
// l'utente avvia un cantiere
assert.equal(canBuild(t, 'st'), facCost('st', 2) > t.bal ? 'Budget insufficiente' : null);
t.bal += 10; startProj(t, 'tr'); assert(canBuild(t, 'md'), 'un cantiere per volta');
const lv0 = W.teams.reduce((s, x) => s + FAC_KEYS.reduce((a, k) => a + x.fac[k], 0), 0);
for (let s = 0; s < 2; s++) {
  while (W.phase !== 'end') runSlot(W);
  const C = recount(W), dup = Object.entries(C).filter(([k, n]) => isUnique(+k.slice(1)) && n > 1).length;
  assert.equal(dup, 0, 'uniche doppie');
  console.log(`stagione ${W.season}: utente ${userTeam(W)?.n} div ${userTeam(W)?.div} pos ${W.summary.user?.pos}, palestra ${t.fac.tr}, saldo ${t.bal.toFixed(1)}, cantieri aperti ${W.teams.filter(x => x.proj).length}`);
  const tx = W.tx.filter(e => e.s === W.season), loans = tx.filter(e => e.k === 'l').length;
  assert(tx.filter(e => e.k === 't').length > 100, 'mercato attivo fra i club');
  console.log('prestiti', loans, 'rientri', tx.filter(e => e.k === 'r').length, 'retired', tx.filter(e => e.k === 'l' && W.players[e.p]?.retired).length, 'gone', tx.filter(e => e.k === 'l' && !W.players[e.p]).length);
  assert(loans > 0 && tx.filter(e => e.k === 'r').length === loans, 'i prestiti tornano a fine stagione');
  assert(Object.values(W.players).every(p => !p.loan), 'nessun prestito aperto dopo la stagione');
  assert(W.teams.every(x => x.pl.length <= SQUAD_MAX), 'rose entro 24');
  newSeason(W);
  assert(W.user.tb >= 0 && W.user.wb > 0, 'budget della dirigenza');
}
const lv1 = W.teams.reduce((s, x) => s + FAC_KEYS.reduce((a, k) => a + x.fac[k], 0), 0);
console.log('livelli totali delle strutture', lv0, '→', lv1);
assert(t.fac.tr === 2, 'cantiere completato');
assert(lv1 > lv0, 'la CPU costruisce');
for (let d = 0; d < DIVS; d++) { const ts = W.teams.filter(x => x.div === d); console.log('div', d, FAC_KEYS.map(k => k + ' ' + (ts.reduce((a, x) => a + x.fac[k], 0) / ts.length).toFixed(1)).join(' · '), 'saldo medio', (ts.reduce((a, x) => a + x.bal, 0) / ts.length).toFixed(0)); }
// salvataggio vecchio senza le nuove strutture
const o = JSON.parse(pack(W)); for (const x of o.W.teams) { x.fac = { st: 2, tr: 3, yo: 2 }; delete x.proj; delete x.sn; }
const W2 = unpack(JSON.stringify(o));
assert(W2.teams.every(x => FAC_KEYS.every(k => x.fac[k] >= 1) && x.proj === null && x.sn), 'migrazione');
console.log('ok');
