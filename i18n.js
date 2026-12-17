'use strict';
// Languages for the questionnaire and the paper version. The text lives in lang/*.js; this file picks one and fills the page.
// The choice is remembered on this device only. Staff pages stay in English.
(function (root) {
  const LANGS = ['en', 'fil', 'ceb', 'ilo'];
  const KEY = 'ark-venture-lang';
  const HTML_LANG = { en: 'en', fil: 'fil', ceb: 'ceb', ilo: 'ilo' };
  const all = () => root.ARK_LANG || {};
  let cur = 'en';
  try { const s = root.localStorage.getItem(KEY); if (LANGS.includes(s)) cur = s; } catch (e) {}
  const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // t('key', { n: 3 }) gives the text in the chosen language, falling back to English. Values filled into
  // HTML strings (th) are escaped; the strings themselves come only from the app's own lang files.
  function lookup(key) {
    const L = all(), own = L[cur] && L[cur][key];
    return typeof own === 'string' ? own : (L.en && typeof L.en[key] === 'string' ? L.en[key] : key);
  }
  const t = (key, vars) => lookup(key).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? String(vars[k]) : m));
  const th = (key, vars) => lookup(key).replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? escHtml(vars[k]) : m));
  // Fill every element marked data-t (text), data-th (trusted markup from the lang files), data-ta (aria-label).
  function apply(scope) {
    const doc = scope || document;
    doc.querySelectorAll('[data-t]').forEach((el) => { el.textContent = t(el.dataset.t); });
    doc.querySelectorAll('[data-th]').forEach((el) => { el.innerHTML = th(el.dataset.th); });
    doc.querySelectorAll('[data-ta]').forEach((el) => { el.setAttribute('aria-label', t(el.dataset.ta)); });
    document.documentElement.lang = HTML_LANG[cur];
  }
  function set(code) {
    if (!LANGS.includes(code) || !all()[code]) return false;
    cur = code;
    try { root.localStorage.setItem(KEY, code); } catch (e) {}
    return true;
  }
  root.I18N = { LANGS, t, th, apply, set, get: () => cur, name: (code) => (all()[code] || {})['lang.name'] || code };
})(typeof self !== 'undefined' ? self : this);
