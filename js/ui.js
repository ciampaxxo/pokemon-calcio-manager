// Mattoni dell'interfaccia: escape, sprite, stemmi, valutazioni, modali, avvisi.
import { SPECIES, TYPE_COL, spriteURL, ROLE_NAME } from './data.js';
import { ovr, ovrAt, natRole, value } from './world.js';
import { team } from './comps.js';

export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = s => document.querySelector(s);
export const spName = sp => SPECIES[sp].n.replace(/ \((.+)\)$/, ' $1');
export const pName = p => spName(p.sp);
export function sprite(sp, cls = '') {
  const s = SPECIES[sp], c1 = TYPE_COL[s.ty[0]] || '#555', c2 = TYPE_COL[s.ty[1]] || c1;
  const u = spriteURL(sp);
  return `<span class="spr ${cls}" style="background:radial-gradient(circle at 50% 35%,${c1}ee,${c2}99 70%,#0008)">${u ? `<img src="${u}" alt="">` : ''}</span>`;
}
export const typeTag = t => `<span class="tag ty" style="background:${TYPE_COL[t]}">${esc(t)}</span>`;
export const types = sp => SPECIES[sp].ty.map(typeTag).join(' ');
export const oc = v => v >= 80 ? 'o1' : v >= 70 ? 'o2' : v >= 60 ? 'o3' : v >= 50 ? 'o4' : 'o5';
export const ovrBox = (v, txt) => `<span class="ovr ${oc(typeof v === 'number' ? v : 55)}">${txt ?? v}</span>`;
export const money = v => v == null ? '—' : (Math.abs(v) >= 1 ? (Math.round(v * 10) / 10).toLocaleString('it-IT') + ' M' : Math.round(v * 1000).toLocaleString('it-IT') + ' k') + ' ₽';
export const stars = n => { const s = Math.max(0, Math.min(5, Math.round(n / 12 * 5 * 2) / 2)); return `<span class="stars" title="Potenziale">${'★'.repeat(Math.floor(s))}${s % 1 ? '½' : ''}<span class="mut">${'☆'.repeat(5 - Math.ceil(s))}</span></span>`; };

// lo stemma del club: scudo con i suoi colori, sei disegni diversi
export function crest(t, size = 30) {
  if (!t) return '';
  if (t.nat) return `<svg class="crest" width="${size}" height="${size}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${t.c1}" stroke="#fff" stroke-width="2"/><text x="20" y="25" font-size="12" font-family="Saira Condensed,Arial Narrow" font-weight="700" fill="#fff" text-anchor="middle">${esc(t.sh)}</text></svg>`;
  const c1 = t.c1, c2 = t.c2, k = (t.crest || 0) % 6, id = 'cr' + t.id + '_' + size;
  const pat = [
    `<rect x="0" y="0" width="40" height="46" fill="${c1}"/>`,
    `<rect width="40" height="46" fill="${c1}"/><rect x="14" width="12" height="46" fill="${c2}"/>`,
    `<rect width="40" height="46" fill="${c1}"/><path d="M0 30 L40 6 L40 18 L0 42Z" fill="${c2}"/>`,
    `<rect width="20" height="46" fill="${c1}"/><rect x="20" width="20" height="46" fill="${c2}"/>`,
    `<rect width="40" height="46" fill="${c1}"/><rect x="4" width="6" height="46" fill="${c2}"/><rect x="17" width="6" height="46" fill="${c2}"/><rect x="30" width="6" height="46" fill="${c2}"/>`,
    `<rect width="40" height="46" fill="${c1}"/><path d="M0 14 L20 28 L40 14 L40 24 L20 38 L0 24Z" fill="${c2}"/>`
  ][k];
  return `<svg class="crest" width="${size}" height="${Math.round(size * 1.15)}" viewBox="0 0 40 46"><defs><clipPath id="${id}"><path d="M3 3 H37 V22 C37 34 28 41 20 44 C12 41 3 34 3 22Z"/></clipPath></defs><g clip-path="url(#${id})">${pat}</g><path d="M3 3 H37 V22 C37 34 28 41 20 44 C12 41 3 34 3 22Z" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="2"/><text x="20" y="22" font-size="10" font-family="Saira Condensed,Arial Narrow" font-weight="800" fill="#fff" stroke="#000" stroke-width="2.2" paint-order="stroke" text-anchor="middle">${esc(t.sh)}</text></svg>`;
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
export const fitCol = f => f >= 80 ? 'var(--good)' : f >= 55 ? 'var(--acc)' : 'var(--bad)';

// modale e avvisi
export function modal(html, cls = '') {
  closeModal();
  const m = document.createElement('div');
  m.className = 'modal ' + cls; m.id = 'modal';
  m.innerHTML = `<div class="in" role="dialog" aria-modal="true"><button class="btn sm ghost x" data-act="close" aria-label="Chiudi">✕</button>${html}</div>`;
  m.addEventListener('click', e => { if (e.target === m) closeModal(); });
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
