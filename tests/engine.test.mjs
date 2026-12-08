// Calibrazione del motore: statistiche medie su molte partite simulate.
import fs from 'fs';
import { initSpecies } from '../js/data.js';
import { seed, rnd } from '../js/rng.js';
import { makeWorld, teamOvr } from '../js/world.js';
import { Match } from '../js/engine.js';
initSpecies(JSON.parse(fs.readFileSync(new URL('../data/pokemon.json', import.meta.url))), {});
seed(7); const W = makeWorld(7);
const N = +(process.argv[2] || 1200);
const agg = { n: 0, g: 0, hw: 0, dr: 0, aw: 0, sh: 0, sot: 0, yc: 0, rc: 0, inj: 0, poss: 0, sw: 0, sn: 0 };
const t0 = Date.now();
for (let i = 0; i < N; i++) {
  // stessa divisione e regione, come in campionato
  const a = W.teams[Math.floor(rnd() * W.teams.length)];
  const pool = W.teams.filter(t => t.div === a.div && t.reg === a.reg && t !== a);
  const b = pool[Math.floor(rnd() * pool.length)];
  for (const p of Object.values(W.players)) p.fit = 100;
  const r = new Match(W, a, b, {}).run().result();
  agg.n++; agg.g += r.hg + r.ag; if (r.hg > r.ag) agg.hw++; else if (r.hg < r.ag) agg.aw++; else agg.dr++;
  agg.sh += r.st.sh[0] + r.st.sh[1]; agg.sot += r.st.sot[0] + r.st.sot[1]; agg.yc += r.st.yc[0] + r.st.yc[1]; agg.rc += r.st.rc[0] + r.st.rc[1]; agg.inj += r.inj.length;
  agg.poss += r.st.poss[0] / (r.st.poss[0] + r.st.poss[1]);
  const oa = teamOvr(W, a), ob = teamOvr(W, b);
  if (Math.abs(oa - ob) >= 5) { agg.sn++; if ((oa > ob && r.hg > r.ag) || (ob > oa && r.ag > r.hg)) agg.sw++; }
}
const f = (x, d = 2) => (x / agg.n).toFixed(d);
console.log({ partite: agg.n, gol: f(agg.g), vittCasa: f(agg.hw), pari: f(agg.dr), vittTrasferta: f(agg.aw), tiri: f(agg.sh, 1), inPorta: f(agg.sot, 1), gialli: f(agg.yc), rossi: f(agg.rc), infortuni: f(agg.inj), possessoCasa: f(agg.poss), piuForteDi5Vince: (agg.sw / agg.sn).toFixed(2), msPartita: ((Date.now() - t0) / agg.n).toFixed(2) });
