// Feature: visual alert for loud sounds (doorbell, someone calling, device alarm) — for deaf users.
let stream = null, ctx = null, raf = 0, level = 0, lastFire = 0, el = null;

function flash(app) {
  const now = performance.now(); if (now - lastFire < 3000) return; lastFire = now;
  const f = document.createElement('div'); f.className = 'flash';
  f.textContent = app.lang === 'ar' ? '🔔 صوت عالٍ حولك' : '🔔 Loud sound nearby';
  document.body.appendChild(f); setTimeout(() => f.remove(), 2600);
  app.vibrate([200, 100, 200]);
}
async function start(app) {
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
  } catch { app.toast(app.lang === 'ar' ? 'لم يُسمح باستخدام الميكروفون' : 'Microphone not allowed'); return; }
  ctx = new (window.AudioContext || window.webkitAudioContext)();
  const an = ctx.createAnalyser(); an.fftSize = 1024;
  ctx.createMediaStreamSource(stream).connect(an);
  const buf = new Float32Array(an.fftSize);
  const tick = () => {
    raf = requestAnimationFrame(tick);
    an.getFloatTimeDomainData(buf);
    let s = 0; for (const v of buf) s += v * v;
    const db = 20 * Math.log10(Math.sqrt(s / buf.length) + 1e-8);
    level = db;
    const thr = -10 - app.cfg.alertSens * 4; // sens 1..9 → -14..-46 dBFS
    if (db > thr) flash(app);
    const m = document.getElementById('saMeter'); if (m) m.style.width = Math.max(0, Math.min(100, (db + 70) * 1.6)) + '%';
  };
  tick();
  app.emit('features');
}
function stop() { cancelAnimationFrame(raf); if (stream) stream.getTracks().forEach(t => t.stop()); stream = null; try { ctx && ctx.close(); } catch {} ctx = null; }

export default {
  id: 'soundalert',
  icon: '🔔',
  name: { ar: 'تنبيه بصري للأصوات العالية (للصم)', en: 'Visual alert for loud sounds (deaf)' },
  desc: {
    ar: 'يستمع للميكروفون، وعند صوت عالٍ (جرس، نداء، إنذار جهاز) تومض الشاشة ويهتز الجوال. لا يُسجَّل أي صوت.',
    en: 'Listens to the microphone; on a loud sound (doorbell, someone calling, a device alarm) the screen flashes and the phone vibrates. No audio is recorded.'
  },
  default: false,
  init(app) { if (app.cfg.alertSens == null) app.cfg.alertSens = 5; },
  settings(el, app) {
    const ar = app.lang === 'ar';
    el.innerHTML = `<p class="note">${ar ? 'الحساسية' : 'Sensitivity'}: <b id="saV">${app.cfg.alertSens}</b></p>
      <input type="range" min="1" max="9" value="${app.cfg.alertSens}" id="saR" aria-label="${ar ? 'الحساسية' : 'Sensitivity'}">
      <div class="meter wide"><i id="saMeter"></i></div>
      ${stream ? '' : `<button id="saGo">${ar ? 'تشغيل الاستماع' : 'Start listening'}</button>`}`;
    el.querySelector('#saR').oninput = e => { app.cfg.alertSens = +e.target.value; el.querySelector('#saV').textContent = e.target.value; app.saveCfg(); };
    const g = el.querySelector('#saGo'); if (g) g.onclick = () => start(app);
  },
  enable(app, o) { if (!o || !o.boot) start(app); },
  disable() { stop(); }
};
