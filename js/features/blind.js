// Feature: voice-first mode for blind / low-vision users.
// - Speaks every recognized word and every action
// - Speaks a button's name when tapped
// - Voice commands: "انطق" / "امسح" / "احفظ" / "احذف" / "اقرأ"
let app = null, onClick = null, cmdOn = false;

const CMDS = {
  ar: [
    [/انطق|اقرأ|قول/, a => a.speak(a.sentenceText() || 'لا يوجد نص')],
    [/امسح|مسح/, a => { a.clearSentence(); a.speak('تم المسح'); }],
    [/احذف|حذف|تراجع/, a => { a.words.pop(); a.emit('sentence'); a.speak('تم حذف آخر كلمة'); }],
    [/احفظ|حفظ/, a => { a.emit('save'); a.speak('تم الحفظ'); }],
    [/وش المكتوب|ماذا كتب/, a => a.speak(a.sentenceText() || 'لا يوجد نص')]
  ],
  en: [
    [/speak|read/, a => a.speak(a.sentenceText() || 'Nothing written')],
    [/clear/, a => { a.clearSentence(); a.speak('Cleared'); }],
    [/delete|undo/, a => { a.words.pop(); a.emit('sentence'); a.speak('Deleted last word'); }],
    [/save/, a => { a.emit('save'); a.speak('Saved'); }]
  ]
};

function toggleCommands() {
  if (cmdOn) { app.stopListening(); return; }
  const r = app.listen('blind', {
    interim: false,
    onResult(e) {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (!e.results[i].isFinal) continue;
        const s = e.results[i][0].transcript.trim().toLowerCase();
        const hit = CMDS[app.lang].find(([re]) => re.test(s));
        if (hit) hit[1](app);
      }
    }
  });
  if (!r) app.speak(app.lang === 'ar' ? 'الأوامر الصوتية غير مدعومة في هذا المتصفح' : 'Voice commands are not supported in this browser');
}

export default {
  id: 'blind',
  icon: '🦯',
  name: { ar: 'الوضع الصوتي (للمكفوفين وضعاف البصر)', en: 'Voice mode (blind & low vision)' },
  desc: {
    ar: 'ينطق كل كلمة تُفهم وكل زر يُضغط، ويضيف زر ميكروفون للأوامر الصوتية: «انطق»، «امسح»، «احذف»، «احفظ». مفيد للتواصل بين كفيف وأصم: إشارة الأصم تُنطق، وكلام الكفيف يُكتب من تبويب «اسمع».',
    en: 'Speaks every recognized word and every button pressed, and adds a mic button for voice commands: “speak”, “clear”, “delete”, “save”. Useful between a blind and a deaf person: signs are spoken, speech is captioned in “Listen”.'
  },
  default: false,
  header: {
    icon: '🎙',
    label: { ar: 'أوامر صوتية', en: 'Voice commands' },
    onClick: () => toggleCommands(),
    active: a => a.recog && a.recog.owner === 'blind'
  },
  init(a) {
    app = a;
    a.on('listening', o => { cmdOn = o === 'blind'; });
  },
  enable(a) {
    a.forceSpeak = true;
    onClick = e => {
      const b = e.target.closest('button,[role=tab],a');
      if (!b || b.closest('.board')) return; // board words are already spoken on commit
      const name = b.getAttribute('aria-label') || b.textContent.replace(/\s+/g, ' ').trim();
      if (name) a.speak(name, { rate: 1.1 });
    };
    document.addEventListener('click', onClick, true);
    a.speak(a.lang === 'ar' ? 'تم تفعيل الوضع الصوتي' : 'Voice mode on');
  },
  disable(a) {
    a.forceSpeak = false;
    if (onClick) document.removeEventListener('click', onClick, true);
    if (a.recog && a.recog.owner === 'blind') a.stopListening();
  }
};
