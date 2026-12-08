// Interfaccia delle trattative: il tavolo con club e giocatore, la pagina Trattative, i contratti in scadenza.
import { ovr, value, levelPremium } from './world.js';
import { windowOpen } from './comps.js';
import { userTeam, ROLE_PROM } from './season.js';
import { esc, money, modal, toast, sprite, crest, spName } from './ui.js';
import { A, SCREENS, openPlayer } from './screens.js';
import { wageBill, canLose } from './market.js';
import * as D from './deals.js';

const W = () => window.G.W;
const rerender = () => A.render();
const val = id => document.getElementById(id)?.value;
const num = id => Math.max(0, parseFloat(val(id)) || 0);
const sel = (id, opts, cur) => `<select id="${id}">${opts.map(([v, l]) => `<option value="${esc(v)}" ${String(v) === String(cur) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;
const dots = (n, max = 3) => `<span class="dots" title="Pazienza: quante risposte sbagliate restano prima che la trattativa salti">${'●'.repeat(Math.max(0, n))}${'○'.repeat(Math.max(0, max - n))}</span>`;
const KIND = { in: 'Acquisto', out: 'Cessione', renew: 'Rinnovo' };

A.dealOf = id => D.dealOf(W(), id);
export function dealStatus(Wd, d) {
  if (d.end) return { done: 'Conclusa', dead: 'Saltata', quit: 'Chiusa' }[d.end];
  if (d.st === 'medical') return `Visite mediche: esito ${D.dayName(Wd, d.due)}`;
  if (d.wait === 'them') return d.side === 'out' && d.st === 'player' ? `Il giocatore risponde ${D.dayName(Wd, d.due)}` : `Risposta attesa ${D.dayName(Wd, d.due)}`;
  if (d.st === 'player') return d.side === 'out' ? 'Parla il giocatore' : 'Tocca a te: contratto del giocatore';
  return d.side === 'out' ? 'Tocca a te: rispondi all\'offerta' : d.counter ? 'Tocca a te: il club ha risposto' : 'Tocca a te: fai un\'offerta';
}
const who = (Wd, d, w) => w === 'you' ? 'Tu' : w === 'pl' ? spName(Wd.players[d.p].sp) : w === 'them' ? (d.club >= 0 ? Wd.teams[d.club].n : '') : '';

function dealView(Wd, d) {
  const p = Wd.players[d.p], u = userTeam(Wd), club = d.club >= 0 ? Wd.teams[d.club] : null;
  const room = D.wageRoom(Wd, u);
  const headTxt = d.side === 'renew' ? `Rinnovo con ${esc(u.n)}` : d.side === 'out' ? `${esc(club.n)} vuole comprarlo` : club ? `Da ${esc(club.n)} a ${esc(u.n)}` : `Svincolato: firma con ${esc(u.n)}`;
  const log = d.log.map(e => `<div class="dl ${e.w}"><small>${esc(D.DAYS[((e.d % 7) + 7) % 7])}</small>${who(Wd, d, e.w) ? `<b>${esc(who(Wd, d, e.w))}</b>` : ''}<span>${esc(e.t)}</span></div>`).join('');
  return `<div class="row" style="gap:14px;align-items:center"><span class="dsp">${sprite(p.sp, 'big')}</span><div style="display:grid;gap:4px;flex:1">
      <h2 style="margin:0">${esc(spName(p.sp))} <span class="mut">${KIND[d.side]}</span></h2>
      <div class="row">${club && d.side !== 'renew' ? crest(club, 22) : ''}<span>${headTxt}</span></div>
      <div class="row mut" style="font-size:14px"><span>${p.age} anni · valutazione ${ovr(p)} · valore ${money(value(p))}</span><span>Contratto attuale ${p.team >= 0 ? `${money(p.con.w)} × ${p.con.y} anni` : 'nessuno'}</span></div>
      <div class="row mut" style="font-size:14px"><span>Budget mercato ${money(Wd.user.tb ?? u.bal)}</span>${room != null ? `<span>Margine stipendi ${money(room)} l'anno</span>` : ''}<span class="pill">${esc(dealStatus(Wd, d))}</span></div>
    </div></div>
    ${log ? `<div class="dlog">${log}</div>` : ''}
    ${actions(Wd, d, p, u, club)}`;
}
function actions(Wd, d, p, u, club) {
  if (d.end) return `<div class="row"><button class="btn" data-act="close">Chiudi</button></div>`;
  if (d.wait === 'them') return `<p class="mut">${d.st === 'medical' ? 'Il giocatore sta facendo le visite mediche.' : 'In attesa di risposta.'} Premi <b>Continua</b> o <b>Un giorno</b> per far passare il tempo: la risposta arriverà nella posta.</p><div class="row"><button class="btn" data-act="close">Chiudi</button>${d.st !== 'medical' ? `<button class="btn ghost" data-act="dQuit" data-id="${d.id}">Ritirati</button>` : ''}</div>`;
  if (d.side === 'out' && d.st === 'club') {
    const o = d.mine || d.off;
    return `<div class="card" style="display:grid;gap:8px"><h3>La loro offerta: ${esc(D.describe(Wd, d.off))}</h3>
      <p class="mut" style="margin:0">Puoi accettare, rifiutare o chiedere di più. Rispondi entro ${D.dayName(Wd, d.exp)}. Pazienza del club ${dots(d.pat)}</p>
      <div class="row"><label class="f">Cifra (M)<input type="number" id="df" step="0.1" min="0" value="${(o.fee * (d.mine ? 1 : 1.2)).toFixed(1)}"></label>
      <label class="f">Pagamento${sel('di', [[1, 'Tutto subito'], [2, 'In 2 rate annuali'], [3, 'In 3 rate annuali']], o.inst || 1)}</label>
      <label class="f">Percentuale sulla rivendita${sel('ds', D.SELL_ON.map(v => [v, v ? v + '%' : 'Nessuna']), o.sell || 0)}</label></div>
      <div class="row"><button class="btn pri" data-act="dAccOut" data-id="${d.id}">Accetta l'offerta</button><button class="btn" data-act="dCntOut" data-id="${d.id}">Controproposta</button><button class="btn danger" data-act="dRejOut" data-id="${d.id}">Rifiuta</button></div></div>`;
  }
  if (d.st === 'club') {
    const o = d.counter || d.mine || { fee: r1(value(p) * .9), inst: 1, sell: 0, swap: null };
    const mine = u.pl.map(id => Wd.players[id]).filter(s => s && s.id !== p.id && !s.loan && canLose(Wd, u, s)).sort((a, b) => ovr(b) - ovr(a));
    return `<div class="card" style="display:grid;gap:8px"><h3>Offerta a ${esc(club.n)}</h3>
      ${d.counter ? `<p style="margin:0">Richiesta del club: <b>${esc(D.describe(Wd, d.counter))}</b></p>` : ''}
      <p class="mut" style="margin:0">Il club risponde in uno o due giorni. Le rate pesano meno sul budget di oggi ma il club le valuta un po' meno; una percentuale sulla rivendita o un giocatore in cambio rendono l'offerta più ricca. Pazienza del club ${dots(d.pat)}</p>
      <div class="row"><label class="f">Cifra (M)<input type="number" id="df" step="0.1" min="0" value="${o.fee.toFixed(1)}"></label>
      <label class="f">Pagamento${sel('di', [[1, 'Tutto subito'], [2, 'In 2 rate annuali'], [3, 'In 3 rate annuali']], o.inst || 1)}</label>
      <label class="f">Percentuale sulla rivendita${sel('ds', D.SELL_ON.map(v => [v, v ? v + '%' : 'Nessuna']), o.sell || 0)}</label>
      <label class="f">Giocatore in cambio${sel('dw', [['', 'Nessuno'], ...mine.map(s => [s.id, `${spName(s.sp)} (${ovr(s)}, ${money(value(s))})`])], o.swap ?? '')}</label></div>
      <div class="row"><button class="btn pri" data-act="dOffer" data-id="${d.id}">Invia l'offerta</button>${d.counter ? `<button class="btn" data-act="dAccCnt" data-id="${d.id}">Accetta la richiesta</button>` : ''}<button class="btn ghost" data-act="dQuit" data-id="${d.id}">Ritirati</button></div></div>`;
  }
  // il tavolo con il giocatore
  const dem = d.dem, t = d.terms || { w: d.ask, y: Math.min(dem.yr[1], Math.max(dem.yr[0], 3)), b: dem.bonus || 0, role: dem.role, rc: dem.rc || 0 };
  const prem = levelPremium(Wd, u, p);
  const ok = (c, txt) => `<li class="${d.terms ? (c ? 'good' : 'bad') : ''}">${d.terms ? (c ? '✓ ' : '✗ ') : ''}${txt}</li>`;
  const tt = d.terms;
  const list = [ok(tt && (dem.role !== 'tit' || tt.role === 'tit') && !(dem.role === 'rot' && tt.role === 'ris'), `Ruolo: ${ROLE_PROM[dem.role].n.toLowerCase()}`),
    ok(tt && tt.y >= dem.yr[0] && tt.y <= dem.yr[1], `Durata: da ${dem.yr[0]} a ${dem.yr[1]} anni`)];
  if (dem.rc) list.push(ok(tt && tt.rc > 0 && tt.rc <= dem.rc, `Clausola rescissoria di al massimo ${money(dem.rc)}`));
  if (dem.bonus) list.push(ok(tt && tt.b >= dem.bonus, `Premio alla firma di ${money(dem.bonus)}`));
  return `<div class="card" style="display:grid;gap:8px"><h3>${d.side === 'renew' ? 'Rinnovo del contratto' : 'Contratto del giocatore'}</h3>
    ${d.deal ? `<p style="margin:0">Accordo con ${esc(club.n)}: <b>${esc(D.describe(Wd, d.deal))}</b>.</p>` : ''}
    <div class="grid g2" style="gap:10px"><div><h4>Le sue richieste</h4><ul class="dem">${list.join('')}</ul></div>
    <div><h4>Stipendio</h4><p style="margin:0">Ora chiede <b>${money(d.ask)}</b> l'anno.</p>${prem > 1.04 ? `<p class="mut" style="margin:4px 0 0">Per lui ${esc(u.n)} è una squadra più debole: chiede ${Math.round((prem - 1) * 100)}% in più. Ogni richiesta accolta (ruolo, durata, clausola) riduce questo sovrapprezzo di un quinto.</p>` : ''}<p class="mut" style="margin:4px 0 0">Pazienza ${dots(d.cpat)}</p></div></div>
    <div class="row"><label class="f">Stipendio annuo (M)<input type="number" id="cw" step="0.01" min="0" value="${(+t.w || 0).toFixed(2)}"></label>
    <label class="f">Anni${sel('cy', [1, 2, 3, 4, 5].map(v => [v, v]), t.y)}</label>
    <label class="f">Premio alla firma (M)<input type="number" id="cb" step="0.05" min="0" value="${(+t.b || 0).toFixed(2)}"></label>
    <label class="f">Ruolo promesso${sel('cr', Object.entries(ROLE_PROM).map(([k, v]) => [k, v.n]), t.role)}</label>
    <label class="f">Clausola rescissoria (M, 0 = nessuna)<input type="number" id="cc" step="0.5" min="0" value="${(+t.rc || 0).toFixed(1)}"></label></div>
    <p class="mut" style="margin:0">Il premio alla firma si paga subito ed è come stipendio spalmato sugli anni. Una promessa non mantenuta a fine stagione fa crollare il morale. Con la clausola, un club più importante può portartelo via pagandola.</p>
    <div class="row"><button class="btn pri" data-act="dTerms" data-id="${d.id}">Proponi</button><button class="btn" data-act="dMeet" data-id="${d.id}">Accogli tutte le richieste</button><button class="btn ghost" data-act="dQuit" data-id="${d.id}">Abbandona</button></div></div>`;
}
const r1 = v => Math.round(v * 10) / 10;

A.openDeal = el => {
  const Wd = W(), d = D.dealById(Wd, +el.dataset.id);
  if (!d) return toast('Trattativa non trovata.');
  modal(dealView(Wd, d));
  const lg = document.querySelector('.dlog'); if (lg) lg.scrollTop = lg.scrollHeight;
};
const reopen = (d, err) => { if (err) toast(err); A.openDeal({ dataset: { id: d.id } }); rerender(); };
const get = el => { const Wd = W(); return [Wd, D.dealById(Wd, +el.dataset.id)]; };
A.startDeal = el => {
  const Wd = W(), p = Wd.players[+el.dataset.id];
  const r = D.startIn(Wd, p); if (r.why) return openPlayer(p.id, r.why);
  reopen(r.d);
};
A.renewTalk = el => {
  const Wd = W(), p = Wd.players[+el.dataset.id];
  const r = D.startRenew(Wd, p); if (r.why) return openPlayer(p.id, r.why);
  reopen(r.d);
};
A.dOffer = el => { const [Wd, d] = get(el); const sw = val('dw'); reopen(d, D.sendOffer(Wd, d, { fee: num('df'), inst: +val('di'), sell: +val('ds'), swap: sw === '' || sw == null ? null : +sw })); };
A.dAccCnt = el => { const [Wd, d] = get(el); reopen(d, D.acceptCounter(Wd, d)); };
A.dQuit = el => { const [Wd, d] = get(el); D.quit(Wd, d); reopen(d); };
A.dAccOut = el => { const [Wd, d] = get(el); reopen(d, D.acceptOut(Wd, d)); };
A.dCntOut = el => { const [Wd, d] = get(el); reopen(d, D.counterOut(Wd, d, { fee: num('df'), inst: +val('di'), sell: +val('ds') })); };
A.dRejOut = el => { const [Wd, d] = get(el); D.rejectOut(Wd, d); reopen(d); };
A.dTerms = el => { const [Wd, d] = get(el); reopen(d, D.proposeTerms(Wd, d, { w: num('cw'), y: +val('cy'), b: num('cb'), role: val('cr'), rc: num('cc') })); };
A.dMeet = el => { const [Wd, d] = get(el); reopen(d, D.meetAll(Wd, d)); };

// ---------- pagina Trattative ----------
SCREENS.trattative = g => {
  const Wd = g.W, u = userTeam(Wd);
  const act = D.active(Wd), ended = (Wd.deals || []).filter(d => d.end && d.s === Wd.season).slice(-15).reverse();
  const row = d => { const p = Wd.players[d.p]; return `<tr class="click" data-act="openDeal" data-id="${d.id}"><td><span class="pn">${sprite(p.sp)}<b>${esc(spName(p.sp))}</b></span></td><td>${KIND[d.side]}</td><td>${d.club >= 0 && d.side !== 'renew' ? esc(Wd.teams[d.club].n) : d.side === 'renew' ? '—' : 'Svincolato'}</td><td class="${d.wait === 'you' && !d.end ? 'acc' : ''}">${esc(dealStatus(Wd, d))}</td><td class="mut">${esc(d.log.at(-1)?.t || '')}</td></tr>`; };
  const exp = u.pl.map(id => Wd.players[id]).filter(p => p && !p.yt && !p.loan && p.con.y <= 2).sort((a, b) => a.con.y - b.con.y || ovr(b) - ovr(a));
  const day = windowOpen(Wd) ? `<span class="pill">${D.DAYS[Wd.day || 0]}</span>` : '';
  return `<div class="head"><h1>Trattative</h1><div class="row"><span class="pill ${windowOpen(Wd) ? 'good' : 'bad'}">${windowOpen(Wd) ? 'Finestra aperta' : 'Finestra chiusa'}</span>${day}<span class="pill">Budget mercato <b>${money(Wd.user.tb ?? u.bal)}</b></span></div></div>
    <p class="mut" style="margin:0">Durante il mercato il tempo passa giorno per giorno: i club rispondono dopo uno o due giorni, le offerte per i tuoi giocatori arrivano nella posta. Le partite si giocano la domenica. I rinnovi si trattano in ogni momento.</p>
    <div class="card"><h3>In corso</h3>${act.length ? `<div class="tw"><table><thead><tr><th>Giocatore</th><th>Tipo</th><th>Club</th><th>Stato</th><th>Ultima notizia</th></tr></thead><tbody>${act.map(row).join('')}</tbody></table></div>` : '<p class="mut">Nessuna trattativa aperta. Dal Mercato apri la scheda di un giocatore e scegli «Tratta».</p>'}</div>
    <div class="card"><h3>Contratti in scadenza</h3>${exp.length ? `<div class="tw"><table><thead><tr><th>Giocatore</th><th class="r">Val</th><th class="r">Stipendio</th><th>Scadenza</th><th></th></tr></thead><tbody>${exp.map(p => `<tr><td><span class="pn">${sprite(p.sp)}<b>${esc(spName(p.sp))}</b></span></td><td class="r">${ovr(p)}</td><td class="r">${money(p.con.w)}</td><td class="${p.con.y <= 1 ? 'bad' : ''}">${p.con.y <= 1 ? 'fine stagione' : 'fra due stagioni'}</td><td>${p.pre != null ? `<span class="bad">pre-contratto con ${esc(Wd.teams[p.pre].n)}</span>` : `<button class="btn sm" data-act="renewTalk" data-id="${p.id}">${D.dealOf(Wd, p.id)?.side === 'renew' ? 'Riprendi' : 'Rinnova'}</button>`}</td></tr>`).join('')}</tbody></table></div>` : '<p class="mut">Nessun contratto in scadenza nelle prossime due stagioni.</p>'}</div>
    ${ended.length ? `<div class="card"><h3>Concluse in stagione</h3><div class="tw"><table><tbody>${ended.map(row).join('')}</tbody></table></div></div>` : ''}`;
};
