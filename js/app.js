// Avvio, navigazione, nuova carriera, avanzamento delle settimane.
import { initSpecies, SPECIES, REGIONS, spriteURL, HOME, homeOf } from './data.js';
import { seed, rnd } from './rng.js';
import { makeWorld, teamOvr, DIV_NAME, DIVS, CITIES, COLORS, PATTERNS, weakestLast, foundClub, shortOf } from './world.js';
import { team, userSide, slotLabel, windowOpen, leagueId, sortTable, todayText } from './comps.js';
import { startCareer, prepareSlot, runSlot, newSeason, userTeam, slotCode } from './season.js';
import * as store from './store.js';
import { esc, crest, kit, CREST_SHAPE_NAME, CREST_PAT_NAME, CREST_SYM, KIT_NAME, money, modal, closeModal, toast, sprite, tName, boardName, icon } from './ui.js';
import { SCREENS, A, NAV, navGroups, unreadCount } from './screens.js';
import './dealui.js';
import './natui.js';
import { showNotes, VERSION, PATCH_NOTES } from './patchnotes.js';
import { advance, DAYS, MATCH_DAY, waitingYou } from './deals.js';
import { liveView, startLive } from './live.js';
import { PREP } from './engine.js';
import { analysisView } from './analysis.js';
import { drawView, drawPending } from './draw.js';
import { draftView } from './draftui.js';

export const G = { W: null, view: 'home', arg: null, slot: null, scr: 'title', draft: null, live: null, wiz: null };
window.G = G;
const root = document.getElementById('app');

// ---------- avvio ----------
async function boot() {
  root.innerHTML = `<div class="loading">Carico il Pokédex…</div>`;
  const [pk, sp] = await Promise.all([fetch('data/pokemon.json').then(r => r.json()), fetch('data/sprites.json').then(r => r.json()).catch(() => ({}))]);
  initSpecies(pk, sp);
  const h = location.hash.slice(1);
  if (h === 'draft') G.scr = 'draft';
  render();
}

export function render() {
  const keepScroll = G.scr === 'game' && G.view === G._lastView ? window.scrollY : 0;
  if (G.scr === 'title') root.innerHTML = titleView();
  else if (G.scr === 'wizard') root.innerHTML = wizardView();
  else if (G.scr === 'draft') root.innerHTML = draftView(G);
  else if (G.scr === 'game') root.innerHTML = shellView();
  G._lastView = G.view;
  if (G.scr === 'title') fillSaves();
  window.scrollTo(0, keepScroll);
}
A.render = render;

// ---------- schermata iniziale ----------
function titleView() {
  const parade = Array.from({ length: 16 }, () => { const s = SPECIES[Math.floor(rnd() * SPECIES.length)]; return s.id; });
  return `<div class="title"><div class="box">
    <div class="logo">Pokémon<span>Calcio Manager</span></div>
    <div class="parade">${parade.map(id => spriteURL(id) ? `<img src="${spriteURL(id)}" alt="" style="image-rendering:pixelated">` : '').join('')}</div>
    <p class="mut" style="margin:0;max-width:60ch">Dieci campionati regionali, dalle regioni dei giochi fino all’Insubria, quattro divisioni ciascuno e 400 club. Leggendari, forme paradosso e shiny esistono in un solo esemplare, le forme forti in 2 o 3. Coppe nazionali aperte a tutti, Lega dei Campioni, Coppa delle Regioni e la Coppa dei Tipi fra nazionali. Prendi una panchina e porta la tua squadra in cima.</p>
    <div class="menu">
      <button class="btn pri" data-act="newCareer">Nuova carriera<small>Modalità manageriale</small></button>
      <button class="btn" data-act="goDraft">Draft<small>Indovina il ruolo di ogni Pokémon</small></button>
      <label class="btn">Importa file<small>Salvataggio esportato</small><input type="file" accept=".json,.txt,application/json" data-ch="importFile" hidden></label>
      <button class="btn" data-act="notes">Note di aggiornamento<small>Versione ${VERSION}: ${esc(PATCH_NOTES[0].t)}</small></button>
      ${installPrompt ? '<button class="btn" data-act="install">Installa l’app<small>Sulla schermata Home, anche offline</small></button>' : ''}
    </div>
    <div><h3 style="margin-bottom:8px">Carriere salvate</h3><div class="saves" id="saves"><p class="mut">Cerco i salvataggi…</p></div></div>
  </div></div>`;
}
async function fillSaves() {
  const el = document.getElementById('saves'); if (!el) return;
  try {
    const l = await store.list();
    el.innerHTML = l.length ? l.map(s => `<div class="save"><span class="sw" style="background:${esc(s.c1)}"></span><div style="flex:1"><b>${esc(s.team)}</b><div class="mut" style="font-size:13px">${esc(s.name)} · stagione ${s.season} · ${new Date(s.at).toLocaleString('it-IT', { dateStyle: 'short', timeStyle: 'short' })}</div></div><button class="btn sm pri" data-act="loadSave" data-slot="${esc(s.slot)}">Carica</button><button class="btn sm danger" data-act="delSave" data-slot="${esc(s.slot)}" aria-label="Elimina">✕</button></div>`).join('') : '<p class="mut">Nessuna carriera salvata in questo browser.</p>';
  } catch { el.innerHTML = '<p class="mut">Questo browser non consente di salvare: potrai comunque esportare la carriera dalle impostazioni.</p>'; }
}
A.newCareer = () => { G.wiz = { step: 1, mode: 'pick', name: 'Allenatore', reg: 'Galar', div: 2, team: null, seed: Math.floor(Math.random() * 1e9), f: null }; G.scr = 'wizard'; render(); };
A.notes = () => showNotes();
A.goDraft = () => { G.scr = 'draft'; G.draft = null; render(); };
A.toTitle = () => { stopLive(); G.scr = 'title'; G.W = null; location.hash = ''; render(); };
A.loadSave = async el => {
  try { const W = await store.load(el.dataset.slot); if (!W) return toast('Salvataggio non trovato'); G.W = W; G.slot = el.dataset.slot; G.scr = 'game'; G.view = 'home'; render(); }
  catch (e) { toast('Impossibile caricare: ' + e.message); }
};
A.delSave = el => {
  modal(`<h3>Eliminare questa carriera?</h3><p class="mut">Il salvataggio verrà cancellato da questo browser.</p><div class="row"><button class="btn danger" data-act="delSaveOk" data-slot="${esc(el.dataset.slot)}">Elimina</button><button class="btn" data-act="close">Annulla</button></div>`);
};
A.delSaveOk = async el => { await store.remove(el.dataset.slot).catch(() => { }); closeModal(); render(); };
A.importFile = async el => {
  const f = el.files && el.files[0]; if (!f) return;
  try { G.W = store.unpack(await f.text()); G.slot = 'c' + Date.now(); G.scr = 'game'; G.view = 'home'; await autosave(); render(); toast('Carriera importata'); }
  catch (e) { toast('File non valido'); }
};

// ---------- nuova carriera in tre passi ----------
let preview = null;
function wizardView() {
  const z = G.wiz;
  if (!preview || preview.seed !== z.seed) { seed(z.seed); preview = makeWorld(z.seed); preview.seed = z.seed; }
  const W = preview;
  const found = z.mode === 'found';
  const steps = found ? ['Allenatore', 'Club', 'Stemma e divisa', 'Conferma'] : ['Allenatore', 'Club', 'Conferma'];
  const head = `<div class="row" style="gap:6px">${steps.map((s, i) => `<span class="tag" style="${z.step === i + 1 ? 'background:var(--acc);color:#111' : ''}">${i + 1}. ${s}</span>`).join('')}</div>`;
  let body = '';
  if (z.step === 1) body = `<h2>Chi sei?</h2>
    <label class="f">Nome dell'allenatore<input type="text" maxlength="28" value="${esc(z.name)}" data-ch="wizName"></label>
    <p class="mut">Il mondo di gioco viene generato da un seme: stesso seme, stessi club e stessi giocatori.</p>
    <div class="row"><label class="f">Seme del mondo<input type="number" value="${z.seed}" data-ch="wizSeed"></label><button class="btn" data-act="wizReseed" style="align-self:end">Nuovo mondo</button></div>
    <div class="row"><button class="btn pri" data-act="wizNext">Avanti</button><button class="btn ghost" data-act="toTitle">Indietro</button></div>`;
  if (found) body = founderStep(W, z);
  else if (z.step === 2) {
    const ids = W.regions[z.reg].divs[z.div];
    const rows = ids.map(id => W.teams[id]).sort((a, b) => teamOvr(W, b) - teamOvr(W, a));
    body = `<h2>Scegli la tua squadra</h2>${modeSwitch(z)}
      <div class="row">${REGIONS.map(r => `<button class="btn sm ${r === z.reg ? 'pri' : ''}" data-act="wizReg" data-r="${r}">${r}</button>`).join('')}</div>
      <div class="row">${DIV_NAME.slice(0, DIVS).map((d, i) => `<button class="btn sm ${i === z.div ? 'pri' : ''}" data-act="wizDiv" data-d="${i}">${d}</button>`).join('')}</div>
      <div class="grid g3">${rows.map((t, i) => `<button class="card" data-act="wizTeam" data-id="${t.id}" style="text-align:left;cursor:pointer;${z.team === t.id ? 'border-color:var(--acc);background:#1d1a08' : ''}">
        <div class="row">${crest(t, 40)}<div><h3>${esc(t.n)}</h3><span class="mut">${esc(t.city)} · stadio da ${t.stad.toLocaleString('it-IT')}</span></div></div>
        <div class="row sp" style="margin-top:8px"><span>Forza <b class="num">${teamOvr(W, t)}</b> · ${i + 1}ª</span><span>Budget <b>${money(t.bal)}</b></span></div>
        <div class="row" style="margin-top:6px;gap:2px">${t.xi.slice(0, 11).map(id => sprite(W.players[id].sp)).join('')}</div></button>`).join('')}</div>
      <div class="row"><button class="btn pri" data-act="wizNext" ${z.team == null ? 'disabled' : ''}>Avanti</button><button class="btn ghost" data-act="wizBack">Indietro</button></div>`;
  }
  if (!found && z.step === 3) {
    const t = W.teams[z.team];
    const rank = W.regions[t.reg].divs[t.div].slice().sort((a, b) => teamOvr(W, W.teams[b]) - teamOvr(W, W.teams[a])).indexOf(t.id) + 1;
    body = `<h2>Pronto per la firma</h2>
      <div class="card row">${crest(t, 64)}<div><h2>${esc(t.n)}</h2><p class="mut" style="margin:4px 0">${DIV_NAME[t.div]} di ${t.reg} · forza ${teamOvr(W, t)} (${rank}ª del girone) · budget ${money(t.bal)}</p><p style="margin:0">Allenatore: <b>${esc(z.name)}</b></p></div></div>
      <p class="mut">Ogni stagione: 18 giornate di campionato, la coppa nazionale aperta a tutti i 40 club della regione, le coppe internazionali per chi si qualifica e, a fine stagione, la Coppa dei Tipi fra nazionali.</p>
      <div class="row"><button class="btn pri" data-act="wizGo">Inizia la carriera</button><button class="btn ghost" data-act="wizBack">Indietro</button></div>`;
  }
  return `<div class="main" style="max-width:1100px;margin:auto">${head}${body}</div>`;
}
A.wizName = el => { G.wiz.name = el.value.trim() || 'Allenatore'; };
A.wizSeed = el => { G.wiz.seed = Math.abs(parseInt(el.value) || 1); G.wiz.team = null; render(); };
A.wizReseed = () => { G.wiz.seed = Math.floor(Math.random() * 1e9); G.wiz.team = null; render(); };
A.wizNext = () => { G.wiz.step++; render(); };
A.wizBack = () => { G.wiz.step--; render(); };
A.wizReg = el => { G.wiz.reg = el.dataset.r; G.wiz.team = null; if (G.wiz.f) G.wiz.f = newFounder(G.wiz.reg); render(); };
A.wizDiv = el => { G.wiz.div = +el.dataset.d; G.wiz.team = null; render(); };
A.wizTeam = el => { G.wiz.team = +el.dataset.id; render(); };
A.wizGo = async () => {
  const W = preview, z = G.wiz;
  if (z.mode === 'found' && founderError(W, z)) return toast(founderError(W, z));
  preview = null;
  if (z.mode === 'found') { const r = foundClub(W, { ...z.f, reg: z.reg }); startCareer(W, { name: z.name, team: r.t.id, founded: r.old }); }
  else startCareer(W, { name: z.name, team: z.team });
  G.W = W; G.slot = 'c' + Date.now(); G.scr = 'game'; G.view = 'inbox'; G.arg = null;
  await autosave(); render();
};

// ---------- fondare un club ----------
const PALETTE = [...new Set([...COLORS, '#ffd400', '#00a86b', '#ff69b4', '#40e0d0', '#a0522d', '#9acd32', '#ff4500', '#000080', '#4b0082', '#c0c0c0'])];
const citiesOf = reg => Object.keys(HOME).filter(r => HOME[r] === reg).flatMap(r => CITIES[r]);
const mascots = {};
function mascotsOf(reg) {
  if (mascots[reg]) return mascots[reg];
  const seen = new Set(), out = [];
  // l'Insubria non ha Pokémon propri: come mascotte va bene qualsiasi specie
  const any = !SPECIES.some(s => homeOf(s.reg) === reg);
  SPECIES.forEach((s, i) => { if (!s.shy && (any || homeOf(s.reg) === reg) && !seen.has(s.n)) { seen.add(s.n); out.push(i); } });
  return mascots[reg] = out.sort((a, b) => SPECIES[a].n.localeCompare(SPECIES[b].n));
}
function newFounder(reg) {
  const city = citiesOf(reg)[0], pal = PALETTE;
  return { n: `${city} FC`, sh: shortOf(city), city, sn: `Stadio di ${city}`, c1: pal[0], c2: '#ffffff', kit: 0, fy: new Date().getFullYear(), cr: { s: 0, p: 1, y: 'star', m: mascotsOf(reg)[0], yr: 1 } };
}
const modeSwitch = z => `<div class="row" style="margin:6px 0 12px"><button class="btn sm ${z.mode === 'pick' ? 'pri' : ''}" data-act="wizMode" data-m="pick">Allena un club esistente</button><button class="btn sm ${z.mode === 'found' ? 'pri' : ''}" data-act="wizMode" data-m="found">Fonda un nuovo club</button></div>`;
function founderError(W, z) {
  const f = z.f, old = weakestLast(W, z.reg);
  if (!f.n.trim()) return 'Dai un nome al club';
  if (W.teams.some(t => t !== old && t.n.toLowerCase() === f.n.trim().toLowerCase())) return 'Esiste già un club con questo nome';
  if (!/^[A-Z0-9]{2,4}$/.test(f.sh)) return 'La sigla va da 2 a 4 lettere o cifre';
  if (!f.sn.trim()) return 'Dai un nome allo stadio';
  return null;
}
function founderStep(W, z) {
  z.f ||= newFounder(z.reg);
  const f = z.f, old = weakestLast(W, z.reg), t = { ...f, id: 'new' };
  const nav = (ok = true) => `<div class="row"><button class="btn pri" data-act="wizNext" ${ok ? '' : 'disabled'}>Avanti</button><button class="btn ghost" data-act="wizBack">Indietro</button></div>`;
  const prev = `<div class="card prev">${crest(t, 120)}<div style="margin-top:6px">${kit(t, 90)}</div><h3 style="margin:6px 0 0">${esc(f.n)}</h3><small class="mut">${esc(f.city)} · ${esc(f.sn)}</small></div>`;
  const sw = (k) => `<div class="swatches">${PALETTE.map(c => `<button style="background:${c}" class="${f[k] === c ? 'on' : ''}" data-act="fzSet" data-k="${k}" data-v="${c}" title="${c}"></button>`).join('')}<input type="color" value="${f[k]}" data-ch="fzCol" data-k="${k}" title="Altro colore"></div>`;
  if (z.step === 2) {
    const err = founderError(W, z);
    return `<h2>Fonda il tuo club</h2>${modeSwitch(z)}
      <div class="row">${REGIONS.map(r => `<button class="btn sm ${r === z.reg ? 'pri' : ''}" data-act="wizReg" data-r="${r}">${r}</button>`).join('')}</div>
      <p class="mut">Il nuovo club parte da ${DIV_NAME[DIVS - 1]} di ${z.reg}: prende il posto di <b>${esc(old.n)}</b> (forza ${teamOvr(W, old)}, la più bassa del girone), che fallisce e libera i suoi giocatori. La rosa iniziale viene creata in automatico; strutture tutte al livello 1, stadio da 3.000 posti e un budget di ${money(2.5)}.</p>
      <div class="founder"><div class="card">
        <label class="f">Nome del club<input type="text" maxlength="30" value="${esc(f.n)}" data-ch="fz" data-k="n"></label>
        <div class="row"><small class="mut">Suggerimenti:</small>${PATTERNS.slice(0, 8).map(pt => { const v = pt.replace('{c}', f.city); return `<button class="btn sm ghost" data-act="fzSet" data-k="n" data-v="${esc(v)}">${esc(v)}</button>`; }).join('')}</div>
        <div class="row"><label class="f">Città<select data-ch="fzCity">${citiesOf(z.reg).map(c => `<option ${c === f.city ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></label>
        <label class="f">Sigla<input type="text" maxlength="4" value="${esc(f.sh)}" data-ch="fz" data-k="sh" style="width:80px;text-transform:uppercase"></label>
        <label class="f">Anno di fondazione<input type="number" min="1850" max="2100" value="${f.fy}" data-ch="fz" data-k="fy" style="width:110px"></label></div>
        <label class="f">Nome dello stadio<input type="text" maxlength="34" value="${esc(f.sn)}" data-ch="fz" data-k="sn"></label>
        ${err ? `<p class="bad" style="margin:6px 0 0">${esc(err)}</p>` : ''}
      </div>${prev}</div>${nav(!err)}`;
  }
  if (z.step === 3) {
    const shapes = CREST_SHAPE_NAME.map((nm, i) => `<button class="${(f.cr.s || 0) === i ? 'on' : ''}" data-act="fzCr" data-k="s" data-v="${i}" title="${nm}">${crest({ ...t, id: 's' + i, cr: { ...f.cr, s: i, y: '' } }, 30)}</button>`).join('');
    const pats = CREST_PAT_NAME.map((nm, i) => `<button class="${(f.cr.p || 0) === i ? 'on' : ''}" data-act="fzCr" data-k="p" data-v="${i}" title="${nm}">${crest({ ...t, id: 'p' + i, cr: { ...f.cr, p: i, y: '' } }, 30)}</button>`).join('');
    const syms = Object.entries(CREST_SYM).map(([k, nm]) => `<button class="${(f.cr.y || '') === k ? 'on' : ''}" data-act="fzCr" data-k="y" data-v="${k}" title="${nm}">${crest({ ...t, id: 'y' + k, cr: { ...f.cr, y: k } }, 30)}<br><small>${nm}</small></button>`).join('');
    const kits = KIT_NAME.map((nm, i) => `<button class="${(f.kit || 0) === i ? 'on' : ''}" data-act="fzSet" data-k="kit" data-v="${i}" title="${nm}">${kit({ ...t, id: 'k' + i, kit: i }, 40)}<br><small>${nm}</small></button>`).join('');
    return `<h2>Stemma e divisa</h2>
      <div class="founder"><div class="card">
        <h3>Colore principale</h3>${sw('c1')}
        <h3 style="margin-top:12px">Colore secondario</h3>${sw('c2')}
        <h3 style="margin-top:12px">Divisa</h3><div class="optrow">${kits}</div>
        <h3 style="margin-top:12px">Forma dello stemma</h3><div class="optrow">${shapes}</div>
        <h3 style="margin-top:12px">Disegno</h3><div class="optrow">${pats}</div>
        <h3 style="margin-top:12px">Simbolo</h3><div class="optrow">${syms}</div>
        ${f.cr.y === 'mon' ? `<label class="f" style="margin-top:8px">Pokémon simbolo<select data-ch="fzMon">${mascotsOf(z.reg).map(i => `<option value="${i}" ${f.cr.m === i ? 'selected' : ''}>${esc(SPECIES[i].n)}</option>`).join('')}</select></label>` : ''}
        <div class="row" style="margin-top:10px"><label class="row" style="gap:6px"><input type="checkbox" ${f.cr.yr ? 'checked' : ''} data-ch="fzYr"> Anno di fondazione nello stemma</label><label class="row" style="gap:6px"><input type="checkbox" ${f.cr.h ? '' : 'checked'} data-ch="fzCode"> Sigla nello stemma</label></div>
      </div>${prev}</div>${nav()}`;
  }
  // conferma
  return `<h2>Pronto a fondare il club</h2>
    <div class="card row">${crest(t, 72)}${kit(t, 64)}<div><h2>${esc(f.n)}</h2><p class="mut" style="margin:4px 0">${DIV_NAME[DIVS - 1]} di ${z.reg} · ${esc(f.city)} · ${esc(f.sn)} (3.000 posti) · fondato nel ${f.fy}</p><p style="margin:0">Presidente e allenatore: <b>${esc(z.name)}</b></p></div></div>
    <p class="mut">${esc(old.n)} fallisce e lascia il posto al tuo club. La rosa di partenza viene generata adesso, al livello dell’ultima divisione. Obiettivo dei soci: la promozione entro tre stagioni.</p>
    <div class="row"><button class="btn pri" data-act="wizGo">Fonda il club e inizia</button><button class="btn ghost" data-act="wizBack">Indietro</button></div>`;
}
A.wizMode = el => { G.wiz.mode = el.dataset.m; G.wiz.team = null; render(); };
A.fz = el => {
  const f = G.wiz.f, k = el.dataset.k;
  if (k === 'sh') f.sh = el.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
  else if (k === 'fy') f.fy = Math.max(1850, Math.min(2100, parseInt(el.value) || f.fy));
  else f[k] = el.value.trim();
  render();
};
A.fzSet = el => { const f = G.wiz.f, k = el.dataset.k; f[k] = k === 'kit' ? +el.dataset.v : el.dataset.v; render(); };
A.fzCol = el => { G.wiz.f[el.dataset.k] = el.value; render(); };
A.fzCr = el => { const v = el.dataset.v; G.wiz.f.cr[el.dataset.k] = el.dataset.k === 'y' ? v : +v; render(); };
A.fzMon = el => { G.wiz.f.cr.m = +el.value; render(); };
A.fzYr = el => { G.wiz.f.cr.yr = el.checked ? 1 : 0; render(); };
A.fzCode = el => { G.wiz.f.cr.h = el.checked ? 0 : 1; render(); };
A.fzCity = el => {
  const f = G.wiz.f, oc = f.city, c = el.value;
  if (f.n.includes(oc)) f.n = f.n.replace(oc, c);
  if (f.sn.includes(oc)) f.sn = f.sn.replace(oc, c);
  if (f.sh === shortOf(oc)) f.sh = shortOf(c);
  f.city = c; render();
};

// ---------- guscio del gioco ----------
function shellView() {
  const W = G.W, u = userTeam(W);
  if (G.view === 'live' && G.live) return liveView(G);
  const s = slotCode(W);
  const when = W.phase === 'end' ? 'Fine stagione' : slotLabel(s);
  const badge = v => v === 'inbox' && unreadCount(W) ? `<span class="n">${unreadCount(W)}</span>` : v === 'trattative' && waitingYou(W) ? `<span class="n">${waitingYou(W)}</span>` : '';
  const groups = navGroups(!!u);
  const nav = groups.map(g => `<div class="grp">${g.l}</div>` + g.items.map(n => `<a href="#${n.v}" data-act="nav" data-v="${n.v}" class="${G.view === n.v ? 'on' : ''}">${icon(n.v)}<span>${n.l}</span>${badge(n.v)}</a>`).join('')).join('');
  // sul telefono: le schede del gruppo della sezione aperta, per spostarsi fra sezioni vicine
  const grp = groups.find(g => g.items.some(n => n.v === G.view)), subItems = grp ? grp.items : [];
  const sub = subItems.length > 1 ? `<nav class="subnav" aria-label="${grp.l}">${subItems.map(n => `<a href="#${n.v}" data-act="nav" data-v="${n.v}" class="${G.view === n.v ? 'on' : ''}">${n.l}${badge(n.v)}</a>`).join('')}</nav>` : '';
  // senza squadra (esonero, dimissioni) le schermate del club non hanno senso: si va alla carriera
  // (la scheda Club resta visibile se ne indica uno preciso)
  if (!u && NAV.some(n => n.v === G.view && n.need) && !(G.view === 'club' && G.arg != null)) G.view = 'lavoro';
  const fn = SCREENS[G.view] || SCREENS.home;
  let body;
  try { body = fn(G); } catch (e) { console.error(e); body = `<div class="card"><h3>Qualcosa è andato storto</h3><p class="mut">${esc(e.message)}</p></div>`; }
  return `<div class="shell">
    <header class="top">
      <div class="club">${u ? crest(u, 34) : ''}<div><b>${u ? esc(u.n) : 'Senza squadra'}</b><div class="mut" style="font-size:13px">${esc(W.user.name)}${u ? ` · ${DIV_NAME[u.div]} di ${u.reg} · ${money(u.bal)}` : ''}</div></div></div>
      <div class="when">Stagione ${W.season} · <span data-act="nav" data-v="calendario" style="cursor:pointer;text-decoration:underline dotted">${esc(todayText(W))}</span><b>${esc(when)}</b>${windowOpen(W) && W.phase !== 'end' ? `<span class="acc">Mercato aperto · ${DAYS[W.day || 0]}${(W.day || 0) >= MATCH_DAY ? ' (si gioca)' : ''}</span>` : ''}</div>
      ${u && windowOpen(W) && W.phase !== 'end' && (W.day || 0) < MATCH_DAY ? '<button class="btn day" data-act="day" title="Fa passare un solo giorno">Un giorno ▸</button>' : ''}
      <button class="btn pri cont" data-act="cont">${W.phase === 'end' ? 'Nuova stagione' : 'Continua ▸'}</button>
    </header>
    <nav class="side">${nav}</nav>
    <main class="main">${sub}${body}</main>
    <nav class="tabbar">${tabbar(W, u)}</nav></div>`;
}
A.nav = (el, e) => { e && e.preventDefault(); closeModal(); G.view = el.dataset.v; G.arg = el.dataset.arg ?? null; render(); };
// sul telefono: le cinque sezioni più usate in basso, il resto nel menu "Altro"
// la Posta si raggiunge dalle schede in alto della Home (il numero dei messaggi nuovi è sul pulsante Home)
const TABS = [['home', 'Home'], ['mercato', 'Mercato'], ['squadra', 'Rosa'], ['tattiche', 'Tattiche']];
// un pulsante resta acceso anche nelle sezioni vicine del suo gruppo
const TAB_ALSO = { home: ['inbox', 'notizie'], mercato: ['trattative', 'trasferimenti'], squadra: ['allenamento', 'giovanili'] };
const TABS_FREE = [['inbox', 'Posta'], ['notizie', 'Notizie'], ['competizioni', 'Coppe'], ['lavoro', 'Carriera']];
function tabbar(W, u) {
  const tabs = u ? TABS : TABS_FREE, n = unreadCount(W), wy = u ? waitingYou(W) : 0;
  const on = v => G.view === v || (u && (TAB_ALSO[v] || []).includes(G.view));
  const inTabs = tabs.some(t => on(t[0]));
  const num = v => (v === 'inbox' || (v === 'home' && u)) && n ? n : v === 'mercato' && wy ? wy : 0;
  return tabs.map(([v, l]) => `<a href="#${v}" data-act="nav" data-v="${v}" class="${on(v) ? 'on' : ''}">${icon(v)}${l}${num(v) ? `<span class="n">${num(v)}</span>` : ''}</a>`).join('')
    + `<a href="#altro" data-act="moreMenu" class="${inTabs ? '' : 'on'}">${icon('altro')}Altro</a>`;
}
A.moreMenu = () => {
  const u = userTeam(G.W);
  modal(`<h3>Sezioni</h3>${navGroups(!!u).map(g => `<h4 class="grp">${g.l}</h4><div class="more">${g.items.map(n => `<a href="#${n.v}" data-act="nav" data-v="${n.v}" class="mi2 ${G.view === n.v ? 'on' : ''}">${icon(n.v)}<span>${n.l}</span></a>`).join('')}</div>`).join('')}`, 'sheet');
};

export async function autosave() {
  if (!G.W) return;
  try { await store.save(G.slot || 'auto', G.W); } catch { /* browser senza salvataggi */ }
}
A.save = async () => { await autosave(); toast('Carriera salvata'); };

// ---------- continua ----------
let busy = false;
A.cont = async () => {
  if (busy) return; busy = true;
  try {
    const W = G.W;
    if (W.phase === 'end') { newSeason(W); G.view = 'inbox'; await autosave(); render(); return; }
    const pend = W.inbox.filter(m => m.act && !m.done && m.k === 'sponsor');
    if (pend.length && W.week === 0 && !G._warned) { G._warned = 1; G.view = 'inbox'; render(); toast('Prima scegli uno sponsor (oppure premi di nuovo Continua)'); return; }
    // mercato aperto: si va avanti giorno per giorno e ci si ferma quando c'è una novità
    if (userTeam(W) && windowOpen(W) && (W.day || 0) < MATCH_DAY) {
      const n = advance(W);
      if (n) { await autosave(); G.view = 'inbox'; G.arg = null; render(); toast(`${DAYS[W.day]}: novità di mercato`); return; }
    }
    const P = prepareSlot(W);
    if (P.userFx) { preMatch(P); return; }
    await finishWeek(runSlot(W));
  } finally { busy = false; }
};
A.day = async () => {
  if (busy) return; busy = true;
  try { const W = G.W; const n = advance(W, true); await autosave(); if (n) { G.view = 'inbox'; G.arg = null; } render(); toast(n ? `${DAYS[W.day]}: novità di mercato` : `${DAYS[W.day]}: nessuna novità`); }
  finally { busy = false; }
};
function preMatch(P) {
  const W = G.W, f = P.userFx, me = userSide(W, f), H = team(W, f.h), Aw = team(W, f.a);
  const opp = f.h === me ? Aw : H, myT = team(W, me);
  const out = myT.pl.map(id => W.players[id]).filter(p => p.inj || p.ban);
  modal(`<h4>${esc(W.comps[f.c]?.n || 'Amichevole')} · ${esc(slotLabel(P.slot))}</h4>
    <div class="board"><div class="tm">${crest(H, 40)}${boardName(H)}</div><div class="sc mut" style="font-size:28px">VS</div><div class="tm r">${boardName(Aw)}${crest(Aw, 40)}</div></div>
    <div class="row sp"><span>Forza: <b class="num">${teamOvr(W, H)}</b> contro <b class="num">${teamOvr(W, Aw)}</b></span><span class="mut">Meteo: ${esc(f.weather)}${f.neutral ? ' · campo neutro' : ''}</span></div>
    <p class="mut" style="margin:0">${esc(opp.n)} gioca con il ${esc(opp.tac.f)} (${esc(opp.tac.style || 'equilibrato')}).${out.length ? ` Indisponibili da noi: ${out.map(p => esc(SPECIES[p.sp].n)).join(', ')}.` : ''}</p>
    <div class="card" style="display:grid;gap:6px"><b>Preparazione della partita</b><small class="mut">Fino a 3 sessioni prima della gara: ognuna dà un piccolo vantaggio in quella fase e costa un punto di condizione ai titolari.</small>
      <div class="row" style="gap:6px">${Object.entries(PREP).map(([k, v]) => `<button class="btn sm ${(myT.prep || []).includes(k) ? 'pri' : ''}" data-act="prepT" data-k="${k}" title="${esc(v.d)}">${esc(v.n)}</button>`).join('')}</div>
      <small class="mut">${(myT.prep || []).map(k => esc(PREP[k].d)).join(' ') || 'Nessuna sessione: la squadra arriva più riposata.'}</small></div>
    <div class="row"><button class="btn pri" data-act="playLive">Gioca in diretta</button><button class="btn" data-act="playSim">Simula</button><button class="btn ghost" data-act="preTactics">Rivedi la formazione</button></div>`);
  G._P = P;
}
A.prepT = el => { const u = team(G.W, userSide(G.W, G._P.userFx)), k = el.dataset.k, l = u.prep || []; u.prep = l.includes(k) ? l.filter(x => x !== k) : [...l, k].slice(-3); preMatch(G._P); };
// la preparazione costa un punto di condizione per sessione a chi parte titolare
function prepCost() { const W = G.W, u = team(W, userSide(W, G._P.userFx)), n = (u.prep || []).length; if (!n) return; for (const id of u.xi) { const p = id != null && W.players[id]; if (p) p.fit = Math.max(1, p.fit - n); } }
A.playLive = () => { closeModal(); prepCost(); startLive(G, G._P); render(); };
A.playSim = async () => { if (busy) return; busy = true; try { closeModal(); prepCost(); await finishWeek(runSlot(G.W)); } finally { busy = false; } };
A.preTactics = () => { closeModal(); G.tnat = team(G.W, userSide(G.W, G._P.userFx))?.nat ? 1 : 0; G.tsel = null; G.view = 'tattiche'; render(); };
export function stopLive() { if (G.live && G.live.timer) clearInterval(G.live.timer); G.live = null; }
A.stopLive = stopLive;

export async function finishWeek(R) {
  const W = G.W;
  const me = W.user.team ?? W.user.hist.at(-1)?.team;
  const mine = R && (R.results.find(x => userSide(W, x.f) != null) || R.results.find(x => x.f.h === me || x.f.a === me));
  if (W.phase === 'end') G.view = 'fine';
  else if (G.view === 'live') G.view = 'home';
  await autosave();
  render();
  if (mine && G.view !== 'fine') resultModal(mine, R);
  else if (drawPending(W) && G.view !== 'fine') drawView(G);
}
A.finishWeek = finishWeek;
A.showAn = () => { const x = G._an; if (x) modal(analysisView(G.W, x.f, x.r) + `<div class="row"><button class="btn pri" data-act="close">Chiudi</button>${drawPending(G.W) ? '<button class="btn" data-act="showDraw">Sorteggio ▸</button>' : ''}</div>`); };
A.showDraw = () => drawView(G);
function resultModal({ f, r }, R) {
  const W = G.W, H = team(W, f.h), Aw = team(W, f.a);
  G._an = { f, r };
  const sc = side => r.goals.filter(g => g.side === side).map(g => `${esc(SPECIES[W.players[g.id]?.sp]?.n || '?')} ${g.m}'`).join(', ');
  const same = R.results.filter(x => x.f.c === f.c && x !== R.results.find(y => y.f === f)).slice(0, 12);
  modal(`<h4>${esc(W.comps[f.c]?.n || '')}</h4>
    <div class="board"><div class="tm">${crest(H, 40)}${boardName(H)}</div><div class="sc">${r.hg}-${r.ag}</div><div class="tm r">${boardName(Aw)}${crest(Aw, 40)}</div></div>
    ${r.pen ? `<p class="acc" style="margin:0;text-align:center">Rigori ${r.pen[0]}-${r.pen[1]}</p>` : ''}
    <div class="row sp mut" style="font-size:14px"><span>${sc(0)}</span><span>${sc(1)}</span></div>
    ${r.motm && W.players[r.motm] ? `<p style="margin:0">Migliore in campo: <b>${esc(SPECIES[W.players[r.motm].sp].n)}</b> (${r.rt[r.motm]})</p>` : ''}
    ${r.an ? `<div class="row"><button class="btn" data-act="showAn">Analisi della partita</button></div>` : ''}
    ${same.length ? `<h4>Altri risultati</h4><div class="tw"><table><tbody>${same.map(({ f, r }) => `<tr><td class="r">${esc(tName(W, f.h))}</td><td class="c num"><b>${r.hg}-${r.ag}</b>${r.pen ? ` <span class="mut">(${r.pen[0]}-${r.pen[1]} rig.)</span>` : ''}</td><td>${esc(tName(W, f.a))}</td></tr>`).join('')}</tbody></table></div>` : ''}
    <div class="row"><button class="btn pri" data-act="close">Chiudi</button>${drawPending(W) ? '<button class="btn" data-act="showDraw">Sorteggio ▸</button>' : ''}</div>`);
}

// ---------- eventi ----------
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const f = A[el.dataset.act]; if (!f) return;
  if (el.tagName === 'A') e.preventDefault();
  f(el, e);
});
// il cambio si gestisce subito dopo l'evento: ridisegnare durante un blur fa perdere il nodo al browser
document.addEventListener('change', e => { const el = e.target.closest('[data-ch]'); if (el && A[el.dataset.ch]) setTimeout(() => A[el.dataset.ch](el, e), 0); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });
A.close = () => closeModal();
A.reloadApp = async () => { await autosave(); location.reload(); };
window.addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (G.scr === 'game' && h && SCREENS[h] && h !== G.view) { G.view = h; render(); }
});
// ---------- web app: installazione e funzionamento offline ----------
let installPrompt = null;
window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (G.scr === 'title') render(); });
window.addEventListener('appinstalled', () => { installPrompt = null; toast('App installata'); });
A.install = async () => { if (!installPrompt) return; installPrompt.prompt(); await installPrompt.userChoice.catch(() => null); installPrompt = null; render(); };
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => { /* ospitato dove i service worker non sono permessi */ });
  // arriva una versione nuova mentre il gioco è aperto: dalla schermata iniziale si ricarica subito, in partita si avvisa
  const had = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!had) return;
    if (G.scr === 'title') { location.reload(); return; }
    modal(`<h3>Aggiornamento pronto</h3><p>È arrivata una nuova versione del gioco. Ricarica per usarla: la carriera è già salvata.</p><div class="row"><button class="btn pri" data-act="reloadApp">Ricarica</button><button class="btn" data-act="close">Più tardi</button></div>`);
  });
}
// chiede al browser di non cancellare i salvataggi quando lo spazio scarseggia
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
boot().catch(e => { root.innerHTML = `<div class="loading">Errore di caricamento: ${esc(e.message)}</div>`; });
