'use strict';
// Questionnaire. Answers stay in this browser; nothing is sent unless the person sends it.
// No fixed recipient yet: the email opens with the "To" line empty, and the person adds the ARK address
// they were given. Set ARK_TO when ARK names one. Links cannot set or change the recipient.
const ARK_TO = '';
const E = window.Engine, $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const opt = (arr, blank) => (blank ? '<option value="">–</option>' : '') + arr.map((x) => `<option>${esc(x)}</option>`).join('');
$('#f-type').innerHTML = opt(CARD.lists.types, true); $('#f-stage').innerHTML = opt(CARD.lists.stages, true);

const HELP_FIELDS = [
  ['#f-type', '#h-type', '#d-type', 'type', ''],
  ['#f-stage', '#h-stage', '#d-stage', 'stage', '']
];
function buildOptionHelp() {
  for (const [, , detId, key, prefix] of HELP_FIELDS) {
    const det = $(detId), map = OPTION_HELP[key];
    if (!det || !map) continue;
    const dl = document.createElement('dl');
    for (const [k, desc] of Object.entries(map)) {
      const dt = document.createElement('dt');
      dt.textContent = prefix + k;
      const dd = document.createElement('dd');
      dd.textContent = desc;
      dl.append(dt, dd);
    }
    det.append(dl);
  }
}
function updateOptionHints() {
  for (const [selId, hintId, , key] of HELP_FIELDS) {
    const sel = $(selId), hint = $(hintId), map = OPTION_HELP[key];
    if (!sel || !hint || !map) continue;
    const v = sel.value;
    hint.textContent = v && Object.prototype.hasOwnProperty.call(map, v) ? map[v] : '';
  }
}
buildOptionHelp();

const ITEMS = E.READINESS_ITEMS, SCALE = Object.fromEntries(CARD.scale.map((s) => [s.n, s]));
const ans = {};  // code -> number
// ---- question screens ----
let prevLens = '';
$('#qs').innerHTML = ITEMS.map((it, i) => {
  const c = CARD.items[it.code] || { title: it.label, text: it.label }, g = GUIDE.items[it.code];
  const intro = it.lens !== prevLens ? `<div class="lensintro"><b>${esc(E.READINESS_LENSES[it.lens].name)}.</b> ${esc(GUIDE.lens[it.lens])}</div>` : ''; prevLens = it.lens;
  const rr = !['SF', 'OV'].includes(it.lens);
  return `<section class="step q" data-step="q${i}" data-code="${it.code}" hidden>${intro}<span class="chip">${esc(E.READINESS_LENSES[it.lens].name)} · ${it.code}</span><h2>${esc(c.title)}</h2><p class="stmt">${esc(c.text)}</p><p class="plain">In plain words: ${esc(g.plain)}</p>
  <p class="hint">Pick the line that is true for you today. These are illustrations, not targets.</p><div class="ladder" role="radiogroup" aria-label="${esc(c.title)}">${[0, 2, 4, 6, 8, 10].map((n) => `<label class="opt"><input type="radio" name="${it.code}" value="${n}"><b>${n}</b><span><span class="nm">${esc(SCALE[n].name)}</span>${rr ? ` <span class="ds">· ${esc(SCALE[n].desc)}</span>` : ''}<br>${esc(g.ex[n])}</span></label>`).join('')}</div></section>`;
}).join('');
const steps = ['intro', 'venture', 'you', ...ITEMS.map((_, i) => 'q' + i), 'result', 'send'];
let cur = 0;
const el = (n) => document.querySelector(`[data-step="${n}"]`);
const val = (id) => $(id).value.trim();
const contactOk = () => /^\S+@\S+\.\S+$/.test(val('#f-email')) || /^\+?[\d\s-]{7,20}$/.test(val('#f-email'));
const ID_RE = /^[A-Za-z0-9_-]{1,20}$/;
const cleanId = (s) => (typeof s === 'string' && ID_RE.test(s.trim()) ? s.trim() : '');
const capPrefillId = (s) => { if (typeof s !== 'string') return ''; const t = s.trim(); return /^[A-Za-z0-9_-]+$/.test(t) ? t.slice(0, 20) : ''; };
const stepOk = (n) => n === 'venture' ? val('#f-name') && val('#f-place') && (!val('#f-id') || ID_RE.test(val('#f-id'))) : n === 'you' ? val('#f-by') && contactOk() : true;
const stepMsg = (n) => n === 'venture' ? (val('#f-id') && !ID_RE.test(val('#f-id')) ? 'Venture ID can only use letters, numbers, - and _ (max 20 characters).' : 'Add the venture name and place to continue.') : n === 'you' ? 'Add your name and an email address or mobile number to continue.' : '';

function show(i) {
  cur = Math.max(0, Math.min(steps.length - 1, i));
  steps.forEach((n, k) => (el(n).hidden = k !== cur));
  const n = steps[cur], isQ = /^q\d+$/.test(n), qn = isQ ? Number(n.slice(1)) + 1 : 0;
  $('#prog').hidden = cur === 0;
  $('#progtext').textContent = isQ ? `Question ${qn} of 17` : n === 'result' ? 'Your result' : n === 'send' ? 'Send' : 'About you and your venture';
  $('#progbar').style.width = Math.round((cur / (steps.length - 1)) * 100) + '%';
  $('#back').style.visibility = cur === 0 ? 'hidden' : 'visible';
  $('#next').style.display = n === 'send' ? 'none' : '';
  $('#next').textContent = cur === 0 ? 'Start →' : isQ && ans[ITEMS[qn - 1].code] === undefined ? 'Skip for now →' : n === 'result' ? 'Continue to send →' : 'Next →';
  $('#navmsg').textContent = '';
  if (n === 'result') update();
  window.scrollTo(0, 0); const h = el(n).querySelector('h1,h2'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
}
$('#next').onclick = () => { const n = steps[cur]; if (!stepOk(n)) { $('#navmsg').textContent = stepMsg(n); return; } show(cur + 1); };
$('#back').onclick = () => show(cur - 1);
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('input:not([type=checkbox]):not([type=radio])')) { e.preventDefault(); $('#next').click(); } });

document.addEventListener('change', (e) => {
  if (e.target.matches('.ladder input')) {
    ans[e.target.name] = Number(e.target.value);
    e.target.closest('.ladder').querySelectorAll('.opt').forEach((o) => o.classList.toggle('sel', o.querySelector('input').checked));
    $('#next').textContent = 'Next →';
  }
  if (e.target.id !== 'f-consent') saveDraft();
  updateOptionHints();
  update();
});
document.addEventListener('input', (e) => {
  if (e.target.id !== 'f-consent') saveDraft();
  update();
});

const COL = { rising_star: '#44702F', promising_concept: '#C08A2E', safe_play: '#33607F', niche: '#8F4423' };
const narrow = () => window.innerWidth < 600;
function draw(r) {
  const small = narrow();
  const W = small ? 360 : 520, H = small ? 360 : 400, m = { l: 36, r: 10, t: 10, b: 36 };
  const x = (v) => m.l + (v / 130) * (W - m.l - m.r), y = (v) => H - m.b - (v / 10) * (H - m.t - m.b);
  let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Your position on the portfolio map"><line x1="${x(85)}" x2="${x(85)}" y1="${y(0)}" y2="${y(10)}" stroke="currentColor" stroke-dasharray="4" opacity=".4"/><line x1="${x(0)}" x2="${x(130)}" y1="${y(7)}" y2="${y(7)}" stroke="currentColor" stroke-dasharray="4" opacity=".4"/>`;
  s += `<text class="q" x="${x(2)}" y="${y(9.5)}">Promising Concept</text><text class="q" x="${x(128)}" y="${y(9.5)}" text-anchor="end">Rising Star</text><text class="q" x="${x(2)}" y="${y(.4)}">Niche Opportunity</text><text class="q" x="${x(128)}" y="${y(.4)}" text-anchor="end">Safe Play</text>`;
  for (let i = 0; i <= 130; i += small ? 20 : 10) s += `<text x="${x(i)}" y="${H - m.b + 14}" text-anchor="middle">${i}</text>`;
  for (let i = 0; i <= 10; i += 2) s += `<text x="${m.l - 6}" y="${y(i) + 4}" text-anchor="end">${i}</text>`;
  s += `<text x="${(m.l + W - m.r) / 2}" y="${H - 4}" text-anchor="middle">Evidence (0–130) →</text><text transform="rotate(-90)" x="${-(H - m.b) / 2}" y="11" text-anchor="middle">Size of the prize (0–10) →</text>`;
  if (r.quadrant) s += `<circle class="dot" cx="${x(r.rr)}" cy="${y(r.ov)}" r="9" fill="${COL[r.quadrant]}"/><text x="${x(r.rr) + (r.rr > 90 ? -13 : 13)}" y="${y(r.ov) - 12}" text-anchor="${r.rr > 90 ? 'end' : 'start'}"><tspan font-weight="700">You are here</tspan></text>`;
  $('#map').innerHTML = s + '</svg>';
}
const ready = () => val('#f-name') && val('#f-place') && (!val('#f-id') || ID_RE.test(val('#f-id'))) && val('#f-by') && contactOk() && $('#f-consent').checked;
function submission() {
  const nowIso = new Date().toISOString();
  const co = val('#f-co').split(',').map((s) => s.trim()).filter(Boolean);
  const hh = /^\d{1,6}$/.test(val('#f-hh')) ? val('#f-hh') : '';
  return { kind: 'ark-venture-submission', v: 1, created: nowIso.slice(0, 10), submittedAt: nowIso,
    venture: { id: cleanId(val('#f-id')), name: val('#f-name'), place: val('#f-place'), type: val('#f-type'), stage: val('#f-stage'), households: hh },
    member: { name: val('#f-by'), contact: val('#f-email'), others: co, coach: val('#f-coach') }, scores: { ...ans }, note: val('#f-note'), consent: true };
}
const cleanSummary = (t) => String(t ?? '').replace(/[{}]/g, '').replace(/[\r\n]+/g, ' ');
function mailBody(sub) {
  const res = E.readiness(sub.scores);
  const resultLine = res.quadrant
    ? `Result: ${res.quadrantName}. Evidence ${res.rr}/130, size of the prize ${res.ov}/10`
    : 'Result: not enough answers to place it on the map yet';
  const summary = [
    `Venture: ${cleanSummary(sub.venture.name)} (${cleanSummary(sub.venture.place)})`,
    `Answered by: ${cleanSummary(sub.member.name)}, ${cleanSummary(sub.member.contact)}`,
    resultLine
  ].join('\n');
  return 'Hello ARK,\n\n' + summary + '\n\nPlease do not edit the text between the lines.\n\n-----\n' + JSON.stringify(sub) + '\n-----\n';
}
function update() {
  const r = E.readiness(ans), q = r.quadrant;
  const miss = r.unanswered.length + (r.ov === null ? 1 : 0);
  $('#result').innerHTML = q ? `<b class="q-${q}">${esc(r.quadrantName)}</b> · Evidence ${r.rr}/130 · Size of the prize ${r.ov}/10<br>${esc(r.advice)}` : `${r.answered} of 17 answered. Answer the size of the prize and all 13 Desirability, Viability, Feasibility and Adaptability questions (${miss} still needed) to see where you sit.`;
  draw(r);
  $('#gaps').innerHTML = r.gaps.length ? `<h3>Where your evidence is thinnest</h3><ul>${r.gaps.map((g) => `<li><b>${g.code} ${esc(g.label)}</b> (${g.score}): ${esc(g.action)}</li>`).join('')}</ul>` : '';
  const todo = ITEMS.map((it, i) => [it, i]).filter(([it]) => ans[it.code] === undefined);
  $('#missing').innerHTML = todo.length ? `<h3>Not answered yet</h3>${todo.map(([it, i]) => `<div class="rv"><span>${it.code} ${esc(it.label)}</span><button data-go="q${i}">Answer</button></div>`).join('')}` : '';
  $('#review').innerHTML = ITEMS.map((it, i) => ans[it.code] === undefined ? '' : `<div class="rv"><span>${it.code} ${esc(it.label)}</span><b>${ans[it.code]}</b><button data-go="q${i}">Change</button></div>`).join('');
  const ok = ready(), m = $('#mail'); m.classList.toggle('off', !ok); $('#copy').disabled = !ok;
  if (ok) {
    const s = submission(); let note = '';
    const mk = (sub) => 'mailto:' + encodeURIComponent(ARK_TO).replace('%40', '@') + '?subject=' + encodeURIComponent('Venture self-assessment: ' + s.venture.name) + '&body=' + encodeURIComponent(mailBody(sub));
    let href = mk(s);
    if (href.length > 6000) { href = mk({ ...s, note: '' }); note = ' (your long evidence note was left out because the email was too long; add it in the email before you send.)'; }
    m.href = href; m.dataset.note = note;
  } else m.removeAttribute('href');
  if (steps[cur] === 'send') $('#msg').textContent = ok ? '' : 'Tick the box above to send.' + (todo.length ? ` (${todo.length} ${todo.length === 1 ? 'question is' : 'questions are'} still unanswered; you can go back, or send as is.)` : '');
}
document.addEventListener('click', (e) => { const b = e.target.closest('[data-go]'); if (b) show(steps.indexOf(b.dataset.go)); });
$('#mail').onclick = () => { $('#msg').textContent = 'Your email app should open with your answers filled in.' + (ARK_TO ? '' : ' Add the email address of your ARK coach or the ARK staff member who asked you,') + ' then press Send.' + ($('#mail').dataset.note || ''); };
$('#copy').onclick = async () => {
  if (!ready()) return;
  const t = mailBody(submission());
  try { await navigator.clipboard.writeText(t); $('#msg').textContent = 'Copied. Paste it into a text, Messenger or Viber message to your ARK coach. Send all of it, including the part between the lines.'; }
  catch (e) { window.prompt('Copy this text and send it to your ARK coach:', t); }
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
$('#how').innerHTML = ARK_TO ? `Your answers go to ARK at <b>${esc(ARK_TO)}</b>. Tap "Send by email" to open your email app with your answers filled in, then press Send.` : 'Send your answers to your ARK coach or the ARK staff member who asked you to fill this in. "Send by email" opens your email app with the answers filled in; add their address and press Send. No email? Copy the answers and send them by text or chat. Either way it is a few kilobytes of text.';
function applyPrefill() {
  if (PREFILL_DATA.id) $('#f-id').value = PREFILL_DATA.id;
  if (PREFILL_DATA.name) $('#f-name').value = PREFILL_DATA.name;
  if (PREFILL_DATA.place) $('#f-place').value = PREFILL_DATA.place;
  updateOptionHints();
}
const setDraftStatus = (t) => { const s = $('#draftstatus'); if (s) s.textContent = t; };
let canStore = false;
function markNoStorage() {
  canStore = false;
  setDraftStatus('');
  const p = $('#privacy');
  if (p) p.innerHTML = '<b>Privacy:</b> Browser storage is unavailable here, so answers are only kept while this page stays open. Nothing is sent until you choose to send your answers to ARK at the end.';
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
    setDraftStatus('Answers saved on this device.');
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
  if (restored && canStore) setDraftStatus('Saved answers restored.');
}
$('#clear').onclick = () => {
  if (!confirm('Clear all your answers from this form and this device?')) return;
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

applyPrefill();
canStore = probeStorage();
if (!canStore) markNoStorage();
else restoreDraft();
updateOptionHints();
show(0); update();
