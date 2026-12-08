import fs from 'fs';
import { initSpecies, SPECIES } from '../js/data.js';
import { seed } from '../js/rng.js';
import { makeWorld, teamOvr, ovr, natRole } from '../js/world.js';
initSpecies(JSON.parse(fs.readFileSync(new URL('../data/pokemon.json', import.meta.url))), {});
seed(12345);
const t0 = Date.now(); const W = makeWorld(12345);
console.log('teams', W.teams.length, 'players', Object.keys(W.players).length, 'ms', Date.now() - t0, 'json KB', Math.round(JSON.stringify(W).length / 1024));
for (let d = 0; d < 3; d++) { const v = W.teams.filter(t => t.div === d).map(t => teamOvr(W, t)); console.log('div', d + 1, 'XI ovr min/avg/max', Math.min(...v), Math.round(v.reduce((a, b) => a + b) / v.length), Math.max(...v)); }
const t = W.teams[0]; console.log(t.n, t.tac.f, t.xi.map(id => SPECIES[W.players[id].sp].n + ' ' + natRole(W.players[id]) + ' ' + ovr(W.players[id])).join(', '));
const nulls = W.teams.filter(t => t.xi.some(x => x == null)).length; console.log('teams with empty slot', nulls);
