// The staff desk. Every save fetches the newest register, applies one change to it, locks it
// again and sends it back, so two devices can't overwrite each other.
import { openWithKey, reseal, toBase64Text, fromBase64Text, openNote, keyToUrl } from './vault.js';
import { loadVault, savedKey, el, pass } from './visit.js';
import { numbered, guessTurn, wordsOf, today } from './rules.js';
import { art, INKS, pictures, pictureFor, poster } from './posters.js';

const $ = (id) => document.getElementById(id);
const LOCAL = location.hostname === 'localhost';
const REPO = (LOCAL ? '/api' : 'https://api.github.com') + '/repos/noelthomas28/consequences';
// Without this, GitHub would put the account's real email address on every public save.
const committer = { name: 'noelthomas28', email: '36309082+noelthomas28@users.noreply.github.com' };
const FILE = REPO + '/contents/data/register.json';
const store = {
  get: (k) => { try { return localStorage.getItem('consequences.' + k); } catch { return null; } },
  set: (k, v) => { try { v === null ? localStorage.removeItem('consequences.' + k) : localStorage.setItem('consequences.' + k, v); } catch { /* private browsing */ } },
};
const key = savedKey();
let register, editing = null, chosen, turn, ownTurn;

const says = (node, text, bad) => { node.textContent = text; node.classList.toggle('bad', !!bad); };
class Trouble extends Error {}

async function github(url, options = {}) {
  let res;
  try {
    res = await fetch(url, { cache: 'no-store', ...options, headers: { Authorization: 'Bearer ' + (options.token || store.get('token')), Accept: 'application/vnd.github+json' } });
  } catch { throw new Trouble("There's no connection. Your draft is safe on this device, so try again when you have signal."); }
  if (res.status === 401) throw new Trouble("GitHub doesn't recognise this pass. It may have expired, or been cut short when it was copied.");
  if (res.status === 403 || res.status === 404) throw new Trouble("This pass can't change the site. Check that it covers the consequences repository, with Contents set to Read and write.");
  return res;
}

async function change(message, edit) {
  if (!store.get('token')) { showPass(true); throw new Trouble('You need a staff pass first. It takes a few minutes, once.'); }
  for (let attempt = 0; attempt < 4; attempt++) {
    const got = await github(FILE);
    if (!got.ok) throw new Trouble('GitHub is having trouble. Your draft is safe, so try again in a minute.');
    const { sha, content } = await got.json();
    const vault = JSON.parse(fromBase64Text(content));
    const latest = await openWithKey(vault, key);
    edit(latest);
    const body = JSON.stringify({ message, sha, committer, content: toBase64Text(JSON.stringify(await reseal(vault, key, latest)) + '\n') });
    const put = await github(FILE, { method: 'PUT', body });
    if (put.ok) { register = latest; list(); return; }
    if (put.status !== 409 && put.status !== 422) break;
  }
  throw new Trouble("That didn't save. Your draft is safe, so try again in a minute.");
}

async function run(node, button, busy, work) {
  if (button.getAttribute('aria-busy') === 'true') return;
  const label = button.textContent;
  button.setAttribute('aria-busy', 'true');
  button.textContent = busy;
  says(node, '');
  try { says(node, await work()); } catch (err) {
    if (!(err instanceof Trouble)) console.error(err);
    says(node, err instanceof Trouble ? err.message : 'Something went wrong. Your draft is safe, so try again.', true);
    if (/pass/.test(err.message)) showPass(true);
  }
  if (button.textContent === busy) button.textContent = label;
  button.removeAttribute('aria-busy');
}

/* ---------- the staff pass ---------- */

function showPass(open) {
  $('pass').hidden = !open;
  $('drop').hidden = !store.get('token');
}
$('pass-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const token = $('token').value.trim(), node = e.target.querySelector('.says');
  if (!token) { says(node, 'Paste the token first.', true); $('token').focus(); return; }
  run(node, e.target.querySelector('button'), 'Checking\u2026', async () => {
    const res = await github(REPO, { token });
    if (!(await res.json()).permissions?.push) throw new Trouble("This pass can look but not touch. Set Contents to Read and write, then make it again.");
    store.set('token', token);
    $('token').value = '';
    showPass(false);
    says($('work-says'), 'Pass accepted. Welcome to the staff.');
    $('saying').focus();
    return '';
  });
});
$('drop').onclick = () => { store.set('token', null); showPass(true); };

/* ---------- the saying being written ---------- */

const FIELDS = ['saying', 'original', 'reason', 'caught'];
const tidy = (t) => t.trim().replace(/\s+/g, ' ').replace(/^["\u201c\u201d]+|["\u201c\u201d]+$/g, '').trim();
// Until you tap a word, the desk guesses where the consequence starts.
const turnNow = () => (turn === undefined ? guessTurn(tidy($('saying').value)) : turn);
const ownTurnNow = () => (ownTurn === undefined ? null : ownTurn);
const draftRule = () => ({ ...Object.fromEntries(FIELDS.map((f) => [f, tidy($(f).value)])), turn: turnNow(), originalTurn: ownTurnNow(), pictures: chosen });

function split(box, text, at, set, ask) {
  const words = wordsOf(tidy(text));
  box.hidden = words.length < 2;
  if (box.hidden) return;
  box.replaceChildren(
    el('p', {}, at ? 'The part in red goes under the flap. Tap another word to move the start.' : ask),
    el('div', {}, ...words.map((w, i) => el('button', { type: 'button', class: at && i >= at ? 'after' : '', disabled: i === 0, 'aria-pressed': String(i === at), onclick: () => { set(i); refresh(); keepDraft(); box.querySelectorAll('button')[i]?.focus({ preventScroll: true }); } }, w))),
    ...(at ? [el('button', { type: 'button', class: 'none', onclick: () => { set(null); refresh(); keepDraft(); } }, box.id === 'split' ? "She doesn't say what happens" : "Don't split it")] : []));
}
let pending;
function refresh() {
  split($('split'), $('saying').value, turnNow(), (i) => { turn = i; }, 'Tap the word where the consequence starts. If she never says what happens, leave it.');
  split($('split-own'), $('original').value, ownTurnNow(), (i) => { ownTurn = i; }, 'Tap the word where the consequence starts, so both halves can be printed in her own words.');
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(() => {
    const draft = draftRule(), at = register.rules.findIndex((r) => r.id === editing);
    draft.saying ||= 'Her words go here';
    const all = numbered(at >= 0 ? register.rules.map((r, i) => (i === at ? { ...r, ...draft } : r)) : [...register.rules, draft]);
    const sheet = poster(at >= 0 ? all[at] : all.at(-1), { tag: 'p', locked: true });
    sheet.querySelector('.flap').remove();
    sheet.querySelector('.lower .half').style.visibility = '';
    $('sheet').replaceChildren(sheet);
    $('pic-1').disabled = !turnNow();
  });
}
function keepDraft() {
  if (!editing) store.set('draft', JSON.stringify({ ...Object.fromEntries(FIELDS.map((f) => [f, $(f).value])), turn, ownTurn, chosen }));
}
function fill(r = {}) {
  for (const f of FIELDS) $(f).value = r[f] || '';
  chosen = [r.chosen?.[0] || r.pictures?.[0] || '', r.chosen?.[1] || r.pictures?.[1] || ''];
  turn = r.turn;
  ownTurn = r.ownTurn ?? r.originalTurn ?? undefined;
  refresh();
}
function edit(r) {
  editing = r?.id || null;
  $('reported').hidden = true;
  $('work-title').textContent = r ? 'Change this saying' : 'Add a saying';
  $('hang').textContent = r ? 'Save the changes' : 'Put it up';
  $('cancel').hidden = !r;
  if (r) fill({ ...r, turn: r.turn ?? null });
  else { let d; try { d = JSON.parse(store.get('draft')); } catch { /* no draft */ } fill(d || {}); }
}
$('work').addEventListener('input', (e) => {
  // Changing the words can move the split, so the desk goes back to guessing.
  if (e.target.id === 'saying' && turn !== undefined && turn >= wordsOf(e.target.value).length) turn = undefined;
  if (e.target.id === 'saying' && turn === null && !editing) turn = undefined;
  if (e.target.id === 'original' && ownTurn >= wordsOf(e.target.value).length) ownTurn = undefined;
  refresh();
  keepDraft();
});
$('cancel').onclick = () => { edit(null); says($('work-says'), ''); };

$('work').addEventListener('submit', (e) => {
  e.preventDefault();
  const r = draftRule();
  if (!r.saying) { says($('work-says'), r.original ? 'Please add the English too, so everyone can read it.' : 'She has to say something first.', true); $('saying').focus(); return; }
  const id = editing;
  run($('work-says'), $('hang'), id ? 'Saving\u2026' : 'Putting it up\u2026', async () => {
    const made = { id: crypto.randomUUID().slice(0, 8), added: today() };
    // The message is public, so it never says which saying or what changed.
    await change(id ? 'Amend a regulation' : 'Add a regulation', (c) => {
      const at = c.rules.findIndex((x) => x.id === id);
      if (at >= 0) c.rules[at] = { ...c.rules[at], ...r };
      else if (!c.rules.some((x) => x.id === made.id)) c.rules.push({ ...made, ...r });
    });
    if (!id) store.set('draft', null);
    edit(null);
    return `${id ? 'Saved' : 'Now in force'}. Visitors will see it within about ten minutes, often sooner.`;
  });
});

/* ---------- choosing a picture ---------- */

let which = 0;
const pick = (name) => { chosen[which] = name; $('album').close(); refresh(); keepDraft(); };
for (const n of [0, 1]) {
  $('pic-' + n).onclick = () => {
    which = n;
    if (!$('album-pictures').children.length) $('album-pictures').append(...pictures.map((p) => el('button', { type: 'button', 'aria-label': p, title: p, onclick: () => pick(p) }, art(p, INKS.green))));
    $('album').showModal();
  };
}
$('album-auto').onclick = () => pick('');
$('album-none').onclick = () => pick('letters');
$('album-close').onclick = () => $('album').close();

/* ---------- everything in force ---------- */

function list() {
  $('hung').replaceChildren(...numbered(register.rules).reverse().map((r) => {
    const picture = pictureFor(r.deed, r.pictures?.[0]);
    return el('li', {}, el('span', { class: 'chip' }, picture === 'letters' ? String(r.no) : art(picture, INKS.green)),
      el('p', {}, el('b', {}, `${r.no}. `), r.saying, !r.outcome && el('i', {}, ' Consequence not known.'), !r.original && el('i', {}, ' No Malayalam yet.')),
      el('div', { class: 'do' },
        el('button', { type: 'button', 'aria-label': 'Edit: ' + r.saying, onclick: () => { edit(register.rules.find((x) => x.id === r.id)); says($('work-says'), ''); $('work').scrollIntoView({ block: 'start' }); $('saying').focus({ preventScroll: true }); } }, 'Edit'),
        el('button', { type: 'button', 'aria-label': 'Take down: ' + r.saying, onclick: () => ask(r) }, 'Take down')));
  }));
  if (!register.rules.length) $('hung').append(el('li', {}, el('span'), el('p', {}, 'Nothing yet. Everything is permitted.')));
}
function ask(r) {
  $('sure-quote').textContent = `\u201c${r.saying}\u201d`;
  $('sure-no').onclick = () => $('sure').close();
  $('sure-yes').onclick = () => {
    $('sure').close();
    run($('work-says'), $('hang'), 'Taking it down\u2026', async () => {
      await change('Withdraw a regulation', (c) => { c.rules = c.rules.filter((x) => x.id !== r.id); });
      if (editing === r.id) edit(null); else refresh();
      return 'Taken down.';
    });
    $('finish').scrollIntoView({ block: 'center' });
  };
  $('sure').showModal();
}

$('life').addEventListener('submit', (e) => {
  e.preventDefault();
  const text = $('biography').value.trim();
  run(e.target.querySelector('.says'), e.target.querySelector('button'), 'Saving\u2026', async () => {
    await change('Update the wall text', (c) => { c.director.biography = text; });
    return 'Saved. Visitors will see it within about ten minutes, often sooner.';
  });
});
// Sayings keep a draft; the text about her doesn't, so warn before losing changes to it.
addEventListener('beforeunload', (e) => { if (register && $('biography').value.trim() !== (register.director.biography || '').trim()) e.preventDefault(); });

$('invite').onclick = async () => {
  const link = new URL('./', location.href.split('#')[0]).href + '#pass=' + keyToUrl(key);
  const done = await pass(link);
  says($('invite-says'), { shared: 'Sent.', copied: 'Copied. Paste it into a message to her.', stopped: '', failed: "This browser wouldn't copy it. Try from your phone." }[done], done === 'failed');
};
$('copy').onclick = () => {
  const text = register.rules.map((r, i) => [`${i + 1}. ${r.saying}`, r.original, r.reason && 'Reason: ' + r.reason, r.caught && 'Caught: ' + r.caught].filter(Boolean).join('\n')).join('\n\n');
  const a = el('a', { href: URL.createObjectURL(new Blob([`${register.director.name}'s sayings\n\n${text}\n`], { type: 'text/plain' })), download: 'sayings.txt' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
};

/* ---------- opening the desk ---------- */

// A report from the family arrives as a locked note after the '#'. It only fills in the form.
async function receive() {
  const note = location.hash.match(/^#report=([\w.-]+)$/);
  if (!note) return;
  history.replaceState(null, '', location.pathname);
  try {
    const found = await openNote(key, note[1]);
    edit(null);
    fill(Object.fromEntries(FIELDS.map((f) => [f, String(found[f] || '')])));
    keepDraft();
    $('reported').hidden = false;
    $('work').scrollIntoView({ block: 'start' });
  } catch { says($('work-says'), "That report couldn't be opened. The link may have been cut short, so ask for it again.", true); }
}
addEventListener('hashchange', receive);

try {
  if (!key) throw 0;
  register = await openWithKey(await loadVault(), key);
} catch (err) { if (err) console.warn(err); $('shut').hidden = false; }
if (register) {
  document.querySelector('main').hidden = false;
  $('biography').value = register.director.biography || '';
  showPass(!store.get('token'));
  edit(null);
  list();
  await receive();
  // The public copy can lag behind by a few minutes; ask GitHub for the newest.
  if (store.get('token')) {
    try {
      const res = await github(FILE);
      if (res.ok) {
        const newest = await openWithKey(JSON.parse(fromBase64Text((await res.json()).content)), key);
        if ($('biography').value === (register.director.biography || '')) $('biography').value = newest.director.biography || '';
        register = newest;
        list();
        refresh();
      }
    } catch (err) { says($('work-says'), err.message, true); if (/pass/.test(err.message)) showPass(true); }
  }
}
