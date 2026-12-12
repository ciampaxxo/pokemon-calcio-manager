// Nazionale dell'utente nella Coppa dei Tipi: convocati scelti, sostituzioni del vice, partite dell'utente
import fs from 'fs';
import assert from 'assert';
import { initSpecies, SPECIES, TYPES } from '../js/data.js';
import { seed } from '../js/rng.js';
import { makeWorld, ovr, natRole } from '../js/world.js';
import { startCareer, runSlot, prepareSlot, newSeason } from '../js/season.js';
import { TC, team, natPool, userNatId, userSide, userCT, NAT_MIN, NAT_MAX } from '../js/comps.js';
initSpecies(JSON.parse(fs.readFileSync(new URL('../data/pokemon.json', import.meta.url))), {});
seed(77);
const W = makeWorld(77);
// in terza divisione la nazionale è bloccata
const low = W.regions.Kanto.divs[2][0], top = W.regions.Kanto.divs[0][0];
startCareer(W, { name: 'Test', team: low });
assert(!W.inbox.some(m => m.k === 'nat'), 'niente invito fuori dalla prima divisione');
W.user.ct = { s: W.season, ty: 'Erba', pl: [], f: '' };
assert.equal(userCT(W), null, 'scelta ignorata fuori dalla prima divisione');
// in prima divisione si sblocca
W.teams[low].mgr = { n: 'Vice', rep: 40 }; W.user.ct = null;
startCareer(W, { name: 'Test', team: top });
assert(W.inbox.some(m => m.k === 'nat'), 'invito a scegliere la nazionale');
const ty = 'Fuoco';
// convoco solo 10 giocatori, fra cui i peggiori: il vice deve completare
const pool = natPool(W, ty).sort((a, b) => ovr(a) - ovr(b));
const pick = pool.slice(0, 10).map(p => p.id);
W.user.ct = { s: W.season, ty, pl: pick.slice(), f: '4-3-3', style: 'offensivo' };
let mine = 0, pre = 0;
while (W.phase !== 'end') {
  const P = prepareSlot(W);
  if (P.slot[0] === 'T' && P.userFx) { mine++; assert.equal(team(W, userSide(W, P.userFx)).ty, ty); }
  if (W.week === W.calendar.indexOf('T1') - 3) pre = 1;
  runSlot(W);
}
const n = 1000 + TYPES.indexOf(ty), t = team(W, n);
assert(t.mgr && t.mgr.user, 'la nazionale è dell’utente');
assert(t.pl.length >= NAT_MIN && t.pl.length <= NAT_MAX, 'convocati fra 16 e 23: ' + t.pl.length);
assert(pick.every(id => t.pl.includes(id) || W.user.ct.miss.includes(id)), 'i convocati scelti ci sono, o risultano assenti');
assert(W.user.ct.add.length >= NAT_MIN - 10, 'il vice completa la lista');
assert(t.pl.filter(id => W.players[id] && natRole(W.players[id]) === 'POR').length >= 2, 'almeno due portieri');
assert.equal(t.tac.f, '4-3-3'); assert.equal(t.tac.style, 'offensivo');
assert(mine >= 2, 'almeno le due partite del girone: ' + mine);
assert(pre, 'promemoria');
assert(W.inbox.some(m => m.k === 'nat' && /torneo è finito|campioni/.test(m.t)), 'messaggio finale');
assert(W.user.lastAn && (W.user.lastAn.h === n || W.user.lastAn.a === n) || mine < 1, 'analisi della nazionale');
assert((W.user.natHist || []).length === 1);
// nuova stagione: la scelta va rifatta, la nazionale dell'anno prima non è più dell'utente
newSeason(W);
assert.equal(userNatId(W), null);
while (W.phase !== 'end') runSlot(W);
assert(W.nat.every(x => !x.mgr), 'senza scelta nessuna nazionale dell’utente');
console.log('nazionale ok:', t.n, 'partite', mine, 'convocati', t.pl.length, (W.user.natHist[0] || {}).res);
