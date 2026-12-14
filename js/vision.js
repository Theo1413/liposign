// LipoSign vision: camera, MediaPipe hand + face landmarks, static shapes, DTW matching, motion segmentation, recording.
import { app } from './core.js';

const $ = id => document.getElementById(id);
const V = '0.10.14', CDN = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${V}`;
const URLS = {
  hand: ['https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
         'https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full/resolve/main/hand_landmarker.task'],
  face: ['https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task',
         'https://huggingface.co/litert-community/MediaPipe-FaceLandmarker/resolve/main/face_landmarker.task']
};

/* ---------- features ---------- */
const d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (a.z - b.z) * .5);
function handFeat(lm, hand) {
  const w = lm[0], s = d3(w, lm[9]) || 1, mx = hand === 'Left' ? -1 : 1, f = [];
  for (const p of lm) f.push((p.x - w.x) / s * mx, (p.y - w.y) / s, (p.z - w.z) / s);
  f.push((w.x - .5) * 3 * mx, (w.y - .5) * 3);
  return f;
}
export const LO = [61,185,40,39,37,0,267,269,270,409,291,375,321,405,314,17,84,181,91,146];
export const LI = [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95];
function lipFeat(fl, ar) {
  const P = i => ({ x: fl[i].x * ar, y: fl[i].y }); const e1 = P(33), e2 = P(263);
  const ang = Math.atan2(e2.y - e1.y, e2.x - e1.x), sc = Math.hypot(e2.x - e1.x, e2.y - e1.y) || 1;
  const a = P(61), b = P(291), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2, co = Math.cos(-ang), si = Math.sin(-ang), f = [];
  for (const i of [...LO, ...LI]) { const p = P(i), x = (p.x - cx) / sc, y = (p.y - cy) / sc; f.push((x * co - y * si) * 4, (x * si + y * co) * 4); }
  return f;
}

/* ---------- built-in static shapes (basic pack) ---------- */
export function preset(lm) {
  const s = d3(lm[0], lm[9]); if (s < 1e-4) return null;
  const ext = (tip, pip) => d3(lm[0], lm[tip]) > d3(lm[0], lm[pip]) * 1.12;
  const I = ext(8, 6), M = ext(12, 10), R = ext(16, 14), Pk = ext(20, 18);
  const Th = d3(lm[4], lm[5]) / s > .62 && d3(lm[4], lm[9]) > d3(lm[3], lm[9]) * 1.05;
  if (d3(lm[4], lm[8]) / s < .32 && M && R && Pk) return 'ok';
  const n = I + M + R + Pk;
  if (n === 4) return Th ? 'stop' : null;
  if (n === 0) {
    if (Th) { const dy = (lm[4].y - lm[2].y) / s, dx = Math.abs(lm[4].x - lm[2].x) / s;
      if (dy < -.45 && -dy > dx) return 'yes'; if (dy > .45 && dy > dx) return 'no'; return null; }
    return 'help';
  }
  if (I && !M && !R && !Pk) return Th ? null : 'pain';
  if (I && M && !R && !Pk) return 'thanks';
  if (I && M && R && !Pk) return 'water';
  if (!I && !M && !R && Pk) return Th ? 'doctor' : 'bathroom';
  return null;
}

/* ---------- DTW sequence matching ---------- */
export const L = 20;
export function resample(seq) {
  const out = [];
  for (let i = 0; i < L; i++) {
    const p = i * (seq.length - 1) / (L - 1), a = Math.floor(p), b = Math.min(seq.length - 1, a + 1), f = p - a;
    out.push(seq[a].map((v, j) => Math.round((v * (1 - f) + seq[b][j] * f) * 1000) / 1000));
  }
  return out;
}
export function fd(a, b) { let s = 0; for (let i = 0; i < a.length; i++) { const e = a[i] - b[i]; s += e * e; } return Math.sqrt(s / a.length); }
export function dtw(A, B) {
  const n = A.length, m = B.length, w = 5, D = [];
  for (let i = 0; i <= n; i++) D.push(new Float64Array(m + 1).fill(Infinity));
  D[0][0] = 0;
  for (let i = 1; i <= n; i++) for (let j = Math.max(1, i - w); j <= Math.min(m, i + w); j++)
    D[i][j] = fd(A[i - 1], B[j - 1]) + Math.min(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1]);
  return D[n][m] / (n + m);
}
const intraCache = new Map();
app.on('tpl', () => intraCache.clear());
function intra(tpl, kind, id) {
  const k = kind + '|' + id; if (intraCache.has(k)) return intraCache.get(k);
  const s = tpl[id] || []; let v = null;
  if (s.length >= 2) { let sum = 0, n = 0; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) { sum += dtw(s[i], s[j]); n++; } v = sum / n; }
  intraCache.set(k, v); return v;
}
export function classify(tpl, kind, seq, strict = app.cfg.strict, active = id => !!app.vocab().find(w => w.id === id)) {
  const q = resample(seq), res = [];
  for (const id in tpl) { if (!active(id)) continue; for (const s of tpl[id]) res.push([dtw(q, s), id]); }
  if (!res.length) return null;
  res.sort((a, b) => a[0] - b[0]);
  const [d1, c1] = res[0], other = res.find(r => r[1] !== c1);
  const ins = Object.keys(tpl).filter(active).map(id => intra(tpl, kind, id)).filter(v => v != null);
  const glob = ins.length ? ins.reduce((a, b) => a + b, 0) / ins.length : null;
  const base = intra(tpl, kind, c1) ?? glob, fac = 2.6 - strict * .17;
  if (base != null && d1 > base * fac) return null;
  if (other && d1 > other[0] * (.95 - strict * .02)) return null;
  if (base == null && !other) return null;
  return c1;
}

/* ---------- motion segmenter ---------- */
export class Seg {
  constructor(on, minLen, maxLen, quiet, k = () => 1) { Object.assign(this, { on, minLen, maxLen, quiet, k, buf: [], pre: [], act: false, ema: 0, base: on / 3, prev: null, miss: 0, still: 0 }); }
  thr() { return Math.max(this.on * this.k(), this.base * 3); }
  level() { return this.ema / this.thr(); }
  push(f) {
    if (!f) { this.miss++; this.prev = null; this.ema *= .5; if (this.act && this.miss > 4) return this.end(); if (!this.act) this.pre = []; return null; }
    this.miss = 0; const e = this.prev ? fd(f, this.prev) : this.on * this.k() * 3; this.prev = f; this.ema = this.ema * .55 + e * .45;
    const on = this.thr();
    if (!this.act) {
      this.pre.push(f); if (this.pre.length > 3) this.pre.shift();
      if (this.ema < on) this.base = this.base * .96 + this.ema * .04;
      if (this.ema > on) { this.act = true; this.buf = [...this.pre]; this.still = 0; }
      return null;
    }
    this.buf.push(f); if (this.ema < on * .55) this.still++; else this.still = 0;
    if (this.still >= this.quiet || this.buf.length >= this.maxLen) return this.end();
    return null;
  }
  end() { const b = this.act ? this.buf.slice(0, this.buf.length - Math.max(0, this.still - 2)) : []; this.act = false; this.buf = []; this.pre = []; this.still = 0; return b.length >= this.minLen ? b : null; }
}

/* ---------- runtime ---------- */
const segH = new Seg(.03, 6, 45, 4), segL = new Seg(.05, 5, 40, 4, () => 1.9 - app.cfg.lipSens * .18);
let handM = null, faceM = null, stream = null, facing = 'user', lastT = -1, frame = 0, rec = null, handCool = 0;
let lastHand = null, lastFace = null, cand = null, candN = 0, locked = null, gone = 0, lipShow = 0;
export const vision = { started: false };
const HC = [[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]];
const T = {
  ar: { loading: 'جارٍ تحميل نماذج اليد والوجه… (أول مرة فقط)', noCam: 'تعذّر فتح الكاميرا. افتح التطبيق عبر رابط https واسمح بالوصول للكاميرا.', noModel: 'تعذّر تحميل النماذج. تحقق من الإنترنت ثم أعد المحاولة.', noHand: 'لا توجد يد', noFace: 'لا يوجد وجه', watching: 'يراقب', ready: 'استعد…', recHand: 'أدِّ الإشارة الآن', recLip: 'انطق الكلمة بشفتيك الآن', saved: 'تم الحفظ ✓', tooShort: 'لم تُلتقط حركة كافية، حاول مرة أخرى', flipB: 'الخلفية', flipF: 'الأمامية' },
  en: { loading: 'Loading hand & face models… (first time only)', noCam: 'Could not open the camera. Open the app over https and allow camera access.', noModel: 'Could not load the models. Check your connection and retry.', noHand: 'No hand', noFace: 'No face', watching: 'Watching', ready: 'Get ready…', recHand: 'Sign now', recLip: 'Mouth the word now', saved: 'Saved ✓', tooShort: 'Not enough movement, try again', flipB: 'Back', flipF: 'Front' }
};
const t = k => T[app.lang][k];

async function loadModels() {
  const { FilesetResolver, HandLandmarker, FaceLandmarker } = await import(`${CDN}/vision_bundle.mjs`);
  const fs = await FilesetResolver.forVisionTasks(`${CDN}/wasm`);
  async function make(Cls, urls, extra) {
    let err;
    for (const u of urls) for (const dl of ['GPU', 'CPU']) {
      try { return await Cls.createFromOptions(fs, { baseOptions: { modelAssetPath: u, delegate: dl }, runningMode: 'VIDEO', ...extra }); } catch (e) { err = e; }
    }
    throw err;
  }
  handM = await make(HandLandmarker, URLS.hand, { numHands: 1, minHandDetectionConfidence: .6, minTrackingConfidence: .5 });
  faceM = await make(FaceLandmarker, URLS.face, { numFaces: 1, minFaceDetectionConfidence: .5, minTrackingConfidence: .5 });
}
async function openCam() {
  if (stream) stream.getTracks().forEach(x => x.stop());
  const vid = $('vid');
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
  vid.srcObject = stream; await vid.play();
  $('camBox').classList.toggle('mirror', facing === 'user');
}
export function camLabels() { if ($('flipTxt')) $('flipTxt').textContent = facing === 'user' ? t('flipB') : t('flipF'); }
export async function flip() { facing = facing === 'user' ? 'environment' : 'user'; camLabels(); try { await openCam(); } catch {} }
export async function start() {
  $('camTxt').textContent = t('loading'); $('startBtn').disabled = true;
  try { await openCam(); } catch { $('camTxt').textContent = t('noCam'); $('startBtn').disabled = false; return; }
  try { if (!handM || !faceM) await loadModels(); } catch { $('camTxt').textContent = t('noModel'); $('startBtn').disabled = false; return; }
  vision.started = true; app.emit('camera', true);
  requestAnimationFrame(loop);
}
// Re-attach after the talk screen is re-rendered.
export function reattach() {
  if (!vision.started || !stream) return;
  const vid = $('vid'); if (!vid) return;
  vid.srcObject = stream; vid.play().catch(() => {});
  $('camBox').classList.toggle('mirror', facing === 'user');
}

function draw() {
  const vid = $('vid'), cv = $('cv'); if (!vid || !cv) return;
  cv.width = vid.videoWidth; cv.height = vid.videoHeight; const cx = cv.getContext('2d'); cx.clearRect(0, 0, cv.width, cv.height);
  const X = p => p.x * cv.width, Y = p => p.y * cv.height;
  if (lastHand && app.cfg.hand) {
    cx.lineWidth = 4; cx.strokeStyle = 'rgba(200,184,255,.95)'; cx.beginPath();
    for (const [a, b] of HC) { cx.moveTo(X(lastHand[a]), Y(lastHand[a])); cx.lineTo(X(lastHand[b]), Y(lastHand[b])); }
    cx.stroke(); cx.fillStyle = '#fff'; for (const p of lastHand) { cx.beginPath(); cx.arc(X(p), Y(p), 4, 0, 7); cx.fill(); }
  }
  if (lastFace && app.cfg.lip) {
    cx.lineWidth = 3; cx.strokeStyle = 'rgba(242,167,203,.95)';
    for (const lp of [LO, LI]) { cx.beginPath(); lp.forEach((i, k) => { const p = lastFace[i]; k ? cx.lineTo(X(p), Y(p)) : cx.moveTo(X(p), Y(p)); }); cx.closePath(); cx.stroke(); }
  }
}
function setTxt(id, v) { const e = $(id); if (e) e.textContent = v; }
function setHand(txt, frac) { setTxt('handTxt', txt); const r = $('ring'); if (r) r.setAttribute('stroke-dashoffset', (94.2 * (1 - frac)).toFixed(1)); }

function loop() {
  requestAnimationFrame(loop);
  const vid = $('vid'); if (!vid || vid.readyState < 2 || vid.currentTime === lastT) return;
  lastT = vid.currentTime; frame++;
  const now = performance.now(), both = app.cfg.hand && app.cfg.lip;
  const doHand = app.cfg.hand && (!both || frame % 2 === 0), doFace = app.cfg.lip && (!both || frame % 2 === 1);
  try {
    if (doHand) {
      const r = handM.detectForVideo(vid, now), lm = r.landmarks && r.landmarks[0]; lastHand = lm || null;
      const hand = r.handedness && r.handedness[0] && r.handedness[0][0] ? r.handedness[0][0].categoryName : 'Right';
      onHand(lm ? handFeat(lm, hand) : null, lm, now);
    }
    if (doFace) {
      const r = faceM.detectForVideo(vid, now), fl = r.faceLandmarks && r.faceLandmarks[0]; lastFace = fl || null;
      onLip(fl ? lipFeat(fl, vid.videoWidth / vid.videoHeight) : null);
    }
  } catch (e) { console.error(e); }
  draw();
}
function onHand(f, lm, now) {
  if (rec) { if (rec.kind === 'hand') recFrame(f); return; }
  const seq = segH.push(f);
  if (seq && Object.keys(app.tplH).length) {
    const id = classify(app.tplH, 'h', seq);
    if (id) { app.commit(id, 'hand'); handCool = now + 1500; locked = cand; setHand(app.label(app.wd(id)), 1); return; }
  }
  if (!lm) { gone++; if (gone > 6) { locked = null; cand = null; candN = 0; } setHand(t('noHand'), 0); return; }
  gone = 0;
  const basicOn = app.cfg.packs.includes('basic');
  let id = app.cfg.preset && basicOn ? preset(lm) : null;
  if (id && (app.tplH[id] || []).length) id = null;
  if (id !== cand) { cand = id; candN = 0; } else candN++;
  if (id && id === locked) { setHand(app.label(app.wd(id)), 1); return; }
  if (locked && id !== locked && candN > 3) locked = null;
  if (segH.act) setHand('…', 0);
  else setHand(id ? app.label(app.wd(id)) : t('watching'), id ? Math.min(1, candN / app.cfg.hold) : 0);
  if (id && candN >= app.cfg.hold && now > handCool) { locked = id; app.commit(id, 'hand'); }
}
function onLip(f) {
  if (rec) { if (rec.kind === 'lip') recFrame(f); return; }
  const seq = segL.push(f); const bar = $('lipBar'); if (bar) bar.style.width = Math.min(100, segL.level() * 70) + '%';
  if (!f) { setTxt('lipTxt', t('noFace')); return; }
  if (seq && Object.keys(app.tplL).length) {
    const id = classify(app.tplL, 'l', seq);
    if (id) { app.commit(id, 'lip'); setTxt('lipTxt', app.label(app.wd(id))); lipShow = performance.now() + 1500; return; }
  }
  if (performance.now() > lipShow) setTxt('lipTxt', segL.act ? '…' : t('watching'));
}

/* ---------- recording ---------- */
export function record(id, kind) {
  if (!vision.started || rec) return;
  if (kind === 'hand' && !app.cfg.hand) { app.cfg.hand = true; app.saveCfg(); }
  if (kind === 'lip' && !app.cfg.lip) { app.cfg.lip = true; app.saveCfg(); }
  app.emit('recording', { id, kind });
  rec = { id, kind, buf: [], go: false, end: 0 };
  $('count').hidden = false; setTxt('countTxt', t('ready') + ' ' + app.label(app.wd(id))); let n = 3; setTxt('countN', n);
  const iv = setInterval(() => {
    n--; if (n > 0) { setTxt('countN', n); return; }
    clearInterval(iv); if (!rec) return;
    rec.go = true; rec.end = performance.now() + 2000;
    setTxt('countTxt', kind === 'hand' ? t('recHand') : t('recLip')); setTxt('countN', '●');
  }, 800);
}
function recFrame(f) {
  if (!rec.go) return;
  rec.buf.push(f);
  setTxt('countN', Math.max(0, Math.ceil((rec.end - performance.now()) / 1000)) || '●');
  if (performance.now() >= rec.end) finishRec();
}
function finishRec() {
  const { id, kind } = rec; let b = rec.buf; rec = null;
  let a = 0, z = b.length - 1; while (a <= z && !b[a]) a++; while (z >= a && !b[z]) z--; b = b.slice(a, z + 1);
  for (let i = 1; i < b.length; i++) if (!b[i]) b[i] = b[i - 1];
  if (kind === 'lip' && b.length > 6) {
    const e = [0]; let m = 0; for (let i = 1; i < b.length; i++) { m = m * .55 + fd(b[i], b[i - 1]) * .45; e.push(m); }
    const thr = Math.max(...e) * .3, s = e.findIndex(v => v > thr), en = e.length - 1 - [...e].reverse().findIndex(v => v > thr);
    if (s >= 0) b = b.slice(Math.max(0, s - 3), Math.min(b.length, en + 3));
  }
  const ok = b.length >= 6;
  if (ok) {
    const tpl = kind === 'hand' ? app.tplH : app.tplL;
    (tpl[id] = tpl[id] || []).push(resample(b)); if (tpl[id].length > 8) tpl[id].shift();
    app.saveTpl();
  }
  setTxt('countTxt', ok ? t('saved') : t('tooShort')); setTxt('countN', ok ? '✓' : '✕');
  if (ok && app.forceSpeak) app.speak(t('saved'));
  setTimeout(() => { if (!rec && $('count')) $('count').hidden = true; }, 1100);
  segH.end(); segL.end(); app._last = { id: null, t: 0 };
}
