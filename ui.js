(function () {
'use strict';
const $ = s => document.querySelector(s), esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const store = (a, k, v) => { try { if (v === undefined) return a.getItem('hm_' + k); v === null ? a.removeItem('hm_' + k) : a.setItem('hm_' + k, v); } catch (e) { } return null; };
const LS = (k, v) => store(localStorage, k, v), SS = (k, v) => store(sessionStorage, k, v);
const rid = () => 'g' + [...crypto.getRandomValues(new Uint8Array(9))].map(x => (x % 36).toString(36)).join('');
let role = null, V = null, me = null, G = null, net = null, code = '', status = '', endAt = 0, askAt = 0, pressed = false, up = false, wide = false;
const link = () => location.protocol.startsWith('http') && code ? location.origin + location.pathname + '?r=' + code : '';
const local = () => !location.protocol.startsWith('http') || /^(localhost|127\.|\[::1\])/.test(location.hostname);
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); };

/* ---------- الأصوات: بدون موسيقى ---------- */
const Snd = (() => {
  let ac, out, vol = LS('vol') === null ? .4 : +LS('vol');
  const on = () => { if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = vol; out.connect(ac.destination); } if (ac.state === 'suspended') ac.resume(); };
  addEventListener('pointerdown', on); addEventListener('keydown', on);
  const osc = (f, dt, v, d, type = 'sine') => { const t = ac.currentTime + dt, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); };
  const chime = (f, dt = 0, v = .2) => { osc(f, dt, v, .9, 'triangle'); osc(f * 2, dt, v * .35, .5); osc(f * 3, dt, v * .15, .25); };
  const file = (n, v) => { const a = new Audio('sounds/' + n + '.wav'); a.volume = Math.min(1, v * vol * 2); a.play().catch(() => { }); };
  const any = (n, k) => n + (1 + Math.floor(Math.random() * k));
  const win = () => { [440, 554, 659, 880].forEach((f, i) => chime(f, i * .12, .14)); file('yay2', .16); };
  const S = {
    tap: () => file('click', .25), tick: () => file('tick', .22), round: () => { chime(294, 0, .12); chime(440, .14, .12); }, pick: () => { chime(440, 0, .14); chime(587, .09, .12); }, ask: () => chime(392, 0, .1),
    buzz: t => { osc(t ? 392 : 523, 0, .2, .28, 'triangle'); osc(t ? 784 : 1046, 0, .06, .2); },
    good: () => { chime(587, 0, .15); chime(880, .1, .15); setTimeout(() => file(any('yay', 3), .13), 250); },
    bad: () => { osc(185, 0, .16, .2, 'triangle'); osc(147, .18, .16, .32, 'triangle'); }, none: () => file(any('aww', 2), .1), win, rwin: win
  };
  const P = {}; for (const k in S) P[k] = (...a) => { if (ac && ac.state === 'running') S[k](...a); };
  /* صوت محفد: ملفات مسجلة */
  let cur = null, seq = 0; const raw = new Map();
  const get = id => { if (!raw.has(id)) raw.set(id, fetch('vo/' + id + '.mp3?v=4').then(r => { if (!r.ok) throw Error('vo ' + id); return r.arrayBuffer(); }).catch(e => { raw.delete(id); throw e; })); return raw.get(id); };
  P.voOn = v => { if (v === undefined) return LS('vo') === null ? wide : LS('vo') === '1'; LS('vo', v ? '1' : '0'); if (!v) P.hush(); };
  P.hush = () => { seq++; if (cur) { const c = cur; cur = null; c.g.gain.setTargetAtTime(0, ac.currentTime, .03); c.n.stop(ac.currentTime + .15); } };
  P.talking = () => !!cur;
  P.warm = t => { if (P.voOn()) get(Horoof.vid(t)).catch(() => { }); };
  P.say = async t => {
    if (!P.voOn() || !ac || ac.state !== 'running') return; P.hush(); const my = seq;
    try { const b = await ac.decodeAudioData((await get(Horoof.vid(t))).slice(0)); if (my !== seq) return; const n = ac.createBufferSource(), g = ac.createGain(), s = { n, g }; n.buffer = b; g.gain.value = 1.5; n.connect(g).connect(out); n.onended = () => { if (cur === s) cur = null; }; cur = s; n.start(); } catch (e) { console.error(e); }
  };
  P.vol = v => { if (v === undefined) return vol; vol = v; LS('vol', v); if (out) out.gain.value = v; }; return P;
})();

/* ---------- الورق الملون والوقت ---------- */
const SFX = new Set(['round', 'pick', 'ask', 'buzz', 'good', 'bad', 'none', 'win', 'rwin']); let conf = [], lastSec = -1;
const confetti = t => { const C = t ? ['#e2475f', '#ffb3b5', '#ffe2a6'] : ['#17b3ab', '#8af0e2', '#ffe2a6']; for (let i = 0; i < 190; i++) conf.push({ x: Math.random() * innerWidth, y: -Math.random() * innerHeight * .8, v: 1.5 + Math.random() * 2.5, r: Math.random() * 6, w: (Math.random() - .5) * .14, s: 6 + Math.random() * 8, c: C[i % 3] }); };
function frame(t) {
  requestAnimationFrame(frame);
  if (conf.length) {
    const c = $('#conf'), x = c.getContext('2d'); if (c.width !== innerWidth || c.height !== innerHeight) { c.width = innerWidth; c.height = innerHeight; }
    x.clearRect(0, 0, c.width, c.height); conf = conf.filter(p => p.y < c.height + 20);
    for (const p of conf) { p.y += p.v; p.x += Math.sin(t / 400 + p.s) * .7; p.r += p.w; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); x.restore(); }
  }
  if (!V || V.phase === 'lobby') return; hostFace(t);
  const T = $('#timer'), d = V.dl; T.style.opacity = d ? 1 : 0; if (!d) { lastSec = -1; return; }
  const left = Math.max(0, endAt - performance.now()), s = Math.ceil(left / 1000), low = s <= 5;
  $('#arc').style.strokeDashoffset = 100 - left / d.dur / 10; T.classList.toggle('low', low);
  if (s !== lastSec) { T.querySelector('b').textContent = s; if (low && s > 0) Snd.tick(); lastSec = s; }
}
/* ---------- المسرح ---------- */
let mood = 'n', moodEnd = 0, tmood = [null, null], face = '';
const feel = (m, ms, a = null, b = null) => { mood = m; moodEnd = performance.now() + ms; tmood = [a, b]; people(); };
function hostFace(t) { if (moodEnd && t > moodEnd) { moodEnd = 0; mood = 'n'; tmood = [null, null]; people(); } const f = Snd.talking() ? (Math.floor(t / 140) % 2 ? 'h' : mood === 'h' ? 'n' : mood) : mood; if (f !== face) { face = f; $('#host img').src = `img/host-${f}.webp`; } $('#host').classList.toggle('talk', Snd.talking()); }
function people() {
  if (!V || V.phase === 'lobby') return; let h = '';
  for (const t of [0, 1]) { const a = V.players.filter(p => p.team === t), g = Math.min(112, 300 / Math.max(1, a.length - 1)); a.forEach((p, i) => { const x = (t ? 235 : 1685) + (i - (a.length - 1) / 2) * g, hot = p.id === V.buzz && V.phase === 'ans'; h += `<div class="av t${t} ${hot ? 'hot' : ''} ${p.on ? '' : 'off'}" style="left:${x - 78}px;z-index:${hot ? 9 : i % 2}"><img src="img/c${p.av || 0}-${tmood[t] || 'n'}.webp" alt=""></div>`; }); }
  put('#people', h);
}
const still = matchMedia('(prefers-reduced-motion:reduce)');
function shot(x, y, frames, ms) { if (!wide || still.matches) return; const s = $('#scene'); s.style.transformOrigin = `${x}px ${y}px`; s.getAnimations().forEach(a => a.cancel()); s.animate(frames, { duration: ms, easing: 'cubic-bezier(.45,0,.2,1)' }); }
function fit() {
  wide = innerWidth > 820 && innerWidth / innerHeight > 1.05 && innerHeight > 560; document.body.classList.toggle('w', wide);
  const g = $('#game'), k = Math.min(innerWidth / 1920, innerHeight / 1080); g.style.transform = wide ? `translate(${(innerWidth - 1920 * k) / 2}px,${(innerHeight - 1080 * k) / 2}px) scale(${k})` : '';
}
addEventListener('resize', fit);
function onFx(e) {
  if (e.k === 'say') { Snd.say(e.t); return; }
  if (e.k === 'round') { $('#scene').classList.remove('party'); shot(960, 420, [{ transform: e.first ? 'scale(1.7)' : 'scale(1.25)' }, { transform: 'scale(1)' }], e.first ? 4600 : 2200); }
  if (e.k === 'pick') { const [x, y] = at(e.i), k = 1000 / (W * 7 + 68); shot(460 + (x + W / 2 + 34) * k, 52 + (y + R + 34) * k, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: .4 }, { transform: 'scale(1.5)', offset: .6 }, { transform: 'scale(1)' }], 1700); }
  if (e.k === 'ask' && !(V && V.judged)) Snd.say(e.q);
  if (e.k === 'buzz') Snd.hush();
  if (e.k === 'good') feel('h', 2600, ...(e.t ? ['s', 'h'] : ['h', 's'])); if (e.k === 'bad' || e.k === 'none') feel('s', 2000);
  if (e.k === 'win' || e.k === 'rwin') { feel('h', 8000, ...(e.t ? ['s', 'h'] : ['h', 's'])); $('#scene').classList.add('party'); }
  if (e.k === 'ask') { askAt = performance.now(); pressed = false; }
  if (SFX.has(e.k)) Snd[e.k](e.t);
  if (e.k === 'win' || e.k === 'rwin') confetti(e.t);
  if (e.k === 'buzz' && e.id === me && navigator.vibrate) navigator.vibrate(80);
}

/* ---------- اللوحة ---------- */
const R = 60, W = Math.sqrt(3) * R, at = i => [W * (i % 5 + Math.floor(i / 5) / 2), 1.5 * R * Math.floor(i / 5)];
const pt = (k, r) => { const a = (60 * k - 30) * Math.PI / 180; return [Math.cos(a) * r, Math.sin(a) * r]; };
const hex = r => [0, 1, 2, 3, 4, 5].map(k => pt(k, r).map(n => n.toFixed(1)).join(',')).join(' ');
const grad = (id, a, b) => `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
function buildBoard() {
  let h = '<defs>' + grad('fFree', '#fffbf1', '#ecd9b3') + grad('f0', '#3fd8cb', '#0b8488') + grad('f1', '#f77d8c', '#b8274a') + grad('fCur', '#fff0bd', '#f2ab32') + '</defs>';
  // حواف الفرق: يمين ويسار للأول، فوق وتحت للثاني
  const seg = ['', ''], add = (t, i, k) => { const [x, y] = at(i), a = pt(k, R + 5), b = pt((k + 1) % 6, R + 5); seg[t] += `M${(x + a[0]).toFixed(1)} ${(y + a[1]).toFixed(1)}L${(x + b[0]).toFixed(1)} ${(y + b[1]).toFixed(1)}`; };
  for (let j = 0; j < 5; j++) { add(0, j * 5, 3); if (j < 4) add(0, j * 5, 2); add(0, j * 5 + 4, 0); if (j) add(0, j * 5 + 4, 5); add(1, j, 4); add(1, j, 5); add(1, 20 + j, 1); add(1, 20 + j, 2); }
  const line = (d, c, w, dy = 0) => `<path d="${d}" transform="translate(0 ${dy})" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
  h += line(seg[0] + seg[1], '#140a22', 46, 12) + line(seg[0] + seg[1], '#b98440', 46) + line(seg[0] + seg[1], '#f2cf8c', 41, -1) + line(seg[0], '#0c8c90', 32) + line(seg[1], '#c22f50', 32);
  for (let i = 0; i < 25; i++) h += `<polygon transform="translate(${at(i)})" points="${hex(R + 3)}" fill="#2a1738"/>`;
  for (let i = 0; i < 25; i++) h += `<g class="cell" data-i="${i}" transform="translate(${at(i)})"><polygon class="side" transform="translate(0 6)" points="${hex(R - 4)}"/><g class="up"><polygon class="face" transform="translate(0 -3)" points="${hex(R - 4)}"/><polygon class="rim" transform="translate(0 -3)" points="${hex(R - 6)}"/><polygon class="in" transform="translate(0 -3)" points="${hex(R - 13)}"/><text y="13"></text></g></g>`;
  const b = $('#board'); b.setAttribute('viewBox', `${-W / 2 - 34} ${-R - 34} ${W * 7 + 68} ${R * 8 + 80}`); b.innerHTML = h;
  const hit = e => { const g = e.target.closest('.cell.can'); if (g) act({ a: 'pick', i: +g.dataset.i }); };
  b.addEventListener('click', hit); b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hit(e); } });
}
let oldOwn = null, oldRound = 0;
function drawBoard() {
  const p = mine(), can = V.phase === 'pick' && p && p.team === V.turn;
  document.querySelectorAll('.cell').forEach((g, i) => {
    const o = V.own[i], k = V.path.indexOf(i), free = can && o < 0, cl = ['cell'];
    g.querySelector('text').textContent = V.letters[i] || '';
    const flip = oldOwn && oldRound === V.round && oldOwn[i] < 0 && o >= 0;
    if (o >= 0) cl.push('c' + o); else if (V.cell === i) cl.push('cur');
    if (free) cl.push('can'); if (k >= 0) cl.push('path'); else if (flip || o >= 0 && g.classList.contains('flip')) cl.push('flip');
    const c = cl.join(' '); if (g.getAttribute('class') !== c) g.setAttribute('class', c); if (flip) setTimeout(() => g.classList.remove('flip'), 750); if (k >= 0) g.style.setProperty('--k', k);
    if (free) { g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); g.setAttribute('aria-label', 'حرف ' + V.letters[i]); } else ['tabindex', 'role', 'aria-label'].forEach(a => g.removeAttribute(a));
  });
  oldOwn = V.own.slice(); oldRound = V.round;
}

/* ---------- الشاشات ---------- */
const mine = () => V && V.players.find(p => p.id === me), nm = id => (V.players.find(p => p.id === id) || {}).name || '';
const DIR = ['↔ يوصل اليمين باليسار', '↕ يوصل فوق بتحت'], keys = {};
function put(sel, html) { // ما نعيد الرسم إلا إذا تغير شي، ونحافظ على اللي ينكتب
  if (keys[sel] === html) return false; keys[sel] = html;
  const b = $(sel), f = document.activeElement, id = f && f !== b && b.contains(f) && f.id, v = id && f.value, s = id && f.selectionStart; b.innerHTML = html;
  const n = id && document.getElementById(id); if (n) { n.focus(); if (n.tagName === 'INPUT') { n.value = v; try { n.setSelectionRange(s, s); } catch (e) { } } }
  return true;
}
const show = id => { for (const s of ['home', 'lobby', 'game']) $('#' + s).hidden = s !== id; $('#tools').hidden = id === 'home'; };
const LOGO = '<h1 class="logo">حروف<i>مع</i>محفد</h1>';
const roomArg = () => new URLSearchParams(location.search).get('r') || '';
function home() {
  show('home'); $('#over').hidden = true; const r = roomArg(), old = LS('state');
  put('#home', `<div>${LOGO}<div class="mini" aria-hidden="true">${[...'ابتثج'].map(c => `<span>${c}</span>`).join('')}</div><div class="card"><input id="nm" class="field" maxlength="14" placeholder="اسمك" aria-label="اسمك" autocomplete="nickname" value="${esc(LS('name') || '')}">
  ${r ? `<button class="btn" data-a="join">ادخل الغرفة ${esc(r)}</button><button class="btn dim sm" data-a="fresh">أبي غرفة جديدة</button>` : `<button class="btn" data-a="host">سوّ غرفة جديدة</button>${old ? '<button class="btn dim" data-a="resume">كمّل لعبتك السابقة</button>' : ''}<div class="or">أو ادخل غرفة خويك</div><div class="row"><input id="cd" class="field" inputmode="numeric" maxlength="5" placeholder="كود الغرفة" aria-label="كود الغرفة"><button class="btn" data-a="join">ادخل</button></div>`}
  <button class="btn dim sm" data-a="help">كيف نلعب؟</button></div></div>`);
}
const seg = (k, v, o) => `<span class="seg">${o.map(([x, t]) => `<button data-a="cfg" data-k="${k}" data-v="${x}" class="${x === v ? 'on' : ''}" aria-pressed="${x === v}">${t}</button>`).join('')}</span>`;
let qrKey = '', qrSvg = '';
const qr = t => { if (t !== qrKey) { qrKey = t; try { const q = qrcode(0, 'M'); q.addData(t); q.make(); qrSvg = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); } catch (e) { qrSvg = ''; } } return qrSvg; };
function lobby() {
  const h = role === 'host', p = mine(), pres = V.players.find(x => x.team === 2), c = V.cfg;
  const person = (x, t) => `<div class="pl ${x.id === me ? 'me' : ''} ${x.on ? '' : 'off'}">${x.id === me ? `<button class="face" data-a="av" aria-label="غيّر شكلك" title="غيّر شكلك"><img src="img/c${x.av || 0}-n.webp" alt=""><i>⟳</i></button>` : `<span class="face"><img src="img/c${x.av || 0}-n.webp" alt=""></span>`}<b>${esc(x.name)}${x.bot ? ' 🤖' : ''}</b>${h ? `<button data-a="move" data-id="${esc(x.id)}" aria-label="انقله للفريق الثاني">⇄</button>${x.id === me ? '' : `<button data-a="kick" data-id="${esc(x.id)}" aria-label="شيله">✕</button>`}` : ''}</div>`;
  const col = t => `<div class="card lteam t${t}">${h ? `<input id="tn${t}" class="field" data-tn="${t}" maxlength="14" aria-label="اسم الفريق" value="${esc(V.teams[t].name)}">` : `<h3>${esc(V.teams[t].name)}</h3>`}<div class="dir">${DIR[t]}</div>${V.players.filter(x => x.team === t).map(x => person(x, t)).join('')}<div class="sp"></div>${p && p.team !== t ? `<button class="btn dim sm" data-a="team" data-v="${t}">العب مع ${esc(V.teams[t].name)}</button>` : ''}${h ? `<button class="btn dim sm" data-a="bot" data-v="${t}">+ لاعب كمبيوتر</button>` : ''}</div>`;
  put('#lobby', `<div>${LOGO}<div class="lgrid">${col(0)}<div class="card code">${link() && !local() ? `<div class="qr">${qr(link())}</div>` : ''}<span>كود الغرفة</span><div class="num">${esc(code || '.....')}</div>${status ? `<small>${esc(status)}</small>` : ''}${link() ? '<button class="btn sm" data-a="copy">انسخ رابط الغرفة</button>' : ''}</div>${col(1)}</div>
  <div class="card opts"><label>المقدم: <b>${pres ? esc(pres.name) : 'بدون (الإجابة كتابة)'}</b></label>${p && !pres ? '<button class="btn dim sm" data-a="team" data-v="2">أنا المقدم</button>' : ''}${h ? `<label>جولات اللعبة ${seg('best', c.best, [[1, '1'], [3, '3'], [5, '5']])}</label><label>ثواني الإجابة ${seg('ans', c.ans, [[8, '8'], [12, '12'], [20, '20']])}</label><label>الكمبيوتر ${seg('lv', c.lv, [[0, 'سهل'], [1, 'وسط'], [2, 'صعب']])}</label><button class="btn dim sm" data-a="seat">${p ? 'خل هالجهاز شاشة عرض بس' : 'أبي ألعب من هالجهاز'}</button>` : ''}</div>
  <div class="go">${h ? '<button class="btn" data-a="start">ابدأ اللعب</button><button class="btn dim" data-a="mix">وزّع الفرق عشوائي</button>' : '<span>ننتظر صاحب الغرفة يبدأ...</span>'}</div></div>`);
}
function teamBox(t) {
  const need = Math.ceil(V.cfg.best / 2), hot = V.phase === 'pick' ? V.turn === t : V.phase === 'ans' ? (V.players.find(p => p.id === V.buzz) || {}).team === t : V.phase === 'steal' ? V.steal === t : V.won === t;
  $('#team' + t).classList.toggle('act', hot);
  put('#team' + t, `<h2>${esc(V.teams[t].name)}</h2><div class="pips" aria-label="الجولات">${Array.from({ length: need }, (_, i) => `<i class="${i < V.teams[t].wins ? 'on' : ''}"></i>`).join('')}</div><div class="dir">${DIR[t]}</div><div class="mem">${V.players.filter(p => p.team === t).map(p => `<span class="${p.id === V.buzz && V.phase === 'ans' ? 'hot' : p.id === me ? 'me' : ''} ${p.on ? '' : 'off'}">${esc(p.name)}</span>`).join('')}</div>`);
}
function panel() {
  const p = mine(), ph = V.phase, pres = p && p.team === 2, s = V.said; let m = V.msg, c = '';
  if (s && s.t && ['show', 'steal'].includes(ph)) m = `${nm(s.id)} قال «${s.t}» · ${m}`; else if (s && s.late && ph === 'steal') m = 'خلص وقته! الفرصة عند الفريق ' + V.teams[V.steal].name;
  $('#msg').textContent = up || role === 'host' ? m : 'انقطع الاتصال، نحاول نرجعك...';
  const L = V.l ? `<em>${V.l}</em>` : '';
  put('#q', ph === 'title' ? 'نبدأ الحين!' : ph === 'pick' ? (p && p.team === V.turn ? 'دوركم! اختر حرف من اللوحة' : `فريق ${esc(V.teams[V.turn].name)} يفكر...`) : ph === 'show' && V.a ? `${L}<span class="ans">${esc(V.a)}</span>` : V.q && !ph.endsWith('win') ? L + esc(V.q) : esc(V.msg));
  const answering = ph === 'ans' ? V.buzz === me : ph === 'steal' && p && p.team === V.steal;
  if (pres && ['ask', 'ans', 'steal'].includes(ph)) c = `<div class="secret">الجواب: <b>${esc(V.a)}</b></div>${ph === 'ask' ? '' : '<button class="btn ok sm" data-a="yes">صح</button><button class="btn no sm" data-a="no">غلط</button>'}<button class="btn dim sm" data-a="skip">سؤال ثاني</button>`;
  else if (ph === 'ask' && p) c = `<button id="buzz" class="t${p.team}" data-a="buzz" ${pressed ? 'disabled' : ''}>${pressed ? 'ضغطت' : 'أعرفها!'}</button>`;
  else if (answering) c = V.judged ? '<b>جاوب بصوتك!</b>' : `<form id="af"><input id="ai" class="field" maxlength="60" placeholder="تبدأ بحرف ${V.l}" autocomplete="off" enterkeyhint="send" aria-label="إجابتك"><button class="btn">جاوب</button></form>`;
  if (put('#ctl', c) && $('#ai')) $('#ai').focus();
}
function over() {
  const o = $('#over'), w = V.phase === 'win', on = w || V.phase === 'rwin'; o.hidden = !on; if (!on) { keys['#over'] = null; return; }
  put('#over', `<div class="card t${V.won}"><h1>${esc(V.teams[V.won].name)}</h1><h2>${w ? 'فازوا باللعبة! 🏆' : 'وصّلوا طريقهم وخذوا الجولة!'}</h2><p>${esc(V.teams[0].name)} ${V.teams[0].wins} · ${esc(V.teams[1].name)} ${V.teams[1].wins}</p>${role === 'host' ? (w ? '<div class="go"><button class="btn" data-a="start">العبوا مرة ثانية</button><button class="btn dim" data-a="lobby">رجوع للفرق</button></div>' : '<button class="btn" data-a="next">الجولة اللي بعدها</button>') : w ? '<small>صاحب الغرفة يقدر يبدأ لعبة ثانية</small>' : ''}</div>`);
}
function title() { const o = $('#title'), on = V.phase === 'title'; o.hidden = !on; if (on) put('#title', `${V.round === 1 ? LOGO : ''}<h2>الجولة ${V.round}</h2><p>${V.round === 1 ? 'أول فريق يوصّل طريقه يفوز بالجولة' : 'حروف جديدة وطريق جديد'}</p>`); }
function render() {
  if (!V) return; if (V.phase === 'lobby') { show('lobby'); $('#over').hidden = true; oldOwn = null; return lobby(); }
  show('game'); put('#roundTag', `الجولة ${V.round} · الغرفة ${esc(code)}`); drawBoard(); teamBox(0); teamBox(1); panel(); over(); people(); title();
}
function take(v) { V = v; if (v.dl) endAt = performance.now() + v.dl.left; if (v.phase !== 'ask') pressed = false; render(); }

/* ---------- صاحب الغرفة والضيوف ---------- */
const act = m => { if (role === 'host') { G.act(me, m); return true; } if (net && net.send({ t: 'act', m })) return true; toast('الاتصال مقطوع، لحظة...'); return false; };
function host(resume) {
  role = 'host'; me = 'host'; SS('role', 'host'); let S, gone = 0; const conns = new Map();
  try { const o = JSON.parse(LS('state')); if (o && o.S && o.S.v === 1) { if (resume) { S = o.S; code = o.code; gone = Date.now() - o.at; } else S = Horoof.fresh(o.S); } } catch (e) { }
  if (!S) S = Horoof.fresh(); S.players.forEach((p, i) => { if (!p.bot && p.id !== me) p.on = false; if (p.av === undefined) p.av = i % 10; });
  let dirty = true; const save = () => LS('state', JSON.stringify({ S, code, at: Date.now() }));
  const out = () => { dirty = false; save(); take(G.view(me)); for (const [c, id] of conns) net.send(c, { t: 'v', v: G.view(id) }); };
  G = Horoof.Game(S, { Q: QUESTIONS, now: Date.now, changed: () => { if (!dirty) { dirty = true; queueMicrotask(out); } }, fx: e => { onFx(e); for (const c of conns.keys()) net.send(c, { t: 'fx', e }); } });
  if (resume && gone) G.shift(gone); if (!resume) G.enter(me, LS('name'));
  net = Net.host({
    code, onCode(c) { code = c; out(); }, onStatus(t) { status = t; if (V) out(); },
    onMsg(c, m) {
      if (m.t === 'hi' && typeof m.id === 'string' && /^g\w{5,20}$/.test(m.id)) { for (const [o, id] of conns) if (id === m.id && o !== c) conns.delete(o); conns.set(c, m.id); if (!G.enter(m.id, m.name)) { conns.delete(c); net.send(c, { t: 'full' }); } }
      else if (m.t === 'act' && conns.has(c) && m.m && typeof m.m === 'object') G.act(conns.get(c), m.m);
      else if (m.t === 'bye' && conns.has(c)) { const id = conns.get(c); conns.delete(c); G.gone(id); }
    },
    onGone(c) { const id = conns.get(c); if (conns.delete(c)) G.gone(id); }
  });
  G.kickNet = id => { for (const [c, i] of conns) if (i === id) { net.send(c, { t: 'kick' }); conns.delete(c); } };
  setInterval(G.tick, 100); setInterval(() => { if (V.phase !== 'lobby') save(); }, 1000); addEventListener('pagehide', save); out();
}
function join(c) {
  role = 'guest'; code = c; me = SS('id') || rid(); SS('id', me); SS('role', 'guest'); SS('code', c);
  put('#home', `<div>${LOGO}<div class="card"><h2 id="js">ندخلك الغرفة ${esc(c)}...</h2><button class="btn dim" data-a="leave">رجوع</button></div></div>`); show('home');
  const bye = t => { SS('role', null); net.stop(); V = null; role = null; home(); toast(t); };
  net = Net.join({
    code: c, hello: () => ({ t: 'hi', id: me, name: LS('name') }), onStatus(t) { const e = $('#js'); if (e && !V) e.textContent = t; }, onUp(u) { up = u; if (V) render(); },
    onMsg(m) { if (m.t === 'v') take(m.v); else if (m.t === 'fx') onFx(m.e); else if (m.t === 'kick') bye('صاحب الغرفة طلّعك'); else if (m.t === 'full') bye('الغرفة مليانة'); }
  });
}

/* ---------- الأزرار ---------- */
function modal(h) { $('#modal').innerHTML = `<div class="card" role="dialog" aria-modal="true">${h}</div>`; $('#modal').hidden = false; const b = $('#modal [data-a=close]'); if (b) b.focus(); }
const HELP = '<h2>كيف نلعب؟</h2><ul><li>فريقين، وكل فريق يبي يوصّل طريق من حروفه: واحد من اليمين لليسار، والثاني من فوق لتحت.</li><li>الفريق اللي عليه الدور يختار حرف، ويطلع سؤال جوابه يبدأ بالحرف.</li><li>أول واحد يضغط «أعرفها!» يجاوب. إذا غلط تروح الفرصة للفريق الثاني.</li><li>الجواب الصح يعطي فريقك الحرف والدور اللي بعده.</li><li>إذا فيه مقدم، يقرأ الأسئلة ويحكم صح أو غلط. وإذا ما فيه، تكتبون الإجابة واللعبة تصححها.</li></ul><div class="go"><button class="btn" data-a="close">تمام</button></div>';
function named() { const v = $('#nm').value.trim(); if (!v) { $('#nm').focus(); toast('اكتب اسمك أول'); return false; } LS('name', v); return true; }
const A = {
  av: () => act({ a: 'av' }), vo: d => { Snd.voOn(d.v === '1'); A.sound(); },
  host: () => { if (named()) host(false); }, resume: () => { if (named()) host(true); },
  join: () => { const c = (roomArg() || $('#cd').value).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).trim(); if (!/^\d{5}$/.test(c)) return toast('الكود 5 أرقام'); if (named()) join(c); },
  fresh: () => { history.replaceState(null, '', location.pathname); home(); }, help: () => modal(HELP), close: () => { $('#modal').hidden = true; },
  team: d => act({ a: 'team', v: +d.v }), bot: d => G.admin('bot', +d.v), move: d => G.admin('move', d.id), kick: d => { G.kickNet(d.id); G.admin('kick', d.id); }, mix: () => G.admin('mix'), cfg: d => G.admin('cfg', d.k, +d.v),
  seat: () => { if (mine()) G.gone(me); else G.enter(me, LS('name')); }, start: () => { const e = G.admin('start'); if (e) toast(e); }, next: () => G.admin('next'), lobby: () => { G.admin('lobby'); A.close(); },
  copy: async () => { try { await navigator.clipboard.writeText(link()); toast('انتسخ الرابط، أرسله لأخوياك'); } catch (e) { modal(`<h2>رابط الغرفة</h2><input class="field" dir="ltr" readonly value="${esc(link())}"><button class="btn" data-a="close">تمام</button>`); } },
  buzz: () => { if (pressed || !V || V.phase !== 'ask') return; pressed = true; if (!act({ a: 'buzz', rt: performance.now() - askAt })) pressed = false; panel(); },
  yes: () => act({ a: 'judge', ok: true }), no: () => act({ a: 'judge', ok: false }), skip: () => act({ a: 'skip' }),
  sound: () => modal(`<h2>مستوى الصوت</h2><input id="vol" type="range" min="0" max="1" step=".05" value="${Snd.vol()}" aria-label="الصوت"><div class="row"><span>صوت محفد</span><span class="seg"><button data-a="vo" data-v="1" class="${Snd.voOn() ? 'on' : ''}">شغال</button><button data-a="vo" data-v="0" class="${Snd.voOn() ? '' : 'on'}">طافي</button></span></div><div class="go"><button class="btn" data-a="close">تمام</button></div>`),
  exit: () => modal(role === 'host' ? `<h2>تبي تطلع من اللعبة؟</h2><p>أنت صاحب الغرفة. إذا طلعت توقف اللعبة على أخوياك، وتقدر ترجع لها من زر «كمّل لعبتك السابقة».</p><div class="go"><button class="btn" data-a="close">لا، كمّل</button>${V.phase !== 'lobby' ? '<button class="btn dim" data-a="lobby">أنهِ اللعبة وارجع للفرق</button>' : ''}<button class="btn no" data-a="leave">اطلع</button></div>` : '<h2>تبي تطلع من الغرفة؟</h2><div class="go"><button class="btn" data-a="close">لا، كمّل</button><button class="btn no" data-a="leave">اطلع</button></div>'),
  leave: () => { if (role === 'guest') net.send({ t: 'bye' }); SS('role', null); setTimeout(() => location.replace(location.pathname), 150); }
};
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) { if (e.target.id === 'modal') A.close(); return; } if (b.disabled) return; if (b.dataset.a !== 'buzz') Snd.tap(); A[b.dataset.a](b.dataset); });
document.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'af') { const t = $('#ai').value.trim(); if (t) act({ a: 'ans', t }); } });
document.addEventListener('change', e => { if (e.target.dataset.tn) G.admin('name', +e.target.dataset.tn, e.target.value); });
document.addEventListener('input', e => { if (e.target.id === 'vol') Snd.vol(+e.target.value); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') A.close();
  if (e.key === 'Enter' && e.target.id === 'nm') $('#home .btn').click();
  if (e.key === 'Enter' && e.target.id === 'cd') A.join();
  if (e.code === 'Space' && !/INPUT|BUTTON/.test(e.target.tagName) && $('#buzz') && $('#modal').hidden) { e.preventDefault(); A.buzz(); }
});
const icon = (a, l, d) => `<button data-a="${a}" aria-label="${l}"><svg viewBox="0 0 24 24">${d}</svg></button>`;
$('#tools').innerHTML = icon('exit', 'خروج', '<path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h9"/>') + icon('sound', 'الصوت', '<path d="M4 9v6h4l5 4V5L8 9ZM16.500 8.500a5 5 0 0 1 0 7M19 6a9 9 0 0 1 0 12"/>') + icon('help', 'كيف نلعب', '<circle cx="12" cy="12" r="9.500"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.7.4-1 .9-1 1.700M12 17v.1"/>');
fit(); buildBoard(); requestAnimationFrame(frame); home();
if (SS('role') === 'host' && LS('state')) host(true); else if (SS('role') === 'guest' && SS('code')) join(SS('code'));
})();
