// LipoSign core: state, vocabulary packs, sentence, speech, events, feature registry.
const P = 'ls3_';
export const store = {
  get(k, d) {
    try {
      let v = localStorage.getItem(P + k);
      if (v == null) v = localStorage.getItem('ls2_' + k); // migrate from v2
      return v == null ? d : JSON.parse(v);
    } catch { return d; }
  },
  set(k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch {} }
};
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const BASIC = {
  id: 'basic', name: { ar: 'الكلمات الأساسية', en: 'Basic words' },
  cats: { basic: { ar: 'أساسية', en: 'Basic' } },
  words: [
    { id: 'yes', ar: 'نعم', en: 'Yes', cat: 'basic', sh: { ar: 'إبهام للأعلى', en: 'Thumb up' } },
    { id: 'no', ar: 'لا', en: 'No', cat: 'basic', sh: { ar: 'إبهام للأسفل', en: 'Thumb down' } },
    { id: 'pain', ar: 'ألم', en: 'Pain', cat: 'basic', sh: { ar: 'السبابة وحدها', en: 'Index finger only' } },
    { id: 'help', ar: 'ساعدني', en: 'Help', cat: 'basic', sh: { ar: 'قبضة مغلقة', en: 'Closed fist' } },
    { id: 'water', ar: 'ماء', en: 'Water', cat: 'basic', sh: { ar: 'السبابة والوسطى والبنصر (W)', en: 'Index, middle, ring (W)' } },
    { id: 'doctor', ar: 'الطبيب', en: 'Doctor', cat: 'basic', sh: { ar: 'الإبهام والخنصر (شكل الهاتف)', en: 'Thumb + pinky (phone shape)' } },
    { id: 'bathroom', ar: 'دورة المياه', en: 'Bathroom', cat: 'basic', sh: { ar: 'الخنصر وحده', en: 'Pinky only' } },
    { id: 'thanks', ar: 'شكرًا', en: 'Thank you', cat: 'basic', sh: { ar: 'السبابة والوسطى (V)', en: 'Index + middle (V)' } },
    { id: 'stop', ar: 'توقف', en: 'Stop', cat: 'basic', sh: { ar: 'كف مفتوح', en: 'Open palm' } },
    { id: 'ok', ar: 'بخير', en: 'OK', cat: 'basic', sh: { ar: 'دائرة بالإبهام والسبابة', en: 'Thumb-index circle' } }
  ]
};
const MINE = { mine: { ar: 'كلماتي', en: 'My words' } };

const listeners = {};
export const app = {
  lang: store.get('lang', 'ar'),
  cfg: Object.assign({
    hand: true, lip: true, preset: true, auto: true, strict: 5, lipSens: 5, hold: 12,
    theme: 'sky', scale: 1, rate: 0.95, vib: true,
    packs: ['basic', 'saudi'], features: {}
  }, store.get('cfg', {}), store.get('cfg', {}).themeV === 2 ? {} : { theme: 'sky', themeV: 2 }),
  custom: store.get('custom', []).map(w => ({ cat: 'mine', ...w })),
  tplH: store.get('tplH', {}),
  tplL: store.get('tplL', {}),
  hist: store.get('hist', []),
  extraPacks: store.get('packs', []),
  packs: [BASIC],
  words: [],
  features: [],

  on(e, f) { (listeners[e] = listeners[e] || []).push(f); },
  emit(e, d) { (listeners[e] || []).forEach(f => { try { f(d); } catch (err) { console.error(err); } }); },
  tr(o) { return o ? (o[this.lang] ?? o.ar ?? '') : ''; },

  allPacks() { return [...this.packs, ...this.extraPacks.filter(p => !this.packs.some(q => q.id === p.id))]; },
  activePacks() { return this.allPacks().filter(p => this.cfg.packs.includes(p.id)); },
  vocab() { return [...this.activePacks().flatMap(p => p.words), ...this.custom]; },
  cats() {
    const c = {};
    for (const p of this.activePacks()) Object.assign(c, p.cats || {});
    if (this.custom.length) Object.assign(c, MINE);
    return c;
  },
  wd(id) { return this.vocab().find(w => w.id === id) || this.allPacks().flatMap(p => p.words).find(w => w.id === id) || this.custom.find(w => w.id === id); },
  label(w) { return w ? (this.lang === 'ar' ? w.ar : (w.en || w.ar)) : ''; },

  saveCfg() { store.set('cfg', this.cfg); },
  saveTpl() { store.set('tplH', this.tplH); store.set('tplL', this.tplL); store.set('custom', this.custom); this.emit('tpl'); },
  savePacks() { store.set('packs', this.extraPacks); },

  _last: { id: null, t: 0 },
  commit(id, src) {
    const now = performance.now();
    if (src !== 'tap' && this._last.id === id && now - this._last.t < 1600) return;
    this._last = { id, t: now };
    this.words.push({ id, src });
    this.emit('word', { id, src, word: this.wd(id) });
    this.emit('sentence');
    if (this.cfg.auto || this.forceSpeak) this.speak(this.label(this.wd(id)));
    this.vibrate(40);
  },
  sentenceText() { return this.words.map(x => this.label(this.wd(x.id))).join(this.lang === 'ar' ? ' ' : ' '); },
  clearSentence() { this.words = []; this._last = { id: null, t: 0 }; this.emit('sentence'); },

  speak(text, opt = {}) {
    if (!text) return;
    try {
      if (!opt.queue) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = this.lang === 'ar' ? 'ar-SA' : 'en-US';
      u.rate = opt.rate || this.cfg.rate;
      const vs = speechSynthesis.getVoices();
      const v = vs.find(v => v.lang === u.lang) || vs.find(v => v.lang.toLowerCase().startsWith(this.lang));
      if (v) u.voice = v;
      if (opt.onend) u.onend = opt.onend;
      speechSynthesis.speak(u);
    } catch {}
  },
  vibrate(p) { if (this.cfg.vib) try { navigator.vibrate && navigator.vibrate(p); } catch {} },
  toast(msg) { this.emit('toast', msg); },

  // Shared speech recognition: only one feature can listen at a time.
  recog: null,
  listen(owner, { onResult, onEnd, continuous = true, interim = true }) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    this.stopListening();
    const r = new SR();
    r.lang = this.lang === 'ar' ? 'ar-SA' : 'en-US';
    r.continuous = continuous; r.interimResults = interim;
    r.onresult = e => onResult(e);
    let alive = true;
    r.onend = () => { if (alive && this.recog && this.recog.r === r) { try { r.start(); } catch { alive = false; } } if (!alive) onEnd && onEnd(); };
    r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') { alive = false; this.toast(this.lang === 'ar' ? 'لم يُسمح باستخدام الميكروفون' : 'Microphone not allowed'); } };
    try { r.start(); } catch { return null; }
    this.recog = { owner, r, stop: () => { alive = false; try { r.stop(); } catch {} onEnd && onEnd(); } };
    this.emit('listening', owner);
    return this.recog;
  },
  stopListening() { if (this.recog) { const r = this.recog; this.recog = null; r.stop(); this.emit('listening', null); } },
  canListen() { return !!(window.SpeechRecognition || window.webkitSpeechRecognition); },

  // Feature registry
  registerFeature(def) {
    if (this.features.some(f => f.id === def.id)) return;
    this.features.push(def);
    if (this.cfg.features[def.id] === undefined) this.cfg.features[def.id] = !!def.default;
    try { def.init && def.init(this); } catch (e) { console.error(e); }
    if (this.cfg.features[def.id]) try { def.enable && def.enable(this, { boot: true }); } catch (e) { console.error(e); }
  },
  isOn(id) { return !!this.cfg.features[id]; },
  setFeature(id, on) {
    const f = this.features.find(x => x.id === id); if (!f) return;
    this.cfg.features[id] = on; this.saveCfg();
    try { on ? f.enable && f.enable(this) : f.disable && f.disable(this); } catch (e) { console.error(e); }
    this.emit('features');
  }
};
