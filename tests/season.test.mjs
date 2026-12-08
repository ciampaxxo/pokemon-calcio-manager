import fs from 'fs';
import { initSpecies, SPECIES } from '../js/data.js';
import { seed } from '../js/rng.js';
import { makeWorld, teamOvr } from '../js/world.js';
import { startCareer, runSlot, takeJob, newSeason, userTeam, money } from '../js/season.js';
import { leagueId, sortTable, CL, EL, TC } from '../js/comps.js';
initSpecies(JSON.parse(fs.readFileSync(new URL('../data/pokemon.json', import.meta.url))), {});
seed(777);
const W = makeWorld(777);
const ut = W.teams.find(t => t.reg === 'Galar' && t.div === 1).id;
startCareer(W, { name: 'Test', team: ut });
const N = +(process.argv[2] || 2);
for (let s = 0; s < N; s++) {
  const t0 = Date.now();
  while (W.phase !== 'end') { runSlot(W); const v = W.vac.find(v => !v.pending); if (W.user.team == null && v) { console.log('esonerato, nuovo lavoro', W.teams[v.team].n); takeJob(W, v.team); } }
  const S = W.summary;
  console.log(`--- stagione ${S.s} in ${Date.now() - t0} ms, players ${Object.keys(W.players).length}, json KB ${Math.round(JSON.stringify(W).length / 1024)}`);
  for (const e of S.champs.filter(e => e.c.endsWith(':0')).slice(0, 3)) console.log('campione', e.n, W.teams[e.w].n);
  for (const e of S.euro) console.log('coppa', e.n, (e.w >= 1000 ? W.nat[e.w - 1000] : W.teams[e.w]).n);
  for (const a of S.awards) console.log(a.k, SPECIES[W.players[a.id].sp].n, a.g || '');
  console.log('utente', S.user && { pos: S.user.pos, ok: S.user.ok, conf: Math.round(W.user.conf) }, 'team', W.user.team);
  const bals = W.teams.map(t => t.bal); for (let d = 0; d < 4; d++) { const b = W.teams.filter(t => t.div === d).map(t => t.bal); console.log('div', d, 'bal min/avg/max', Math.round(Math.min(...b)), Math.round(b.reduce((a, c) => a + c) / b.length), Math.round(Math.max(...b))); }
  const sq = W.teams.map(t => t.pl.length); console.log('rosa min/max', Math.min(...sq), Math.max(...sq), 'fa', W.fa.length);
  const u = userTeam(W); if (u) console.log('entrate', JSON.stringify(u.season.inc, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v), 'uscite', JSON.stringify(u.season.exp, (k, v) => typeof v === 'number' ? +v.toFixed(1) : v));
  console.log('inbox', W.inbox.length, 'news', W.news.length);
  newSeason(W);
}
