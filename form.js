'use strict';
// Questionnaire. Answers stay in this browser; nothing is sent unless the person sends it.
// Submissions go to this address (Jason's, until ARK names its own). Links cannot set or change it.
const ARK_TO = 'jnpechardo@gmail.com';
const E = window.Engine, $ = (s) => document.querySelector(s), L = window.I18N, t = L.t, th = L.th;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Option values stay the English words (what gets stored and sent); the text shown is in the chosen language.
const LISTS = { type: CARD.lists.types, stage: CARD.lists.stages };
const HELP_FIELDS = [['#f-type', '#h-type', '#d-type', 'type'], ['#f-stage', '#h-stage', '#d-stage', 'stage']];
function buildOptions() {
  for (const [selId, , detId, key] of HELP_FIELDS) {
    const sel = $(selId), keep = sel.value;
    sel.innerHTML = '<option value="">–</option>' + LISTS[key].map((v, i) => `<option value="${esc(v)}">${esc(t(key + '.' + i))}</option>`).join('');
    sel.value = keep;
    const det = $(detId); det.querySelectorAll('dl').forEach((d) => d.remove());
    const dl = document.createElement('dl');
    LISTS[key].forEach((v, i) => {
      const dt = document.createElement('dt'); dt.textContent = t(key + '.' + i);
      const dd = document.createElement('dd'); dd.textContent = t(key + 'help.' + i);
      dl.append(dt, dd);
    });
    det.append(dl);
  }
}
function updateOptionHints() {
  for (const [selId, hintId, , key] of HELP_FIELDS) {
    const i = LISTS[key].indexOf($(selId).value);
    $(hintId).textContent = i >= 0 ? t(key + 'help.' + i) : '';
  }
}

const ITEMS = E.READINESS_ITEMS, LEVELS = [0, 2, 4, 6, 8, 10];
const ans = {};  // code -> number
// ---- question screens (rebuilt when the language changes; answers are kept) ----
function buildQuestions() {
  let prevLens = '';
  $('#qs').innerHTML = ITEMS.map((it, i) => {
    const c = it.code, ln = t('lensname.' + it.lens);
    const intro = it.lens !== prevLens ? `<div class="lensintro"><b>${esc(ln)}.</b> ${esc(t('lens.' + it.lens))}</div>` : ''; prevLens = it.lens;
    const rr = !['SF', 'OV'].includes(it.lens);
    return `<section class="step q" data-step="q${i}" data-code="${c}" hidden>${intro}<span class="chip">${esc(ln)} · ${c}</span><h2>${esc(t(c + '.title'))}</h2><p class="stmt">${esc(t(c + '.text'))}</p><p class="plain">${esc(t('q.plain'))} ${esc(t(c + '.plain'))}</p>
  <p class="hint">${esc(t('q.pick'))}</p><div class="ladder" role="radiogroup" aria-label="${esc(t(c + '.title'))}">${LEVELS.map((n) => `<label class="opt${ans[c] === n ? ' sel' : ''}"><input type="radio" name="${c}" value="${n}"${ans[c] === n ? ' checked' : ''}><b>${n}</b><span><span class="nm">${esc(t('scale.' + n))}</span>${rr ? ` <span class="ds">· ${esc(t('scale.' + n + '.d'))}</span>` : ''}<br>${esc(t(c + '.' + n))}</span></label>`).join('')}</div></section>`;
  }).join('');
}
// ---- language: picker on the first screen and in the top bar, remembered on this device ----
function buildLangPickers() {
  const cur = L.get();
  $('#langbtns').innerHTML = L.LANGS.map((c) => `<button type="button" data-lang="${c}" lang="${c}" aria-pressed="${c === cur}"${c === cur ? ' class="on"' : ''}>${esc(L.name(c))}</button>`).join('');
  $('#langsel').innerHTML = L.LANGS.map((c) => `<option value="${c}" lang="${c}"${c === cur ? ' selected' : ''}>${esc(L.name(c))}</option>`).join('');
  const note = t('lang.draft'), ln = $('#langnote');
  ln.hidden = !note; ln.textContent = note;
}
let draftKey = '';
function setLanguage(code) {
  if (!L.set(code)) return;
  applyLanguage();
  show(cur, { keepFocus: true });
  update();
}
function applyLanguage() {
  L.apply();
  buildLangPickers(); buildOptions(); buildQuestions(); updateOptionHints();
  $('#how').innerHTML = th('send.how', { to: ARK_TO });
  $('#paperlink').href = 'paper.html#lang=' + L.get();
  if (noStorage) $('#privacy').innerHTML = th('nostorage');
  setDraftStatus(draftKey);
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b) setLanguage(b.dataset.lang); });
$('#langsel').addEventListener('change', (e) => setLanguage(e.target.value));

const steps = ['intro', 'venture', 'you', ...ITEMS.map((_, i) => 'q' + i), 'result', 'send'];
let cur = 0;
const el = (n) => document.querySelector(`[data-step="${n}"]`);
const val = (id) => $(id).value.trim();
const contactOk = () => /^\S+@\S+\.\S+$/.test(val('#f-email')) || /^\+?[\d\s-]{7,20}$/.test(val('#f-email'));
const ID_RE = /^[A-Za-z0-9_-]{1,20}$/;
const cleanId = (s) => (typeof s === 'string' && ID_RE.test(s.trim()) ? s.trim() : '');
const capPrefillId = (s) => { if (typeof s !== 'string') return ''; const t = s.trim(); return /^[A-Za-z0-9_-]+$/.test(t) ? t.slice(0, 20) : ''; };
const stepOk = (n) => n === 'venture' ? val('#f-name') && val('#f-place') && (!val('#f-id') || ID_RE.test(val('#f-id'))) : n === 'you' ? val('#f-by') && contactOk() : true;
const stepMsg = (n) => n === 'venture' ? (val('#f-id') && !ID_RE.test(val('#f-id')) ? t('msg.id') : t('msg.venture')) : n === 'you' ? t('msg.you') : '';
const nextLabel = () => {
  const n = steps[cur], isQ = /^q\d+$/.test(n);
  return cur === 0 ? t('btn.start') : isQ && ans[ITEMS[Number(n.slice(1))].code] === undefined ? t('btn.skip') : n === 'result' ? t('btn.toSend') : t('btn.next');
};

function show(i, { keepFocus = false } = {}) {
  cur = Math.max(0, Math.min(steps.length - 1, i));
  steps.forEach((n, k) => (el(n).hidden = k !== cur));
  const n = steps[cur], isQ = /^q\d+$/.test(n), qn = isQ ? Number(n.slice(1)) + 1 : 0;
  $('#prog').hidden = cur === 0;
  $('#progtext').textContent = isQ ? t('prog.q', { n: qn }) : n === 'result' ? t('prog.result') : n === 'send' ? t('prog.send') : t('prog.about');
  $('#progbar').style.width = Math.round((cur / (steps.length - 1)) * 100) + '%';
  $('#back').style.visibility = cur === 0 ? 'hidden' : 'visible';
  $('#next').style.display = n === 'send' ? 'none' : '';
  $('#next').textContent = nextLabel();
  $('#navmsg').textContent = '';
  if (n === 'result' || n === 'send') update();
  if (keepFocus) return;
  window.scrollTo(0, 0); const h = el(n).querySelector('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
$('#next').onclick = () => { const n = steps[cur]; if (!stepOk(n)) { $('#navmsg').textContent = stepMsg(n); return; } show(cur + 1); };
$('#back').onclick = () => show(cur - 1);
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox]):not([type=radio])')) { e.preventDefault(); $('#next').click(); } });

document.addEventListener('change', (e) => {
  if (e.target.id === 'langsel') return;
  if (e.target.matches('.ladder input')) {
    ans[e.target.name] = Number(e.target.value);
    e.target.closest('.ladder').querySelectorAll('.opt').forEach((o) => o.classList.toggle('sel', o.querySelector('input').checked));
    $('#next').textContent = nextLabel();
  }
  if (e.target.id !== 'f-consent') saveDraft();
  updateOptionHints();
  update();
});
document.addEventListener('input', (e) => {
  if (e.target.id === 'langsel') return;
  if (e.target.id !== 'f-consent') saveDraft();
  update();
});

const COL = { rising_star: '#44702F', promising_concept: '#C08A2E', safe_play: '#33607F', niche: '#8F4423' };
const narrow = () => window.innerWidth < 600;
function draw(r) {
  const small = narrow();
  const W = small ? 360 : 520, H = small ? 360 : 400, m = { l: 36, r: 10, t: 10, b: 36 };
  const x = (v) => m.l + (v / 130) * (W - m.l - m.r), y = (v) => H - m.b - (v / 10) * (H - m.t - m.b);
  const q = (k) => esc(t('quad.' + k));
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(t('map.aria'))}"><line x1="${x(85)}" x2="${x(85)}" y1="${y(0)}" y2="${y(10)}" stroke="currentColor" stroke-dasharray="4" opacity=".4"/><line x1="${x(0)}" x2="${x(130)}" y1="${y(7)}" y2="${y(7)}" stroke="currentColor" stroke-dasharray="4" opacity=".4"/>`;
  s += `<text class="q" x="${x(2)}" y="${y(9.5)}">${q('promising_concept')}</text><text class="q" x="${x(128)}" y="${y(9.5)}" text-anchor="end">${q('rising_star')}</text><text class="q" x="${x(2)}" y="${y(.4)}">${q('niche')}</text><text class="q" x="${x(128)}" y="${y(.4)}" text-anchor="end">${q('safe_play')}</text>`;
  for (let i = 0; i <= 130; i += small ? 20 : 10) s += `<text x="${x(i)}" y="${H - m.b + 14}" text-anchor="middle">${i}</text>`;
  for (let i = 0; i <= 10; i += 2) s += `<text x="${m.l - 6}" y="${y(i) + 4}" text-anchor="end">${i}</text>`;
  s += `<text x="${(m.l + W - m.r) / 2}" y="${H - 4}" text-anchor="middle">${esc(t('map.x'))}</text><text transform="rotate(-90)" x="${-(H - m.b) / 2}" y="11" text-anchor="middle">${esc(t('map.y'))}</text>`;
  if (r.quadrant) s += `<circle class="dot" cx="${x(r.rr)}" cy="${y(r.ov)}" r="9" fill="${COL[r.quadrant]}"/><text x="${x(r.rr) + (r.rr > 90 ? -13 : 13)}" y="${y(r.ov) + (r.ov >= 8.5 ? 36 : -12)}" text-anchor="${r.rr > 90 ? 'end' : 'start'}"><tspan font-weight="700">${esc(t('map.here'))}</tspan></text>`;
  $('#map').innerHTML = s + '</svg>';
}
const ready = () => val('#f-name') && val('#f-place') && (!val('#f-id') || ID_RE.test(val('#f-id'))) && val('#f-by') && contactOk() && $('#f-consent').checked;
function submission() {
  const nowIso = new Date().toISOString();
  const co = val('#f-co').split(',').map((s) => s.trim()).filter(Boolean);
  const hh = /^\d{1,6}$/.test(val('#f-hh')) ? val('#f-hh') : '';
  return { kind: 'ark-venture-submission', v: 1, created: nowIso.slice(0, 10), submittedAt: nowIso, lang: L.get(),
    venture: { id: cleanId(val('#f-id')), name: val('#f-name'), place: val('#f-place'), type: val('#f-type'), stage: val('#f-stage'), households: hh },
    member: { name: val('#f-by'), contact: val('#f-email'), others: co, coach: val('#f-coach') }, scores: { ...ans }, note: val('#f-note'), consent: true };
}
// The email is read by ARK staff, so its summary stays in English whatever language the group used.
const cleanSummary = (t) => String(t ?? '').replace(/[{}]/g, '').replace(/[\r\n]+/g, ' ');
function mailBody(sub) {
  const res = E.readiness(sub.scores);
  const resultLine = res.quadrant
    ? `Result: ${res.quadrantName}. Evidence ${res.rr}/130, size of the prize ${res.ov}/10`
    : 'Result: not enough answers to place it on the map yet';
  const summary = [
    `Venture: ${cleanSummary(sub.venture.name)} (${cleanSummary(sub.venture.place)})`,
    `Answered by: ${cleanSummary(sub.member.name)}, ${cleanSummary(sub.member.contact)}`,
    resultLine,
    `Language: ${L.name(sub.lang)}`
  ].join('\n');
  return 'Hello ARK,\n\n' + summary + '\n\nPlease do not edit the text between the lines.\n\n-----\n' + JSON.stringify(sub) + '\n-----\n';
}
function update() {
  const r = E.readiness(ans), q = r.quadrant;
  const miss = r.unanswered.length + (r.ov === null ? 1 : 0);
  $('#result').innerHTML = q ? `<b class="q-${q}">${esc(t('quad.' + q))}</b> · ${esc(t('result.line', { rr: r.rr, ov: r.ov }))}<br>${esc(t('advice.' + q))}` : esc(t('result.need', { a: r.answered, m: miss }));
  draw(r);
  $('#gaps').innerHTML = r.gaps.length ? `<h3>${esc(t('gaps.h3'))}</h3><ul>${r.gaps.map((g) => `<li><b>${g.code} ${esc(t(g.code + '.title'))}</b> (${g.score}): ${esc(t(g.code + '.action'))}</li>`).join('')}</ul>` : '';
  const todo = ITEMS.map((it, i) => [it, i]).filter(([it]) => ans[it.code] === undefined);
  $('#missing').innerHTML = todo.length ? `<h3>${esc(t('missing.h3'))}</h3>${todo.map(([it, i]) => `<div class="rv"><span>${it.code} ${esc(t(it.code + '.title'))}</span><button data-go="q${i}">${esc(t('btn.answer'))}</button></div>`).join('')}` : '';
  $('#review').innerHTML = ITEMS.map((it, i) => ans[it.code] === undefined ? '' : `<div class="rv"><span>${it.code} ${esc(t(it.code + '.title'))}</span><b>${ans[it.code]}</b><button data-go="q${i}">${esc(t('btn.change'))}</button></div>`).join('');
  const ok = ready(), m = $('#mail'); m.classList.toggle('off', !ok); $('#copy').disabled = !ok;
  if (ok) {
    const s = submission(); let note = '';
    const mk = (sub) => 'mailto:' + encodeURIComponent(ARK_TO).replace('%40', '@') + '?subject=' + encodeURIComponent('Venture self-assessment: ' + s.venture.name) + '&body=' + encodeURIComponent(mailBody(sub));
    let href = mk(s);
    if (href.length > 6000) { href = mk({ ...s, note: '' }); note = ' ' + t('send.longnote'); }
    m.href = href; m.dataset.note = note;
  } else m.removeAttribute('href');
  if (steps[cur] === 'send') $('#msg').textContent = ok ? '' : t('send.tick') + (todo.length ? ' ' + (todo.length === 1 ? t('send.left1') : t('send.leftN', { n: todo.length })) : '');
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) show(steps.indexOf(b.dataset.go)); });
$('#mail').onclick = () => { $('#msg').textContent = t('send.opened') + ($('#mail').dataset.note || ''); };
$('#copy').onclick = async () => {
  if (!ready()) return;
  const text = mailBody(submission());
  try { await navigator.clipboard.writeText(text); $('#msg').textContent = t('send.copied'); }
  catch (e) { window.prompt(t('send.prompt'), text); }
};
// ---- Prefill & local browser autosave (never saves consent) ----
const FIELD_MAP = [
  ['id', '#f-id', 20], ['name', '#f-name', 120], ['place', '#f-place', 120], ['type', '#f-type', 80],
  ['stage', '#f-stage', 80], ['hh', '#f-hh', 6], ['by', '#f-by', 120], ['email', '#f-email', 120],
  ['co', '#f-co', 300], ['coach', '#f-coach', 120], ['note', '#f-note', 1500]
];
const VALID_SCORES = new Set([0, 2, 4, 6, 8, 10]);
const isObj = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
function parseQuery(search) {
  const out = {};
  if (typeof search !== 'string' || !search) return out;
  for (const part of search.replace(/^\?/, '').split('&')) {
    if (!part) continue;
    const eq = part.indexOf('=');
    const k = eq < 0 ? part : part.slice(0, eq), v = eq < 0 ? '' : part.slice(eq + 1);
    try { out[decodeURIComponent(k.replace(/\+/g, ' '))] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) {}
  }
  return out;
}
const LINK_KEY = 'ark-venture-form-link';
// A link can fill in the venture ID, name and place, nothing else.
function cleanLink(raw) {
  const r = isObj(raw) ? raw : {};
  const id = capPrefillId(r.id);
  const name = typeof r.name === 'string' ? r.name.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120) : '';
  const place = typeof r.place === 'string' ? r.place.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 120) : '';
  return { id, name, place };
}
// The invite link wins; without one (for example the installed app) the last link used on this device applies.
function readPrefill() {
  const fromLink = cleanLink(parseQuery(String(window.location.hash || '').replace(/^#/, '')));
  if (fromLink.id || fromLink.name || fromLink.place) {
    try { window.localStorage.setItem(LINK_KEY, JSON.stringify(fromLink)); } catch (e) {}
    return fromLink;
  }
  try { return cleanLink(JSON.parse(window.localStorage.getItem(LINK_KEY))); } catch (e) { return cleanLink({}); }
}
const PREFILL_DATA = readPrefill();
const STORE_KEY = PREFILL_DATA.id ? 'ark-venture-form-v1:' + PREFILL_DATA.id.toLowerCase() : 'ark-venture-form-v1';
window.addEventListener('hashchange', () => window.location.reload());
function applyPrefill() {
  if (PREFILL_DATA.id) $('#f-id').value = PREFILL_DATA.id;
  if (PREFILL_DATA.name) $('#f-name').value = PREFILL_DATA.name;
  if (PREFILL_DATA.place) $('#f-place').value = PREFILL_DATA.place;
  updateOptionHints();
}
// The status line keeps its key, so it can be shown again in another language.
function setDraftStatus(key) { draftKey = key; const s = $('#draftstatus'); if (s) s.textContent = key ? t(key) : ''; }
let canStore = false, noStorage = false;
function markNoStorage() {
  canStore = false; noStorage = true;
  setDraftStatus('');
  const p = $('#privacy');
  if (p) p.innerHTML = th('nostorage');
}
function probeStorage() {
  try {
    const k = STORE_KEY + ':test';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch (e) { return false; }
}
function saveDraft() {
  if (!canStore) return;
  try {
    const fields = {};
    for (const [k, id] of FIELD_MAP) fields[k] = $(id).value;
    window.localStorage.setItem(STORE_KEY, JSON.stringify({ v: 1, fields, scores: { ...ans } }));
    setDraftStatus('draft.saved');
  } catch (e) { markNoStorage(); }
}
function restoreDraft() {
  let raw;
  try { raw = window.localStorage.getItem(STORE_KEY); } catch (e) { markNoStorage(); return; }
  if (!raw || typeof raw !== 'string') return;
  let d;
  try { d = JSON.parse(raw); } catch (e) { return; }
  if (!isObj(d) || d.v !== 1) return;
  if (d.fields !== undefined && !isObj(d.fields)) return;
  if (d.scores !== undefined && !isObj(d.scores)) return;
  if (PREFILL_DATA.id && d.fields && typeof d.fields.id === 'string' && d.fields.id.trim() && d.fields.id.trim().toLowerCase() !== PREFILL_DATA.id.toLowerCase()) return;
  let restored = false;
  if (d.fields) {
    for (const [k, id, max] of FIELD_MAP) {
      if (!Object.prototype.hasOwnProperty.call(d.fields, k)) continue;
      const v = d.fields[k];
      if (typeof v !== 'string') continue;
      const clean = v.slice(0, max), node = $(id);
      if (!node) continue;
      if (k === 'id' && clean !== '' && !ID_RE.test(clean.trim())) continue;
      if (String(node.tagName || '').toUpperCase() === 'SELECT') {
        const opts = [...node.querySelectorAll('option')].map((o) => o.value);
        if (!opts.includes(clean)) continue;
      }
      node.value = k === 'id' ? clean.trim() : clean;
      if (clean) restored = true;
    }
  }
  if (d.scores) {
    for (const it of ITEMS) {
      if (!Object.prototype.hasOwnProperty.call(d.scores, it.code)) continue;
      const n = d.scores[it.code];
      if (typeof n !== 'number' || !VALID_SCORES.has(n)) continue;
      ans[it.code] = n;
      const inp = document.querySelector(`.ladder input[name="${it.code}"][value="${n}"]`);
      if (inp) {
        inp.checked = true;
        inp.closest('.ladder').querySelectorAll('.opt').forEach((o) => o.classList.toggle('sel', o.querySelector('input').checked));
      }
      restored = true;
    }
  }
  $('#f-consent').checked = false;
  updateOptionHints();
  if (restored && canStore) setDraftStatus('draft.restored');
}
$('#clear').onclick = () => {
  if (!confirm(t('clear.confirm'))) return;
  for (const [, id] of FIELD_MAP) $(id).value = '';
  for (const k of Object.keys(ans)) delete ans[k];
  $('#f-consent').checked = false;
  document.querySelectorAll('.ladder input').forEach((r) => { r.checked = false; });
  document.querySelectorAll('.ladder .opt').forEach((o) => o.classList.remove('sel'));
  try { window.localStorage.removeItem(STORE_KEY); } catch (e) {}
  setDraftStatus('');
  $('#msg').textContent = '';
  // Opened without a link (the installed app): forget the earlier venture, so the next one does not carry its ID.
  if (!window.location.hash && (PREFILL_DATA.id || PREFILL_DATA.name || PREFILL_DATA.place)) {
    try { window.localStorage.removeItem(LINK_KEY); } catch (e) {}
    window.location.reload();
    return;
  }
  applyPrefill();
  show(0);
  update();
};

applyLanguage();
applyPrefill();
canStore = probeStorage();
if (!canStore) markNoStorage();
else restoreDraft();
updateOptionHints();
show(0); update();
