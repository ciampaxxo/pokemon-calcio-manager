// I trofei disegnati: uno stile per ogni regione e uno per ciascuna coppa fra regioni.
import { esc } from './ui.js';

let uid = 0;
const METAL = {
  oro: ['#fff6c4', '#f3cd55', '#b98a17', '#7c5a0a'],
  arg: ['#ffffff', '#dfe5ec', '#9aa6b4', '#5d6875'],
  bro: ['#ffe0c2', '#d79a5c', '#99602d', '#5c3616'],
  acc: ['#c9d0d8', '#7f8a96', '#4c5560', '#2c3238']
};
// una divisione più bassa vale un metallo meno prezioso
const DIV_METAL = ['oro', 'arg', 'bro', 'acc'];
function defs(k, id) {
  const m = METAL[k];
  return `<linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${m[2]}"/><stop offset=".28" stop-color="${m[0]}"/><stop offset=".55" stop-color="${m[1]}"/><stop offset="1" stop-color="${m[3]}"/></linearGradient>`;
}
// zoccolo comune: legno o marmo scuro con la targhetta
const base = (a, col = '#2a2a30') => `<path d="M16 70h32l3 9H13z" fill="${col}"/><path d="M13 79h38v3H13z" fill="#16161a"/><rect x="25" y="72.5" width="14" height="4" rx="1" fill="${a}"/>`;
const stem = (m, y1, y2, w = 4) => `<rect x="${32 - w / 2}" y="${y1}" width="${w}" height="${y2 - y1}" fill="${m}"/>`;
const foot = (m, y) => `<path d="M24 ${y}h16l3 ${70 - y}H21z" fill="${m}"/>`;
const shine = (d) => `<path d="${d}" fill="#fff" opacity=".35"/>`;

// ---------- disegni: (m) metallo principale, (a) oro per i dettagli ----------
const D = {
  // Kanto: coppa del campionato alta e slanciata con la stella; coppa con il crisantemo
  kanto_L: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 40, 62, 5)}<path d="M13 8h38c0 17-8 28-19 32C21 36 13 25 13 8z" fill="${m}"/><ellipse cx="32" cy="8" rx="19" ry="3" fill="${a}"/><circle cx="32" cy="22" r="7" fill="#1b1b22" opacity=".55"/>${star(32, 22, 5.5, a)}${shine('M17 11c1 9 4 16 8 21l-2 1c-4-5-7-12-8-22z')}`,
  kanto_C: (m, a) => `${base(a)}${foot(m, 60)}${stem(m, 50, 60, 6)}<path d="M18 22h28v8c0 12-6 20-14 20s-14-8-14-20z" fill="${m}"/><path d="M18 26c-7 0-9 10-2 13M46 26c7 0 9 10 2 13" stroke="${m}" stroke-width="3" fill="none"/><path d="M20 22c0-6 5-10 12-10s12 4 12 10z" fill="${m}"/><circle cx="32" cy="10" r="3" fill="${a}"/>${chrys(32, 35, 6, a)}`,
  // Johto: lacca rossa e oro, il portale torii in cima; la coppa da sakè cerimoniale
  johto_L: (m, a) => `${base(a, '#3a1414')}${foot('#8e1b1b', 62)}<rect x="27" y="26" width="10" height="36" fill="#b3261e"/><rect x="27" y="26" width="10" height="3" fill="${a}"/><rect x="27" y="58" width="10" height="3" fill="${a}"/><circle cx="32" cy="43" r="4.5" fill="${m}" stroke="${a}" stroke-width="1"/><path d="M14 10c6 2 30 2 36 0l-2 5H16z" fill="#b3261e"/><rect x="17" y="17" width="30" height="3" fill="#b3261e"/><rect x="20" y="15" width="3" height="12" fill="#b3261e"/><rect x="41" y="15" width="3" height="12" fill="#b3261e"/><path d="M14 10c6 2 30 2 36 0" stroke="${a}" stroke-width="1.5" fill="none"/>`,
  johto_C: (m, a) => `${base(a, '#3a1414')}${foot('#8e1b1b', 62)}<path d="M26 40h12l-2 22h-8z" fill="#8e1b1b"/><path d="M8 28h48c-2 9-12 14-24 14S10 37 8 28z" fill="#b3261e"/><ellipse cx="32" cy="28" rx="24" ry="4" fill="${a}"/><ellipse cx="32" cy="28" rx="21" ry="3" fill="#c9302c"/>${sakura(32, 34, 4, '#ffd6e4')}`,
  // Hoenn: il mare del sud, un'onda che si arriccia; la conchiglia
  hoenn_L: (m, a) => `${base(a, '#10304a')}${foot(m, 62)}${stem(m, 44, 62, 5)}<path d="M14 44c0-18 12-32 30-32 6 0 8 6 3 8-8 2-12 8-8 13 2 3 8 2 9-2 4 6 0 13-6 13z" fill="#2f8fd6"/><path d="M18 42c1-14 10-25 24-27-10 4-16 13-17 27z" fill="#bfe6ff" opacity=".7"/><path d="M14 44h30" stroke="${a}" stroke-width="2"/><circle cx="44" cy="14" r="1.5" fill="#fff"/><circle cx="48" cy="17" r="1" fill="#fff"/>`,
  hoenn_C: (m, a) => `${base(a, '#10304a')}${foot(m, 62)}${stem(m, 52, 62, 5)}<path d="M32 10c12 6 18 18 16 30-1 7-8 12-16 12s-15-5-16-12c-2-12 4-24 16-30z" fill="#ffd8c2"/><path d="M32 10c-3 10-3 30 0 42M32 10c4 10 9 22 10 36M32 10c-4 10-9 22-10 36" stroke="#e59a7b" stroke-width="1.4" fill="none"/><path d="M16 40c5 4 27 4 32 0" stroke="${a}" stroke-width="2" fill="none"/>`,
  // Sinnoh: il nord innevato, una guglia di cristallo; il fiocco di neve
  sinnoh_L: (m, a) => `${base(a, '#1f2f45')}${foot(m, 62)}<path d="M32 6l9 20-3 36H26l-3-36z" fill="#9fd8ff" opacity=".85"/><path d="M32 6l-9 20h18z" fill="#e6f7ff"/><path d="M32 6v56M23 26l9 4 9-4" stroke="#fff" stroke-width=".8" fill="none" opacity=".8"/><path d="M24 58h16" stroke="${a}" stroke-width="2"/>`,
  sinnoh_C: (m, a) => `${base(a, '#1f2f45')}${foot(m, 62)}${stem(m, 46, 62, 4)}<circle cx="32" cy="26" r="20" fill="#cfefff" opacity=".35" stroke="${m}" stroke-width="2"/>${flake(32, 26, 15, '#ffffff')}<circle cx="32" cy="26" r="3" fill="${a}"/>`,
  // Unima: coppa del campionato moderna con il pallone; coppa d'argento a due anse con il coperchio
  unima_L: (m, a) => `${base(a)}${foot(m, 62)}<path d="M26 62l2-22h8l2 22z" fill="${m}"/><path d="M16 14l8 26h16l8-26-8 6-8-10-8 10z" fill="${m}"/>${ball(32, 22, 7)}<path d="M24 40h16" stroke="${a}" stroke-width="2"/>`,
  unima_C: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 48, 62, 6)}<path d="M18 14h28c0 20-5 34-14 34S18 34 18 14z" fill="${m}"/><path d="M18 18C6 18 6 36 22 38M46 18c12 0 12 18-4 20" stroke="${m}" stroke-width="3.5" fill="none"/><ellipse cx="32" cy="14" rx="14" ry="2.5" fill="${a}"/><path d="M21 14c0-5 5-8 11-8s11 3 11 8z" fill="${m}"/><path d="M29 6l3-4 3 4z" fill="${a}"/><path d="M20 28h24M21 33h22" stroke="${a}" stroke-width="1.5"/>${shine('M21 17c0 10 2 20 6 26l-2 1c-4-6-6-16-6-27z')}`,
  // Kalos: l'esagono del campionato; il vaso alto della coppa
  kalos_L: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 50, 62, 6)}<path d="M32 6l20 11v22L32 50 12 39V17z" fill="${m}"/><path d="M32 13l14 7.5v15L32 43l-14-7.5v-15z" fill="none" stroke="${a}" stroke-width="2"/><path d="M32 13v30M18 20.5l28 15M46 20.5l-28 15" stroke="#fff" stroke-width=".8" opacity=".6"/>`,
  kalos_C: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 50, 62, 5)}<path d="M24 16h16c4 8 6 18 4 26-2 6-6 8-12 8s-10-2-12-8c-2-8 0-18 4-26z" fill="${m}"/><path d="M24 20c-8-2-10 10-2 14M40 20c8-2 10 10 2 14" stroke="${m}" stroke-width="2.5" fill="none"/><path d="M23 30h18" stroke="${a}" stroke-width="3"/><path d="M26 16c0-5 3-8 6-8s6 3 6 8z" fill="${m}"/><circle cx="32" cy="6" r="2" fill="${a}"/>`,
  // Alola: il totem intagliato nel legno con la sfera; la tavola da surf con la ghirlanda di fiori
  alola_L: (m, a) => `${base(a, '#3b2412')}<path d="M24 62h16l2 8H22z" fill="#6b3f1d"/><rect x="24" y="22" width="16" height="40" rx="3" fill="#8b5a2b"/><rect x="24" y="30" width="16" height="2" fill="#5a3415"/><rect x="24" y="46" width="16" height="2" fill="#5a3415"/><circle cx="28.5" cy="38" r="2" fill="#f1e2c6"/><circle cx="35.5" cy="38" r="2" fill="#f1e2c6"/><path d="M28 42h8" stroke="#f1e2c6" stroke-width="1.5"/><path d="M28 54l4-3 4 3" stroke="#f1e2c6" stroke-width="1.5" fill="none"/><circle cx="32" cy="14" r="8" fill="${m}"/>${hibiscus(40, 26, 4)}`,
  alola_C: (m, a) => `${base(a, '#3b2412')}${foot('#6b3f1d', 64)}<path d="M32 4c8 10 9 40 4 60h-8C23 44 24 14 32 4z" fill="${m}"/><path d="M32 6v56" stroke="#2fb8c9" stroke-width="2.5"/><ellipse cx="32" cy="44" rx="12" ry="4" fill="none" stroke="#ff6f91" stroke-width="3" stroke-dasharray="2 1.5"/>${hibiscus(23, 44, 3)}`,
  // Galar: la coppa del campionato con la corona d'oro; la coppa dalle grandi anse con i nastri
  galar_L: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 46, 62, 6)}<path d="M18 22h28c0 14-6 24-14 24s-14-10-14-24z" fill="${m}"/><path d="M18 26c-6-2-8 6-3 9M46 26c6-2 8 6 3 9" stroke="${a}" stroke-width="2.5" fill="none"/><path d="M20 20l2-10 5 6 5-9 5 9 5-6 2 10z" fill="${a}"/><circle cx="32" cy="7" r="1.6" fill="#6b3fa0"/><rect x="20" y="19" width="24" height="3" fill="${a}"/>${shine('M21 25c0 8 2 14 6 18l-2 1c-4-4-6-11-6-19z')}`,
  galar_C: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 48, 62, 5)}<path d="M20 20h24c0 16-5 28-12 28s-12-12-12-28z" fill="${m}"/><path d="M20 22C10 14 8 30 21 34M44 22c10-8 12 8-1 12" stroke="${m}" stroke-width="3" fill="none"/><path d="M22 20c0-5 4-8 10-8s10 3 10 8z" fill="${m}"/><path d="M30 12l2-6 2 6z" fill="${m}"/><path d="M21 22c-3 8-1 16 2 22M43 22c3 8 1 16-2 22" stroke="#6b3fa0" stroke-width="2" fill="none"/><path d="M22 22c-2 8 0 14 3 20M42 22c2 8 0 14-3 20" stroke="#f3cd55" stroke-width="1" fill="none"/>`,
  // Paldea: la coppa del campionato dalla bocca larga; la coppa con la corona sul coperchio
  paldea_L: (m, a) => `${base(a)}${foot(m, 62)}<path d="M28 62l1-18h6l1 18z" fill="${m}"/><path d="M12 12h40l-4 20c-2 8-9 12-16 12s-14-4-16-12z" fill="${m}"/><ellipse cx="32" cy="12" rx="20" ry="3" fill="${a}"/><path d="M15 22h34" stroke="${a}" stroke-width="2"/><path d="M28 44h8" stroke="${a}" stroke-width="2"/>`,
  paldea_C: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 50, 62, 5)}<path d="M20 24h24c0 14-5 26-12 26s-12-12-12-26z" fill="${m}"/><path d="M20 26c-8 0-9 12-1 14M44 26c8 0 9 12 1 14" stroke="${m}" stroke-width="3" fill="none"/><path d="M22 24c0-5 4-8 10-8s10 3 10 8z" fill="${m}"/><path d="M24 15l2-7 3 4 3-6 3 6 3-4 2 7z" fill="${a}"/><circle cx="32" cy="35" r="4" fill="${a}"/><circle cx="32" cy="35" r="2" fill="#2f6fd6"/>`,
  // Insubria: la coppa con lo scudo d'oro; la coppa alta e slanciata con la rosetta
  insubria_L: (m, a) => `${base(a)}${foot(m, 62)}<path d="M29 62c-1-6 4-8 2-14s3-8 2-12h-4c0 4-4 6-2 12s-3 8-2 14z" fill="${m}"/><path d="M14 10h36c0 14-7 24-18 26-11-2-18-12-18-26z" fill="${m}"/><ellipse cx="32" cy="10" rx="18" ry="3" fill="${a}"/><path d="M27 16h10v6c0 4-2 6-5 8-3-2-5-4-5-8z" fill="${a}" stroke="#7c5a0a" stroke-width=".6"/>${star(32, 21.5, 3, "#fff")}${shine('M18 13c1 9 5 16 10 20l-2 1c-5-4-9-11-10-21z')}`,
  insubria_C: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 40, 62, 4)}<path d="M23 12h18c1 12-2 24-9 28-7-4-10-16-9-28z" fill="${m}"/><path d="M24 12c0-4 4-7 8-7s8 3 8 7z" fill="${m}"/><circle cx="32" cy="4" r="1.8" fill="${a}"/><path d="M23 16c-6 0-7 9-1 11M41 16c6 0 7 9 1 11" stroke="${m}" stroke-width="2" fill="none"/>${rosette(32, 26, 5, a)}<path d="M29 31l-3 9M35 31l3 9" stroke="#2f6fd6" stroke-width="2"/><path d="M30 31l-1 9M34 31l1 9" stroke="#f3cd55" stroke-width="2"/>`,
  // coppe fra regioni: la coppa dalle grandi orecchie; la coppa alta con i petali sul plinto giallo; il trofeo dorato con le due figure che reggono il globo
  CL: (m, a) => `<path d="M18 74h28l2 6H16z" fill="${m}"/><path d="M25 64h14l3 10H22z" fill="${m}"/><rect x="29" y="50" width="6" height="14" fill="${m}"/><path d="M26 50h12l-1-3H27z" fill="${a}"/><path d="M21 8h22c1 10 0 18-2 24-2 7-5 12-9 15-4-3-7-8-9-15-2-6-3-14-2-24z" fill="${m}"/><ellipse cx="32" cy="8" rx="11" ry="2.4" fill="${m}" stroke="#5d6875" stroke-width=".6"/><path d="M21 10C2 4 0 34 18 38c4 1 6-1 6-3M43 10c19-6 21 24 3 28-4 1-6-1-6-3" stroke="${m}" stroke-width="4.5" fill="none" stroke-linecap="round"/><path d="M21 10C6 7 5 31 19 34M43 10c15-3 16 21 2 24" stroke="#fff" stroke-width="1" fill="none" opacity=".5"/>${shine('M24 11c0 12 2 22 6 30l-2 1c-4-8-6-18-6-31z')}`,
  EL: (m, a) => `<path d="M14 70h36l2 10H12z" fill="#e0b400"/><path d="M14 70h36v2H14z" fill="#fff3a0"/><path d="M24 62h16l2 8H22z" fill="${m}"/><path d="M29 36h6l1 26h-8z" fill="${m}"/><path d="M27 36h10l-1-3h-8z" fill="${a}"/><path d="M32 33c-9-1-16-8-18-26 5 3 9 4 11 10 0-6 3-11 7-15 4 4 7 9 7 15 2-6 6-7 11-10-2 18-9 25-18 26z" fill="${m}"/><path d="M25 17c1 7 3 12 7 16M39 17c-1 7-3 12-7 16M32 2v31" stroke="#fff" stroke-width=".8" fill="none" opacity=".6"/>`,
  TC: (m, a) => `<path d="M17 72h30l2 8H15z" fill="${m}"/><path d="M16 74h32v2H16zM17 78h30v1.6H17z" fill="#1f8f4e"/><path d="M22 72c0-6 4-10 6-16 1-4-1-8-5-12-4-5-5-11-2-16M42 72c0-6-4-10-6-16-1-4 1-8 5-12 4-5 5-11 2-16" stroke="${m}" stroke-width="5.5" fill="none" stroke-linecap="round"/><path d="M27 70c1-8 5-12 5-20M37 70c-1-8-5-12-5-20" stroke="${m}" stroke-width="3" fill="none" opacity=".9"/><circle cx="32" cy="18" r="12" fill="${m}"/><path d="M22 14c4 2 6 0 9 2s3 6 7 5M24 24c3-2 5 0 8-1M34 9c2 2 5 2 7 4" stroke="#7c5a0a" stroke-width="1.2" fill="none" opacity=".7"/><path d="M20 18h24M32 6v24" stroke="#7c5a0a" stroke-width=".6" opacity=".4"/>${shine('M25 11c-3 3-4 7-3 11l-1.5.5c-1-5 1-9 4.5-12z')}`,
  generic: (m, a) => `${base(a)}${foot(m, 62)}${stem(m, 46, 62, 5)}<path d="M18 14h28c0 18-6 32-14 32s-14-14-14-32z" fill="${m}"/><path d="M18 18c-8 0-8 14 2 16M46 18c8 0 8 14-2 16" stroke="${m}" stroke-width="3" fill="none"/>`
};
// motivi decorativi
function chrys(x, y, r, c) { let s = ''; for (let i = 0; i < 16; i++) { const g = i * Math.PI / 8; s += `<ellipse cx="${(x + Math.cos(g) * r * .6).toFixed(1)}" cy="${(y + Math.sin(g) * r * .6).toFixed(1)}" rx="${(r * .42).toFixed(1)}" ry="${(r * .16).toFixed(1)}" transform="rotate(${i * 22.5} ${(x + Math.cos(g) * r * .6).toFixed(1)} ${(y + Math.sin(g) * r * .6).toFixed(1)})" fill="${c}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="${(r * .3).toFixed(1)}" fill="${c}"/>`; }
function sakura(x, y, r, c) { let s = ''; for (let i = 0; i < 5; i++) { const g = (i * 72 - 90) * Math.PI / 180; s += `<circle cx="${(x + Math.cos(g) * r * .6).toFixed(1)}" cy="${(y + Math.sin(g) * r * .6).toFixed(1)}" r="${(r * .48).toFixed(1)}" fill="${c}"/>`; } return s + `<circle cx="${x}" cy="${y}" r="${(r * .25).toFixed(1)}" fill="#f2b705"/>`; }
function hibiscus(x, y, r) { let s = ''; for (let i = 0; i < 5; i++) { const g = (i * 72 - 90) * Math.PI / 180; s += `<circle cx="${(x + Math.cos(g) * r * .6).toFixed(1)}" cy="${(y + Math.sin(g) * r * .6).toFixed(1)}" r="${(r * .55).toFixed(1)}" fill="#ff4f6d"/>`; } return s + `<circle cx="${x}" cy="${y}" r="${(r * .25).toFixed(1)}" fill="#ffd400"/>`; }
function flake(x, y, r, c) { let s = ''; for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3, ex = x + Math.cos(g) * r, ey = y + Math.sin(g) * r, mx = x + Math.cos(g) * r * .6, my = y + Math.sin(g) * r * .6; s += `<path d="M${x} ${y}L${ex.toFixed(1)} ${ey.toFixed(1)}M${mx.toFixed(1)} ${my.toFixed(1)}l${(Math.cos(g + .8) * 4).toFixed(1)} ${(Math.sin(g + .8) * 4).toFixed(1)}M${mx.toFixed(1)} ${my.toFixed(1)}l${(Math.cos(g - .8) * 4).toFixed(1)} ${(Math.sin(g - .8) * 4).toFixed(1)}"/>`; } return `<g stroke="${c}" stroke-width="1.8" stroke-linecap="round">${s}</g>`; }
function ball(x, y, r) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#333" stroke-width=".8"/><path d="M${x} ${y - r * .45}l${r * .43} ${r * .31}-${r * .16} ${r * .5}h-${r * .54}l-${r * .16}-${r * .5}z" fill="#222"/>`; }
function rosette(x, y, r, a) { return `<circle cx="${x}" cy="${y}" r="${r}" fill="${a}"/><circle cx="${x}" cy="${y}" r="${r * .66}" fill="#2f6fd6"/><circle cx="${x}" cy="${y}" r="${r * .33}" fill="#fff"/>`; }
function star(x, y, r, c) { const p = []; for (let i = 0; i < 10; i++) { const g = (i * 36 - 90) * Math.PI / 180, q = i % 2 ? r * .45 : r; p.push(`${(x + Math.cos(g) * q).toFixed(1)},${(y + Math.sin(g) * q).toFixed(1)}`); } return `<polygon points="${p.join(' ')}" fill="${c}"/>`; }

const STYLE_NAME = {
  Kanto: 'coppe classiche di Kanto', Johto: 'lacca e oro di Johto', Hoenn: 'onde e conchiglie di Hoenn', Sinnoh: 'cristalli di ghiaccio di Sinnoh',
  Unima: 'stile metropolitano di Unima', Kalos: 'l’esagono di Kalos', Alola: 'legno e fiori di Alola', Galar: 'la corona di Galar', Paldea: 'stile reale di Paldea', Insubria: 'stile classico dell’Insubria'
};
// il disegno giusto per una competizione: id 'L:regione:divisione', 'C:regione', 'E:CL', 'E:EL', 'T'
export function trophyKey(cid) {
  const [k, reg, d] = String(cid).split(':');
  if (cid === 'E:CL') return { k: 'CL', m: 'arg' };
  if (cid === 'E:EL') return { k: 'EL', m: 'arg' };
  if (cid === 'T') return { k: 'TC', m: 'oro' };
  const r = (reg || '').toLowerCase();
  if (k === 'L' && D[r + '_L']) return { k: r + '_L', m: DIV_METAL[+d || 0] || 'acc' };
  if (k === 'C' && D[r + '_C']) return { k: r + '_C', m: 'arg' };
  return { k: 'generic', m: 'oro' };
}
export const trophyStyle = reg => STYLE_NAME[reg] || '';
export function trophy(cid, size = 48, title = '') {
  const { k, m } = trophyKey(cid), id = 'tm' + (++uid), ia = 'ta' + uid;
  const M = `url(#${id})`, Au = `url(#${ia})`;
  return `<svg class="trophy" width="${Math.round(size * 64 / 84)}" height="${size}" viewBox="0 0 64 84" role="img"${title ? ` aria-label="${esc(title)}"` : ''}><defs>${defs(m, id)}${defs('oro', ia)}</defs>${title ? `<title>${esc(title)}</title>` : ''}${D[k](M, Au)}</svg>`;
}
// bacheca: un trofeo per competizione con il numero di vittorie e le stagioni
export function cabinet(list, opt = {}) {
  if (!list.length) return `<p class="mut" style="margin:0">${opt.empty || 'Ancora nessun trofeo.'}</p>`;
  const by = new Map();
  for (const e of list) { const g = by.get(e.c) || { c: e.c, n: e.n, s: [] }; g.s.push(e.s); by.set(e.c, g); }
  const order = c => c === 'E:CL' ? 0 : c === 'T' ? 1 : c === 'E:EL' ? 2 : c.startsWith('L:') ? 3 + +c.split(':')[2] : c.startsWith('C:') ? 3.5 : 9;
  return `<div class="cabinet">${[...by.values()].sort((a, b) => order(a.c) - order(b.c)).map(g => `<div class="tro">${trophy(g.c, opt.size || 64, g.n)}${g.s.length > 1 ? `<span class="x">×${g.s.length}</span>` : ''}<b>${esc(g.n)}</b><small class="mut">${g.s.map(s => 'S' + s).join(' · ')}</small></div>`).join('')}</div>`;
}
