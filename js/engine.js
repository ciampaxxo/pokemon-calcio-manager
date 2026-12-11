// Motore partita a zone, minuto per minuto. Ogni minuto la squadra in possesso prova da 1 a 3 azioni
// nella zona in cui si trova (impostazione, centrocampo, trequarti, area); poi si contende il pallone.
// Lo stesso motore serve la diretta e la simulazione veloce.
import { SPECIES, WEATHER, eff, roleFit } from './data.js';
import { attrs, ovrAt, slotsOf } from './world.js';
import { rnd, ri, clamp, wpick, pick } from './rng.js';

export const STYLES = {
  equilibrato: { n: 'Equilibrato', mid: 1, att: 1, def: 1, press: 1 },
  offensivo: { n: 'Offensivo', mid: 1, att: 1.12, def: .93, press: 1 },
  difensivo: { n: 'Difensivo', mid: 1, att: .93, def: 1.12, press: 1 },
  possesso: { n: 'Possesso palla', mid: 1.14, att: .97, def: 1, press: 1 },
  contropiede: { n: 'Contropiede', mid: .92, att: 1.17, def: 1, press: 1 },
  pressing: { n: 'Pressing alto', mid: 1, att: 1, def: .95, press: 1.2 }
};
export const DIALS = {
  tempo: ['Ragionato', 'Normale', 'Diretto'],
  line: ['Bassa', 'Media', 'Alta'],
  press: ['Basso', 'Medio', 'Alto']
};
// sessioni di preparazione della partita: un piccolo vantaggio nella fase allenata
export const PREP = {
  pos: { n: 'Possesso', d: 'Costruzione e passaggi: impostazione e centrocampo un po’ più efficaci.' },
  def: { n: 'Non possesso', d: 'Pressione e marcature: centrocampo e difesa un po’ più solidi.' },
  set: { n: 'Palle inattive', d: 'Rigori, punizioni e calci d’angolo: più precisione.' }
};
// indicazioni dalla panchina durante la diretta: la squadra può reagire bene o male
export const SHOUTS = {
  inc: { n: 'Incoraggia', d: 'Fiducia a tutti: funziona meglio quando si è sotto.' },
  dem: { n: 'Pretendi di più', d: 'Più spinta in attacco; con il morale basso può innervosire.' },
  calm: { n: 'Mantieni la calma', d: 'Più ordine dietro, meno spinta: utile quando si è avanti.' },
  conc: { n: 'Concentrazione', d: 'Attenzione in difesa negli ultimi minuti.' }
};
// caratteristiche speciali ricavate dagli attributi
export const TRAITS = {
  cecchino: { n: 'Cecchino', d: 'Tiro 85+', ok: a => a.TIR >= 85, ctx: 'shot', m: 1.08 },
  velocista: { n: 'Velocista', d: 'Velocità 85+', ok: a => a.VEL >= 85, ctx: 'drib', m: 1.05 },
  dribblatore: { n: 'Dribblatore', d: 'Dribbling 85+', ok: a => a.DRI >= 85, ctx: 'drib', m: 1.08 },
  regista: { n: 'Regista', d: 'Passaggio 82+', ok: a => a.PAS >= 82, ctx: 'pass', m: 1.08 },
  muro: { n: 'Muro', d: 'Difesa 85+', ok: a => a.DIF >= 85, ctx: 'tack', m: 1.08 },
  carroarmato: { n: 'Carro armato', d: 'Fisico 85+ e Resistenza 75+', ok: a => a.FIS >= 85 && a.RES >= 75, ctx: 'tack', m: 1.05 },
  instancabile: { n: 'Instancabile', d: 'Resistenza 88+', ok: a => a.RES >= 88, ctx: 'mid', m: 1.04 },
  manisicure: { n: 'Mani sicure', d: 'Parate 85+', ok: a => a.PAR >= 85, ctx: 'gk', m: 1.08 },
  bomber: { n: 'Bomber', d: 'Tiro 75+, Velocità 70+, Fisico 70+', ok: a => a.TIR >= 75 && a.VEL >= 70 && a.FIS >= 70, ctx: 'shot', m: 1.05 },
  motore: { n: 'Motore', d: 'Resistenza 82+ e Passaggio 70+', ok: a => a.RES >= 82 && a.PAS >= 70, ctx: 'mid', m: 1.06 }
};
export function traitsOf(a) { return Object.keys(TRAITS).filter(k => TRAITS[k].ok(a)); }

const SHOT_W = { POR: 0, DC: .45, TER: .55, MED: .8, CC: 1.4, TRQ: 2.3, ALA: 2.3, ATT: 3.4 };
const AST_W = { POR: .05, DC: .3, TER: 1, MED: .8, CC: 1.6, TRQ: 2.4, ALA: 2, ATT: 1.1 };
const LINE = { POR: 'G', DC: 'D', TER: 'D', MED: 'C', CC: 'C', TRQ: 'C', ALA: 'A', ATT: 'A' };
// parametri calibrati con tests/engine.test.mjs
export const CFG = { home: 1.06, build: .8, midBase: .5, thirdBase: .4, acc: .3, conv: .31, cross: .3, foul: .17, yellow: .34, red: .02, pen: .07, flip: .3, fatigue: .18 };

export function pname(W, id) {
  const p = W.players[id]; if (!p) return '?';
  return SPECIES[p.sp].n.replace(/ \((.+)\)$/, ' $1') + (p.sh ? ' #' + p.sh : '');
}
function typeMul(attType, defTypes) {
  const e = eff(attType, defTypes);
  return e === 0 ? .86 : e < .5 ? .9 : e < 1 ? .95 : e === 1 ? 1 : e < 4 ? 1.07 : 1.12;
}
function mkOn(W, p, role, x, y, weather) {
  const sp = SPECIES[p.sp], w = WEATHER[weather] || WEATHER.sereno;
  let wm = 1;
  if (sp.ty.some(t => w.up.includes(t))) wm *= 1.03;
  if (sp.ty.some(t => w.down.includes(t))) wm *= .97;
  const a = attrs(p);
  return { id: p.id, p, role, x, y, a, fam: roleFit(sp.role, sp.role2, role), wm, o: ovrAt(p, role), ty: sp.ty, yc: 0, tr: traitsOf(a) };
}
function makeSide(W, t, k, weather) {
  const slots = slotsOf(t.tac.f);
  const on = [];
  t.xi.forEach((id, i) => { if (id != null && W.players[id]) on.push(mkOn(W, W.players[id], slots[i][0], slots[i][1], slots[i][2], weather)); });
  const bench = (t.bench || []).filter(id => W.players[id] && !W.players[id].inj && !W.players[id].ban).slice(0, 9);
  // preparazione della partita: fino a 3 sessioni (possesso, non possesso, palle inattive)
  const prep = (t.prep || []).filter(x => PREP[x]).slice(0, 3);
  return { k, team: t, tac: { style: 'equilibrato', tempo: 1, line: 1, press: 1, ...t.tac }, on, bench, subs: 5, used: new Set(on.map(x => x.id)), off: [], prep: new Set(prep), shout: null };
}

export class Match {
  constructor(W, home, away, o = {}) {
    this.W = W; this.o = o;
    this.weather = o.weather || 'sereno';
    this.neutral = !!o.neutral;
    this.s = [makeSide(W, home, 0, this.weather), makeSide(W, away, 1, this.weather)];
    this.min = 0; this.end = 90 + ri(1, 5); this.half = 45 + ri(0, 2);
    this.g = [0, 0]; this.ev = []; this.log = !!o.log;
    this.st = { poss: [0, 0], sh: [0, 0], sot: [0, 0], cor: [0, 0], fou: [0, 0], yc: [0, 0], rc: [0, 0], off: [0, 0] };
    this.rt = {}; this.played = {};
    for (const s of this.s) for (const x of s.on) { this.rt[x.id] = 6.2; this.played[x.id] = 0; }
    this.goals = []; this.cards = []; this.inj = []; this.trace = []; this.acts = [];
    this.done = false; this.htDone = false;
    this.ball = rnd() < .5 ? 0 : 1; this.zone = 1; // zona di chi attacca: 0 impostazione, 1 centrocampo, 2 trequarti, 3 area
    this.calc();
    this.say(-1, 'ko', `Calcio d'inizio! ${home.n} contro ${away.n}. Meteo: ${WEATHER[this.weather].n}.`);
  }
  say(side, k, txt, extra) {
    if (this.log || ['goal', 'red', 'inj', 'sub', 'pen', 'yc', 'ft', 'ht', 'ko', 'shout'].includes(k))
      this.ev.push({ m: Math.min(this.min, 90) + (this.min > 90 ? '+' + (this.min - 90) : ''), mm: this.min, s: side, k, txt, ...extra });
  }
  // attributo effettivo: ruolo, condizione, meteo, morale, caratteristiche speciali
  ea(x, k, ctx) {
    let v = x.a[k] * x.fam * x.wm * (.72 + .28 * x.p.fit / 100) * (1 + (x.p.mor - 65) / 1000);
    if (ctx) for (const t of x.tr) if (TRAITS[t].ctx === ctx) v *= TRAITS[t].m;
    return v;
  }
  calc() {
    for (const s of this.s) {
      const st = STYLES[s.tac.style] || STYLES.equilibrato;
      const L = r => s.on.filter(x => LINE[x.role] === r);
      const avg = (arr, f) => arr.length ? arr.reduce((a, x) => a + f(x), 0) / arr.length : 25;
      const D = L('D'), C = L('C'), A = L('A');
      // reparto incompleto: si divide per gli slot del modulo
      const nominal = slotsOf(s.team.tac.f).reduce((o, sl) => (o[LINE[sl[0]]] = (o[LINE[sl[0]]] || 0) + 1, o), {});
      const short = (arr, r) => Math.min(1, arr.length / (nominal[r] || arr.length || 1));
      const home = !this.neutral && s.k === 0 ? CFG.home : 1;
      s.cover = 1 / (1 + .7 * Math.max(0, 11 - s.on.length));
      s.build = avg(D, x => this.ea(x, 'PAS', 'pass') * .7 + this.ea(x, 'DRI') * .3) * home;
      s.press = avg([...A, ...C], x => this.ea(x, 'VEL') * .5 + this.ea(x, 'RES', 'mid') * .5) * st.press * (.9 + .1 * s.tac.press) * s.cover;
      s.midA = avg(C, x => this.ea(x, 'PAS', 'pass') * .5 + this.ea(x, 'DRI', 'drib') * .3 + this.ea(x, 'RES', 'mid') * .2) * short(C, 'C') * st.mid * home;
      s.midD = avg(C, x => this.ea(x, 'DIF', 'tack') * .5 + this.ea(x, 'RES', 'mid') * .3 + this.ea(x, 'FIS') * .2) * short(C, 'C') * st.mid * s.cover * home;
      s.attM = st.att * (1 + .03 * (s.tac.tempo - 1)) * home;
      s.defM = st.def * (1 - .04 * (s.tac.line - 1)) * s.cover;
      if (s.prep.has('pos')) { s.build *= 1.03; s.midA *= 1.03; }
      if (s.prep.has('def')) { s.midD *= 1.03; s.defM *= 1.025; }
      const sh = s.shout && this.min < s.shout.until ? s.shout : null;
      if (sh) { s.attM *= sh.att; s.defM *= sh.def; s.midA *= sh.mid; }
      s.lineHigh = s.tac.line - 1;
    }
  }
  // protagonisti delle azioni
  pickAtt(s) { const c = s.on.filter(x => LINE[x.role] === 'A' || x.role === 'TRQ'); const pool = c.length ? c : s.on.filter(x => x.role !== 'POR'); return pool.length ? wpick(pool, pool.map(x => x.a.DRI + x.a.VEL)) : s.on[0]; }
  pickDef(s) { const c = s.on.filter(x => LINE[x.role] === 'D' || x.role === 'MED'); return pick(c.length ? c : s.on); }
  pickMid(s) { const c = s.on.filter(x => LINE[x.role] === 'C'); return pick(c.length ? c : s.on); }
  pickShooter(s) { const c = s.on.filter(x => x.role !== 'POR'); return c.length ? wpick(c, c.map(x => SHOT_W[x.role] * x.a.TIR ** 1.1)) : s.on[0]; }
  pickAssist(s, not) { const c = s.on.filter(x => x !== not && x.role !== 'POR'); return c.length ? wpick(c, c.map(x => AST_W[x.role] * x.a.PAS ** 1.5)) : null; }
  gkOf(s) { return s.on.find(x => x.role === 'POR') || s.on.reduce((a, b) => (a.a.PAR > b.a.PAR ? a : b), s.on[0]); }
  rate(x, d) { if (x && this.rt[x.id] != null) this.rt[x.id] += d; }
  // azioni per il campo della diretta: k = squadra in possesso dopo l'azione, z = sua zona (0-3).
  // Solo grafica: le scelte casuali usano Math.random per non toccare il risultato.
  // trace è la coda che il campo animato consuma; acts resta intera per l'analisi del dopo partita
  tr(t, k, a, b, x) { if (this.o.trace) { const e = { t, k, a: a ? a.id : null, b: b ? b.id : null, m: this.min, g: [this.g[0], this.g[1]], ...x }; this.trace.push(e); this.acts.push(e); } }
  vis(s, line) { if (!this.o.trace) return null; const c = s.on.filter(x => LINE[x.role] === line); const l = c.length ? c : s.on.filter(x => x.role !== 'POR'); return l[Math.floor(Math.random() * l.length)] || s.on[0]; }
  flip(zone) { this.ball = 1 - this.ball; this.zone = zone; }
  n(x) { return pname(this.W, x.id); }

  step() {
    for (const q of this.s) if (q.shout && this.min === q.shout.until) this.calc();
    if (this.done) return;
    this.min++;
    if (this.min === this.half + 1 && !this.htDone) { this.htDone = true; this.say(-1, 'ht', `Fine primo tempo: ${this.g[0]}-${this.g[1]}.`); this.ai(0, true); this.ai(1, true); this.tr('ko', this.ball, null, null, { z: 1, ht: 1 }); }
    if (this.min % 5 === 0) this.calc();
    this.st.poss[this.ball]++;
    for (const s of this.s) for (const x of s.on) this.played[x.id] = (this.played[x.id] || 0) + 1;
    const acts = ri(1, 3);
    for (let i = 0; i < acts && !this.done; i++) this.action();
    // contesa a centrocampo
    const S = this.s[this.ball], O = this.s[1 - this.ball];
    const keep = S.midA * (1 + .05 * (1 - S.tac.tempo)), win = O.midD * (1 + .05 * (O.tac.press - 1)) * (STYLES[O.tac.style] || STYLES.equilibrato).press;
    if (rnd() < clamp(CFG.flip + (win - keep) / 140, .12, .55)) { this.flip(1); this.tr('tackle', O.k, this.vis(O, 'C'), null, { z: 1 }); }
    // stanchezza
    for (const s of this.s) {
      const f = CFG.fatigue * (1 + .15 * (s.tac.press - 1) + .08 * (s.tac.tempo - 1)) * ((STYLES[s.tac.style] || STYLES.equilibrato).press > 1 ? 1.12 : 1);
      for (const x of s.on) x.p.fit = Math.max(5, x.p.fit - f * (1.35 - x.a.RES / 100));
    }
    if (rnd() < .0016) this.injury(null);
    this.ai(0); this.ai(1);
    if (this.min >= this.end) this.finish();
  }
  action() {
    const S = this.s[this.ball], O = this.s[1 - this.ball], k = S.k;
    if (!S.on.length || !O.on.length) return;
    if (this.zone === 0) { // impostazione dalla difesa
      const p = clamp(CFG.build + (S.build - O.press) / 200, .5, .95);
      if (rnd() < p) { this.zone = 1; this.tr('pass', k, this.vis(S, 'D'), this.vis(S, 'C'), { z: 1 }); }
      else { const w = this.pickAtt(O); this.rate(w, .05); if (this.log) this.say(1 - k, 'int', `${this.n(w)} intercetta un passaggio in uscita di ${S.team.n}!`); this.flip(2); this.tr('int', 1 - k, w, null, { z: 2 }); }
      return;
    }
    if (this.zone === 1) { // centrocampo
      const a = this.pickMid(S), d = this.pickMid(O);
      const av = this.ea(a, 'PAS', 'pass') * .6 + this.ea(a, 'DRI', 'drib') * .4, dv = this.ea(d, 'DIF', 'tack') * .6 + this.ea(d, 'FIS') * .4;
      const p = clamp(CFG.midBase + (av * S.attM - dv * O.defM) / 100 + .04 * (S.tac.tempo - 1), .25, .8);
      if (rnd() < p) { this.zone = 2; this.rate(a, .03); this.tr('pass', k, a, this.vis(S, 'A'), { z: 2 }); if (this.log && rnd() < .25) this.say(k, 'pass', `${this.n(a)} verticalizza per ${S.team.n}.`); }
      else { this.rate(d, .04); if (rnd() < CFG.foul * .7) return this.foul(O, S, d, false); this.flip(1); this.tr('tackle', 1 - k, d, a, { z: 1 }); }
      return;
    }
    if (this.zone === 2) { // trequarti: uno contro uno o cross
      const a = this.pickAtt(S), d = this.pickDef(O);
      const tm = typeMul(a.ty[0], d.ty);
      const av = (this.ea(a, 'DRI', 'drib') * .6 + this.ea(a, 'VEL', 'drib') * .4) * S.attM * tm;
      const dv = (this.ea(d, 'DIF', 'tack') * .65 + this.ea(d, 'FIS', 'tack') * .35) * O.defM;
      const p = clamp(CFG.thirdBase + (av - dv) / 90 + .05 * O.lineHigh, .15, .75);
      if (rnd() < p) {
        this.zone = 3; this.rate(a, .08);
        const cr = this.log ? rnd() < CFG.cross : Math.random() < CFG.cross;
        this.tr(cr ? 'cross' : 'drib', k, a, d, { z: 3 });
        if (this.log) this.say(k, 'drib', cr ? `Cross dalla fascia di ${this.n(a)}...` : `${this.n(a)} salta ${this.n(d)} ed entra in area!`);
        this.shot(S, O, a);
      } else {
        this.rate(d, .06);
        if (rnd() < CFG.foul) return this.foul(O, S, d, true);
        if (rnd() < .25) { this.st.cor[k]++; this.tr('corner', k, d, null, { z: 3 }); if (this.log) this.say(k, 'cor', `${this.n(d)} spazza in angolo.`); if (rnd() < .3) return this.shot(S, O, null, 'cor'); }
        this.flip(0); this.tr('tackle', 1 - k, d, a, { z: 0 });
      }
      return;
    }
    this.shot(S, O, null);
  }
  // fine di un'azione da tiro: il pallone passa a chi difendeva (rimessa o presa del portiere)
  after(k, gk, r) { if (!this.o.trace) return; if (r === 'x') r = this.acts.at(-1)?.r; this.tr('restart', 1 - k, r === 'save' ? gk : this.vis(this.s[1 - k], 'D'), null, { z: 0, r }); }
  shot(S, O, creator, how = '') {
    const k = S.k, sh = this.pickShooter(S), gk = this.gkOf(O);
    if (!sh || !gk) return;
    const as = creator && creator !== sh ? creator : (rnd() < .65 ? this.pickAssist(S, sh) : null);
    this.st.sh[k]++;
    if (as && how !== 'cor') this.tr('pass', k, as, sh, { z: 3 });
    const sv = this.ea(sh, 'TIR', 'shot') * S.attM;
    const acc = clamp(CFG.acc + (sv - 50) / 200 - (how === 'cor' ? .08 : 0), .15, .85);
    if (rnd() < acc) {
      this.st.sot[k]++;
      const gv = this.ea(gk, 'PAR', 'gk') * O.defM;
      const conv = clamp((CFG.conv * (1 + .08 * O.lineHigh) / O.cover) + (sv - gv) / 150, .08, .7) * typeMul(sh.ty[0], gk.ty) * (how === 'cor' && S.prep.has('set') ? 1.12 : 1);
      if (rnd() < conv) { this.tr('shot', k, sh, gk, { z: 3, r: 'goal', how }); return this.goal(S, O, sh, as, how); }
      this.tr('shot', k, sh, gk, { z: 3, r: 'save', how });
      this.rate(gk, .3); this.rate(sh, .05);
      if (rnd() < .3) this.st.cor[k]++;
      if (this.log) this.say(k, 'save', pick([`Tiro di ${this.n(sh)}: parata di ${this.n(gk)}!`, `${this.n(gk)} vola e devia la conclusione di ${this.n(sh)}.`, `Colpo di testa di ${this.n(sh)}, blocca ${this.n(gk)}.`]));
    } else {
      this.rate(sh, -.04);
      if (rnd() < .4) { this.tr('shot', k, sh, this.vis(O, 'D'), { z: 3, r: 'block', how }); if (rnd() < .4) this.st.cor[k]++; if (this.log) this.say(k, 'blk', `La conclusione di ${this.n(sh)} viene murata.`); }
      else {
        const post = this.log ? rnd() < .1 : Math.random() < .1;
        this.tr('shot', k, sh, gk, { z: 3, r: post ? 'post' : 'miss', how });
        if (this.log) this.say(k, 'miss', post ? `${this.n(sh)} colpisce il palo!` : pick([`${this.n(sh)} calcia alto.`, `Occasione per ${S.team.n}: ${this.n(sh)} manda fuori di poco.`, `Diagonale di ${this.n(sh)}, a lato.`]));
      }
    }
    this.flip(0); this.after(k, gk, 'x');
  }
  goal(S, O, sh, as, how) {
    const k = S.k;
    this.g[k]++;
    this.rate(sh, 1.05); if (as) this.rate(as, .6);
    for (const x of O.on) if (LINE[x.role] === 'D' || x.role === 'POR') this.rate(x, -.22);
    this.goals.push({ side: k, id: sh.id, as: as ? as.id : null, m: this.min, how });
    const sc = `${this.g[0]}-${this.g[1]}`;
    const txt = how === 'pen' ? `GOL su rigore di ${this.n(sh)}! ${sc}`
      : how === 'fk' ? `GOL su punizione di ${this.n(sh)}! ${sc}`
        : `GOL! ${this.n(sh)} segna per ${S.team.n}` + (as ? ` su assist di ${this.n(as)}` : '') + `. ${sc}`;
    this.say(k, 'goal', txt, { id: sh.id });
    this.tr('goal', k, sh, as, { z: 3, how });
    this.ball = 1 - k; this.zone = 1;
    this.tr('ko', 1 - k, null, null, { z: 1 });
    this.ai(0, false, true); this.ai(1, false, true);
  }
  foul(D, S, f, dangerous) {
    const k = D.k;
    this.st.fou[k]++;
    if (!f) f = this.pickDef(D);
    this.tr('foul', S.k, f, null, { z: dangerous ? 2 : 1 });
    if (rnd() < CFG.yellow * (f.yc ? .2 : 1)) this.card(D, f, rnd() < CFG.red);
    if (rnd() < .03) this.injury(S);
    if (dangerous && rnd() < CFG.pen) { // rigore
      const tk = S.on.find(x => x.id === S.tac.pen) || this.pickShooter(S), gk = this.gkOf(D);
      if (!tk || !gk) return;
      this.st.sh[S.k]++;
      this.say(S.k, 'pen', `Rigore per ${S.team.n}! Sul dischetto ${this.n(tk)}.`);
      if (rnd() < clamp(.74 + (tk.a.TIR - gk.a.PAR) / 300 + (S.prep.has('set') ? .04 : 0), .55, .92)) { this.st.sot[S.k]++; this.tr('shot', S.k, tk, gk, { z: 3, r: 'goal', how: 'pen' }); return this.goal(S, D, tk, null, 'pen'); }
      this.tr('shot', S.k, tk, gk, { z: 3, r: 'save', how: 'pen' }); this.after(S.k, gk, 'save');
      this.rate(gk, .6); this.rate(tk, -.4);
      this.say(S.k, 'pen', `${this.n(gk)} para il rigore di ${this.n(tk)}!`);
      return this.flip(0);
    }
    if (dangerous && rnd() < .35) { // punizione dal limite
      const tk = S.on.find(x => x.id === S.tac.fk) || this.pickShooter(S), gk = this.gkOf(D);
      if (!tk || !gk) return;
      this.st.sh[S.k]++;
      if (rnd() < clamp(.07 * this.ea(tk, 'TIR', 'shot') / Math.max(30, gk.a.PAR) * 1.2 * (S.prep.has('set') ? 1.2 : 1), .02, .17)) { this.st.sot[S.k]++; this.tr('shot', S.k, tk, gk, { z: 2, r: 'goal', how: 'fk' }); return this.goal(S, D, tk, null, 'fk'); }
      this.tr('shot', S.k, tk, gk, { z: 2, r: 'miss', how: 'fk' }); this.after(S.k, gk, 'miss');
      if (this.log) this.say(S.k, 'fk', `Punizione di ${this.n(tk)}: palla di poco sopra la traversa.`);
      return this.flip(0);
    }
    if (this.log && rnd() < .3) this.say(k, 'foul', `Fallo di ${this.n(f)}.`);
  }
  card(D, x, red) {
    const k = D.k;
    if (!D.on.includes(x)) return;
    if (!red) {
      x.yc++; this.st.yc[k]++; this.rate(x, -.3); this.tr('card', 1 - k, x, null, { c: x.yc >= 2 ? 'r' : 'y' });
      this.cards.push({ id: x.id, c: 'y' });
      if (x.yc < 2) { this.say(k, 'yc', `Cartellino giallo per ${this.n(x)}.`, { id: x.id }); return; }
    }
    this.st.rc[k]++; this.rate(x, -1.2); if (red) this.tr('card', 1 - k, x, null, { c: 'r' });
    this.cards.push({ id: x.id, c: 'r' });
    D.on = D.on.filter(y => y !== x); D.off.push(x.id); (D.offX ||= []).push(x);
    this.say(k, 'red', `Cartellino rosso per ${this.n(x)}! ${D.team.n} in ${D.on.length}.`, { id: x.id });
    this.calc(); this.ai(0, false, true); this.ai(1, false, true);
  }
  injury(side) {
    const s = side || this.s[rnd() < .5 ? 0 : 1];
    if (!s.on.length) return;
    const x = pick(s.on);
    if (x.hurt) return;
    const w = rnd() < .65 ? 1 : rnd() < .75 ? ri(2, 3) : ri(4, 6);
    x.hurt = true;
    this.inj.push({ id: x.id, w });
    this.say(s.k, 'inj', `${this.n(x)} si fa male e chiede il cambio.`, { id: x.id });
    if (this.o.manual !== s.k) this.autoSub(s, x);
    else this.pendingInjury = x.id; // decide l'allenatore umano
  }
  sub(s, outX, inId) {
    if (s.subs <= 0 || !s.bench.includes(inId) || !s.on.includes(outX)) return false;
    const p = this.W.players[inId];
    const nx = mkOn(this.W, p, outX.role, outX.x, outX.y, this.weather);
    s.on[s.on.indexOf(outX)] = nx;
    s.bench = s.bench.filter(id => id !== inId); s.subs--; s.used.add(inId); s.off.push(outX.id); (s.offX ||= []).push(outX);
    this.rt[inId] = 6.2; this.played[inId] = 0;
    if (this.pendingInjury === outX.id) this.pendingInjury = null;
    this.say(s.k, 'sub', `Cambio per ${s.team.n}: entra ${this.n(nx)}, esce ${this.n(outX)}.`);
    this.calc();
    return true;
  }
  autoSub(s, outX) {
    const c = s.bench.map(id => this.W.players[id]).filter(p => p && !p.inj);
    if (!c.length || s.subs <= 0) { if (outX.hurt) { s.on = s.on.filter(y => y !== outX); s.off.push(outX.id); (s.offX ||= []).push(outX); this.calc(); } return; }
    const best = c.reduce((a, b) => (ovrAt(a, outX.role) >= ovrAt(b, outX.role) ? a : b));
    this.sub(s, outX, best.id);
  }
  // allenatore del computer: guarda la partita in momenti precisi e quando succede qualcosa
  ai(k, half, event) {
    if (this.o.manual === k) return;
    const s = this.s[k], m = this.min, diff = this.g[k] - this.g[1 - k];
    if (!s.on.some(x => x.role === 'POR') && s.subs > 0) {
      const gk = s.bench.map(id => this.W.players[id]).find(p => SPECIES[p.sp].role === 'POR');
      const out = s.on.filter(x => LINE[x.role] === 'A')[0] || s.on[s.on.length - 1];
      if (gk && out) { out.role = 'POR'; this.sub(s, out, gk.id); }
    }
    const tired = s.on.filter(x => x.role !== 'POR').sort((a, b) => a.p.fit - b.p.fit)[0];
    const thr = m >= 75 ? 50 : m >= 60 ? 42 : 32;
    if (tired && tired.p.fit < thr && s.subs > 0) this.autoSub(s, tired);
    if (!(half || event || m === 60 || m === 70 || m === 80)) return;
    if (s.subs > 0 && (m >= 60 || half)) {
      const t2 = s.on.filter(x => x.role !== 'POR').sort((a, b) => a.p.fit - b.p.fit)[0];
      if (t2 && t2.p.fit < 70) this.autoSub(s, t2);
    }
    if (diff <= -2 || (diff === -1 && m >= 60)) {
      if (s.tac.style !== 'offensivo' && s.tac.style !== 'pressing') { s.tac.style = 'offensivo'; this.calc(); }
      else if (s.tac.line < 2) { s.tac.line++; this.calc(); }
    } else if (diff > 0 && m >= 80 && s.tac.style !== 'difensivo') { s.tac.style = 'difensivo'; this.calc(); }
  }
  finish() {
    this.done = true;
    const d = this.g[0] - this.g[1];
    for (const s of this.s) {
      const res = Math.sign(s.k === 0 ? d : -d);
      for (const id of new Set([...s.used, ...s.off])) {
        if (this.rt[id] == null) continue;
        this.rt[id] = Math.round(clamp(this.rt[id] + res * .3 + (rnd() - .5) * .7, 3, 10) * 10) / 10;
      }
      if (this.g[1 - s.k] === 0) { const gk = this.gkOf(s); if (gk) this.rt[gk.id] = Math.min(10, this.rt[gk.id] + .5); }
    }
    let best = null; for (const [id, r] of Object.entries(this.rt)) if (this.played[id] > 0 && (!best || r > this.rt[best])) best = id;
    this.motm = best ? +best : null;
    this.say(-1, 'ft', `Triplice fischio: ${this.s[0].team.n} ${this.g[0]} - ${this.g[1]} ${this.s[1].team.n}.`);
  }
  run() { while (!this.done) this.step(); return this; }
  // indicazione dalla panchina: effetto per 15 minuti, la reazione dipende da risultato e morale
  shout(k, key) {
    const s = this.s[k], diff = this.g[k] - this.g[1 - k];
    if (s.shout && this.min < s.shout.next) return { ok: false, txt: 'La squadra ha appena ricevuto un’indicazione: aspetta qualche minuto.' };
    const mor = s.on.reduce((a, x) => a + x.p.mor, 0) / Math.max(1, s.on.length);
    let att = 1, def = 1, mid = 1, good = true, txt;
    if (key === 'inc') { good = diff <= 0 || Math.random() < .6; if (good) { att = 1.03; mid = 1.03; } txt = good ? 'I giocatori rispondono con fiducia.' : 'La squadra si rilassa troppo: nessun effetto.'; }
    if (key === 'dem') { good = mor >= 55 ? Math.random() < .8 : Math.random() < .45; if (good) { att = 1.06; mid = 1.02; } else { att = .97; mid = .97; } txt = good ? 'I giocatori alzano il ritmo: più spinta in avanti.' : 'Qualcuno non la prende bene: la squadra si innervosisce.'; }
    if (key === 'calm') { good = diff >= 0 || Math.random() < .5; if (good) { def = 1.05; att = .97; } txt = good ? 'La squadra si compatta e gioca con ordine.' : 'Sotto nel punteggio, la calma sembra rassegnazione.'; }
    if (key === 'conc') { good = this.min >= 60 || Math.random() < .6; if (good) def = 1.04; txt = good ? 'Massima attenzione dietro.' : 'Troppo presto: la concentrazione cala in fretta.'; }
    s.shout = { k: key, until: this.min + 15, next: this.min + 10, att, def, mid };
    this.calc();
    this.say(k, 'shout', `${SHOUTS[key].n}: ${txt}`);
    return { ok: good, txt };
  }
  result() {
    return {
      h: this.s[0].team.id, a: this.s[1].team.id, hg: this.g[0], ag: this.g[1], goals: this.goals, cards: this.cards, inj: this.inj,
      rt: this.rt, played: this.played, motm: this.motm, st: this.st, weather: this.weather
    };
  }
}

// rigori dopo un pareggio nelle eliminazioni dirette
export function shootout(W, A, B) {
  const takers = t => t.xi.filter(Boolean).map(id => W.players[id]).filter(Boolean).sort((a, b) => attrs(b).TIR - attrs(a).TIR);
  const gk = t => { const id = t.xi[0]; return id != null && W.players[id] ? attrs(W.players[id]).PAR : 50; };
  const ta = takers(A), tb = takers(B); let a = 0, b = 0;
  const kick = (p, g) => rnd() < clamp(.75 + ((p ? attrs(p).TIR : 50) - g) / 300, .55, .9);
  for (let i = 0; i < 5; i++) { a += kick(ta[i % ta.length], gk(B)); b += kick(tb[i % tb.length], gk(A)); }
  let i = 5; while (a === b && i < 40) { a += kick(ta[i % ta.length], gk(B)); b += kick(tb[i % tb.length], gk(A)); i++; }
  if (a === b) a++;
  return [a, b];
}

// ---------- analisi della partita ----------
// Dalle azioni registrate (trace) si ricavano una mappa di calore per squadra e la rete dei passaggi:
// la posizione di un'azione unisce la zona del pallone e il posto del giocatore nel modulo.
const ZDEP = [18, 40, 62, 84];
export function analysis(m) {
  const pos = {}, side = {};
  for (const s of m.s) for (const x of [...s.on, ...(s.offX || [])]) { pos[x.id] = [x.x, x.y]; side[x.id] = s.k; }
  const heat = [new Array(24).fill(0), new Array(24).fill(0)], pl = [{}, {}], pass = [{}, {}];
  const at = (id, k, z) => { const p = pos[id]; if (!p) return null; const own = side[id] === k; const d = own ? ZDEP[z ?? 1] : 100 - ZDEP[z ?? 1]; return [p[0], Math.max(2, Math.min(98, p[1] * .45 + d * .55))]; };
  for (const e of m.acts || m.trace) {
    for (const id of [e.a, e.b]) {
      if (id == null || side[id] == null) continue;
      if (id === e.b && e.t !== 'pass') continue;
      const q = at(id, e.k, e.z); if (!q) continue;
      const k = side[id], c = Math.min(5, Math.floor(q[1] / 100 * 6)) * 4 + Math.min(3, Math.floor(q[0] / 100 * 4));
      heat[k][c]++;
      const r = pl[k][id] ||= [0, 0, 0]; r[0] += q[0]; r[1] += q[1]; r[2]++;
    }
    if (e.t === 'pass' && e.a != null && e.b != null && side[e.a] === side[e.b] && e.a !== e.b) { const k = side[e.a], key = e.a < e.b ? e.a + '-' + e.b : e.b + '-' + e.a; pass[k][key] = (pass[k][key] || 0) + 1; }
  }
  return [0, 1].map(k => ({
    heat: heat[k],
    pl: Object.fromEntries(Object.entries(pl[k]).map(([id, r]) => [id, [Math.round(r[0] / r[2]), Math.round(r[1] / r[2]), r[2]]])),
    pass: Object.entries(pass[k]).map(([key, n]) => [...key.split('-').map(Number), n]).sort((a, b) => b[2] - a[2]).slice(0, 18)
  }));
}
