// Analisi del dopo partita: mappa di calore delle due squadre e rete dei passaggi della tua.
// I dati vengono da analysis() del motore (js/engine.js); ogni squadra attacca verso destra.
import { SPECIES } from './data.js';
import { team, userSide } from './comps.js';
import { esc, crest } from './ui.js';

const PW = 300, PH = 200;
const pitch = inner => `<svg class="anpitch" viewBox="-6 -6 ${PW + 12} ${PH + 12}" role="img">
  <rect x="-6" y="-6" width="${PW + 12}" height="${PH + 12}" rx="6" fill="#1f5a32"/>
  ${inner}
  <g fill="none" stroke="#ffffffaa" stroke-width="1.2"><rect x="0" y="0" width="${PW}" height="${PH}"/><line x1="${PW / 2}" y1="0" x2="${PW / 2}" y2="${PH}"/><circle cx="${PW / 2}" cy="${PH / 2}" r="22"/>
  <rect x="0" y="${PH / 2 - 44}" width="42" height="88"/><rect x="${PW - 42}" y="${PH / 2 - 44}" width="42" height="88"/></g></svg>`;
// x laterale 0-100, y profondità 0-100 (dalla propria porta a quella avversaria)
const P = (x, y) => [y / 100 * PW, x / 100 * PH];

function heatSVG(h, col) {
  const max = Math.max(1, ...h);
  let r = '';
  for (let d = 0; d < 6; d++) for (let l = 0; l < 4; l++) {
    const v = h[d * 4 + l] / max;
    r += `<rect x="${d * PW / 6}" y="${l * PH / 4}" width="${PW / 6}" height="${PH / 4}" fill="${col}" fill-opacity="${(v * .8).toFixed(2)}"/>`;
  }
  return pitch(r);
}
function passSVG(W, a, col) {
  const pl = a.pl, max = Math.max(1, ...a.pass.map(x => x[2]));
  const lines = a.pass.filter(([x, y]) => pl[x] && pl[y]).map(([x, y, n]) => { const [x1, y1] = P(pl[x][0], pl[x][1]), [x2, y2] = P(pl[y][0], pl[y][1]); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#fff" stroke-opacity="${(.25 + .6 * n / max).toFixed(2)}" stroke-width="${(1 + 5 * n / max).toFixed(1)}" stroke-linecap="round"/>`; }).join('');
  const top = Object.entries(pl).sort((x, y) => y[1][2] - x[1][2]).slice(0, 14);
  const maxN = Math.max(1, ...top.map(x => x[1][2]));
  const nodes = top.map(([id, [x, y, n]]) => { const [cx, cy] = P(x, y), p = W.players[id], r = 6 + 6 * n / maxN; return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" stroke="#fff" stroke-width="1.5"/><text x="${cx}" y="${cy + 3.5}" text-anchor="middle" font-size="9" font-weight="700" fill="#fff">${p && p.sh ? p.sh : ''}</text><title>${esc(p ? SPECIES[p.sp].n : '?')}: ${n} azioni</title></g>`; }).join('');
  return pitch(lines + nodes);
}
export function analysisView(W, f, r) {
  const me = userSide(W, f) ?? W.user.team, k = f.a === me ? 1 : 0, H = team(W, f.h), A = team(W, f.a), mine = k ? A : H, opp = k ? H : A;
  const a = r.an;
  const top = Object.entries(a[k].pl).sort((x, y) => y[1][2] - x[1][2]).slice(0, 5).map(([id, v]) => `${esc(W.players[id] ? SPECIES[W.players[id].sp].n : '?')} (${v[2]})`).join(', ');
  const pairs = a[k].pass.slice(0, 3).map(([x, y, n]) => `${esc(W.players[x] ? SPECIES[W.players[x].sp].n : '?')} ↔ ${esc(W.players[y] ? SPECIES[W.players[y].sp].n : '?')} (${n})`).join(', ');
  const zone = h => { const by = [0, 1, 2].map(t => h.slice(t * 8, t * 8 + 8).reduce((s, v) => s + v, 0)); const tot = Math.max(1, by[0] + by[1] + by[2]); return by.map(v => Math.round(v / tot * 100)); };
  const zm = zone(a[k].heat), zo = zone(a[1 - k].heat);
  return `<h3>Analisi: ${esc(H.n)} ${r.hg}-${r.ag} ${esc(A.n)}</h3>
    <p class="mut" style="margin:0">Ogni squadra attacca verso destra. Più il colore è intenso, più azioni sono passate da quella zona.</p>
    <div class="grid g2" style="gap:10px">
      <div><h4 class="row">${crest(mine, 20)} Mappa di calore: ${esc(mine.n)}</h4>${heatSVG(a[k].heat, '#ffd400')}<small class="mut">Difesa ${zm[0]}% · centrocampo ${zm[1]}% · attacco ${zm[2]}%</small></div>
      <div><h4 class="row">${crest(opp, 20)} Mappa di calore: ${esc(opp.n)}</h4>${heatSVG(a[1 - k].heat, '#ff5a5a')}<small class="mut">Difesa ${zo[0]}% · centrocampo ${zo[1]}% · attacco ${zo[2]}%</small></div>
    </div>
    <div><h4>Rete dei passaggi: ${esc(mine.n)}</h4>${passSVG(W, a[k], mine.c1 || '#1f6feb')}
    <small class="mut">I cerchi sono i giocatori nella loro posizione media (il numero è quello di maglia), le linee i passaggi fra loro: più sono spesse, più passaggi. Più coinvolti: ${top || '—'}. Coppie che si sono cercate di più: ${pairs || '—'}.</small></div>`;
}
