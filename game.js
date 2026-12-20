/* محرك «حروف مع محفد»: يشتغل على جهاز صاحب الغرفة فقط. S بيانات عادية عشان تنحفظ وترجع بعد التحديث. */
(function (root) {
'use strict';
/* ---------- فهم الإجابة ---------- */
const FILL = new Set('في من على عن مع و او يا هو هي انا ابي ابغى يعني والله اكيد ممكن شي حق الى الي اللي انه ان ما كل'.split(' '));
function norm(t) {
  return String(t || '').toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[گ]/g, 'ق').replace(/[^\u0621-\u064Aa-z0-9 ]/g, ' ').replace(/(.)\1{2,}/g, '$1').replace(/\s+/g, ' ').trim();
}
const strip = w => { if (w.length > 4) w = w.replace(/^(وال|بال|لل|فال|كال)/, ''); if (w.length > 3) w = w.replace(/^ال/, ''); return w; };
const toks = t => { const a = norm(t).split(' ').filter(Boolean).map(strip); const b = a.filter(w => !FILL.has(w)); return b.length ? b : a; };
/* جذر خفيف: أغسل/يغسل/نغسل، صلاة/أصلي، لاحقات الملكية والجمع */
const root3 = w => { let r = w; if (r.length > 3) r = r.replace(/^[ايتن]/, ''); if (r.length > 4) r = r.replace(/(هم|ها|ون|ين|ات|نا|ني|كم)$/, ''); if (r.length > 3) r = r.replace(/[هيكات]$/, ''); return r; };
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let p = [...Array(b.length + 1).keys()];
  for (let i = 1; i <= a.length; i++) { const c = [i]; for (let j = 1; j <= b.length; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = c; }
  return p[b.length];
}
function wordSim(a, b) {
  if (a === b) return 1;
  if (/\d/.test(a + b)) return 0;
  const ra = root3(a), rb = root3(b);
  if (ra.length >= 3 && ra === rb) return .92;
  const n = Math.min(a.length, b.length), d = lev(a, b);
  if (n >= 7 && d <= 2) return .84;
  if (n >= 5 && d <= 1) return .86;
  return 0;
}
function phraseSim(u, k) { // كل كلمات المفتاح لازم تكون موجودة في كلام اللاعب
  if (!k.length || !u.length) return 0;
  const us = u.join(''), ks = k.join('');
  if (us === ks) return 1.2;
  let s = 0; for (const w of k) { let m = 0; for (const x of u) m = Math.max(m, wordSim(x, w)); if (!m) return ks.length >= 5 && lev(us, ks) <= 1 ? .85 : 0; s += m; }
  return s / k.length + Math.min(.15, k.length * .05) - Math.max(0, u.length - k.length) * .03;
}
function match(text, answers) {
  const u = toks(text); let bi = -1, bs = .7;
  answers.forEach((a, i) => { let s = phraseSim(u, toks(a.t)) + .02; for (const k of a.s) s = Math.max(s, phraseSim(u, toks(k))); if (s > bs) { bs = s; bi = i; } });
  return bi;
}
const rnd = n => { const a = new Uint32Array(1), lim = Math.floor(2 ** 32 / n) * n; do root.crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1);[a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[rnd(a.length)];
const right = (text, q) => match(text, [{ t: q.a, s: q.o }]) === 0;
/* ---------- اللوحة: 5×5 وكل صف ثاني داخل نص خلية، الفريق 0 يوصل يمين بيسار، الفريق 1 يوصل فوق بتحت ---------- */
const N = 5, NB = [0, 1].map(s => [[0, 1], [0, -1], [1, s - 1], [1, s], [-1, s - 1], [-1, s]]);
const near = i => { const r = Math.floor(i / N), c = i % N; return NB[r % 2].map(([a, b]) => [r + a, c + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < N && b < N).map(([a, b]) => a * N + b); };
const edge = (i, t) => t === 0 ? i % N : Math.floor(i / N);
/* أقصر طريق للفريق: خلاياه ببلاش، الفاضية بواحد، والخصم مقفل */
function route(own, t) {
  const cost = i => own[i] === t ? 0 : own[i] === -1 ? 1 : Infinity, d = Array(25).fill(Infinity), from = Array(25).fill(-1), left = new Set(Array(25).keys());
  for (const i of left) if (edge(i, t) === 0) d[i] = cost(i);
  while (left.size) {
    let b = -1; for (const i of left) if (b < 0 || d[i] < d[b]) b = i;
    if (d[b] === Infinity) break; left.delete(b);
    for (const j of near(b)) if (d[b] + cost(j) < d[j]) { d[j] = d[b] + cost(j); from[j] = b; }
  }
  let e = -1; for (let i = 0; i < 25; i++) if (edge(i, t) === N - 1 && (e < 0 || d[i] < d[e])) e = i;
  const path = []; if (d[e] < Infinity) for (let i = e; i >= 0; i = from[i]) path.unshift(i);
  return { need: d[e], path };
}
const BOTS = [['فهيد', 0], ['نورة', 4], ['سلطان', 1], ['العنود', 5], ['راكان', 3], ['شهد', 6], ['مشعل', 7], ['جواهر', 9]];
/* كلام المقدم المسجل، والأسئلة بعد مسجلة */
const SAY = { hi: ['حياكم الله في حروف مع محفد!'], round: ['الجولة الثانية!', 'الجولة الثالثة!', 'الجولة الرابعة!', 'الجولة الخامسة!'], buzz: ['وش جوابك؟', 'تفضل، جاوب!'], good: ['صح عليك! الحرف لكم!', 'كفو! إجابة صحيحة!', 'ممتاز! الحرف لكم!'], steal: ['غلط! الفرصة للفريق الثاني!'], miss: ['محد جابها! الجواب على الشاشة'], none: ['محد ضغط! الجواب على الشاشة'], rwin: ['اكتمل الطريق! الجولة لكم!'], win: ['ألف مبروك! أنتم أبطال الليلة!'] };
const vid = t => { let h = 2166136261; for (const c of t) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; } return h.toString(36); };
const LV = [{ ok: .45, hit: .45, t: [6, 14] }, { ok: .65, hit: .65, t: [4, 11] }, { ok: .88, hit: .85, t: [2.5, 7] }];
const CFG = { best: 3, read: 25, ans: 12, lv: 1 };
function fresh(old) {
  return { v: 1, phase: 'lobby', players: [], teams: [{ name: 'البرتقالي', wins: 0 }, { name: 'الأخضر', wins: 0 }], letters: [], own: Array(25).fill(-1), turn: 0, first: 0, round: 0, cell: -1, q: null, tries: 0,
    buzz: null, cand: null, steal: -1, said: null, dl: null, nx: null, bots: [], msg: '', path: [], won: -1, cfg: { ...CFG }, decks: (old && old.decks) || {} };
}
function Game(S, env) { // env: now(), fx(e), changed(), Q
  const Q = env.Q, P = id => S.players.find(p => p.id === id), fx = e => env.fx(e), now = env.now;
  const name = t => 'الفريق ' + S.teams[t].name;
  const team = (t, on) => S.players.filter(p => p.team === t && (!on || p.on));
  const judged = () => S.players.some(p => p.team === 2 && p.on);
  const later = (ms, fn) => { S.nx = { at: now() + ms, fn }; };
  const limit = (s, fn) => { S.dl = { at: now() + s * 1000, dur: s, fn }; };
  const calm = () => { S.dl = S.nx = null; S.bots = []; };
  const bot = (id, s, what) => S.bots.push({ at: now() + s * 1000, id, what });
  const span = (a, b) => a + rnd(1000) / 1000 * (b - a);
  const draw = l => { const n = Q[l].length; let d = (S.decks[l] || []).filter(i => i < n); if (!d.length) d = shuffle([...Array(n).keys()]); const i = d.shift(); S.decks[l] = d; return i; };
  const cur = () => S.q && Q[S.q.l][S.q.i];
  const say = k => fx({ k: 'say', t: k === 'round' ? SAY.round[S.round - 2] || SAY.round[0] : pick(SAY[k]) });
  const F = {};
  F.round = () => {
    calm(); S.round++; S.letters = shuffle(Object.keys(Q)).slice(0, 25); S.own = Array(25).fill(-1); S.path = []; S.won = -1;
    S.turn = S.round === 1 ? rnd(2) : S.first; Object.assign(S, { phase: 'title', cell: -1, q: null, buzz: null, said: null, msg: 'الجولة ' + S.round });
    fx({ k: 'round', first: S.round === 1 }); say(S.round === 1 ? 'hi' : 'round'); later(S.round === 1 ? 5200 : 2800, 'pick');
  };
  F.pick = () => {
    calm(); Object.assign(S, { phase: 'pick', cell: -1, q: null, tries: 0, buzz: null, cand: null, steal: -1, said: null });
    S.msg = name(S.turn) + ' يختار حرف'; limit(30, 'autoPick');
    const on = team(S.turn, true), b = on.filter(p => p.bot); if (b.length && b.length === on.length) bot(pick(b).id, span(1.4, 2.6), 'pick');
  };
  F.autoPick = () => choose(pick(S.own.map((o, i) => o < 0 ? i : -1).filter(i => i >= 0)));
  const choose = i => { S.cell = i; S.tries = 0; fx({ k: 'pick', i }); F.ask(); };
  F.ask = () => {
    calm(); const l = S.letters[S.cell]; S.tries++; S.q = { l, i: draw(l) };
    Object.assign(S, { phase: 'ask', buzz: null, cand: null, steal: -1, said: null, askAt: now() }); S.msg = 'اللي يعرف يضغط الزر';
    fx({ k: 'ask', q: cur().q }); limit(S.cfg.read, 'none'); const L = LV[S.cfg.lv];
    for (const p of S.players) if (p.bot && p.team < 2 && rnd(100) < L.hit * 100) bot(p.id, span(...L.t), 'buzz');
  };
  F.lock = () => { // أسرع واحد بعد ما نساوي فرق النت
    const c = S.cand; if (!c || !c.length) return; c.sort((a, b) => a.rt - b.rt); const w = c[0]; calm();
    S.cand = null; S.buzz = w.id; S.phase = 'ans'; const p = P(w.id); S.msg = p.name + ' ضغط أول'; fx({ k: 'buzz', t: p.team, id: p.id }); say('buzz'); limit(S.cfg.ans, 'late');
    if (p.bot) bot(p.id, span(1.8, 3.5), 'ans');
  };
  F.none = () => { if (S.cand) return F.lock(); reveal('محد ضغط'); };
  F.late = () => { S.said = { id: S.buzz, t: '', ok: false, late: true }; wrong(); };
  const wrong = () => {
    fx({ k: 'bad' });
    if (S.phase === 'ans') {
      const o = 1 - P(S.buzz).team; calm(); if (!team(o, true).length) return reveal('إجابة غلط');
      S.phase = 'steal'; S.steal = o; S.msg = 'غلط! الفرصة عند ' + name(o); say('steal'); limit(S.cfg.ans + 3, 'late2');
      const b = team(o, true).filter(p => p.bot); if (b.length && b.length === team(o, true).length) bot(pick(b).id, span(3, 6), 'ans');
    } else reveal('محد جابها');
  };
  F.late2 = () => wrong();
  const reveal = m => { calm(); S.phase = 'show'; S.won = -1; S.msg = m; fx({ k: 'none' }); say(m === 'محد ضغط' ? 'none' : 'miss'); later(3800, S.tries < 2 ? 'ask' : 'swap'); };
  F.swap = () => { S.turn = 1 - S.turn; F.pick(); };
  const correct = t => {
    calm(); S.own[S.cell] = t; S.turn = t; S.won = t; S.phase = 'show'; S.msg = 'صح! الحرف للفريق ' + S.teams[t].name; fx({ k: 'good', t, i: S.cell }); say('good');
    const r = route(S.own, t); if (r.need === 0) { S.path = r.path; later(2200, 'rwin'); } else later(2800, 'pick');
  };
  F.rwin = () => {
    calm(); const t = S.won; S.teams[t].wins++; S.first = 1 - t; const end = S.teams[t].wins > S.cfg.best / 2;
    S.phase = end ? 'win' : 'rwin'; S.msg = end ? name(t) + ' فاز باللعبة!' : name(t) + ' وصّل طريقه!'; fx({ k: end ? 'win' : 'rwin', t }); say(end ? 'win' : 'rwin'); if (!end) later(7000, 'round');
  };
  const answerer = p => S.phase === 'ans' ? p.id === S.buzz : S.phase === 'steal' && p.team === S.steal;
  const actor = t => S.phase === 'ans' ? P(S.buzz).team : t;
  function act(id, m) {
    const p = P(id); if (!p) return;
    if (m.a === 'team' && [0, 1, 2].includes(m.v) && (S.phase === 'lobby' || S.buzz !== id)) { if (m.v < 2 || !S.players.some(x => x.team === 2 && x.on && x.id !== id)) p.team = m.v; }
    else if (m.a === 'av') p.av = (p.av + 1) % 10;
    else if (m.a === 'pick' && S.phase === 'pick' && p.team === S.turn && Number.isInteger(m.i) && S.own[m.i] === -1) choose(m.i);
    else if (m.a === 'buzz' && S.phase === 'ask' && p.team < 2) {
      const e = now() - S.askAt, rt = Math.min(e, Math.max(e - 700, Number(m.rt) || e));
      if (!S.cand) { S.cand = []; S.bots = []; later(280, 'lock'); } if (!S.cand.some(c => c.id === id)) S.cand.push({ id, rt });
    }
    else if (m.a === 'ans' && answerer(p) && !judged()) { const t = String(m.t || '').trim().slice(0, 60); if (!t) return; const ok = right(t, cur()); S.said = { id, t, ok }; ok ? correct(p.team) : wrong(); }
    else if (m.a === 'judge' && p.team === 2 && ['ans', 'steal'].includes(S.phase)) { const t = actor(S.steal); S.said = null; m.ok ? correct(t) : wrong(); }
    else if (m.a === 'skip' && p.team === 2 && ['ask', 'ans', 'steal'].includes(S.phase)) { S.tries--; F.ask(); }
    else return;
    env.changed();
  }
  const robot = b => {
    const p = P(b.id); if (!p) return;
    if (b.what === 'pick' && S.phase === 'pick') { const go = route(S.own, p.team).path.filter(i => S.own[i] < 0); go.length ? choose(pick(go)) : F.autoPick(); }
    if (b.what === 'buzz') act(p.id, { a: 'buzz' });
    if (b.what === 'ans' && answerer(p)) { const ok = rnd(100) < LV[S.cfg.lv].ok * 100; if (judged()) return; S.said = { id: p.id, t: ok ? cur().a : 'مدري', ok }; ok ? correct(p.team) : wrong(); }
  };
  function tick() {
    const t = now(); let c = false;
    const due = S.bots.filter(b => b.at <= t); if (due.length) { S.bots = S.bots.filter(b => b.at > t); due.forEach(robot); c = true; }
    if (S.nx && S.nx.at <= t) { const n = S.nx; S.nx = null; F[n.fn](); c = true; }
    else if (S.dl && S.dl.at <= t) { const d = S.dl; S.dl = null; F[d.fn](); c = true; }
    if (c) env.changed();
  }
  function enter(id, nm) {
    nm = String(nm || '').replace(/\s+/g, ' ').trim().slice(0, 14) || 'لاعب';
    let p = P(id) || S.players.find(x => !x.on && !x.bot && x.name === nm); // نفس الاسم يرجع لمكانه
    if (p) { if (S.buzz === p.id) S.buzz = id; p.id = id; if (!S.players.some(x => x !== p && x.name === nm)) p.name = nm; p.on = true; }
    else { if (S.players.length >= 20) return false; const base = nm; for (let k = 2; S.players.some(x => x.name === nm); k++) nm = base + ' ' + k; S.players.push({ id, name: nm, on: true, av: [0, 1, 2, 3, 4, 5, 7, 8, 9, 6].find(a => !S.players.some(x => x.av === a)) || 0, team: team(0).length <= team(1).length ? 0 : 1 }); }
    env.changed(); return true;
  }
  const admin = {
    start() { if (!team(0, true).length || !team(1, true).length) return 'لازم لاعب واحد على الأقل بكل فريق'; S.round = 0; S.teams.forEach(t => { t.wins = 0; }); F.round(); },
    next() { if (S.phase === 'rwin') F.round(); },
    lobby() { calm(); Object.assign(S, { phase: 'lobby', round: 0, q: null, cell: -1, buzz: null, cand: null, said: null, path: [], won: -1, msg: '', own: Array(25).fill(-1) }); S.teams.forEach(t => { t.wins = 0; }); S.players = S.players.filter(p => p.on); },
    cfg(k, v) { if (S.phase === 'lobby' && k in CFG) S.cfg[k] = v; },
    name(t, v) { S.teams[t].name = String(v).trim().slice(0, 14) || S.teams[t].name; },
    bot(t) { const n = BOTS.find(b => !S.players.some(p => p.name === b[0])); if (n && S.players.length < 20) S.players.push({ id: 'b' + rnd(1e9), name: n[0], av: ([4, 5, 6, 9].includes(n[1]) ? [n[1], 4, 5, 6, 9] : [n[1], 0, 1, 2, 3, 7, 8]).find(a => !S.players.some(p => p.av === a)) ?? n[1], bot: true, on: true, team: t }); },
    kick(id) { if (S.phase === 'lobby') S.players = S.players.filter(p => p.id !== id); },
    move(id) { const p = P(id); if (p && S.phase === 'lobby') p.team = p.team === 0 ? 1 : 0; },
    mix() { if (S.phase !== 'lobby') return; shuffle(S.players.filter(p => p.team < 2)).forEach((p, i) => { p.team = i % 2; }); }
  };
  return {
    S, act, tick, enter, judged,
    gone(id) { const p = P(id); if (!p) return; p.on = false; if (S.phase === 'lobby') S.players = S.players.filter(x => x !== p); env.changed(); },
    admin(k, ...a) { const r = admin[k](...a); env.changed(); return r; },
    view(id) {
      const me = P(id), c = cur(), see = c && (S.phase === 'show' && (S.won >= 0 || S.tries > 0) || me && me.team === 2);
      const { phase, players, teams, letters, own, turn, round, cell, buzz, steal, said, msg, path, won, cfg, tries } = S;
      return { phase, players, teams, letters, own, turn, round, cell, buzz, steal, said, msg, path, won, cfg, tries, judged: judged(), q: c ? c.q : '', l: S.q ? S.q.l : '', a: see ? c.a : '', dl: S.dl ? { left: Math.max(0, S.dl.at - now()), dur: S.dl.dur } : null };
    },
    shift(ms) { for (const x of [S.dl, S.nx, ...S.bots]) if (x) x.at += ms; if (S.askAt) S.askAt += ms; }
  };
}
root.Horoof = { SAY, vid, Game, fresh, route, right, norm, rnd, edge, near };
if (typeof module !== 'undefined') module.exports = root.Horoof;
})(typeof window === 'undefined' ? globalThis : window);
