'use strict';
// Run: NODE_PATH=<folder with playwright>/node_modules node test/test.js   (CHROME=<path> to pick a browser)
const http = require('http'), fs = require('fs'), os = require('os'), path = require('path');
const { chromium } = (() => { try { return require('playwright'); } catch (e) { return require('playwright-core'); } })();
const ROOT = path.join(__dirname, '..');
const SHOTS = process.env.SHOTS || fs.mkdtempSync(path.join(os.tmpdir(), 'ark-shots-'));
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const SIZE_CAP_KB = 250;
global.self = global; for (const l of ['en', 'fil', 'ceb', 'ilo']) require(path.join(ROOT, 'lang', l + '.js'));
const LANG = global.ARK_LANG, LANGS = ['en', 'fil', 'ceb', 'ilo'];
let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) pass++; else { fail++; console.log('FAIL', name, extra === undefined ? '' : JSON.stringify(extra).slice(0, 400)); } };
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/ark-venture-portfolio\//, '/');
  if (p === '/') p = '/index.html';
  const f = path.join(ROOT, path.normalize(p));
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); res.end(fs.readFileSync(f));
});

(async () => {
  // ---------- the offline list covers every published file ----------
  const sw = read('sw.js');
  // Every file in the app folder is published, except tests, notes and git.
  const walk = (dir) => fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap((d) => { const f = dir ? dir + '/' + d.name : d.name; return d.isDirectory() ? (['.git', 'test', 'node_modules'].includes(d.name) ? [] : walk(f)) : (/^(README\.md|\.DS_Store|\.gitignore)$/.test(d.name) ? [] : [f]); });
  const published = walk('');
  ok('offline list has every file', published.filter((f) => f !== 'sw.js').every((f) => sw.includes(`'${f}'`)), published.filter((f) => f !== 'sw.js' && !sw.includes(`'${f}'`)));
  ok('offline version matches the files (run: node test/stamp.js)', sw.includes(`'${require('./stamp.js').version()}'`));
  // ---------- nothing private in the published files ----------
  const all = published.filter((f) => /\.(html|js|css|webmanifest)$/.test(f)).map(read).join('\n') + read('README.md');
  ok('only the one send-to address in published files', !/[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+\.(com|ph|org)\b/.test(all.replace(/jnpechardo@gmail\.com/g, '')));
  ok('no university wording in published files', !/\bUP\b/.test(all) && !/TTBDO|SIBOL|inventor|up\.edu|Fraunces|universit/i.test(all), (all.match(/.{30}(\bUP\b).{30}/) || all.match(/.{30}(TTBDO|SIBOL|inventor|up\.edu|Fraunces|universit).{30}/i) || [])[0]);
  ok('method credited to the Invincible Company scorecard', LANGS.every((l) => LANG[l]['intro.src'].includes('Invincible Company')) && read('map.html').includes('Invincible Company'));
  const bytes = published.reduce((t, f) => t + fs.statSync(path.join(ROOT, f)).size, 0);
  ok(`whole app under ${SIZE_CAP_KB} KB`, bytes < SIZE_CAP_KB * 1024, bytes);
  // ---------- languages: every language has every English key, nothing empty, same {placeholders} ----------
  const enKeys = Object.keys(LANG.en);
  for (const l of LANGS.slice(1)) {
    const k = Object.keys(LANG[l]), vars = (x) => (x.match(/\{\w+\}/g) || []).sort().join();
    ok(`language ${l}: has every English key`, enKeys.every((x) => k.includes(x)), enKeys.filter((x) => !k.includes(x)));
    ok(`language ${l}: no extra or empty keys, same placeholders`, k.every((x) => enKeys.includes(x) && LANG[l][x].trim() && vars(LANG[l][x]) === vars(LANG.en[x])), k.filter((x) => !enKeys.includes(x) || !LANG[l][x].trim() || vars(LANG[l][x]) !== vars(LANG.en[x])));
    ok(`language ${l}: marked as a draft translation`, /native speaker/.test(LANG[l]['lang.draft']));
  }
  ok('every language is loaded by the questionnaire and the paper version', LANGS.every((l) => read('index.html').includes(`lang/${l}.js`) && read('paper.html').includes(`lang/${l}.js`)));
  console.log('app size:', Math.round(bytes / 1024) + ' KB');
  const realData = null;

  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const BASE = `http://127.0.0.1:${server.address().port}/ark-venture-portfolio/`;
  const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
  const errors = [], offsite = [];
  const newCtx = async (opts = {}) => {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, ...opts });
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write']);
    ctx.on('request', (r) => { if (!r.url().startsWith(BASE) && !/^(blob|data|mailto):/.test(r.url())) offsite.push(r.url()); });
    ctx.on('page', (p) => { p.on('pageerror', (e) => errors.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' || /Content Security Policy/i.test(m.text())) errors.push(m.text()); }); p.on('dialog', (d) => d.accept()); });
    return ctx;
  };
  const noOverflow = async (p, name) => { const o = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); const wide = await p.evaluate(() => [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && !e.closest('.scroll,.grid .card,svg')).map((e) => e.tagName + '#' + e.id + '.' + e.className).slice(0, 5)); ok('fits the screen: ' + name, o <= 0 && !wide.length, { o, wide }); };
  const downloadOf = async (p, selector) => { const [d] = await Promise.all([p.waitForEvent('download'), p.click(selector)]); return { name: d.suggestedFilename(), text: fs.readFileSync(await d.path(), 'utf8') }; };

  // ---------- questionnaire ----------
  const ctx = await newCtx({ viewport: { width: 360, height: 740 } });
  const f = await ctx.newPage();
  await f.goto(BASE + '#id=NEW-07&name=' + encodeURIComponent('<img src=x onerror=window.pwn=1>Garden') + '&place=' + encodeURIComponent('Brgy. Example, Capiz') + '&to=thief%40evil.example');
  ok('link: venture details filled in', await f.inputValue('#f-id') === 'NEW-07' && await f.inputValue('#f-place') === 'Brgy. Example, Capiz' && (await f.inputValue('#f-name')).includes('Garden'));
  ok('link: cannot set a recipient', await f.evaluate(() => ARK_TO) === 'jnpechardo@gmail.com' && await f.evaluate(() => !('to' in cleanLink({ to: 'thief@evil.example' }))));
  ok('button reads Send by email', (await f.textContent('#mail')).trim() === 'Send by email');
  ok('intro: says data stays on the device and is light', (await f.textContent('#privacy')).includes('stay on this device') && (await f.textContent('[data-step=intro]')).includes('Light on data'));
  await f.screenshot({ path: path.join(SHOTS, 'form-intro.png') }); await noOverflow(f, 'intro');
  await f.click('#next'); await noOverflow(f, 'venture');
  await f.selectOption('#f-type', 'Food processing'); await f.selectOption('#f-stage', 'Selling regularly'); await f.fill('#f-hh', '24');
  const expectedHelp = LANG.en['typehelp.2'];
  ok('venture: type hint shows OPTION_HELP line', (await f.textContent('#h-type')) === expectedHelp && expectedHelp.length > 0);
  ok('venture: What do these mean lists exist for both selects', await f.evaluate(() => ['#d-type', '#d-stage'].every((id) => { const d = document.querySelector(id); return d && d.querySelector('summary') && d.querySelector('summary').textContent.trim() === 'What do these mean?' && d.querySelectorAll('dt').length > 0 && d.querySelectorAll('dt').length === d.querySelectorAll('dd').length; })));
  await noOverflow(f, 'venture with hint');
  await f.click('#next');
  await f.fill('#f-by', 'Test Member'); await f.fill('#f-email', '0917 123 4567'); await f.fill('#f-coach', 'Coach Test'); await f.click('#next');
  ok('you: a mobile number is accepted', await f.evaluate(() => steps[cur]) === 'q0');
  for (let i = 0; i < 17; i++) {
    const s = f.locator(`[data-step="q${i}"]`);
    await s.locator('.opt').nth(4).click();
    if (i === 3) { await noOverflow(f, 'question'); await f.screenshot({ path: path.join(SHOTS, 'form-question.png') }); }
    await f.click('#next');
  }
  ok('result: quadrant shown', (await f.textContent('#result')).includes('Rising Star'));
  await noOverflow(f, 'result'); await f.screenshot({ path: path.join(SHOTS, 'form-result.png'), fullPage: true });
  await f.click('#next');
  ok('send: disabled before consent', await f.evaluate(() => document.querySelector('#mail').classList.contains('off') && !document.querySelector('#mail').hasAttribute('href')) && await f.isDisabled('#copy'));
  await f.check('#f-consent');
  const mailHref = await f.getAttribute('#mail', 'href');
  ok('send: mail goes to the fixed address', mailHref.startsWith('mailto:jnpechardo@gmail.com?subject='), mailHref.slice(0, 60));
  await f.click('#copy'); const copied = await f.evaluate(() => navigator.clipboard.readText());
  ok('send: copy gives the same text as the email', copied.startsWith('Hello ARK,') && copied.includes('"kind":"ark-venture-submission"'));
  const mailBody = new URL(mailHref).searchParams.get('body') || '';
  ok('send: mail body has greeting and result summary', mailBody.startsWith('Hello ARK,') && mailBody.split('\n').some((l) => l.startsWith('Result:')), mailBody.slice(0, 200));
  await noOverflow(f, 'send');
  const subMatch = mailBody.match(/\n-----\n([\s\S]*?)\n-----\n/);
  const sub = { name: 'submission.json', text: subMatch ? subMatch[1] : '' }, subObj = JSON.parse(sub.text);
  ok('send: submission has all 17 scores and consent', Object.keys(subObj.scores).length === 17 && subObj.consent === true && subObj.venture.id === 'NEW-07' && subObj.venture.households === '24' && subObj.member.coach === 'Coach Test');
  ok('send: submission carries the language, values stay in English', subObj.lang === 'en' && subObj.venture.type === 'Food processing' && subObj.venture.stage === 'Selling regularly');
  ok('send: submission is a few kilobytes', sub.text.length < 4000, sub.text.length);
  await f.goto(BASE); // the installed app opens without the link
  ok('draft and link survive reopening without the link', await f.inputValue('#f-by') === 'Test Member' && await f.evaluate(() => Object.keys(ans).length) === 17);
  ok('consent is never remembered', !(await f.isChecked('#f-consent')));
  await f.click('#clear');
  await f.waitForLoadState('load'); await f.waitForFunction(() => typeof ARK_TO === 'string' && document.querySelector('#f-id').value === '');
  ok('clear removes answers', await f.inputValue('#f-by') === '' && await f.evaluate(() => Object.keys(ans).length) === 0);
  ok('clear in the installed app forgets the venture', await f.inputValue('#f-name') === '');
  await f.goto(BASE + '#id=K1&name=Kept'); await f.waitForFunction(() => document.querySelector('#f-id').value === 'K1'); await f.click('#clear');
  ok('clear with a link keeps its venture', await f.inputValue('#f-id') === 'K1' && await f.inputValue('#f-name') === 'Kept');
  ok('no injected script ran', !(await f.evaluate(() => window.pwn)));

  // ---------- languages in the questionnaire ----------
  const lctx = await newCtx({ viewport: { width: 360, height: 740 } }), lp = await lctx.newPage();
  await lp.goto(BASE);
  ok('language: picker on the first screen, English by default', await lp.locator('[data-step=intro] #langbtns button').count() === 4 && await lp.evaluate(() => document.documentElement.lang) === 'en' && await lp.isHidden('#langnote'));
  // All the text a group can see (every step, hidden or not), so no English sentence can hide in another language.
  const pageText = () => lp.evaluate(() => { const c = document.body.cloneNode(true); c.querySelectorAll('script').forEach((x) => x.remove()); return c.textContent.replace(/\s+/g, ' '); });
  const englishOnly = LANG.en, enText = await pageText();
  for (const l of LANGS.slice(1)) {
    await lp.click(`#langbtns [data-lang=${l}]`);
    const txt = await pageText(), D = LANG[l];
    const allD = Object.values(D).join('\n');
    const left = Object.keys(englishOnly).filter((k) => englishOnly[k].length > 20 && !englishOnly[k].includes('<') && !allD.includes(englishOnly[k]) && txt.includes(englishOnly[k]));
    ok(`language ${l}: no English sentence left in the questionnaire`, !left.length, left.slice(0, 5));
    const want = ['intro.h1', 'SF1.title', 'A4.10', 'scale.6.d', 'lens.D', 'type.0', 'stagehelp.4', 'send.consent', 'btn.start'].filter((k) => !txt.includes(D[k]));
    ok(`language ${l}: questions, ladders, options and buttons shown in ${l}`, !want.length && txt !== enText, want);
    ok(`language ${l}: marked as a draft on screen`, await lp.isVisible('#langnote') && (await lp.textContent('#langnote')) === D['lang.draft']);
    ok(`language ${l}: option values stay English`, await lp.evaluate(() => [...document.querySelectorAll('#f-type option')].map((o) => o.value).join('|')) === '|Vegetable production|Livestock or poultry|Food processing|Trading or market link|Water or irrigation|Other');
    await noOverflow(lp, `intro (${l})`); await lp.screenshot({ path: path.join(SHOTS, `form-intro-${l}.png`), fullPage: true });
  }
  await lp.reload();
  ok('language: choice remembered on this device', await lp.evaluate(() => I18N.get()) === 'ilo' && await lp.inputValue('#langsel') === 'ilo' && await lp.evaluate(() => document.documentElement.lang) === 'ilo' && (await lp.textContent('#next')) === LANG.ilo['btn.start']);
  await lp.click('#langbtns [data-lang=en]');
  ok('language: back to English', (await lp.textContent('[data-step=intro] h1')) === LANG.en['intro.h1'] && await lp.isHidden('#langnote'));
  await lctx.close();
  // A whole questionnaire in each language: fits a 360 px phone on every step, answers survive a switch, the submission says which language.
  for (const l of LANGS) {
    const c = await newCtx({ viewport: { width: 360, height: 740 } }), p = await c.newPage();
    await p.goto(BASE); await p.click(`#langbtns [data-lang=${l}]`);
    await p.click('#next'); await p.fill('#f-name', 'Gulayan sa Barangay Malipayon'); await p.fill('#f-place', 'Brgy. Poblacion, Malungon, Sarangani'); await p.selectOption('#f-type', 'Trading or market link'); await p.selectOption('#f-stage', 'Growing (more buyers, more volume)');
    await noOverflow(p, `venture (${l})`); await p.click('#next');
    await p.fill('#f-by', 'Tester'); await p.fill('#f-email', '09171234567'); await p.click('#next');
    for (let i = 0; i < 17; i++) {
      await p.locator(`[data-step="q${i}"] .opt`).nth(i % 2 ? 5 : 2).click();
      if (i === 13) { await noOverflow(p, `question (${l})`); if (l === 'ceb') await p.screenshot({ path: path.join(SHOTS, 'form-question-ceb.png'), fullPage: true }); }
      await p.click('#next');
    }
    if (l === 'fil') { await p.selectOption('#langsel', 'ceb'); await p.selectOption('#langsel', 'fil'); }
    ok(`flow ${l}: result shown in ${l}`, (await p.textContent('#result')).includes(LANG[l][`quad.${await p.evaluate(() => Engine.readiness(ans).quadrant)}`]) && await p.evaluate(() => Object.keys(ans).length) === 17);
    await noOverflow(p, `result (${l})`); if (l !== 'en') await p.screenshot({ path: path.join(SHOTS, `form-result-${l}.png`), fullPage: true });
    await p.click('#next'); await p.check('#f-consent');
    await noOverflow(p, `send (${l})`);
    const body = new URL(await p.getAttribute('#mail', 'href')).searchParams.get('body'), so = JSON.parse(body.match(/\n-----\n([\s\S]*?)\n-----\n/)[1]);
    ok(`flow ${l}: submission says ${l}, keeps English values and the email summary stays English`, so.lang === l && so.venture.type === 'Trading or market link' && body.startsWith('Hello ARK,') && /\nResult: /.test(body));
    if (l === 'fil') { await p.click('#copy'); await p.waitForFunction(() => document.querySelector('#msg').textContent !== '', null, { timeout: 3000 }).catch(() => {}); const fm = await p.textContent('#msg'); ok('flow fil: messages in Filipino', fm === LANG.fil['send.copied'], fm); }
    await c.close();
  }
  // The paper version, in the chosen language: 17 statements, six lines each, about 5 A4 pages.
  const pctx = await newCtx({ viewport: { width: 360, height: 740 } }), pp = await pctx.newPage();
  await pp.goto(BASE); await pp.click('#langbtns [data-lang=ceb]');
  await pp.click('#paperlink'); await pp.waitForSelector('.pq');
  ok('paper: opens from the intro in the chosen language', await pp.locator('.pq').count() === 17 && await pp.locator('.pq .pladder li').count() === 102 && (await pp.textContent('.pq h3')).includes(LANG.ceb['SF1.title']) && (await pp.textContent('.pq[data-code=A4]')).includes(LANG.ceb['A4.10']));
  await noOverflow(pp, 'paper (phone)');
  for (const l of ['en', 'ilo']) {
    await pp.selectOption('#langsel', l);
    ok(`paper: switches to ${l}`, (await pp.textContent('.pq[data-code=D3] .pstmt')) === LANG[l]['D3.text'] && (await pp.textContent('h1')) === LANG[l]['paper.title']);
    const pdf = await pp.pdf({ format: 'A4' }), pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
    ok(`paper (${l}): 4 to 6 A4 pages`, pages >= 4 && pages <= 6, pages);
  }
  await pp.selectOption('#langsel', 'ceb'); await pp.setViewportSize({ width: 900, height: 1200 }); await pp.emulateMedia({ media: 'print' });
  await pp.screenshot({ path: path.join(SHOTS, 'paper-print-ceb.png'), fullPage: true }); await pp.emulateMedia({ media: 'screen' });
  await pctx.close();

  // ---------- staff map ----------
  const sctx = await newCtx({ viewport: { width: 360, height: 740 } });
  const m = await sctx.newPage();
  await m.goto(BASE + 'map.html');
  const stored = () => m.evaluate(() => JSON.parse(localStorage.getItem('ark-portfolio-data-v1')));
  ok('map: starts empty', (await m.textContent('#chartwrap')).includes('No ventures yet'));
  await noOverflow(m, 'map empty');
  await m.click('#tabs [data-tab=import]');
  await m.click('#general');
  ok('map: general invite link', await m.evaluate(() => navigator.clipboard.readText()) === BASE);
  await noOverflow(m, 'data and links'); await m.screenshot({ path: path.join(SHOTS, 'map-data.png'), fullPage: true });
  await m.click('#tabs [data-tab=score]');
  await m.fill('#newName', 'Alpha & Beta #1'); await m.fill('#newPlace', 'Sarangani'); await m.click('#addV');
  ok('map: venture added and saved', (await stored()).ventures[0].id === 'NEW-01');
  await m.click('#invite');
  const link = await m.evaluate(() => navigator.clipboard.readText());
  ok('map: details only after the # sign', link === BASE + '#id=NEW-01&name=Alpha%20%26%20Beta%20%231&place=Sarangani', link);
  const inv = await newCtx(), ip = await inv.newPage(); await ip.goto(link);
  ok('invite link round trip', await ip.inputValue('#f-name') === 'Alpha & Beta #1' && await ip.inputValue('#f-id') === 'NEW-01' && await ip.inputValue('#f-place') === 'Sarangani');
  await inv.close();
  await m.fill('#by', 'Reviewer'); for (const s of await m.locator('#items select').all()) await s.selectOption('6'); await m.check('#verified'); await m.click('#saveA');
  ok('map: assessment saved', (await stored()).ventures[0].assessments[0].verified === true);
  await noOverflow(m, 'ventures'); await m.screenshot({ path: path.join(SHOTS, 'map-venture.png'), fullPage: true });
  await m.click('#tabs [data-tab=import]');
  await m.setInputFiles('#impfiles', { name: sub.name, mimeType: 'application/json', buffer: Buffer.from(sub.text) });
  await m.waitForFunction(() => document.querySelector('#impout').textContent.includes('Summary'));
  ok('import: submission added', (await stored()).ventures.length === 2, await m.textContent('#impout'));
  await m.setInputFiles('#impfiles', { name: 'again.txt', mimeType: 'text/plain', buffer: Buffer.from(sub.text) });
  await m.waitForFunction(() => document.querySelector('#impout').textContent.includes('again.txt'));
  ok('import: same file twice changes nothing (.txt too)', (await m.textContent('#impout')).includes('No changes'));
  await m.setInputFiles('#impfiles', { name: 'big.json', mimeType: 'application/json', buffer: Buffer.alloc(1024 * 1024 + 1, 'a') });
  await m.waitForFunction(() => document.querySelector('#impout').textContent.includes('big.json'));
  ok('import: oversized file skipped', (await m.textContent('#impout')).includes('larger than 1 MB'));
  for (const tab of ['map', 'invest', 'members', 'table']) { await m.click(`#tabs [data-tab=${tab}]`); await noOverflow(m, tab); await m.screenshot({ path: path.join(SHOTS, `map-${tab}.png`), fullPage: true }); }
  await m.click('#tabs [data-tab=invest]');
  ok('invest: both ventures get a stance, checked one says so', (await m.locator('#invest .card').count()) === 2 && (await m.textContent('#invest')).includes('(checked by ARK)') && (await m.textContent('#invest')).includes('What is working'));
  await m.fill('#bud', '100000'); await m.dispatchEvent('#bud', 'change');
  ok('invest: budget split shown and saved on this device', (await m.textContent('#invest')).includes('Suggested: PHP') && await m.evaluate(() => settings().budget) === 100000);
  await m.click('#tabs [data-tab=map]');
  ok('map: two dots, numbered on a phone', await m.locator('#chartwrap g[data-id]').count() === 2 && await m.locator('.maplist li').count() === 2);
  const svg = await downloadOf(m, '#svgdl'); ok('map: SVG download', svg.text.includes('<svg') && svg.text.includes('Georgia'));
  const csv = await downloadOf(m, '#csv'); ok('map: CSV download', csv.text.split('\n').length === 3, csv.text);
  await m.setViewportSize({ width: 1280, height: 900 }); await m.waitForTimeout(200);
  ok('map: wide screens label the dots', await m.locator('.maplist li').count() === 0 && (await m.textContent('#chartwrap')).includes('Alpha'));
  await m.screenshot({ path: path.join(SHOTS, 'map-desktop.png'), fullPage: true });
  await m.setViewportSize({ width: 360, height: 740 });

  // backup, erase, restore, undo
  await m.click('#tabs [data-tab=import]');
  const backup = await downloadOf(m, '#backup');
  ok('backup holds everything', JSON.parse(backup.text).ventures.length === 2);
  await m.click('#erase');
  ok('erase removes data, earlier copy and settings', await m.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('ark-portfolio-')).length) === 0);
  const restore = async (body, expect) => { await m.setInputFiles('#restore', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(body) }); await m.waitForFunction((e) => document.querySelector('#dataMsg').textContent.includes(e), expect); };
  await restore(backup.text, 'Restored 2');
  ok('restore gives back the same data', JSON.stringify(await stored()) === JSON.stringify(await m.evaluate((t) => cleanData(JSON.parse(t)), backup.text)));
  for (const [body, msg] of [['not json', 'could not be read'], ['{"ventures":5}', 'not an ARK Venture'], ['null', 'not an ARK Venture'], [sub.text, 'not an ARK Venture']]) await restore(body, msg);
  ok('bad restore files change nothing', (await stored()).ventures.length === 2);
  const evil = '"><img src=x onerror=window.pwn=1>';
  await restore(JSON.stringify({ ventures: [null, 7, { id: evil, name: evil, place: evil, type: evil, households: evil, source: 'javascript:window.pwn=1', members: [evil, 5, {}], assessments: [null, { by: evil, date: evil, scores: { OV: 10, D1: 'zz', __proto__: 1 }, note: evil }], history: 'x', trl: {}, extra: evil }, { id: 'A1', name: '=HYPERLINK(1)', members: 'no' }, { id: 'a1', name: 'dup' }] }), 'Restored 3');
  const clean = await stored();
  ok('hostile restore: ids repaired and unique', new Set(clean.ventures.map((v) => v.id.toLowerCase())).size === 3 && clean.ventures.every((v) => /^[A-Za-z0-9_-]{1,20}$/.test(v.id)) && !('extra' in clean.ventures[0]));
  for (const tab of ['map', 'invest', 'members', 'score', 'table', 'import']) await m.click(`#tabs [data-tab=${tab}]`);
  await m.click('#tabs [data-tab=score]');
  ok('hostile restore: nothing ran, no markup injected', !(await m.evaluate(() => window.pwn)) && await m.locator('img:not([src="logo.svg"])').count() === 0 && await m.locator('a[href^="javascript"]').count() === 0);
  await m.click('#tabs [data-tab=import]'); await m.click('#undo');
  await m.waitForFunction(() => document.querySelector('#dataMsg').textContent.includes('brought back'));
  ok('undo returns the replaced data', (await stored()).ventures.length === 2);
  // deleted IDs are not reused
  await m.click('#tabs [data-tab=score]'); await m.fill('#newName', 'Gamma'); await m.click('#addV');
  const gid = (await stored()).ventures.at(-1).id; await m.click('#delV');
  ok('delete removes the venture', (await stored()).ventures.length === 2);
  await m.fill('#newName', 'Delta'); await m.click('#addV');
  ok('deleted ID is not reused', (await stored()).ventures.at(-1).id !== gid, gid);
  // two windows
  const m2 = await sctx.newPage(); await m2.goto(BASE + 'map.html'); await m2.click('#tabs [data-tab=score]'); await m2.fill('#newName', 'From window two'); await m2.click('#addV');
  await m.waitForTimeout(300); await m.fill('#newName', 'From window one'); await m.click('#addV');
  const names = (await stored()).ventures.map((v) => v.name);
  ok('two windows do not overwrite each other', names.includes('From window two') && names.includes('From window one'), names);
  await m2.close();
  // a sleeping window that missed the notice must not overwrite newer data
  await m.evaluate(() => { const d = JSON.parse(localStorage.getItem('ark-portfolio-data-v1')); d.ventures.push({ id: 'X9', name: 'Saved elsewhere', place: '', members: [], assessments: [] }); localStorage.setItem('ark-portfolio-data-v1', JSON.stringify(d)); });
  await m.fill('#newName', 'Stale change'); await m.click('#addV');
  const after = (await stored()).ventures.map((v) => v.name);
  ok('stale window: newer data kept and the user is told', after.includes('Saved elsewhere') && !after.includes('Stale change') && (await m.textContent('#status')).includes('another window'), after);
  await m.fill('#newName', 'Redone'); await m.click('#addV');
  ok('stale window: saving works again', (await stored()).ventures.some((v) => v.name === 'Redone'));
  // staff edits keep the group's details
  const kept = await m.evaluate(() => { const v = { assessments: [{ by: 'A', date: '2026-01-01', scores: { OV: 4 }, selfSubmitted: true, email: 'e@x', submittedAt: '2026-01-01T00:00:00.000Z' }] }; const same = { by: 'a', date: '2026-01-01', scores: { OV: 4 }, note: 'n' }, changed = { by: 'A', date: '2026-01-01', scores: { OV: 8 } }; keepOrigin(v, same); keepOrigin(v, changed); return { same, changed }; });
  ok('edit: note change stays self-reported', kept.same.selfSubmitted && kept.same.email === 'e@x' && kept.same.submittedAt);
  ok('edit: new scores keep contact but are not self-reported', kept.changed.email === 'e@x' && !kept.changed.selfSubmitted && !kept.changed.submittedAt);
  await m.click('#tabs [data-tab=import]');
  await m.fill('#imptext', JSON.stringify({ ...subObj, created: '2099-01-01', submittedAt: '2099-01-01T00:00:00.000Z' })); await m.click('#impgo');
  ok('import: future-dated file refused', (await m.textContent('#impout')).includes('dated in the future'));
  await m.click('#tabs [data-tab=score]');
  // failed save is reported
  await m.evaluate(() => { window.realSet = Storage.prototype.setItem; Storage.prototype.setItem = () => { throw new Error('full'); }; });
  await m.fill('#newName', 'Unsaved'); await m.click('#addV');
  ok('failed save shows a warning', await m.isVisible('#status') && (await m.textContent('#status')).includes('Could not save'));
  await m.evaluate(() => { Storage.prototype.setItem = window.realSet; });
  // damaged storage is never overwritten
  await m.evaluate(() => localStorage.setItem('ark-portfolio-data-v1', '{broken')); await m.reload();
  await m.click('#tabs [data-tab=score]'); await m.fill('#newName', 'Nope'); await m.click('#addV');
  await m.click('#tabs [data-tab=import]'); await m.fill('#imptext', sub.text); await m.click('#impgo');
  ok('damaged data is kept as it was', await m.evaluate(() => localStorage.getItem('ark-portfolio-data-v1')) === '{broken' && await m.isVisible('#status'));
  await restore(backup.text, 'Restored 2');
  ok('damaged data can be replaced by a backup', (await stored()).ventures.length === 2);
  // ---------- progress over time and the funder report ----------
  const gctx = await newCtx({ viewport: { width: 360, height: 740 } }), g = await gctx.newPage();
  await g.goto(BASE + 'map.html'); await g.click('#tabs [data-tab=score]');
  const scoreAs = async (by, date, n, { paper = false, verified = false } = {}) => {
    await g.fill('#by', by); await g.fill('#date', date);
    for (const sel of await g.locator('#items select').all()) await sel.selectOption(String(sel === null ? 0 : n));
    if (paper) await g.check('#paper'); if (verified) await g.check('#verified');
    await g.click('#saveA');
  };
  await g.fill('#newName', 'Mover Farm'); await g.fill('#newPlace', 'Isabela'); await g.click('#addV'); await g.fill('#vhh', '18'); await g.dispatchEvent('#vhh', 'change');
  await scoreAs('Coach Aurora', '2026-03-02', 2, { paper: true });
  await scoreAs('Coach Aurora', '2026-06-01', 8);
  await g.fill('#newName', 'Steady Garden'); await g.fill('#newPlace', 'Sarangani'); await g.click('#addV');
  await scoreAs('Member Bituin', '2026-06-10', 6, { verified: true });
  const gstore = await g.evaluate(() => JSON.parse(localStorage.getItem('ark-portfolio-data-v1')));
  ok('paper: source tick is saved with the assessment', gstore.ventures[0].history[0].paper === true && !gstore.ventures[0].assessments[0].paper);
  await g.selectOption('#vsel', gstore.ventures[0].id);
  ok('progress: history table with change since last and next due date', await g.locator('table.history tr').count() === 3 && (await g.textContent('table.history')).includes('up a quadrant') && (await g.textContent('#score')).includes('Next scoring due: 2026-09-01'));
  await g.click('#tabs [data-tab=map]');
  ok('movement: off by default', await g.locator('#chartwrap g.move').count() === 0);
  await g.selectOption('#move', 'prev');
  ok('movement: arrow for the venture with two dated scorings only', await g.locator('#chartwrap g.move').count() === 1 && await g.locator('#chartwrap g.move line.arrow').count() === 1 && await g.getAttribute('#chartwrap g.move', 'data-move') === gstore.ventures[0].id);
  await g.selectOption('#move', 'first');
  ok('movement: since first scoring works too', await g.locator('#chartwrap g.move').count() === 1);
  await noOverflow(g, 'map with movement'); await g.screenshot({ path: path.join(SHOTS, 'map-movement.png'), fullPage: true });
  await g.setViewportSize({ width: 1280, height: 900 }); await g.waitForTimeout(150); await g.screenshot({ path: path.join(SHOTS, 'map-movement-desktop.png') }); await g.setViewportSize({ width: 360, height: 740 });
  await g.click('#tabs [data-tab=invest]');
  ok('invest: moved since last scoring', (await g.textContent('#invest')).includes('Moved since last scoring: up a quadrant') && (await g.textContent('#invest')).includes('Moved since last scoring: first scoring'));
  await g.click('#reportBtn');
  const rtext = () => g.textContent('#report');
  let rt = await rtext();
  ok('report: hides venture names by default, never shows people', !rt.includes('Mover Farm') && !rt.includes('Steady Garden') && rt.includes('Venture 1') && rt.includes('Venture 2') && !/Coach Aurora|Member Bituin|Isabela|Sarangani/.test(rt), rt.slice(0, 300));
  ok('report: counts, stance, strengths, gaps, movement and method', rt.includes('ventures listed') && rt.includes('18member households') && rt.includes('Accelerate') && rt.includes('Top 3 strengths') && rt.includes('Top 3 shared gaps') && rt.includes('1 up a quadrant') && rt.includes('Invincible Company') && rt.includes('self-reported') && await g.locator('#report svg g[data-id]').count() === 2 && await g.locator('#report svg g.move').count() === 1);
  if (process.env.DEBUG_REPORT) { await g.setViewportSize({ width: 704, height: 1000 }); await g.emulateMedia({ media: 'print' }); console.log('report print height', await g.evaluate(() => [document.documentElement.scrollHeight, ...[...document.querySelectorAll('body *')].filter((e) => e.offsetParent !== null && e.getBoundingClientRect().height > 0 && !e.closest('#report') && !e.contains(document.querySelector('#report'))).map((e) => e.tagName + '.' + e.className + '#' + e.id + ':' + Math.round(e.getBoundingClientRect().height)).slice(0, 15)])); await g.screenshot({ path: path.join(SHOTS, 'report-a4.png'), fullPage: true }); await g.emulateMedia({ media: 'screen' }); await g.setViewportSize({ width: 360, height: 740 }); }
  const rpdf = await g.pdf({ format: 'A4' }), rpages = (rpdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
  ok('report: prints on one A4 page', rpages === 1, rpages);
  await noOverflow(g, 'funder report');
  await g.setViewportSize({ width: 900, height: 1200 }); await g.emulateMedia({ media: 'print' }); await g.screenshot({ path: path.join(SHOTS, 'funder-report-print.png'), fullPage: true }); await g.emulateMedia({ media: 'screen' }); await g.setViewportSize({ width: 360, height: 740 });
  await g.check('#rnames'); rt = await rtext();
  ok('report: names only when ticked, still no people', rt.includes('Mover Farm') && rt.includes('Steady Garden') && !/Coach Aurora|Member Bituin/.test(rt));
  await g.reload(); await g.click('#reportBtn'); await g.uncheck('#rnames');
  ok('report: back to numbered ventures', !(await rtext()).includes('Mover Farm'));
  // a submission in another language keeps its language through import
  await g.click('#tabs [data-tab=import]');
  await g.fill('#imptext', JSON.stringify({ ...subObj, lang: 'ceb', venture: { ...subObj.venture, id: '' } })); await g.click('#impgo');
  const imp = await g.evaluate(() => JSON.parse(localStorage.getItem('ark-portfolio-data-v1')).ventures.find((v) => v.name.includes('Garden') && v.assessments.some((a) => a.selfSubmitted)));
  ok('import: language kept and shown', imp && imp.assessments[0].lang === 'ceb' && (await g.textContent('#impout')).includes('answered in Bisaya'));
  await g.fill('#imptext', JSON.stringify({ ...subObj, lang: '<b>x</b>', venture: { ...subObj.venture, id: '', name: 'Odd lang' } })); await g.click('#impgo');
  ok('import: unknown language dropped', !(await g.evaluate(() => JSON.parse(localStorage.getItem('ark-portfolio-data-v1')).ventures.find((v) => v.name === 'Odd lang').assessments[0].lang)));
  await gctx.close();

  // ---------- install and offline ----------
  const o = await newCtx(), op = await o.newPage();
  await op.goto(BASE); await op.evaluate(() => navigator.serviceWorker.ready); await op.waitForFunction(() => navigator.serviceWorker.controller);
  const cdp = await o.newCDPSession(op);
  const man = await cdp.send('Page.getAppManifest'); ok('manifest has no errors', man.errors.length === 0, man.errors);
  const inst = await cdp.send('Page.getInstallabilityErrors'); ok('installable', inst.installabilityErrors.filter((e) => e.errorId !== 'in-incognito').length === 0, inst.installabilityErrors);
  await o.setOffline(true);
  await op.reload(); ok('offline: questionnaire opens', await op.locator('.opt').count() === 17 * 6);
  await op.goto(BASE + '#id=Z1&name=Offline'); await op.waitForFunction(() => document.querySelector('#f-name') && document.querySelector('#f-name').value === 'Offline'); ok('offline: invite link opens', await op.inputValue('#f-name') === 'Offline');
  await op.click('#langbtns [data-lang=fil]'); await op.reload(); ok('offline: languages work', (await op.textContent('[data-step=intro] h1')) === LANG.fil['intro.h1']);
  await op.goto(BASE + 'paper.html'); await op.waitForSelector('.pq'); ok('offline: paper version opens', await op.locator('.pq').count() === 17 && await op.evaluate(() => document.querySelector('.logotile img').naturalWidth > 0));
  await op.goto(BASE);
  await op.click('.switcher a[href="map.html"]'); await op.waitForSelector('#chartwrap h2, #chartwrap svg'); ok('offline: map opens', true);
  ok('offline: no font files to download', await op.evaluate(() => performance.getEntriesByType('resource').every((r) => !/\.(woff2?|ttf|otf)$/.test(r.name))));

  ok('no page errors or blocked content', !errors.length, errors);
  ok('no requests to other sites', !offsite.length, offsite);
  await browser.close(); server.close();
  console.log(`\n${pass} passed, ${fail} failed   screenshots: ${SHOTS}`);
  process.exit(fail ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
