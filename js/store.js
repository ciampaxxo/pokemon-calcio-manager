// Salvataggi nel browser (IndexedDB). Se il browser non lo consente, il gioco funziona lo stesso senza salvare.
import { getSeed, seed } from './rng.js';
import { ensureFac } from './facilities.js';
const DB = 'pokemon-calcio-manager', ST = 'saves';
let dbp = null;
function db() {
  if (dbp) return dbp;
  dbp = new Promise((res, rej) => {
    try {
      const r = indexedDB.open(DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(ST);
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    } catch (e) { rej(e); }
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction(ST, mode), s = t.objectStore(ST);
    const r = fn(s);
    t.oncomplete = () => res(r && r.result);
    t.onerror = () => rej(t.error);
  });
}
export function meta(W) {
  const t = W.user && W.user.team != null ? W.teams[W.user.team] : null;
  return { name: W.user ? W.user.name : '', team: t ? t.n : 'Senza squadra', c1: t ? t.c1 : '#444', season: W.season, week: W.week, at: Date.now() };
}
export const pack = W => JSON.stringify({ v: 1, rng: getSeed(), W });
export function unpack(txt) {
  const o = JSON.parse(txt);
  if (!o || !o.W || !o.W.teams) throw new Error('File non valido');
  if ((o.W.v || 1) < 6) throw new Error('salvataggio di una versione precedente: non è compatibile con le shiny, le nuove copie e la regione Insubria. Inizia una nuova carriera.');
  seed(o.rng || 1);
  ensureFac(o.W);
  return o.W;
}
export async function save(slot, W) { return tx('readwrite', s => s.put({ meta: meta(W), data: pack(W) }, slot)); }
export async function load(slot) { const r = await tx('readonly', s => s.get(slot)); return r ? unpack(r.data) : null; }
export async function remove(slot) { return tx('readwrite', s => s.delete(slot)); }
export async function list() {
  const d = await db();
  return new Promise((res, rej) => {
    const out = [], t = d.transaction(ST, 'readonly'), c = t.objectStore(ST).openCursor();
    c.onsuccess = () => { const k = c.result; if (k) { if (k.value && k.value.meta) out.push({ slot: k.key, ...k.value.meta }); k.continue(); } else res(out.sort((a, b) => b.at - a.at)); };
    c.onerror = () => rej(c.error);
  });
}
// piccole preferenze (record del draft, velocità della partita)
export function pref(k, v) {
  try { if (v === undefined) return JSON.parse(localStorage.getItem('pcm.' + k)); localStorage.setItem('pcm.' + k, JSON.stringify(v)); } catch { return null; }
}
