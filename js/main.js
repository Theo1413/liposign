// LipoSign UI shell. To add a feature: create js/features/<name>.js (see README) and add its name here.
import { app, store, esc, BASIC } from './core.js';
import * as V from './vision.js';

const FEATURE_FILES = ['captions', 'emergency', 'blind', 'soundalert'];

const S = {
  ar: {
    tag: 'إشارة وشفاه ← نص وصوت', lang: 'English',
    nav: { talk: ['🗣', 'تحدّث'], train: ['✋', 'درّب'], more: ['⚙', 'المزيد'] },
    start: 'تشغيل الكاميرا', camTxt: 'اضغط «تشغيل الكاميرا». لا يُسجَّل أي فيديو — كل المعالجة على جهازك.',
    ph: 'ما يُفهم من اليد والشفاه يظهر هنا…', speak: 'انطق', back: 'حذف آخر كلمة', clear: 'مسح', save: 'حفظ', all: 'الكل',
    trainNote: 'لكل كلمة: ✋ سجّل الإشارة كما يؤديها الشخص (ثابتة أو متحركة)، أو 👄 انطق الكلمة بشفتيك بلا صوت. سجّل ٣ مرات على الأقل. التسجيل يبدأ بعد عدّ تنازلي ويستمر ثانيتين.',
    camFirst: 'شغّل الكاميرا من تبويب «تحدّث» أولًا لتتمكن من التسجيل.',
    search: 'ابحث عن كلمة…', word: 'الكلمة', rec: 'سجّل', del: 'حذف العينات', rmWord: 'حذف الكلمة',
    newAr: 'كلمة جديدة بالعربي (مثل: أبي أكلم أخوي)', newEn: 'English (optional)', add: 'إضافة كلمة',
    sec: { features: 'الخصائص', look: 'المظهر والصوت', recog: 'التعرّف', packs: 'حزم الإشارات', hist: 'الجمل المحفوظة', about: 'حول التطبيق والتثبيت' },
    theme: 'المظهر', themes: { sky: 'بنفسجي وسماوي', light: 'فاتح', dark: 'رمادي داكن', contrast: 'تباين عالٍ' }, size: 'حجم الخط', rate: 'سرعة النطق', vib: 'الاهتزاز', auto: 'انطق كل كلمة فور فهمها',
    hand: 'تتبّع اليد (لغة الإشارة)', lip: 'تتبّع حركة الشفاه', preset: 'أشكال اليد الجاهزة للكلمات الأساسية', strict: 'دقة المطابقة', lipSens: 'حساسية حركة الشفاه', hold: 'مدة ثبات الشكل الجاهز',
    lvl: ['متساهلة', '', '', '', 'متوسطة', '', '', '', 'صارمة'], s: 'ث',
    packsNote: 'الحزمة = قائمة كلمات + (اختياريًا) حركاتها المسجّلة. عندما يسجّل شخص يتقن لغة الإشارة السعودية حركات حزمة ويصدّرها، يستوردها أي مستخدم فيتعرّف التطبيق على الإشارات مباشرة بدون تدريب.',
    words: 'كلمة', trainedN: 'مدرّبة', exp: 'تصدير مع الحركات', expMine: 'تصدير كلماتي كحزمة', imp: 'استيراد حزمة (ملف)', paste: 'أو الصق محتوى الحزمة هنا', impBtn: 'استيراد', removePack: 'إزالة',
    imported: 'تم استيراد الحزمة ✓', bad: 'ملف الحزمة غير صالح', copied: 'تم النسخ أيضًا ✓', histEmpty: 'لا توجد جمل محفوظة بعد.',
    wipe: 'حذف كل التدريب', sure: 'اضغط مرة أخرى للتأكيد', settingsOf: 'إعدادات',
    about: `<p><b>✋ لغة الإشارة:</b> الكلمات الأساسية تعمل فورًا بأشكال يد جاهزة. أي إشارة حقيقية (سعودية أو غيرها، ثابتة أو متحركة) تعمل بعد تسجيلها ٣ مرات، أو باستيراد حزمة مسجّلة.</p>
      <p><b>👄 الشفاه:</b> يتتبّع الشفتين ويترجم الكلمات المدرّبة لنفس الشخص — وليس قراءة مفتوحة لأي كلام.</p>
      <p><b>حزمة العبارات السعودية:</b> تحتوي المعاني بالعامية السعودية فقط. لم تُضمَّن حركات الإشارة لأنها لا تتوفر كبيانات جاهزة مفتوحة يمكن تحميلها في التطبيق؛ تُسجَّل مرة واحدة بواسطة شخص يتقن لغة الإشارة السعودية ثم تُشارك كحزمة.</p>
      <p class="note">المريض الذي في فمه أنبوب تنفس تكون حركة شفتيه محدودة؛ الإشارة باليد أو اللمس أنسب له.</p>
      <h3>التثبيت على الجوال</h3><p><b>أندرويد (Chrome):</b> القائمة ⋮ ← «تثبيت التطبيق».<br><b>آيفون (Safari):</b> زر المشاركة ← «إضافة إلى الشاشة الرئيسية».</p>
      <p class="note">الخصوصية: الفيديو لا يُرسل ولا يُحفظ. بيانات التدريب نقاط رقمية تبقى في هذا الجهاز.</p>`,
    install: '⬇ تثبيت', noFetch: 'تعذّر تحميل حزمة العبارات السعودية'
  },
  en: {
    tag: 'Sign & lips → text & voice', lang: 'العربية',
    nav: { talk: ['🗣', 'Talk'], train: ['✋', 'Train'], more: ['⚙', 'More'] },
    start: 'Start camera', camTxt: 'Tap “Start camera”. No video is recorded — everything runs on your device.',
    ph: 'What the hands and lips say appears here…', speak: 'Speak', back: 'Delete last word', clear: 'Clear', save: 'Save', all: 'All',
    trainNote: 'For each word: ✋ record the sign as the person makes it (still or moving), or 👄 silently mouth the word. Record at least 3 times. Recording starts after a countdown and lasts two seconds.',
    camFirst: 'Start the camera in the “Talk” tab first to record.',
    search: 'Search words…', word: 'Word', rec: 'Rec', del: 'Clear samples', rmWord: 'Remove word',
    newAr: 'New word in Arabic', newEn: 'English (optional)', add: 'Add word',
    sec: { features: 'Features', look: 'Look & voice', recog: 'Recognition', packs: 'Sign packs', hist: 'Saved sentences', about: 'About & install' },
    theme: 'Theme', themes: { sky: 'Purple & sky', light: 'Light', dark: 'Grey dark', contrast: 'High contrast' }, size: 'Text size', rate: 'Speech rate', vib: 'Vibration', auto: 'Speak each word as soon as it is recognised',
    hand: 'Hand tracking (sign language)', lip: 'Lip movement tracking', preset: 'Built-in hand shapes for basic words', strict: 'Matching strictness', lipSens: 'Lip movement sensitivity', hold: 'Hold time for built-in shapes',
    lvl: ['Lenient', '', '', '', 'Medium', '', '', '', 'Strict'], s: 's',
    packsNote: 'A pack = a word list + (optionally) its recorded movements. When a fluent Saudi Sign Language signer records a pack and exports it, anyone who imports it gets instant recognition without training.',
    words: 'words', trainedN: 'trained', exp: 'Export with movements', expMine: 'Export my words as a pack', imp: 'Import pack (file)', paste: 'or paste pack content here', impBtn: 'Import', removePack: 'Remove',
    imported: 'Pack imported ✓', bad: 'Invalid pack file', copied: 'Also copied ✓', histEmpty: 'No saved sentences yet.',
    wipe: 'Delete all training', sure: 'Tap again to confirm', settingsOf: 'Settings',
    about: `<p><b>✋ Sign language:</b> basic words work instantly with built-in hand shapes. Any real sign (Saudi or other, still or moving) works after recording it 3 times, or by importing a recorded pack.</p>
      <p><b>👄 Lips:</b> tracks the lips and translates words trained for the same person — not open lip reading of any speech.</p>
      <p><b>Saudi phrases pack:</b> contains meanings in Saudi dialect only. Sign movements are not bundled because they are not available as ready, open data that can be loaded into the app; a fluent Saudi signer records them once and shares the pack.</p>
      <p class="note">A patient with an oral breathing tube has limited lip movement; hand signs or touch suit them better.</p>
      <h3>Install on your phone</h3><p><b>Android (Chrome):</b> menu ⋮ → “Install app”.<br><b>iPhone (Safari):</b> Share → “Add to Home Screen”.</p>
      <p class="note">Privacy: video is never sent or stored. Training data is numeric landmarks kept on this device.</p>`,
    install: '⬇ Install', noFetch: 'Could not load the Saudi phrases pack'
  }
};
const $ = id => document.getElementById(id);
const s = k => S[app.lang][k];
let screen = 'talk', cat = 'all', trainQ = '', trainCat = 'all', installEvt = null, wipeArm = 0;

/* ---------- theme ---------- */
function applyLook() {
  document.documentElement.dataset.theme = app.cfg.theme;
  document.documentElement.style.setProperty('--s', app.cfg.scale);
  document.documentElement.lang = app.lang; document.documentElement.dir = app.lang === 'ar' ? 'rtl' : 'ltr';
}

/* ---------- header & nav ---------- */
function renderHeader() {
  $('tag').textContent = s('tag'); $('langBtn').textContent = s('lang'); $('installBtn').textContent = s('install');
  const hb = app.features.filter(f => f.header && app.isOn(f.id));
  $('hdrFeat').innerHTML = hb.map(f => `<button class="hbtn ${f.header.cls || ''} ${f.header.active && f.header.active(app) ? 'on' : ''}" data-hf="${f.id}" aria-label="${esc(app.tr(f.header.label))}">${f.header.icon}<span>${esc(app.tr(f.header.label))}</span></button>`).join('');
}
function tabs() {
  const ft = app.features.filter(f => f.tab && app.isOn(f.id)).map(f => ({ id: 'f:' + f.id, icon: f.tab.icon, label: app.tr(f.tab.label) }));
  const n = s('nav');
  return [{ id: 'talk', icon: n.talk[0], label: n.talk[1] }, ...ft, { id: 'train', icon: n.train[0], label: n.train[1] }, { id: 'more', icon: n.more[0], label: n.more[1] }];
}
function renderNav() {
  const ts = tabs(); if (!ts.some(x => x.id === screen)) screen = 'talk';
  $('nav').innerHTML = ts.map(x => `<button role="tab" aria-selected="${x.id === screen}" data-go="${x.id}"><span class="ni" aria-hidden="true">${x.icon}</span><span>${esc(x.label)}</span></button>`).join('');
}
function show(id) {
  screen = id; renderNav();
  $('scrTalk').hidden = id !== 'talk';
  const other = $('scrOther'); other.hidden = id === 'talk';
  if (id === 'train') renderTrain(other);
  else if (id === 'more') renderMore(other);
  else if (id.startsWith('f:')) { const f = app.features.find(x => x.id === id.slice(2)); other.innerHTML = ''; f.tab.render(other, app); }
  window.scrollTo({ top: 0 });
}

/* ---------- talk ---------- */
function renderTalkStatic() {
  $('startBtn').textContent = s('start'); if (!V.vision.started && !$('startBtn').disabled) $('camTxt').textContent = s('camTxt');
  $('sent').dataset.ph = s('ph');
  [['speakBtn', 'speak'], ['backBtn', 'back'], ['clearBtn', 'clear'], ['saveBtn', 'save']].forEach(([b, k]) => $(b).querySelector('span').textContent = s(k));
  V.camLabels(); renderChips(); renderBoard(); renderSent(); renderChipsVis();
}
function renderChipsVis() { $('chipHand').hidden = !app.cfg.hand; $('chipLip').hidden = !app.cfg.lip; }
function renderChips() {
  const c = app.cats(); if (cat !== 'all' && !c[cat]) cat = 'all';
  $('chipsCat').innerHTML = [['all', s('all')], ...Object.entries(c).map(([k, v]) => [k, app.tr(v)])].map(([k, v]) => `<button class="chip2 ${k === cat ? 'on' : ''}" data-cat="${esc(k)}">${esc(v)}</button>`).join('');
}
function renderBoard() {
  const ws = app.vocab().filter(w => cat === 'all' || w.cat === cat);
  $('board').innerHTML = ws.map(w => `<button data-w="${esc(w.id)}">${esc(app.label(w))}${(app.lang === 'ar' ? w.en : w.ar) ? `<small>${esc(app.lang === 'ar' ? w.en : w.ar)}</small>` : ''}</button>`).join('');
}
function renderSent() { $('sent').innerHTML = app.words.map(x => `<span class="s-${x.src}">${esc(app.label(app.wd(x.id)))}</span>`).join(' '); }

/* ---------- train ---------- */
function renderTrain(el) {
  const c = app.cats();
  el.innerHTML = `<section class="card"><p class="note">${s('trainNote')}</p>${V.vision.started ? '' : `<p class="warn">${s('camFirst')}</p>`}
    <div class="filters"><input type="text" id="tq" placeholder="${s('search')}" value="${esc(trainQ)}" aria-label="${s('search')}">
    <select id="tc" aria-label="cat"><option value="all">${s('all')}</option>${Object.entries(c).map(([k, v]) => `<option value="${esc(k)}" ${k === trainCat ? 'selected' : ''}>${esc(app.tr(v))}</option>`).join('')}</select></div>
    <table><thead><tr><th>${s('word')}</th><th>✋</th><th>👄</th><th></th></tr></thead><tbody id="tb"></tbody></table>
    <div class="add"><input type="text" id="newAr" placeholder="${s('newAr')}"><input type="text" id="newEn" dir="ltr" placeholder="${s('newEn')}"><button class="pri" id="addBtn">${s('add')}</button></div></section>`;
  const body = () => {
    const q = trainQ.trim().toLowerCase(), dis = V.vision.started ? '' : 'disabled';
    el.querySelector('#tb').innerHTML = app.vocab().filter(w => (trainCat === 'all' || w.cat === trainCat) && (!q || w.ar.includes(q) || (w.en || '').toLowerCase().includes(q))).map(w => {
      const h = (app.tplH[w.id] || []).length, l = (app.tplL[w.id] || []).length;
      return `<tr><td><b>${esc(app.label(w))}</b></td><td class="cnt ${h && h < 3 ? 'low' : ''}">${h}</td><td class="cnt ${l && l < 3 ? 'low' : ''}">${l}</td><td><div class="tb"><button class="pri" data-rh="${esc(w.id)}" ${dis}>✋ ${s('rec')}</button><button class="lipb" data-rl="${esc(w.id)}" ${dis}>👄 ${s('rec')}</button>${h || l ? `<button data-del="${esc(w.id)}">${s('del')}</button>` : ''}${w.cat === 'mine' ? `<button data-rm="${esc(w.id)}">${s('rmWord')}</button>` : ''}</div></td></tr>`;
    }).join('');
  };
  body();
  el.querySelector('#tq').oninput = e => { trainQ = e.target.value; body(); };
  el.querySelector('#tc').onchange = e => { trainCat = e.target.value; body(); };
  el.querySelector('#tb').onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.rh || b.dataset.rl) { show('talk'); V.record(b.dataset.rh || b.dataset.rl, b.dataset.rh ? 'hand' : 'lip'); return; }
    if (b.dataset.del) { delete app.tplH[b.dataset.del]; delete app.tplL[b.dataset.del]; app.saveTpl(); body(); }
    if (b.dataset.rm) { const id = b.dataset.rm; app.custom = app.custom.filter(w => w.id !== id); delete app.tplH[id]; delete app.tplL[id]; app.saveTpl(); body(); renderChips(); renderBoard(); }
  };
  el.querySelector('#addBtn').onclick = () => {
    const ar = el.querySelector('#newAr').value.trim(), en = el.querySelector('#newEn').value.trim(); if (!ar) return;
    app.custom.push({ id: 'c' + Date.now().toString(36), ar: ar.slice(0, 60), en: en.slice(0, 60), cat: 'mine' });
    app.saveTpl(); renderTrain(el); renderChips(); renderBoard();
  };
}

/* ---------- more ---------- */
const rng = (id, min, max, step, val, lab, out) => `<label class="rl"><span>${lab}: <b id="${id}V">${out}</b></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
const chk = (id, val, lab) => `<label class="sw"><input type="checkbox" id="${id}" ${val ? 'checked' : ''}><span>${lab}</span></label>`;
function renderMore(el) {
  const c = app.cfg, sec = s('sec'), lv = v => s('lvl')[v - 1] || String(v);
  const packs = app.allPacks(), wasOpen = [...el.querySelectorAll('details')].map(d => d.open);
  el.innerHTML = `
  <details class="card" open><summary>${sec.features}</summary>
    ${app.features.map(f => `<div class="feat"><label class="sw"><input type="checkbox" data-feat="${f.id}" ${app.isOn(f.id) ? 'checked' : ''}><span><b>${f.icon} ${esc(app.tr(f.name))}</b><small>${esc(app.tr(f.desc))}</small></span></label>${f.settings && app.isOn(f.id) ? `<div class="fset" data-fset="${f.id}"></div>` : ''}</div>`).join('')}
  </details>
  <details class="card"><summary>${sec.look}</summary>
    <div class="seg" role="radiogroup" aria-label="${s('theme')}">${Object.entries(s('themes')).map(([k, v]) => `<button role="radio" aria-checked="${c.theme === k}" data-theme-set="${k}">${v}</button>`).join('')}</div>
    ${rng('scale', .9, 1.6, .05, c.scale, s('size'), Math.round(c.scale * 100) + '%')}
    ${rng('rate', .6, 1.4, .05, c.rate, s('rate'), c.rate.toFixed(2))}
    ${chk('auto', c.auto, s('auto'))}${chk('vib', c.vib, s('vib'))}
  </details>
  <details class="card"><summary>${sec.recog}</summary>
    ${chk('hand', c.hand, s('hand'))}${chk('lip', c.lip, s('lip'))}${chk('preset', c.preset, s('preset'))}
    ${rng('strict', 1, 9, 1, c.strict, s('strict'), lv(c.strict))}
    ${rng('lipSens', 1, 9, 1, c.lipSens, s('lipSens'), c.lipSens)}
    ${rng('hold', 6, 30, 1, c.hold, s('hold'), (c.hold / 15).toFixed(1) + ' ' + s('s'))}
  </details>
  <details class="card"><summary>${sec.packs}</summary>
    <p class="note">${s('packsNote')}</p>
    ${packs.map(p => { const ids = p.words.map(w => w.id), tr = ids.filter(id => (app.tplH[id] || []).length || (app.tplL[id] || []).length).length;
      return `<div class="pack"><label class="sw"><input type="checkbox" data-pack="${esc(p.id)}" ${c.packs.includes(p.id) ? 'checked' : ''}><span><b>${esc(app.tr(p.name))}</b><small>${p.words.length} ${s('words')} · ${tr} ${s('trainedN')}</small>${p.note ? `<small>${esc(app.tr(p.note))}</small>` : ''}</span></label>
      <div class="tb"><button data-exp="${esc(p.id)}">${s('exp')}</button>${app.packs.some(q => q.id === p.id) ? '' : `<button data-rmp="${esc(p.id)}">${s('removePack')}</button>`}</div></div>`; }).join('')}
    <div class="tb" style="margin-top:10px">${app.custom.length ? `<button data-exp="mine">${s('expMine')}</button>` : ''}<label class="filebtn">${s('imp')}<input type="file" id="pkFile" accept=".json,application/json" hidden></label><button id="wipe">${s('wipe')}</button></div>
    <textarea id="pkTxt" rows="3" placeholder="${s('paste')}"></textarea><button id="pkImp">${s('impBtn')}</button>
  </details>
  <details class="card"><summary>${sec.hist}</summary>
    <ul class="hist">${app.hist.map((h, i) => `<li><span>${esc(h.map(x => app.label(app.wd(x.id))).join(' '))}</span><button data-hs="${i}" aria-label="${s('speak')}">🔊</button><button data-hu="${i}" aria-label="↩">↩</button><button data-hr="${i}" aria-label="✕">✕</button></li>`).join('')}</ul>
    ${app.hist.length ? '' : `<p class="note">${s('histEmpty')}</p>`}
  </details>
  <details class="card"><summary>${sec.about}</summary>${s('about')}</details>`;

  if (wasOpen.length) el.querySelectorAll('details').forEach((d, i) => { if (i < wasOpen.length) d.open = wasOpen[i]; });
  el.querySelectorAll('[data-fset]').forEach(d => { const f = app.features.find(x => x.id === d.dataset.fset); f.settings(d, app); });
  el.onchange = e => {
    const x = e.target;
    if (x.dataset.feat) { app.setFeature(x.dataset.feat, x.checked); renderMore(el); return; }
    if (x.dataset.pack) { const id = x.dataset.pack; c.packs = x.checked ? [...new Set([...c.packs, id])] : c.packs.filter(p => p !== id); app.saveCfg(); renderChips(); renderBoard(); return; }
    if (['auto', 'vib', 'hand', 'lip', 'preset'].includes(x.id)) { c[x.id] = x.checked; app.saveCfg(); renderChipsVis(); }
    if (x.id === 'pkFile' && x.files[0]) { x.files[0].text().then(t => importPack(t, el)); }
  };
  el.oninput = e => {
    const x = e.target; if (x.type !== 'range' || !(x.id in c)) return;
    c[x.id] = +x.value; app.saveCfg();
    const o = el.querySelector('#' + x.id + 'V');
    if (o) o.textContent = x.id === 'scale' ? Math.round(c.scale * 100) + '%' : x.id === 'rate' ? c.rate.toFixed(2) : x.id === 'strict' ? lv(c.strict) : x.id === 'hold' ? (c.hold / 15).toFixed(1) + ' ' + s('s') : c[x.id];
    if (x.id === 'scale') applyLook();
  };
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.themeSet) { c.theme = b.dataset.themeSet; app.saveCfg(); applyLook(); el.querySelectorAll('[data-theme-set]').forEach(x => x.setAttribute('aria-checked', x === b)); }
    if (b.dataset.exp) exportPack(b.dataset.exp, b);
    if (b.dataset.rmp) { app.extraPacks = app.extraPacks.filter(p => p.id !== b.dataset.rmp); c.packs = c.packs.filter(p => p !== b.dataset.rmp); app.savePacks(); app.saveCfg(); renderMore(el); renderChips(); renderBoard(); }
    if (b.id === 'pkImp') importPack(el.querySelector('#pkTxt').value, el);
    if (b.id === 'wipe') { if (Date.now() - wipeArm > 3000) { wipeArm = Date.now(); b.textContent = s('sure'); return; } app.tplH = {}; app.tplL = {}; app.saveTpl(); renderMore(el); }
    const h = app.hist[b.dataset.hs ?? b.dataset.hu ?? b.dataset.hr];
    if (b.dataset.hs) app.speak(h.map(x => app.label(app.wd(x.id))).join(' '));
    if (b.dataset.hu) { app.words = h.map(x => ({ ...x })); app.emit('sentence'); show('talk'); }
    if (b.dataset.hr) { app.hist.splice(+b.dataset.hr, 1); store.set('hist', app.hist); renderMore(el); }
  };
}

/* ---------- packs import / export ---------- */
function exportPack(id, btn) {
  const p = id === 'mine' ? { id: 'mine-' + Date.now().toString(36), name: { ar: 'كلماتي', en: 'My words' }, cats: { mine: { ar: 'كلماتي', en: 'My words' } }, words: app.custom } : app.allPacks().find(x => x.id === id);
  const ids = p.words.map(w => w.id), pick = t => Object.fromEntries(ids.filter(i => t[i] && t[i].length).map(i => [i, t[i]]));
  const out = JSON.stringify({ app: 'LipoSign', type: 'pack', id: p.id, name: p.name, note: p.note, cats: p.cats, words: p.words.map(({ sh, ...w }) => w), tplH: pick(app.tplH), tplL: pick(app.tplL) });
  try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([out], { type: 'application/json' })); a.download = `liposign-${p.id}.json`; document.body.appendChild(a); a.click(); a.remove(); } catch {}
  navigator.clipboard && navigator.clipboard.writeText(out).then(() => app.toast(s('copied'))).catch(() => {});
}
function importPack(txt, el) {
  try {
    const o = JSON.parse(txt);
    const okT = x => x == null || (typeof x === 'object' && Object.values(x).every(a => Array.isArray(a) && a.every(sq => Array.isArray(sq) && sq.length === V.L && sq.every(r => Array.isArray(r) && r.every(Number.isFinite)))));
    if (o.app !== 'LipoSign' || typeof o.id !== 'string' || !Array.isArray(o.words) || !okT(o.tplH) || !okT(o.tplL)) throw 0;
    const str = (v, n = 80) => String(v ?? '').slice(0, n);
    const words = o.words.filter(w => w && typeof w.id === 'string' && typeof w.ar === 'string').map(w => ({ id: str(w.id, 40), ar: str(w.ar), en: str(w.en), cat: str(w.cat || 'mine', 30) }));
    const nm = o.name && typeof o.name === 'object' ? { ar: str(o.name.ar), en: str(o.name.en) } : { ar: str(o.name || o.id), en: str(o.name || o.id) };
    const cats = {}; for (const [k, v] of Object.entries(o.cats || {})) cats[str(k, 30)] = { ar: str(v && v.ar), en: str(v && v.en) };
    if (!app.packs.some(p => p.id === o.id)) {
      app.extraPacks = app.extraPacks.filter(p => p.id !== o.id);
      app.extraPacks.push({ id: str(o.id, 40), name: nm, cats, words });
      app.savePacks();
    }
    for (const [k, t] of [['tplH', o.tplH], ['tplL', o.tplL]]) for (const id in (t || {})) { const arr = (app[k][id] = app[k][id] || []); arr.push(...t[id]); app[k][id] = arr.slice(-8); }
    if (!app.cfg.packs.includes(o.id)) app.cfg.packs.push(o.id);
    app.saveCfg(); app.saveTpl(); app.toast(s('imported'));
    renderChips(); renderBoard(); if (el) renderMore(el);
  } catch { app.toast(s('bad')); }
}

/* ---------- boot ---------- */
async function boot() {
  applyLook();
  try { const r = await fetch('packs/saudi.json'); if (r.ok) { const p = await r.json(); app.packs.push({ id: p.id, name: p.name, note: p.note, cats: p.cats, words: p.words }); } } catch { setTimeout(() => app.toast(s('noFetch')), 500); }
  for (const n of FEATURE_FILES) { try { const m = await import(`./features/${n}.js`); app.registerFeature(m.default); } catch (e) { console.error('feature', n, e); } }

  app.on('sentence', renderSent);
  app.on('word', ({ id }) => { const b = document.querySelector(`#board [data-w="${CSS.escape(id)}"]`); if (b) { b.classList.add('hit'); setTimeout(() => b.classList.remove('hit'), 600); } });
  app.on('features', () => { renderHeader(); renderNav(); });
  app.on('listening', renderHeader);
  app.on('camera', () => { $('camMsg').hidden = true; $('chips').hidden = false; $('camCtl').hidden = false; });
  app.on('save', () => $('saveBtn').click());
  app.on('toast', m => { const t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(t._h); t._h = setTimeout(() => t.hidden = true, 2600); });

  $('langBtn').onclick = () => { app.lang = app.lang === 'ar' ? 'en' : 'ar'; store.set('lang', app.lang); applyLook(); renderHeader(); renderTalkStatic(); show(screen); };
  $('hdrFeat').onclick = e => { const b = e.target.closest('[data-hf]'); if (b) { const f = app.features.find(x => x.id === b.dataset.hf); f.header.onClick(app); setTimeout(renderHeader, 300); } };
  $('nav').onclick = e => { const b = e.target.closest('[data-go]'); if (b) show(b.dataset.go); };
  $('startBtn').onclick = () => V.start();
  $('flipBtn').onclick = () => V.flip();
  $('chipsCat').onclick = e => { const b = e.target.closest('[data-cat]'); if (b) { cat = b.dataset.cat; renderChips(); renderBoard(); } };
  $('board').onclick = e => { const b = e.target.closest('[data-w]'); if (b) app.commit(b.dataset.w, 'tap'); };
  $('speakBtn').onclick = () => app.speak(app.sentenceText());
  $('backBtn').onclick = () => { app.words.pop(); app.emit('sentence'); };
  $('clearBtn').onclick = () => app.clearSentence();
  $('saveBtn').onclick = () => { if (!app.words.length) return; app.hist.unshift(app.words.map(x => ({ id: x.id, src: x.src }))); app.hist = app.hist.slice(0, 50); store.set('hist', app.hist); app.toast('☆ ' + app.sentenceText()); };

  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; $('installBtn').hidden = false; });
  $('installBtn').onclick = async () => { if (installEvt) { installEvt.prompt(); await installEvt.userChoice.catch(() => {}); installEvt = null; $('installBtn').hidden = true; } else { show('more'); const d = document.querySelectorAll('#scrOther details'); d[d.length - 1].open = true; d[d.length - 1].scrollIntoView({ behavior: 'smooth' }); } };
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent), standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (ios && !standalone) $('installBtn').hidden = false;
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  try { speechSynthesis.getVoices(); } catch {}

  renderHeader(); renderTalkStatic(); show('talk');
}
boot();
