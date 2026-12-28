// Run before publishing. Fails if anything personal is readable in a file or commit that git
// would publish, or if a commit carries a real email address.
//   node tools/check.mjs ["the message of the commit about to be made"]
import { pictures } from '../js/pictures.js';
import { readFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { plain, normalise } from '../js/vault.js';
import { halves } from '../js/rules.js';

const at = (p) => new URL('../' + p, import.meta.url);
const git = (command) => execSync('git ' + command, { cwd: at('.'), encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const c = JSON.parse(await readFile(at('private/register.json'), 'utf8'));
const answers = JSON.parse(await readFile(at('private/answers.json'), 'utf8'));

// The one thing strangers may read is the first half of the saying on the door.
const secrets = [...new Set([c.director.name, c.director.original, c.witnessed, ...(c.director.biography || '').split(/(?<=[.!?])\s+/),
  ...c.rules.flatMap((r) => { const h = halves(r); return [r.saying, r.original, r.reason, r.door ? '' : h.deed, h.outcome, ...(r.caught || '').split(/[,;.]| and /)]; }),
  ...answers.flatMap((a) => [a, normalise(a)]).filter((a) => plain(a).split(' ').length > 1)]
  .map((s) => plain(s || '')).filter((s) => s.length > 4))];

// Pieces of each portrait (past the opening bytes, which many files share), as they are and as text.
const pieces = [];
const PICTURE = /\.(svg|webp|png|jpe?g|gif|avif|heic)$/i;
for (const dir of ['private/portraits/', 'private/portraits/new/', 'private/portraits/old/'].filter((d) => existsSync(at(d)))) {
  for (const f of (await readdir(at(dir))).filter((f) => PICTURE.test(f))) {
    const bytes = await readFile(at(dir + f)), step = Math.max(48, Math.floor(bytes.length / 40 / 3) * 3);
    for (let i = 300; i + 48 <= bytes.length; i += step) pieces.push(bytes.subarray(i, i + 48), Buffer.from(bytes.subarray(i, i + 48).toString('base64')));
  }
}
const ALLOWED = ['assets/icon.svg', 'assets/icon.png', 'assets/preview.png', ...pictures.map((p) => `assets/pictures/${p}.webp`)];

const leaks = [];
const search = (where, raw) => { const flat = ` ${plain(raw)} `; for (const s of secrets) if (flat.includes(` ${s} `)) leaks.push(`${where}: "${s}"`); };
const files = git('ls-files -co --exclude-standard').split('\n');
for (const f of files) {
  const bytes = await readFile(at(f)).catch(() => Buffer.alloc(0));
  search(f, f + ' ' + bytes.toString());
  if (pieces.some((p) => bytes.includes(p))) leaks.push(`${f}: part of a portrait`);
  if (PICTURE.test(f) && !ALLOWED.includes(f)) leaks.push(`${f}: a picture nobody has approved`);
  // GitHub stops handing the form this file above 1 MB.
  if (f === 'data/register.json' && bytes.length > 700_000) leaks.push(`${f}: too big for the form (${bytes.length} bytes)`);
}
if (files.some((f) => f.startsWith('private/'))) leaks.push('private/ is being published');

let log = '', emails = '';
try { log = git('log --format=%B'); emails = git('log --format=%ae%n%ce'); } catch { /* nothing committed yet */ }
search('commit messages', log + '\n' + (process.argv[2] || ''));
for (const e of new Set([...emails.split('\n'), git('config user.email')].filter(Boolean))) {
  if (!/@users\.noreply\.github\.com$|^noreply@github\.com$/.test(e)) leaks.push('a commit, or the next one, carries a real email address. Set the no-reply one: git config user.email');
}
if (leaks.length) { console.error('NOT SAFE TO PUBLISH\n' + [...new Set(leaks)].join('\n')); process.exit(1); }
console.log(`Safe: ${files.length} files and every commit message checked against ${secrets.length} private phrases and ${pieces.length} pieces of portrait.`);
