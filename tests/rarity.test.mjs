// Controlla le regole del mondo, anche dopo qualche stagione: forme con BST >= 400 e leggendari in un solo
// esemplare, copie entro il tetto, rose da 15 al massimo, al massimo 2 leggendari per club.
import fs from 'fs';
import * as D from '../js/data.js';
import { seed } from '../js/rng.js';
import { makeWorld, isUnique, capOf, legCount, SQUAD_MAX, LEG_MAX } from '../js/world.js';
import { startCareer, runSlot, newSeason } from '../js/season.js';
D.initSpecies(JSON.parse(fs.readFileSync(new URL('../data/pokemon.json', import.meta.url))), {});
seed(42); const W = makeWorld(42); startCareer(W, { name: 'Test', team: 0 });
const check = tag => {
  const P = Object.values(W.players).filter(p => !p.retired), c = {};
  for (const p of P) (c[p.sp] ||= []).push(p);
  const dupU = Object.values(c).filter(l => isUnique(l[0].sp) && l.length > 1);
  const over = Object.values(c).filter(l => l.length > capOf(l[0].sp));
  const big = W.teams.filter(t => t.pl.length > SQUAD_MAX).length, legs = W.teams.filter(t => legCount(W, t) > LEG_MAX).length;
  const uniq = D.SPECIES.filter(s => isUnique(s.id) && !s.leg);
  const present = uniq.filter(s => c[s.id]).length;
  console.log(`${tag}: ${P.length} giocatori, ${Object.keys(c).length} forme, uniche presenti ${present}/${uniq.length}, uniche doppie ${dupU.length}, copie oltre il tetto ${over.length}, rose oltre ${SQUAD_MAX} ${big}, club con più di ${LEG_MAX} leggendari ${legs}`);
  if (dupU.length || over.length || big || legs) process.exitCode = 1;
};
check('inizio');
for (let s = 0; s < (+process.argv[2] || 3); s++) { while (W.phase !== 'end') runSlot(W); check('fine stagione ' + W.season); newSeason(W); }
