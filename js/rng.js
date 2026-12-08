// Generatore casuale con seme, così una partita salvata resta coerente.
let s = 1;
export function seed(v) { s = (v >>> 0) || 1; }
export function getSeed() { return s; }
export function rnd() { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }
export const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
export const pick = a => a[Math.floor(rnd() * a.length)];
export const chance = p => rnd() < p;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
export function wpick(items, w) {
  let t = 0; for (const x of w) t += x;
  if (t <= 0) return items[Math.floor(rnd() * items.length)];
  let r = rnd() * t;
  for (let i = 0; i < items.length; i++) { r -= w[i]; if (r <= 0) return items[i]; }
  return items[items.length - 1];
}
export function gauss() { return (rnd() + rnd() + rnd() + rnd() - 2) / .577; }
