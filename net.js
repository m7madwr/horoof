/* غرف أونلاين بكود عن طريق PeerJS. جهاز الشاشة هو الأساس، والباقي يتصلون عليه مباشرة. */
(function () {
'use strict';
const PRE = 'horoof-m7fd-v1-', tries = { n: 0 };
const bye = p => addEventListener('pagehide', () => { try { p.destroy(); } catch (e) { } });
/* h: {code, onCode(code), onStatus(text), onMsg(conn,msg), onGone(conn)} */
function host(h) {
  if (typeof Peer !== 'function') { h.onStatus('ما قدرنا نحمل نظام الأونلاين. تأكد من النت وحدّث الصفحة'); return { send() { } }; }
  let code = h.code, tr = 0, peer;
  const conns = new Set();
  const open = () => {
    if (!code) code = String(10000 + crypto.getRandomValues(new Uint32Array(1))[0] % 90000);
    peer = new Peer(PRE + code); bye(peer);
    peer.on('open', () => { h.onCode(code); h.onStatus(''); });
    peer.on('error', e => {
      if (e.type === 'unavailable-id') { peer.destroy(); if (h.code && tr++ < 25) { h.onStatus('نرجّع غرفتك...'); setTimeout(open, 1500); } else { code = h.code = ''; setTimeout(open, 200); } return; }
      if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)) h.onStatus('النت فيه مشكلة، نحاول نتصل...');
    });
    peer.on('disconnected', () => setTimeout(() => { try { if (!peer.destroyed) peer.reconnect(); } catch (e) { } }, 1500));
    peer.on('connection', c => {
      c.seen = Date.now();
      c.on('open', () => conns.add(c));
      c.on('data', m => { c.seen = Date.now(); if (m && m.t === 'ping') return void send(c, { t: 'pong' }); if (m && typeof m === 'object' && JSON.stringify(m).length < 3000) h.onMsg(c, m); });
      const gone = () => { if (conns.delete(c)) h.onGone(c); }; c.on('close', gone); c.on('error', gone); c.gone = gone;
    });
  };
  const send = (c, m) => { try { if (c.open) c.send(m); } catch (e) { } };
  setInterval(() => { for (const c of conns) if (Date.now() - c.seen > 11000) { c.gone(); try { c.close(); } catch (e) { } } }, 2500);
  open();
  return { send };
}
/* j: {code, hello(), onMsg(m), onStatus(text), onUp(bool)} */
function join(j) {
  if (typeof Peer !== 'function') { j.onStatus('ما قدرنا نحمل نظام الأونلاين. تأكد من النت وحدّث الصفحة'); return { send() { } }; }
  let peer = null, c = null, seen = 0, dead = false, tm = 0;
  const retry = ms => { clearTimeout(tm); if (!dead) tm = setTimeout(connect, ms); };
  function connect() {
    if (dead) return;
    if (!peer || peer.destroyed) { peer = new Peer(); bye(peer); peer.on('open', connect); peer.on('error', e => { if (e.type === 'peer-unavailable') j.onStatus('ما لقينا الغرفة ' + j.code + '. تأكد من الكود'); else j.onStatus('مشكلة بالاتصال، نحاول مرة ثانية...'); c = null; retry(2500); }); return; }
    if (!peer.open) { try { if (peer.disconnected) peer.reconnect(); } catch (e) { } return retry(2000); }
    if (c) { const o = c; c = null; try { o.close(); } catch (e) { } }
    const me = c = peer.connect(PRE + j.code, { reliable: true }); if (!me) return retry(2000); seen = Date.now();
    me.on('open', () => { if (c !== me) return; seen = Date.now(); j.onUp(true); send(j.hello()); });
    me.on('data', m => { if (c !== me) return; seen = Date.now(); if (m && m.t !== 'pong') j.onMsg(m); });
    me.on('close', () => { if (c !== me) return; c = null; j.onUp(false); retry(1200); });
  }
  const send = m => { try { if (c && c.open) { c.send(m); return true; } } catch (e) { } return false; };
  setInterval(() => { if (dead) return; if (c && Date.now() - seen > 11000) { const o = c; c = null; try { o.close(); } catch (e) { } j.onUp(false); retry(200); } else send({ t: 'ping' }); }, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && !send({ t: 'ping' })) retry(100); });
  connect();
  return { send, stop() { dead = true; try { peer.destroy(); } catch (e) { } } };
}
window.Net = { host, join };
})();
