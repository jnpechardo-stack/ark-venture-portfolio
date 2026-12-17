'use strict';
// Printable paper version of the questionnaire, in the chosen language. Nothing is filled in or stored here.
const ARK_TO = 'jnpechardo@gmail.com';
const E = window.Engine, $ = (s) => document.querySelector(s), L = window.I18N, t = L.t, th = L.th;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fromLink = /(?:^#|&)lang=([a-z]{2,3})\b/.exec(window.location.hash);
if (fromLink) L.set(fromLink[1]);
const LEVELS = [0, 2, 4, 6, 8, 10];
const line = (key) => `<div class="pline"><span>${esc(t(key).replace(/\s*\*$/, ''))}</span><i></i></div>`;
const boxes = (list, key) => `<div class="pchoice"><span>${esc(t('f.' + key))}</span>${list.map((v, i) => `<span class="pbox">${esc(t(key + '.' + i))}</span>`).join('')}</div>`;
function render() {
  L.apply();
  $('#langsel').innerHTML = L.LANGS.map((c) => `<option value="${c}" lang="${c}"${c === L.get() ? ' selected' : ''}>${esc(L.name(c))}</option>`).join('');
  const note = t('lang.draft'); $('#langnote').hidden = !note; $('#langnote').textContent = note;
  document.title = 'ARK · ' + t('paper.title');
  // The six score levels are explained once here, not under every statement.
  let h = `<dl class="pscale">${LEVELS.map((n) => `<div><dt>${n} ${esc(t('scale.' + n))}</dt><dd>${esc(t('scale.' + n + '.d'))}</dd></div>`).join('')}</dl><section class="pfields"><h2>${esc(t('venture.h2'))}</h2>${line('f.name')}${line('f.place')}${line('f.id')}${boxes(CARD.lists.types, 'type')}${boxes(CARD.lists.stages, 'stage')}${line('f.hh')}
    <h2>${esc(t('you.h2'))}</h2>${line('f.by')}${line('f.email')}${line('f.co')}${line('f.coach')}${line('paper.date')}</section>`;
  let lens = '';
  for (const it of E.READINESS_ITEMS) {
    const c = it.code;
    if (it.lens !== lens) { lens = it.lens; h += `<h2 class="plens">${esc(t('lensname.' + lens))}</h2><p class="small">${esc(t('lens.' + lens))}</p>`; }
    h += `<section class="pq" data-code="${c}"><h3>${c} · ${esc(t(c + '.title'))}</h3><p class="pstmt">${esc(t(c + '.text'))}</p><p class="small">${esc(t('q.plain'))} ${esc(t(c + '.plain'))}</p><ol class="pladder">` +
      LEVELS.map((n) => `<li><span class="tick" aria-hidden="true"></span><b>${n}</b><span><span class="nm">${esc(t('scale.' + n))}:</span> ${esc(t(c + '.' + n))}</span></li>`).join('') + '</ol></section>';
  }
  h += `<section class="pend"><h3>${esc(t('f.note'))}</h3><div class="pline"><i></i></div><div class="pline"><i></i></div><div class="pline"><i></i></div>
    <p class="pconsent"><span class="tick" aria-hidden="true"></span> ${esc(t('send.consent'))}</p><p class="small">${th('paper.send', { to: ARK_TO })}</p><p class="small muted">${th('send.foot')}</p></section>`;
  $('#sheet').innerHTML = h;
}
$('#langsel').addEventListener('change', (e) => { if (L.set(e.target.value)) render(); });
$('#print').addEventListener('click', () => window.print());
render();
