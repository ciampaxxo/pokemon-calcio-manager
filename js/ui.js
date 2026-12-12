// Mattoni dell'interfaccia: escape, sprite, stemmi, valutazioni, modali, avvisi.
import { SPECIES, TYPE_COL, spriteURL, frameSVG, ROLE_NAME } from './data.js';
import { ovr, ovrAt, natRole, value } from './world.js';
import { team } from './comps.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = s => document.querySelector(s);
export const spName = sp => SPECIES[sp].n.replace(/ \((.+)\)( ★)?$/, ' $1$2');
export const pName = p => spName(p.sp);
export function sprite(sp, cls = '') {
  const s = SPECIES[sp], c1 = TYPE_COL[s.ty[0]] || '#555', c2 = TYPE_COL[s.ty[1]] || c1;
  const u = spriteURL(sp);
  return `<span class="spr ${cls}${s.shy ? ' shy' : ''}" style="background:radial-gradient(circle at 50% 35%,${c1}ee,${c2}99 70%,#0008)">${u ? `<img src="${u}" alt="">` : frameSVG(sp)}</span>`;
}
export const typeTag = t => `<span class="tag ty" style="background:${TYPE_COL[t]}">${esc(t)}</span>`;
export const types = sp => SPECIES[sp].ty.map(typeTag).join(' ');
export const oc = v => v >= 80 ? 'o1' : v >= 70 ? 'o2' : v >= 60 ? 'o3' : v >= 50 ? 'o4' : 'o5';
export const ovrBox = (v, txt) => `<span class="ovr ${oc(typeof v === 'number' ? v : 55)}">${txt ?? v}</span>`;
export const money = v => v == null ? '—' : (Math.abs(v) >= 1 ? (Math.round(v * 100) / 100).toLocaleString('it-IT') + ' M' : Math.round(v * 1000).toLocaleString('it-IT') + ' mila') + ' ₽';
// una cifra in milioni letta da un campo con la sua unità (mila ₽ o milioni di ₽)
export const readMoney = id => Math.max(0, parseFloat(String(document.getElementById(id)?.value || '').replace(',', '.')) || 0) * (document.getElementById(id + 'u')?.value === 'k' ? .001 : 1);
// campo per una cifra: si sceglie l'unità, così si può offrire anche a migliaia di ₽
export function mIn(id, label, v) {
  const k = v < 1;
  const shown = k ? Math.round(v * 1000) : Math.round(v * 1000) / 1000;
  return `<label class="f">${label}<span class="mon"><input type="number" id="${id}" step="any" min="0" inputmode="decimal" value="${shown}"><select id="${id}u"><option value="k"${k ? ' selected' : ''}>mila ₽</option><option value="M"${k ? '' : ' selected'}>M ₽</option></select></span></label>`;
}
export const stars = n => { const s = Math.max(0, Math.min(5, Math.round(n / 12 * 5 * 2) / 2)); return `<span class="stars" title="Potenziale">${'★'.repeat(Math.floor(s))}${s % 1 ? '½' : ''}<span class="mut">${'☆'.repeat(5 - Math.ceil(s))}</span></span>`; };

// lo stemma del club: scudo con i suoi colori, sei disegni diversi
// stemma: forma, disegno, simbolo (anche un Pokémon), sigla e anno di fondazione
export const CREST_SHAPES = [
  'M3 3 H37 V22 C37 34 28 41 20 44 C12 41 3 34 3 22Z',
  'M2 23 A18 20 0 1 0 38 23 A18 20 0 1 0 2 23Z',
  'M3 3 H37 V17 L20 44 L3 17Z',
  'M20 2 L38 12 V34 L20 44 L2 34 V12Z',
  'M7 3 H33 Q37 3 37 7 V30 Q37 36 31 39 L20 44 L9 39 Q3 36 3 30 V7 Q3 3 7 3Z'
];
export const CREST_SHAPE_NAME = ['Scudo', 'Ovale', 'A punta', 'Esagono', 'Francese'];
export const CREST_PAT_NAME = ['Pieno', 'Palo', 'Banda', 'Partito', 'Righe', 'Scaglione', 'Fasce', 'Inquartato'];
export const CREST_SYM = { '': 'Nessuno', star: 'Stella', crown: 'Corona', ball: 'Poké Ball', bolt: 'Fulmine', flame: 'Fiamma', drop: 'Goccia', leaf: 'Foglia', mon: 'Pokémon' };
const SYM = {
  star: '<path d="M20 9 L23 17 L31.5 17.3 L24.8 22.6 L27.2 30.8 L20 26 L12.8 30.8 L15.2 22.6 L8.5 17.3 L17 17Z"/>',
  crown: '<path d="M9 28 L8 13 L14 19 L20 10 L26 19 L32 13 L31 28Z"/>',
  ball: '<circle cx="20" cy="20" r="10"/><path d="M10 20 H30" fill="none"/><circle cx="20" cy="20" r="3.2"/>',
  bolt: '<path d="M23 7 L12 22 H19 L16 33 L28 17 H21Z"/>',
  flame: '<path d="M20 7 C25 14 30 18 29 25 C28 31 24 33 20 33 C15 33 11 30 11 25 C11 20 15 18 15 13 C18 16 18 18 19 20 C21 16 21 11 20 7Z"/>',
  drop: '<path d="M20 7 C25 15 29 20 29 25 A9 9 0 0 1 11 25 C11 20 15 15 20 7Z"/>',
  leaf: '<path d="M10 30 C10 16 19 9 31 9 C31 21 24 30 10 30Z M10 30 L24 16" />'
};
export function crest(t, size = 30) {
  if (!t) return '';
  if (t.nat) return `<svg class="crest" width="${size}" height="${size}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${t.c1}" stroke="#fff" stroke-width="2"/><text x="20" y="25" font-size="12" font-family="Saira Condensed,Arial Narrow" font-weight="800" fill="#fff" text-anchor="middle">${esc(t.sh)}</text></svg>`;
  const c1 = t.c1, c2 = t.c2, cr = t.cr || {}, k = (cr.p ?? (t.crest || 0)) % 8, id = 'cr' + t.id + '_' + size + (cr.p ?? '') + (cr.s ?? '');
  const shape = CREST_SHAPES[(cr.s || 0) % CREST_SHAPES.length];
  const pat = `<rect width="40" height="46" fill="${c1}"/>` + [
    '',
    `<rect x="14" width="12" height="46" fill="${c2}"/>`,
    `<path d="M0 30 L40 6 L40 18 L0 42Z" fill="${c2}"/>`,
    `<rect x="20" width="20" height="46" fill="${c2}"/>`,
    `<rect x="4" width="6" height="46" fill="${c2}"/><rect x="17" width="6" height="46" fill="${c2}"/><rect x="30" width="6" height="46" fill="${c2}"/>`,
    `<path d="M0 14 L20 28 L40 14 L40 24 L20 38 L0 24Z" fill="${c2}"/>`,
    `<rect y="8" width="40" height="6" fill="${c2}"/><rect y="20" width="40" height="6" fill="${c2}"/><rect y="32" width="40" height="6" fill="${c2}"/>`,
    `<rect x="20" width="20" height="22" fill="${c2}"/><rect y="22" width="20" height="24" fill="${c2}"/>`
  ][k];
  let sym = '';
  if (cr.y === 'mon' && cr.m != null && SPECIES[cr.m]) { const u = spriteURL(cr.m); if (u) sym = `<image href="${u}" x="7" y="6" width="26" height="26"/>`; }
  else if (SYM[cr.y]) sym = `<g fill="#fff" stroke="#000" stroke-opacity=".6" stroke-width="1.4" stroke-linejoin="round">${SYM[cr.y]}</g>`;
  const code = cr.h || (sym && size < 40) ? '' : sym
    ? `<text x="20" y="38.5" font-size="7.5" font-family="Saira Condensed,Arial Narrow" font-weight="800" fill="#fff" stroke="#000" stroke-width="1.8" paint-order="stroke" text-anchor="middle">${esc(t.sh)}</text>`
    : `<text x="20" y="22" font-size="10" font-family="Saira Condensed,Arial Narrow" font-weight="800" fill="#fff" stroke="#000" stroke-width="2.2" paint-order="stroke" text-anchor="middle">${esc(t.sh)}</text>`;
  const yr = cr.yr && t.fy && size >= 40 ? `<text x="20" y="${sym ? 6.4 : 32}" font-size="4.6" font-family="Saira Condensed,Arial Narrow" font-weight="700" fill="#fff" stroke="#000" stroke-width="1" paint-order="stroke" text-anchor="middle">${t.fy}</text>` : '';
  return `<svg class="crest" width="${size}" height="${Math.round(size * 1.15)}" viewBox="0 0 40 46"><defs><clipPath id="${id}"><path d="${shape}"/></clipPath></defs><g clip-path="url(#${id})">${pat}</g><path d="${shape}" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2"/>${sym}${code}${yr}</svg>`;
}
// la divisa: maglia con disegno, nei due colori sociali
export const KIT_NAME = ['Tinta unita', 'Strisce', 'Cerchi', 'Metà e metà', 'Fascia', 'Maniche', 'Banda'];
export function kit(t, size = 60) {
  const c1 = t.c1, c2 = t.c2, k = (t.kit || 0) % KIT_NAME.length, id = 'kt' + t.id + '_' + size + k;
  const body = 'M13 4 L7 6 L1 14 L7 19 L10 16 V38 H30 V16 L33 19 L39 14 L33 6 L27 4 Q20 9 13 4Z';
  const pat = [
    '',
    [12, 18, 24].map(x => `<rect x="${x}" width="3.5" height="40" fill="${c2}"/>`).join(''),
    [12, 20, 28].map(y => `<rect y="${y}" width="40" height="4" fill="${c2}"/>`).join(''),
    `<rect x="20" width="20" height="40" fill="${c2}"/>`,
    `<path d="M10 9 L15 4 L32 36 L26 38Z" fill="${c2}"/>`,
    `<path d="M0 0 H11 V40 H0Z M29 0 H40 V40 H29Z" fill="${c2}"/>`,
    `<rect y="17" width="40" height="7" fill="${c2}"/>`
  ][k];
  const trim = `<path d="M13 4 Q20 9 27 4" fill="none" stroke="${k === 0 ? c2 : '#0000'}" stroke-width="2"/>`;
  return `<svg class="kit" width="${size}" height="${size}" viewBox="0 0 40 40"><defs><clipPath id="${id}"><path d="${body}"/></clipPath></defs><g clip-path="url(#${id})"><rect width="40" height="40" fill="${c1}"/>${pat}</g>${trim}<path d="${body}" fill="none" stroke="#000" stroke-opacity=".55" stroke-width="1.2"/></svg>`;
}
// nel tabellone: nome intero, o la sigla sugli schermi stretti
export const boardName = t => `<span class="tnl">${esc(t.n)}</span><span class="tns">${esc(t.sh)}</span>`;
export const tName = (W, id) => { const t = team(W, id); return t ? t.n : '—'; };
export const tLink = (W, id, me) => { const t = team(W, id); if (!t) return '—'; return `<span class="pn" ${t.nat ? '' : `data-act="club" data-id="${id}" style="cursor:pointer"`}>${crest(t, 20)}<b class="${me === id ? 'acc' : ''}">${esc(t.n)}</b></span>`; };

// cosa sa l'allenatore di un giocatore: i propri li conosce, gli altri secondo gli osservatori
export function know(W, p) {
  if (!W.user) return 100;
  if (W.user.team != null && p.team === W.user.team) return 100;
  const t = p.team >= 0 ? W.teams[p.team] : null;
  const reg = t ? t.reg : p.from;
  return W.user.kn[reg] ?? 15;
}
export function ovrShown(W, p, role) {
  const o = role ? ovrAt(p, role) : ovr(p), k = know(W, p);
  if (k >= 60) return ovrBox(o);
  const w = Math.max(2, Math.round((100 - k) / 9));
  const lo = Math.max(1, Math.round((o - w) / 2) * 2), hi = lo + w * 2;
  return ovrBox(o, `${lo}-${hi}`);
}
export const potShown = (W, p) => know(W, p) >= 80 ? stars(p.pot) : '<span class="mut">?</span>';
export const roleTag = r => `<span class="tag" title="${esc(ROLE_NAME[r])}">${r}</span>`;
export function status(p) {
  const s = [];
  if (p.inj) s.push(`<span class="tag" style="background:#5a2420" title="Infortunato">INF ${p.inj}</span>`);
  if (p.ban) s.push(`<span class="tag" style="background:#6b0f0f" title="Squalificato">SQ ${p.ban}</span>`);
  if (p.list) s.push(`<span class="tag" style="background:#173a5a" title="In vendita">€</span>`);
  if (p.mor < 35) s.push(`<span class="tag" style="background:#4a3a10" title="Morale basso">☹</span>`);
  return s.join(' ');
}
export const bar = (v, max = 100, col) => `<div class="bar"><i style="width:${Math.max(0, Math.min(100, v / max * 100))}%;${col ? 'background:' + col : ''}"></i></div>`;
// icone a tratto per il menu (24×24, colore del testo)
const IC = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  inbox: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  notizie: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M8 9h8M8 13h8M8 17h5"/>',
  squadra: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14c2.8 0 5 2 5 5"/>',
  tattiche: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18"/><circle cx="12" cy="12" r="3"/><circle cx="8" cy="7" r="1" fill="currentColor"/><circle cx="16" cy="17" r="1" fill="currentColor"/>',
  allenamento: '<path d="M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"/>',
  giovanili: '<path d="M12 21V11"/><path d="M12 11c0-4 3-6 7-6 0 4-3 6-7 6Z"/><path d="M12 14c0-3-2-5-6-5 0 3 2 5 6 5Z"/>',
  nazionale: '<path d="M5 21V4"/><path d="M5 4h12l-2 4 2 4H5"/>',
  calendario: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  competizioni: '<path d="M8 4h8v5a4 4 0 0 1-8 0Z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8M9 17h6"/>',
  mercato: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
  trattative: '<path d="M4 6h11v8H9l-5 4Z"/><path d="M15 9h5v8l-3-2h-6v-1"/>',
  trasferimenti: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  staff: '<circle cx="12" cy="8" r="3.5"/><path d="M5 21c0-4 3-7 7-7s7 3 7 7"/><path d="m12 14-1.5 3L12 21l1.5-4Z"/>',
  finanze: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V8M17 16v-7"/>',
  societa: '<path d="M3 20h18M5 20V9l7-5 7 5v11"/><path d="M9 20v-5h6v5"/>',
  club: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6Z"/>',
  lavoro: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5h6v2M3 12h18"/>',
  mondo: '<circle cx="12" cy="9" r="5"/><path d="m9 13-2 8 5-3 5 3-2-8"/>',
  impostazioni: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1"/>',
  altro: '<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>'
};
export const icon = k => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k] || IC.altro}</svg>`;
export const fitCol = f => f >= 80 ? 'var(--good)' : f >= 55 ? 'var(--acc)' : 'var(--bad)';

// modale e avvisi
export function modal(html, cls = '') {
  closeModal();
  const m = document.createElement('div');
  m.className = 'modal ' + cls; m.id = 'modal';
  m.innerHTML = `<div class="in" role="dialog" aria-modal="true"><button class="btn sm ghost x" data-act="close" aria-label="Chiudi">✕</button>${html}</div>`;
  // un tocco sullo sfondo chiude, ma non subito dopo l'apertura (il secondo tocco di un doppio clic)
  const at = Date.now();
  m.addEventListener('click', e => { if (e.target === m && Date.now() - at > 400) closeModal(); });
  document.body.appendChild(m);
  return m;
}
export function closeModal() { const m = document.getElementById('modal'); if (m) m.remove(); }
let tt = null;
export function toast(txt, ms = 2600) {
  let el = document.getElementById('toast');
  if (!el) { el = document.createElement('div'); el.id = 'toast'; el.className = 'toast'; document.body.appendChild(el); }
  el.textContent = txt; el.style.display = 'block';
  clearTimeout(tt); tt = setTimeout(() => { el.style.display = 'none'; }, ms);
}
export function sortRows(rows, key, dir) { return rows.slice().sort((a, b) => (a[key] > b[key] ? 1 : a[key] < b[key] ? -1 : 0) * dir); }
export { value };
