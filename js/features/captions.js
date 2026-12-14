// Feature: live captions for deaf / hard-of-hearing users (speech → large text).
import { esc } from '../core.js';

let finalText = '', interim = '', flipped = false, big = false;

export default {
  id: 'captions',
  icon: '👂',
  name: { ar: 'ترجمة الكلام إلى نص (للصم)', en: 'Live captions (for deaf users)' },
  desc: {
    ar: 'يحوّل كلام الشخص السامع إلى نص كبير على الشاشة، ليقرأه الأصم أو المريض. يظهر كتبويب «اسمع».',
    en: 'Turns a hearing person’s speech into large on-screen text for a deaf user or patient. Adds a “Listen” tab.'
  },
  default: true,
  tab: {
    icon: '👂',
    label: { ar: 'اسمع', en: 'Listen' },
    render(el, app) {
      const ar = app.lang === 'ar';
      const T = ar
        ? { start: '🎤 ابدأ الاستماع', stop: '■ أوقف', flip: '⇅ اقلب للطرف المقابل', clear: 'مسح', size: 'تكبير/تصغير', ph: 'اضغط «ابدأ الاستماع» واطلب من الشخص الآخر أن يتكلم…', no: 'متصفحك لا يدعم تحويل الكلام إلى نص. جرّب Chrome على أندرويد أو Safari على آيفون.', note: 'تنبيه خصوصية: في بعض المتصفحات يُرسل الصوت إلى خدمة التعرّف على الكلام الخاصة بالمتصفح لمعالجته، لذلك يحتاج اتصالًا بالإنترنت.', reply: 'ردّ بالإشارة أو الشفاه أو اللمس من تبويب «تحدّث» — وسيُنطق ردك.' }
        : { start: '🎤 Start listening', stop: '■ Stop', flip: '⇅ Flip for the other person', clear: 'Clear', size: 'Text size', ph: 'Tap “Start listening” and ask the other person to speak…', no: 'This browser does not support speech-to-text. Try Chrome on Android or Safari on iPhone.', note: 'Privacy note: in some browsers the audio is sent to the browser’s speech service for processing, so it needs an internet connection.', reply: 'Reply with sign, lips or touch in the “Talk” tab — your reply will be spoken.' };
      el.innerHTML = `
        <div class="cap ${flipped ? 'flip' : ''} ${big ? 'big' : ''}" id="capBox" aria-live="polite"><span id="capFinal">${esc(finalText)}</span><span class="interim" id="capInt">${esc(interim)}</span>${finalText || interim ? '' : `<span class="ph">${T.ph}</span>`}</div>
        <div class="row">
          <button class="pri" id="capGo">${app.recog && app.recog.owner === 'captions' ? T.stop : T.start}</button>
          <button id="capFlip">${T.flip}</button>
          <button id="capSize">${T.size}</button>
          <button id="capClear">${T.clear}</button>
        </div>
        <p class="note">${app.canListen() ? T.note : T.no}</p>
        <p class="note">${T.reply}</p>`;
      const box = el.querySelector('#capBox');
      const paint = () => {
        el.querySelector('#capFinal').textContent = finalText;
        el.querySelector('#capInt').textContent = interim;
        const ph = box.querySelector('.ph'); if (ph && (finalText || interim)) ph.remove();
        box.scrollTop = box.scrollHeight;
      };
      el.querySelector('#capGo').onclick = () => {
        if (app.recog && app.recog.owner === 'captions') { app.stopListening(); return; }
        const r = app.listen('captions', {
          onResult(e) {
            interim = '';
            for (let i = e.resultIndex; i < e.results.length; i++) {
              const s = e.results[i][0].transcript;
              if (e.results[i].isFinal) { finalText += (finalText ? ' ' : '') + s.trim(); app.vibrate(20); } else interim += s;
            }
            if (finalText.length > 4000) finalText = finalText.slice(-3000);
            paint();
          }
        });
        if (!r) app.toast(T.no);
      };
      el.querySelector('#capFlip').onclick = () => { flipped = !flipped; box.classList.toggle('flip', flipped); };
      el.querySelector('#capSize').onclick = () => { big = !big; box.classList.toggle('big', big); };
      el.querySelector('#capClear').onclick = () => { finalText = ''; interim = ''; paint(); };
      app.on('listening', () => { const b = el.querySelector('#capGo'); if (b) b.textContent = app.recog && app.recog.owner === 'captions' ? T.stop : T.start; });
    }
  },
  disable(app) { if (app.recog && app.recog.owner === 'captions') app.stopListening(); }
};
