// The door, the rooms and the regulations.
import { keyFor, openWithKey, normalise, plain, keyFromUrl } from './vault.js';
import { loadVault, savedKey, remember, forget, calm, el } from './visit.js';
import { numbered, known, enough } from './rules.js';
import { art } from './pictures.js';
import { lowerHalf, poster } from './posters.js';
import { openNotices } from './notice.js';
import { openReports } from './report.js';
import { openIncidents } from './incident.js';
import { openExam } from './exam.js';

const $ = (id) => document.getElementById(id);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let vault;

/* ---------- the door ---------- */

const REFUSALS = [
  'Incorrect. The Department has never been wrong, so this must be you.',
  'Also incorrect. We admire your confidence, and nothing else.',
  'No. Whoever told you this was completely sure. Be more like them.',
  'Still no. Ask whoever sent you here. They were listening.',
];
// The clerk says these. Nobody else is ever given words they didn't say.
const NOTICES = [
  'Every regulation is correct. We checked by asking the person who wrote it. You will read the first half. You will open the second. You will agree.',
  'There is no evidence against any of these. We looked in our own drawer. You will read the first half. You will open the second. You will agree.',
  'Some people call it coincidence. We have their names. You will read the first half. You will open the second. You will agree.',
  'These have been tested on this family for years, without its consent. You will read the first half. You will open the second. You will agree.',
];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
let misses = 0;
for (const place of document.querySelectorAll('.clerk')) place.append(art('lizard', place.closest('#door') ? 'wide' : 'square'));

$('entry').addEventListener('submit', async (e) => {
  e.preventDefault();
  const answer = $('answer').value, button = e.target.querySelector('button');
  if (button.getAttribute('aria-busy') === 'true') return;
  if (!normalise(answer)) { $('reply').textContent = 'The warning has a second half. Supply it.'; $('answer').focus(); return; }
  button.setAttribute('aria-busy', 'true');
  $('reply').textContent = 'One moment. Checking whether you agree with us.';
  try {
    vault ||= await loadVault();
    const key = await keyFor(vault, answer);
    if (key) {
      const register = await openWithKey(vault, key);
      remember(key);
      portraits(key);
      await admit(register);
      enter(register, key);
      return;
    }
    $('reply').textContent = REFUSALS[Math.min(misses++, REFUSALS.length - 1)];
    $('entry').classList.remove('refused');
    void $('entry').offsetWidth;
    $('entry').classList.add('refused');
  } catch {
    $('reply').textContent = 'The Department is out of reach. We blame your connection. Check it and try again.';
  } finally {
    button.removeAttribute('aria-busy');
  }
});

// The question gives way to the other half of the warning.
async function admit(register) {
  const rule = numbered(register.rules).find((r) => r.door);
  document.activeElement?.blur();
  if (!rule || calm()) return;
  const lower = lowerHalf(rule);
  lower.querySelector('.aside').textContent = 'You may come in. Touch nothing. Question nothing.';
  lower.querySelector('.art')?.remove();
  $('behind').replaceChildren(lower);
  $('ask').hidden = true;
  $('behind').hidden = false;
  await $('behind').animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' }).finished;
  await wait(1700);
  await $('door').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, fill: 'forwards' }).finished;
}

/* ---------- the rooms ---------- */

// Portraits come in their own locked file and are hung when they arrive, so the regulations
// never wait for them. They are shown as pictures, never as live markup.
const hung = {};
async function portraits(key) {
  try {
    const res = await fetch('data/portraits.json', { cache: 'no-cache' });
    for (const [name, { type, data }] of Object.entries(await openWithKey(await res.json(), key))) {
      hung[name] = URL.createObjectURL(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))], { type }));
    }
    hangPortraits();
  } catch { /* the office opens without them */ }
}
function hangPortraits() {
  for (const img of document.querySelectorAll('img[data-portrait]')) {
    const src = hung[img.dataset.portrait];
    if (!src) continue;
    if (img.src !== src) img.src = src;
    img.alt = img.dataset.alt || '';
    img.hidden = false;
    img.parentNode.classList.add('hung');
  }
}

function enter(register, key) {
  const { director } = register, rules = numbered(register.rules);
  const serve = openNotices(director, hung);
  const report = openReports(key, director);
  document.querySelector('#window img').dataset.alt = `${director.name}, arms folded, one eyebrow raised.`;
  introduce(director);
  board(rules, serve, report);
  openIncidents(rules, register.witnessed, serve, report);
  const testable = known(rules);
  $('exam-tab').hidden = !enough(testable);
  if (enough(testable)) openExam(testable, director);
  $('door').hidden = true;
  $('rooms').hidden = false;
  hangPortraits();
  // The browser would jump to the room's heading; the rooms keep their own places instead.
  document.querySelector('nav').addEventListener('click', (e) => {
    const link = e.target.closest('a');
    if (!link || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    if (link.getAttribute('aria-current')) return scrollTo({ top: 0, behavior: calm() ? 'auto' : 'smooth' });
    history.pushState(null, '', link.hash);
    show();
  });
  addEventListener('popstate', show);
  show();
}

const places = {};
let here;
addEventListener('scroll', () => { if (here) places[here.id] = scrollY; }, { passive: true });
function show() {
  const open = [...document.querySelectorAll('nav a')].filter((a) => !a.hidden);
  const link = open.find((a) => a.hash === location.hash) || open[0];
  for (const a of open) { if (a === link) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
  const next = $(link.hash.slice(1));
  if (next === here) return;
  const place = places[next.id] || 0;
  here = null;
  for (const r of document.querySelectorAll('#rooms main > section')) r.hidden = r !== next;
  scrollTo({ top: place, behavior: 'instant' });
  here = next;
  places[here.id] = place;
}

/* ---------- the regulations ---------- */

function introduce(director) {
  const life = (director.biography || '').split(/\n\s*\n/).map((t) => t.trim()).filter(Boolean);
  $('director').replaceChildren(
    el('div', { class: 'mount' },
      el('img', { 'data-portrait': 'director', 'data-alt': `Official portrait of ${director.name}, seated at her desk.`, alt: '', hidden: true }),
      el('p', { class: 'follow' }, 'Official portrait to follow')),
    el('h2', {}, director.name, director.original && el('span', { lang: 'ml' }, director.original)),
    el('p', { class: 'post' }, 'Director'),
    el('p', { class: 'boast' }, 'Correct since records began. She began the records.'),
    ...life.map((t) => el('p', { class: 'life' }, t)));
  $('notice-board').textContent = pick(NOTICES);
}

const isNew = (r) => r.added && Date.now() - new Date(r.added + 'T00:00') < 14 * 864e5;

function file(rule, serve) {
  const row = (name, ...what) => el('div', {}, el('dt', {}, name), el('dd', {}, ...what));
  return el('div', { class: 'file' },
    el('dl', {},
      rule.original && !rule.ownDeed && row('In her words', el('span', { lang: 'ml' }, rule.original)),
      row('Reason', rule.reason || 'You want a reason? She said it. That was the reason.'),
      row('Caught', rule.caught || 'Nobody has come forward. We know who you are.'),
      row('Status', isNew(rule) ? 'Newly in force. You were already breaking it.' : 'In force. No appeals, no exceptions, no eye-rolling.')),
    el('button', { type: 'button', class: 'primary', onclick: () => serve(rule) }, 'Serve this notice'));
}

function board(rules, serve, report) {
  const items = rules.map((rule) => {
    const sheet = poster(rule);
    sheet.querySelector('.outcome').append(file(rule, serve));
    const li = el('li', { id: 'rule-' + rule.id }, sheet);
    li.words = plain([rule.saying, rule.original, rule.reason, rule.caught, 'regulation ' + rule.no].join(' '));
    return li;
  });
  $('board').replaceChildren(...items, el('li', { class: 'space' },
    el('div', {}, el('p', {}, 'This space is reserved. There is always another one.'), el('button', { type: 'button', class: 'plain', onclick: () => report() }, 'Report a saying'))));
  $('regulations').append(el('footer', {},
    el('a', { class: 'plain', href: 'desk.html' }, 'Staff only'),
    el('button', { type: 'button', class: 'plain', onclick: () => { forget(); location.href = location.pathname; } }, 'Leave and lock up')));
  $('board').classList.toggle('few', rules.length < 3);
  $('search').hidden = rules.length < 10;
  $('find').oninput = () => {
    const want = plain($('find').value).split(' ');
    let any = false;
    for (const li of items) { li.hidden = !want.every((x) => li.words.includes(x)); any ||= !li.hidden; }
    $('none').hidden = any;
  };
}

/* ---------- opening up ---------- */

// A link made at the staff desk carries the key after the '#', which browsers never send anywhere.
const invited = location.hash.match(/^#pass=([\w-]{40,50})$/);
if (invited) {
  remember(keyFromUrl(invited[1]));
  history.replaceState(null, '', location.pathname);
}
addEventListener('hashchange', () => { if (/^#pass=/.test(location.hash)) location.reload(); });
const key = invited ? keyFromUrl(invited[1]) : savedKey();
if (key) {
  portraits(key);
  try {
    vault = await loadVault();
    enter(await openWithKey(vault, key), key);
  } catch (err) {
    // A key that no longer fits is dropped; a lost connection is not the key's fault.
    if (vault) { forget(); if (err.name !== 'OperationError') console.error(err); } else $('reply').textContent = 'The Department is out of reach. We blame your connection. Check it and try again.';
    $('door').hidden = false;
  }
} else {
  $('door').hidden = false;
  loadVault().then((v) => { vault = v; }, () => {});
}
