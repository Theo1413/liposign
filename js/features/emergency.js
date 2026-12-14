// Feature: one-tap emergency call for help (alarm sound + flashing screen + spoken message).
let ctx = null, osc = null, gain = null, timer = null, el = null;

function stop(app) {
  clearInterval(timer); timer = null;
  try { osc && osc.stop(); } catch {}
  osc = null;
  try { speechSynthesis.cancel(); } catch {}
  if (el) { el.remove(); el = null; }
}
function go(app) {
  if (el) return;
  const ar = app.lang === 'ar';
  const msg = ar ? 'أحتاج مساعدة فورًا' : 'I need help now';
  el = document.createElement('div');
  el.className = 'sos';
  el.setAttribute('role', 'alertdialog');
  el.innerHTML = `<div><b>${msg}</b><button id="sosStop">${ar ? 'إيقاف' : 'Stop'}</button></div>`;
  document.body.appendChild(el);
  el.querySelector('#sosStop').onclick = () => stop(app);
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    ctx.resume();
    osc = ctx.createOscillator(); gain = ctx.createGain();
    osc.type = 'square'; osc.frequency.value = 880; gain.gain.value = .25;
    osc.connect(gain).connect(ctx.destination); osc.start();
  } catch {}
  let hi = true;
  timer = setInterval(() => {
    hi = !hi;
    try { osc && (osc.frequency.value = hi ? 880 : 660); } catch {}
    app.vibrate([300, 100]);
  }, 450);
  setTimeout(() => { if (el) { try { gain.gain.value = .08; } catch {} app.speak(msg); } }, 1800);
}

export default {
  id: 'emergency',
  icon: '🆘',
  name: { ar: 'زر الطوارئ', en: 'Emergency button' },
  desc: {
    ar: 'زر أحمر في الأعلى: لمسة واحدة تطلق صوت إنذار وشاشة وامضة وتنطق «أحتاج مساعدة فورًا» حتى ينتبه أحد.',
    en: 'A red button at the top: one tap sounds an alarm, flashes the screen and says “I need help now” until someone notices.'
  },
  default: true,
  header: { icon: '🆘', label: { ar: 'طوارئ', en: 'SOS' }, cls: 'sosBtn', onClick: a => go(a) },
  disable: a => stop(a)
};
