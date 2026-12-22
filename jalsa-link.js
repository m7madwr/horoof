/* يوصل نتيجة اللعبة لحساب اللاعب في موقع جلسة، إذا فتح اللعبة من هناك. بدونه ما يسوي شي */
(function () {
  'use strict'; const K = 'jalsaPass', m = /[#&]jalsa=([^&]+)/.exec(location.hash); let live = false;
  try { if (m) { sessionStorage.setItem(K, decodeURIComponent(m[1])); history.replaceState(null, '', location.pathname + location.search); } } catch (e) { }
  // 'play' while a game is on, then true (won) or false (did not) once it ends; null = nothing to say
  window.jalsa = function (s) {
    if (s === 'play') { live = true; return; } if (!live || typeof s !== 'boolean') return; live = false;
    let p = null; try { p = sessionStorage.getItem(K); } catch (e) { } if (!p) return;
    fetch('https://jalsa.m7vd.workers.dev/api/report', { method: 'POST', body: JSON.stringify({ pass: p, win: s }), keepalive: true }).catch(function () { });
  };
})();
