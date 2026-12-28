// Walks through the whole Department in headless Chrome. Nothing to install.
//
//   node tools/test.mjs          this folder, with 1, 5 and 100 sayings and the real ones, plus the staff desk
//   node tools/test.mjs live     the published site (reads only, never saves)
//   node tools/test.mjs quick    this folder, real sayings only
//
// Pictures of every room are left in the folder it names at the end. Look at them too:
// a stray word on a card or a hidden button can pass every test here.
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { tmpdir, cpus } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2] || 'all';
const LIVE = 'https://noelthomas28.github.io/consequences/';
const answer = JSON.parse(await readFile(path.join(root, 'private/answers.json'), 'utf8'))[0];
const said = JSON.parse(await readFile(path.join(root, 'private/confessions.json'), 'utf8'));
const work = mkdtempSync(path.join(tmpdir(), 'consequences-')), shots = path.join(work, 'pictures');
mkdirSync(shots);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const running = [];
const tidy = () => { for (const p of running) p.kill(); };
const cap = setTimeout(() => { console.log('Stopped: took longer than 100 seconds'); tidy(); process.exit(2); }, 100000);

/* ---------- Chrome ---------- */

const browser = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  ['--headless=new', '--disable-gpu', '--no-first-run', '--remote-debugging-port=0', '--user-data-dir=' + path.join(work, 'chrome'), 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
running.push(browser);
const address = await new Promise((r) => { let b = ''; browser.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) r(m[0]); }); });
const ws = new WebSocket(address);
await new Promise((r) => { ws.onopen = r; });
let count = 0;
const asked = new Map(), listeners = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data);
  if (!m.id) return listeners.forEach((f) => f(m));
  const [yes, no] = asked.get(m.id);
  asked.delete(m.id);
  if (m.error) no(new Error(m.error.message)); else yes(m.result);
};
const send = (method, params = {}, sessionId) => new Promise((yes, no) => { asked.set(++count, [yes, no]); ws.send(JSON.stringify({ id: count, method, params, sessionId })); });

async function open({ w = 375, h = 812, calm = false, touch = false, block } = {}) {
  const { browserContextId } = await send('Target.createBrowserContext');
  await send('Browser.grantPermissions', { permissions: ['clipboardReadWrite', 'clipboardSanitizedWrite'], browserContextId });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  const s = (method, params) => send(method, params, sessionId), errors = [];
  listeners.push((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(`${m.params.entry.text} ${m.params.entry.url || ''}`);
  });
  await Promise.all([s('Page.enable'), s('Runtime.enable'), s('Log.enable'), s('Network.enable'),
    s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: touch }), s('Emulation.setFocusEmulationEnabled', { enabled: true })]);
  if (calm) await s('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  if (block) await s('Network.setBlockedURLs', { urls: [block] });
  const js = async (code) => {
    const r = await s('Runtime.evaluate', { expression: `(async () => { const $ = (id) => document.getElementById(id), all = (q) => [...document.querySelectorAll(q)]; ${code} })()`, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description);
    return r.result.value;
  };
  const until = async (test, ms = 12000) => {
    const from = Date.now();
    while (Date.now() - from < ms) { if (await js(`return !!(${test})`).catch(() => false)) return Date.now() - from; await wait(40); }
    throw new Error('never happened: ' + test);
  };
  const CODES = { Enter: 13, Tab: 9, ArrowRight: 39, ArrowLeft: 37, Escape: 27 };
  const press = async (key) => {
    const k = { key, code: key, windowsVirtualKeyCode: CODES[key] };
    await s('Input.dispatchKeyEvent', { type: 'keyDown', ...k, text: key === 'Enter' ? '\r' : undefined });
    await s('Input.dispatchKeyEvent', { type: 'keyUp', ...k });
    await wait(40);
  };
  return {
    js, until, press, errors,
    type: (text) => s('Input.insertText', { text }),
    go: async (url) => { await s('Page.navigate', { url }); await wait(250); await until("document.readyState === 'complete'"); },
    shot: async (name) => writeFileSync(path.join(shots, name + '.png'), Buffer.from((await s('Page.captureScreenshot', {})).data, 'base64')),
    close: () => send('Target.closeTarget', { targetId }).catch(() => {}),
  };
}

/* ---------- things done more than once ---------- */

const enter = async (p, base) => { await p.go(base); await p.until("!$('door').hidden"); await p.js("$('answer').focus()"); await p.type(answer); await p.press('Enter'); return p.until("!$('rooms').hidden"); };
const lettering = async (p) => { await p.until("[...document.fonts].some((f) => f.family.includes('Source Serif') && f.status === 'loaded')", 8000).catch(() => {}); await wait(120); };
const PORTRAITS = "all('img[data-portrait]').length === 2 && all('img[data-portrait]').every((i) => i.naturalWidth > 0 && !i.hidden && i.alt.length > 10)";
// Finds words that touch a picture. Kept in its own file because the Safari check uses it too.
const CLASH = await readFile(path.join(root, 'tools/clash.js'), 'utf8');
// Everything that must be true of any page, whatever is on it.
const SOUND = CLASH + `
  const faults = [], seen = (n) => n.checkVisibility({ visibilityProperty: true, opacityProperty: true, contentVisibilityAuto: true });
  if (document.documentElement.scrollWidth > innerWidth) faults.push('spills sideways to ' + document.documentElement.scrollWidth);
  const odd = document.body.innerText.match(/.{0,20}\\b(null|undefined|NaN|object Object)\\b.{0,20}/i); if (odd) faults.push('stray word: ' + odd[0]);
  for (const n of all('.half .main, .half .english, .aside, .more, .bubble, .boast, .file dd, .verdict, .stamp, h1, h2, nav a, .answer, .choices button, .primary, .plain')) if (seen(n) && n.scrollWidth > n.clientWidth + 1 && getComputedStyle(n).display !== 'inline') faults.push('words too wide: ' + n.textContent.slice(0, 40) + ' ' + n.scrollWidth + '>' + n.clientWidth);
  for (const n of all('.card, .half, .bubble')) if (seen(n) && n.scrollHeight > n.clientHeight + 2) faults.push('words cut off: ' + n.textContent.slice(0, 40));
  for (const n of all('button, a, input, textarea')) { if (!seen(n)) continue; const r = n.getBoundingClientRect(); if (r.height < 43.5 && !n.closest('p, li.plainlink, ol')) faults.push('small target: ' + (n.textContent || n.id).slice(0, 30) + ' ' + Math.round(r.height)); }
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let t; while ((t = walk.nextNode())) { const e = t.parentElement; if (t.data.trim() && seen(e) && !e.closest('svg, script') && parseFloat(getComputedStyle(e).fontSize) < 16.9) faults.push('small print: ' + t.data.trim().slice(0, 30) + ' ' + getComputedStyle(e).fontSize); }
  faults.push(...clash());
  return [...new Set(faults)].slice(0, 6).join(' | ');`;
const sound = async (p, ok, where) => { const f = await p.js(SOUND); ok(where + ' is sound', !f, f); };
// The pictures and words must stay apart even in a browser that fails to wrap a single line.
const unwrapped = async (p, ok, where) => { const f = await p.js(CLASH + `const s = document.createElement('style'); s.textContent = '* { white-space: nowrap !important }'; document.head.append(s); const f = clash(true); s.remove(); return [...new Set(f)].slice(0, 4).join(' | ')`); ok(where + ' keeps words off the pictures even when lines will not wrap', !f, f); };
const room = async (p, name) => { await p.js(`document.querySelector('nav a[href="#${name}"]').click()`); await wait(330); };
const say = async (p, what) => { await p.js(`const back = all('#ruling button').find((b) => b.textContent === 'Report something else'); if (!$('ruling').hidden) { if (back) back.click(); else { $('ruling').hidden = true; $('confess').hidden = false; } } $('deed').value = ${JSON.stringify(what)}; $('confess').requestSubmit()`); await wait(60); };
const verdict = (p) => p.js("return $('ruling').hidden ? '' : $('ruling').querySelector('.verdict').textContent");
async function tour(p, ok, name, exam) {
  await lettering(p);
  for (const r of ['regulations', 'incident', ...(exam ? ['examination'] : [])]) {
    await room(p, r);
    ok(r + ' opens at the top', await p.js(`return !$('${r}').hidden && scrollY === 0`));
    await sound(p, ok, r);
    await unwrapped(p, ok, r);
    await p.shot(`${name}-${r}`);
  }
  await room(p, 'regulations');
}
const lift = (p, i) => p.js(`const li = all('#board > li')[${i}]; li.scrollIntoView({ behavior: 'instant' }); await new Promise((r) => setTimeout(r, 60)); li.querySelector('.more').click(); await new Promise((r) => setTimeout(r, 40)); await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => {}))); await new Promise((r) => setTimeout(r, 30)); return li.querySelector('.outcome').checkVisibility({ visibilityProperty: true }) && li.querySelector('.file').checkVisibility() && li.querySelector('.outcome .main').textContent.length > 2`);

/* ---------- the rooms ---------- */

const rooms = (base, n, tag, { exam = false, portraits = false } = {}) => ({
  'The door': [{ touch: true }, async (p, ok) => {
    await p.go(base); await p.until("!$('door').hidden"); await lettering(p);
    await sound(p, ok, 'the door'); await p.shot(tag + 'phone-door');
    await p.js("$('entry').requestSubmit()"); ok('an empty answer gets a reply', /second half/.test(await p.js("return $('reply').textContent")));
    const heard = new Set();
    for (const wrong of ['something nice', 'you get married', 'nothing', 'it rains', 'bad luck']) { await p.js(`$('answer').value = '${wrong}'; $('entry').requestSubmit()`); await p.until("!document.querySelector('#entry [aria-busy]') && !/One moment/.test($('reply').textContent)"); heard.add(await p.js("return $('reply').textContent")); }
    ok('wrong answers stay outside', await p.js("return $('rooms').hidden") && heard.size === 4, String(heard.size));
    await p.js("$('answer').value = ''; $('answer').focus()"); await p.type(answer.toUpperCase() + '!!'); await p.press('Enter');
    if (n !== 1) { await p.until("!$('behind').hidden"); await wait(500); await sound(p, ok, 'the answered door'); await p.shot(tag + 'phone-door-open'); }
    await p.until("!$('rooms').hidden"); ok('and then the rooms open', true);
  }],
  'Phone, motion off': [{ calm: true }, async (p, ok) => {
    const ms = await enter(p, base); ok('the door opens without the show', ms < 2500, ms + 'ms');
    ok('a card opens at once', await p.js("const li = all('#board > li')[0]; li.querySelector('.more').click(); await new Promise((r) => setTimeout(r, 30)); return li.querySelector('.file').checkVisibility()"));
    ok('nothing is moving', await p.js('return document.getAnimations().length === 0'));
  }],
  'Laptop, keyboard': [{ w: 1280, h: 800 }, async (p, ok) => {
    await enter(p, base); await wait(300); await tour(p, ok, tag + 'laptop', exam);
    await p.js("document.activeElement.blur(); scrollTo(0, 0)");
    const bare = []; let lifted = false;
    for (let i = 0; i < 9; i++) {
      await p.press('Tab');
      const x = await p.js("const a = document.activeElement; return a === document.body || (a.matches(':focus-visible') && getComputedStyle(a).outlineStyle !== 'none') ? '' : a.outerHTML.slice(0, 60)"); if (x) bare.push(x);
      if (!lifted && await p.js("return document.activeElement.matches('.more')")) { await p.press('Enter'); await wait(600); lifted = await p.js("return document.activeElement.closest('li').querySelector('.card').classList.contains('up')"); }
    }
    ok('every Tab stop shows where you are', !bare.length, bare.join(' ')); ok('Enter opens a card', lifted);
    await p.js("scrollTo(0, 430)"); await wait(200); await p.shot(tag + 'laptop-lifted');
  }],
  'Phone': [{ touch: true }, async (p, ok) => {
    await enter(p, base); if (portraits) await p.until(PORTRAITS); await tour(p, ok, tag + 'phone', exam);
    ok('the examination is only there when it can be sat', await p.js("return !$('exam-tab').hidden") === exam);
    ok('the consequence is hidden until the card is opened', await p.js("return all('#board .outcome').every((o) => !o.checkVisibility({ visibilityProperty: true }))"));
    for (let i = 0; i < Math.min(8, n); i++) { ok(`card ${i + 1} opens`, await lift(p, i)); await sound(p, ok, `card ${i + 1}`); await p.shot(`${tag}phone-card-${i + 1}`); }
    await unwrapped(p, ok, 'an open card');
    if (!n) ok('a card opens', await lift(p, 0)); // on the live site the loop above opens none
    ok('and closes again', await p.js("const li = all('#board > li')[0]; li.querySelector('.more').click(); await new Promise((r) => setTimeout(r, 500)); return !li.querySelector('.outcome').checkVisibility({ visibilityProperty: true })"));
  }],
  'The incident desk': [{ touch: true }, async (p, ok) => {
    await enter(p, base); await room(p, 'incident');
    await say(p, ''); ok('an empty report gets a reply', await p.js("return $('deed-says').textContent.length > 5 && $('ruling').hidden"));
    const first = await p.js("return document.querySelector('#usual .choices span').textContent"); // whichever regulation is offered first
    await say(p, first); await p.until("!$('ruling').hidden"); await wait(500); ok('a known deed gets a ruling', /Regulation \d+ applies/.test(await p.js("return $('ruling').textContent")) || /Which of these|Was it this/.test(await verdict(p)), await verdict(p));
    await sound(p, ok, 'the ruling'); await p.shot(tag + 'phone-ruling');
    await say(p, 'I bought a xylophone'); ok('an unknown deed is under review', /No regulation/.test(await verdict(p))); await wait(450); await sound(p, ok, 'the review'); await p.shot(tag + 'phone-review');
    await p.js("all('#ruling button').find((b) => b.textContent === 'Report something else').click()"); ok('and you can report again', await p.js("return !$('confess').hidden && $('deed').value === ''"));
    if (n >= 4) {
      for (const { said: words, no } of [said.undisclosed, said.roundabout]) { await say(p, words); ok('an ordinary confession finds regulation ' + no, (await p.js("return $('ruling').textContent")).includes(`Regulation ${no} applies`)); }
      await say(p, said.unsure); ok('when unsure, it asks', /Which of these/.test(await verdict(p))); await p.shot(tag + 'phone-which');
      await p.js('Math.random = () => 0'); await say(p, said.known.said); await p.until("all('#ruling .stamp.green').length === 1"); await wait(800); await p.shot(tag + 'phone-witnessed'); await sound(p, ok, 'the witnessed ruling');
    }
  }],
  ...(n >= 4 ? { 'The lizard': [{ calm: true }, async (p, ok) => {
    await enter(p, base); await room(p, 'incident'); const offences = new Set(), vouched = [];
    for (let i = 0; i < 24; i++) { await say(p, said.known.said); offences.add(await p.js("return document.querySelector('#ruling .remark').textContent")); vouched.push(await p.js("return all('#ruling .stamp.green').length")); }
    const times = vouched.filter(Boolean).length; ok('it vouches now and then, not always', times >= 5 && times < 20 && Math.max(...vouched) === 1, vouched.join('')); ok('and never leaves it longer than four', !/0000/.test(vouched.join('')), vouched.join(''));
    ok('repeat offenders are noticed', offences.size === 4, String(offences.size));
    await say(p, said.undisclosed.said); ok('it never vouches for a consequence nobody knows', await p.js("return !all('#ruling .stamp.green').length"));
  }] } : {}),
  ...(n >= 4 && !tag ? Object.fromEntries([[390, 664], [320, 568], [812, 375], [1200, 800]].map(([w, h]) => [`The lizard is seen and heard, ${w}`, [{ w, h, touch: w < 900 }, async (p, ok) => {
    await enter(p, base); await room(p, 'incident');
    await p.js("Math.random = () => 0; window.calls = 0; window.woken = []; const Real = AudioContext; window.AudioContext = class extends Real { constructor() { super(); window.sound = this; woken.push(window.event?.type); } }; const s = OscillatorNode.prototype.start; OscillatorNode.prototype.start = function (t) { calls++; return s.call(this, t); }; $('deed').focus()");
    await p.type(said.known.said); await p.press('Enter');
    ok('its sound is asked for during the tap', /keydown|click/.test(await p.js('return woken[0]')), await p.js("return woken.join()"));
    await p.until("all('#ruling .stamp.green').length === 1"); await wait(700); await p.shot(`${tag}lizard-${w}`);
    ok('it calls, and the sound is running', await p.js("return calls === 7 && sound.state === 'running'"));
    const where = await p.js("const c = all('#incident .clerk').filter((n) => n.checkVisibility()), b = c[0].getBoundingClientRect(), menu = document.querySelector('nav').getBoundingClientRect(); return { many: c.length, top: b.top - menu.bottom, under: innerHeight - b.bottom }");
    ok('there is one lizard, and all of it is on screen', where.many === 1 && where.top >= 0 && where.under >= 0, JSON.stringify(where)); await sound(p, ok, 'the witnessed ruling');
  }]])) : {}),
  'Notices and reports': [{ touch: true }, async (p, ok) => {
    await enter(p, base); await lift(p, 0);
    await p.js("all('#board .file .primary')[0].click()"); await p.until("$('notice-image').naturalWidth === 1080");
    const before = await p.js("return $('notice-save').href");
    await p.js("$('to').value = 'Sample Cousin'; $('to').dispatchEvent(new Event('input'))"); await p.until(`$('notice-save').href !== '${before}'`); await p.until("$('notice-image').naturalWidth === 1080"); await wait(200);
    ok('the notice carries the name', /Sample Cousin/.test(await p.js("return $('notice-image').alt"))); await sound(p, ok, 'the notice'); await p.shot(tag + 'phone-notice');
    await p.press('Escape'); ok('Escape closes it', await p.js("return !$('notice').open"));
    await p.js("document.querySelector('.space button').click()"); ok('the report form opens', await p.js("return $('report').open")); await p.shot(tag + 'phone-report');
    await p.js("$('report-form').requestSubmit()"); ok('an empty report is refused', /write down/.test(await p.js("return $('report-says').textContent")));
    await p.js("Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); $('r-saying').value = 'Sample report, or else a sample happens.'; $('r-caught').value = 'Sample Aunt'; $('report-form').requestSubmit()"); await p.until("/Copied/.test($('report-says').textContent)");
    const text = await p.js('return navigator.clipboard.readText()'), link = text.match(/http\S+#report=\S+/)?.[0];
    ok('the message has the saying and a locked link', /Sample report/.test(text) && link && !/Sample|Aunt/.test(link));
    await p.go(link); await p.until("$('saying') && $('saying').value.length > 5"); ok('the link fills in the staff desk', await p.js("return $('saying').value === 'Sample report, or else a sample happens.' && $('caught').value === 'Sample Aunt' && !$('reported').hidden && !location.hash"));
    await p.js("location.hash = 'report=broken.link'"); await p.until("/couldn't be opened/.test($('work-says').textContent)"); ok('a damaged link is explained', true);
  }],
  'Phone on its side': [{ w: 812, h: 375, touch: true }, async (p, ok) => {
    await p.go(base); await p.until("!$('door').hidden"); await lettering(p); await p.shot(tag + 'side-door'); await sound(p, ok, 'the door');
    ok('the door can be answered', await p.js("return document.querySelector('#entry button').getBoundingClientRect().bottom <= innerHeight"));
    await enter(p, base); await tour(p, ok, tag + 'side', exam);
    await room(p, 'incident'); ok('the report button is on screen', await p.js("return $('confess').querySelector('.primary').getBoundingClientRect().bottom <= innerHeight"));
  }],
  'Small phone': [{ w: 320, h: 568, touch: true }, async (p, ok) => { await p.go(base); await p.until("!$('door').hidden"); await lettering(p); await sound(p, ok, 'the door'); await p.shot(tag + 'small-door'); await enter(p, base); await tour(p, ok, tag + 'small', exam); for (let i = 0; i < Math.min(5, n); i++) { await lift(p, i); await sound(p, ok, `card ${i + 1}`); } await p.shot(tag + 'small-card'); }],
  'Tablet': [{ w: 768, h: 1024, touch: true }, async (p, ok) => { await enter(p, base); await tour(p, ok, tag + 'tablet', exam); }],
  'Portraits fail to load': [{ touch: true, block: '*portraits.json*' }, async (p, ok) => {
    await enter(p, base); await wait(400); ok('the regulations are up', await p.js(`return all('#board .card').length >= ${n}`)); ok('the frame says so', await p.js("return document.querySelector('.follow').checkVisibility()"));
    await lift(p, 0); await p.js("all('#board .file .primary')[0].click()"); await p.until("$('notice-image').naturalWidth === 1080"); ok('notices still work', true);
    p.errors.splice(0, p.errors.length, ...p.errors.filter((e) => !/portraits\.json/.test(e)));
  }],
  'Google is out of reach': [{ touch: true, block: '*fonts.g*' }, async (p, ok) => {
    await p.go(base); await p.until("!$('door').hidden", 3000); ok('the door is there at once', true); await wait(200); await sound(p, ok, 'the door in stand-in lettering'); await p.shot(tag + 'plain-door');
    await enter(p, base); await lift(p, 0); await sound(p, ok, 'the board in stand-in lettering'); await p.shot(tag + 'plain-board');
    p.errors.splice(0, p.errors.length, ...p.errors.filter((e) => !/fonts\.g/.test(e)));
  }],
  'No connection': [{ touch: true, block: '*register.json*' }, async (p, ok) => {
    await p.go(base); await p.until("!$('door').hidden"); await p.js(`$('answer').value = ${JSON.stringify(answer)}; $('entry').requestSubmit()`); await p.until("/out of reach/.test($('reply').textContent)"); ok('the door explains', true);
    p.errors.splice(0, p.errors.length, ...p.errors.filter((e) => !/register\.json/.test(e)));
  }],
  'Coming back': [{ touch: true }, async (p, ok) => {
    await enter(p, base); await p.go(base + '?again'); await p.until("!$('rooms').hidden", 5000); ok('the phone is remembered', await p.js("return $('door').hidden"));
    const place = await p.js("scrollTo({ top: 700, behavior: 'instant' }); return scrollY"); await wait(150); await room(p, 'incident'); await room(p, 'regulations'); ok('the noticeboard keeps your place', place > 300 && Math.abs(await p.js('return scrollY') - place) < 60, String(await p.js('return scrollY')));
    if (n) ok('every saying is up', await p.js(`return all('#board .card').length === ${n}`));
    ok('search is there when it is needed', await p.js("return !$('search').hidden") === n > 9);
    if (n > 9) ok('search narrows the board', await p.js("const f = $('find'), c = () => all('#board > li').filter((l) => !l.hidden).length, was = c(), look = (v) => { f.value = v; f.dispatchEvent(new Event('input')); return c(); }; const some = look('umbrella'), none = look('zzzz'); const told = !$('none').hidden; look(''); return some > 1 && some < was && none === 1 && told && c() === was"));
    await p.go(base + 'desk.html'); await p.until("!document.querySelector('main').hidden"); ok('the staff desk opens', await p.js("return !$('pass').hidden && all('#hung li').length >= 1")); await wait(300); await sound(p, ok, 'the staff desk'); await p.shot(tag + 'phone-desk');
    await p.go(base); await p.until("!$('rooms').hidden"); await p.js("all('button').find((b) => b.textContent === 'Leave and lock up').click()"); await wait(700);
    ok('locking up brings the door back', await p.js("return !$('door').hidden && $('rooms').hidden"));
  }],
  ...(exam ? { 'The examination': [{ touch: true }, async (p, ok) => {
    await enter(p, base); await room(p, 'examination'); let marked = 0, asked = 0;
    for (let round = 0; round < 2; round++) {
      for (let i = 0; i < 6; i++) {
        if (await p.js("return !!document.querySelector('.result')")) break;
        asked++;
        const q = await p.js("const a = all('.answer').map((b) => b.textContent); return a.length === 4 && new Set(a).size === 4 && !document.querySelector('#paper .outcome').checkVisibility({ visibilityProperty: true })"); if (!q) ok('four different answers, and no peeking', false);
        if (!round && !i) await sound(p, ok, 'a question');
        await p.js("all('.answer')[0].click()"); if (!round && !i) { await wait(700); await p.shot(tag + 'phone-exam'); await sound(p, ok, 'a marked question'); }
        if (await p.js("return /orrect/.test(document.querySelector('.mark').textContent) && !document.querySelector('.answers ~ .primary').hidden")) marked++;
        await p.js("document.querySelector('.answers ~ .primary').click()"); await wait(30);
      }
      await wait(350); ok(`round ${round + 1} ends with a result`, /of \d correct/.test(await p.js("return $('paper').textContent"))); await sound(p, ok, 'the result');
      if (!round) await p.shot(tag + 'phone-result');
      await p.js("document.querySelector('.result .primary').click()"); await wait(50);
    }
    ok('every answer was marked', marked === asked && asked >= 8, `${marked} of ${asked}`);
  }] } : {}),
});

/* ---------- the staff desk, against the stand-in for GitHub ---------- */

const form = (base) => ({
  'Staff desk': [{ touch: true }, async (p, ok) => {
    const SAYS = "$('work-says').textContent", hung = "return all('#hung li').length";
    const put = (id, v) => p.js(`$('${id}').value = ${JSON.stringify(v)}; $('${id}').dispatchEvent(new Event('input', { bubbles: true }))`);
    const submit = (id) => p.js(`$('${id}').requestSubmit()`);
    await enter(p, base); await p.go(base + 'desk.html'); await p.until("!document.querySelector('main').hidden");
    await submit('work'); ok('an empty saying is refused', /say something/.test(await p.js('return ' + SAYS)));
    await put('token', 'wrong'); await submit('pass-form'); await p.until("/recognise/.test(document.querySelector('#pass .says').textContent)"); ok('a wrong pass is explained', true);
    await put('token', 'test-token'); await submit('pass-form'); await p.until(`/accepted/.test(${SAYS})`); ok('a good pass is accepted', true);
    await put('saying', '\u201cSample rule about a clock, or else a sample bell rings.\u201d'); await wait(100);
    ok('it guesses where the consequence starts', await p.js("return document.querySelector('#split .after').textContent === 'or' && /bell rings/.test(document.querySelector('#sheet .outcome').textContent)"));
    await p.js("all('#split div button')[3].click()"); await wait(80); ok('tapping a word moves it', await p.js("return /clock/.test(document.querySelector('#sheet .outcome').textContent)"));
    await p.js("document.querySelector('#split .none').click()"); await wait(80); ok('or says she never says', await p.js("return /Not yet disclosed/.test(document.querySelector('#sheet .outcome').textContent)"));
    await p.js("all('#split div button')[6].click()"); await put('original', '\u0d05 \u0d06 \u0d07 \u0d08'); await p.js("all('#split-own div button')[2].click()"); await wait(80); ok('her own words are printed in both halves', await p.js("return all('#sheet .main[lang=ml]').length === 2"));
    await p.js("$('pic-0').click(); all('#album-pictures button').find((b) => b.title === 'owl').click()"); await wait(80);
    await p.shot('form-writing'); await p.js("$('proof').scrollIntoView()"); await wait(150); await p.shot('form-proof'); await sound(p, ok, 'the form');
    await p.go(base + 'desk.html'); await p.until("$('saying').value.includes('clock')"); ok('a draft survives closing the page', await p.js("return $('original').value.length === 7 && all('#sheet .main[lang=ml]').length === 2"));
    const before = await p.js(hung);
    await submit('work'); await p.until(`/^Now in force/.test(${SAYS})`); ok('a saying is put up and the form is clear', await p.js(hung) === before + 1 && await p.js("return $('saying').value === ''"));
    await p.js("document.querySelector('#hung li button').click()"); ok('editing brings everything back', await p.js("return $('original').value.length === 7 && all('#split .after').length > 0"));
    await put('reason', 'A sample reason.'); await submit('work'); await p.until(`/^Saved/.test(${SAYS})`); await wait(80); ok('after an edit the button is back to normal', await p.js("return $('hang').textContent") === 'Put it up');
    await put('biography', 'A sample life.\n\nIn two parts.'); await submit('life'); await p.until("/^Saved/.test(document.querySelector('#life .says').textContent)"); ok('the words about her are saved', true);
    await p.go(base); await p.until("!$('rooms').hidden"); ok('visitors see all of it', await p.js("return /sample bell rings/i.test($('board').textContent) && /A sample reason/.test($('board').textContent) && /In two parts/.test($('director').textContent)"));
    ok('and the lizard still has its regulation', await p.js("return all('#board .card').length === 5") && !(await p.js("return $('exam-tab').hidden")));
    await p.go(base + 'desk.html'); await p.until("all('#hung li button').length > 1");
    await p.js("Object.defineProperty(navigator, 'share', { value: undefined, configurable: true }); $('invite').click()"); await p.until("/Copied/.test($('invite-says').textContent)"); const link = await p.js('return navigator.clipboard.readText()');
    await p.js("all('#hung li button')[1].click(); $('sure-yes').click()"); await p.until(`/Taken down/.test(${SAYS})`); ok('a saying is taken down', await p.js(hung) === before);
    await p.js('localStorage.clear()'); await p.go(link); await p.until("!$('rooms').hidden", 5000); ok('her link opens the door, and cleans up after itself', await p.js("return !location.hash.includes('pass')"));
    p.errors.splice(0, p.errors.length, ...p.errors.filter((e) => !/401/.test(e)));
  }],
});

/* ---------- running it all ---------- */

async function serve(port, query) {
  running.push(spawn(process.execPath, [path.join(root, 'tools/serve.mjs')], { env: { ...process.env, PORT: port }, stdio: 'ignore' }));
  const base = `http://localhost:${port}/`;
  for (let i = 0; i < 60; i++) { try { await fetch(`${base}__samples?${query}`); return base; } catch { await wait(50); } }
  throw new Error('The preview did not start on port ' + port);
}
const jobs = [];
const plan = (heading, tests) => { for (const [name, [opts, run]] of Object.entries(tests)) jobs.push({ name: `${heading}: ${name}`, opts, run }); };
if (mode === 'live') plan('Live', rooms(LIVE, 0, 'live-'));
else {
  const real = JSON.parse(await readFile(path.join(root, 'private/register.json'), 'utf8')).rules, known = real.filter((r) => r.turn).length;
  const [a, b, c, d, e] = await Promise.all([serve(4281, 'n=0'), serve(4284, 'n=0'), serve(4282, 'n=1'), serve(4285, 'n=5'), serve(4283, 'n=100&portraits')]);
  plan('Form', form(b));
  plan('Real sayings', rooms(a, real.length, '', { exam: known >= 4 }));
  if (mode === 'all') {
    plan('1 saying', rooms(c, 1, 'one-'));
    plan('5 sayings', rooms(d, 5, 'five-', { exam: true }));
    plan('100 sayings, with portraits', rooms(e, 100, 'hundred-', { exam: true, portraits: true }));
  }
}
const LANES = Math.max(4, Math.min(14, cpus().length));
const from = Date.now(), total = jobs.length;
let passed = 0, failed = 0;
// Several at a time, so it finishes quickly but the computer stays usable.
await Promise.all(Array.from({ length: LANES }, async () => {
  for (let job; (job = jobs.shift());) {
    const t0 = Date.now(), p = await open(job.opts), bad = [];
    const ok = (what, good, more = '') => { if (good) passed++; else { failed++; bad.push(`  FAIL  ${what} ${more}`); } };
    try { await job.run(p, ok); } catch (e) { ok('got to the end', false, e.message.split('\n')[0]); }
    ok('no errors in the console', !p.errors.length, p.errors.join(' | ').slice(0, 300));
    console.log((bad.length ? 'FAIL  ' : 'pass  ') + job.name + ` ${((Date.now() - t0) / 1000).toFixed(1)}s` + (bad.length ? '\n' + bad.join('\n') : ''));
    await p.close();
  }
}));
clearTimeout(cap);
console.log(`\n${passed} checks passed, ${failed} failed, in ${total} visits and ${Math.round((Date.now() - from) / 1000)}s.\nPictures: ${shots}`);
tidy();
await wait(300);
rmSync(path.join(work, 'chrome'), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
process.exit(failed ? 1 : 0);
