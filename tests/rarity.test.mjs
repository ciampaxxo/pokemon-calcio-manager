// Controlla che nessuna linea evolutiva superi il suo tetto e che i leggendari siano unici, anche dopo qualche stagione.
import fs from 'fs';
import * as D from '../js/data.js';
import { seed } from '../js/rng.js';
import { makeWorld, famKey, famCap } from '../js/world.js';
import { startCareer, runSlot, newSeason } from '../js/season.js';
D.initSpecies(JSON.parse(fs.readFileSync(new URL('../data/pokemon.json', import.meta.url))), {});
seed(42); const W = makeWorld(42); startCareer(W, { name: 'Test', team: 0 });
const check = tag => {
  const P = Object.values(W.players).filter(p => !p.retired), c = {};
  for (const p of P) { const k = famKey(p.sp); (c[k] ||= []).push(p); }
  const over = Object.values(c).filter(l => l.length > famCap(l[0].sp));
  const leg = Object.values(c).filter(l => D.SPECIES[l[0].sp].leg && l.length > 1);
  console.log(`${tag}: ${P.length} giocatori, ${new Set(P.map(p => p.sp)).size} specie, linee sopra il tetto ${over.length}, leggendari doppi ${leg.length}`);
  if (leg.length) process.exitCode = 1;
};
check('inizio');
for (let s = 0; s < (+process.argv[2] || 3); s++) { while (W.phase !== 'end') runSlot(W); check('fine stagione ' + W.season); newSeason(W); }
