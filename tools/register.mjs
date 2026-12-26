// Works on the encrypted register from this folder. data/register.json is the one true
// copy; private/ only holds a readable working copy and is never published.
//
//   node tools/register.mjs open     unlock into private/register.json
//   node tools/register.mjs seal     lock private/register.json and private/portraits/ again
//   node tools/register.mjs relock   the same, but with new locks from private/answers.json (every device must answer the door again)
//   node tools/register.mjs add '{"saying":"...","original":"...","reason":"...","caught":"..."}'
//
// `add` guesses where the consequence starts and shows you. If it guessed wrong, pass "turn":
// the position of the word it starts at, counting from 0, or null if she doesn't say.
// Once the site is published, always `git pull` first: sayings may have been added from the phone.
import { readFile, writeFile, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createVault, reseal, openWithKey, keyFor } from '../js/vault.js';
import { guessTurn, halves, today } from '../js/rules.js';

const at = (p) => new URL('../' + p, import.meta.url);
const read = async (p) => JSON.parse(await readFile(at(p), 'utf8'));
const write = (p, v, gap) => writeFile(at(p), JSON.stringify(v, null, gap) + '\n');
const [command, arg] = process.argv.slice(2);
const TYPES = { webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg' };
const PORTRAITS = ['director', 'desk', 'seal'];

async function key(vault) {
  if (existsSync(at('private/key.txt'))) return (await readFile(at('private/key.txt'), 'utf8')).trim();
  const k = await keyFor(vault, process.env.ANSWER || '');
  if (!k) throw new Error('No private/key.txt. Set ANSWER to the end of the sentence on the door.');
  await writeFile(at('private/key.txt'), k + '\n');
  return k;
}
async function open() {
  const vault = await read('data/register.json');
  const contents = await openWithKey(vault, await key(vault));
  await write('private/register.json', contents, 2);
  return contents;
}
async function seal(contents, fresh) {
  if (existsSync(at('data/register.json')) && !fresh) {
    const vault = await read('data/register.json');
    await write('data/register.json', await reseal(vault, await key(vault), contents));
  } else {
    const made = await createVault(contents, await read('private/answers.json'));
    await writeFile(at('private/key.txt'), made.key + '\n');
    await write('data/register.json', made.vault);
  }
  await write('private/register.json', contents, 2);
  console.log(`Sealed ${contents.rules.length} regulation(s), ${await sealPortraits(fresh)}.`);
}
// The portraits are locked with the same key but kept apart, so that saving from a phone never
// has to carry them, and data/register.json stays under GitHub's 1 MB limit.
async function sealPortraits(fresh) {
  const portraits = {};
  if (existsSync(at('private/portraits'))) {
    for (const f of (await readdir(at('private/portraits'))).sort()) {
      const [name, ext] = f.split('.');
      if (PORTRAITS.includes(name) && TYPES[ext]) portraits[name] = { type: TYPES[ext], data: (await readFile(at('private/portraits/' + f))).toString('base64') };
    }
  }
  const k = await key(await read('data/register.json')), count = Object.keys(portraits).length;
  if (existsSync(at('data/portraits.json')) && !fresh) {
    const hung = await openWithKey(await read('data/portraits.json'), k);
    if (JSON.stringify(hung) === JSON.stringify(portraits)) return `${count} portrait(s) unchanged`;
    if (!count && Object.keys(hung).length) return 'portraits left as they were (none in private/portraits)';
  }
  await write('data/portraits.json', await reseal({ v: 1 }, k, portraits));
  return `${count} portrait(s) hung`;
}

if (command === 'open') console.log(`Opened ${(await open()).rules.length} regulation(s) into private/register.json`);
else if (command === 'seal') await seal(await read('private/register.json'));
else if (command === 'relock') await seal(await read('private/register.json'), true);
else if (command === 'add') {
  const r = JSON.parse(arg);
  if (!r.saying?.trim()) throw new Error('A saying is required.');
  if (r.turn === undefined) r.turn = guessTurn(r.saying);
  const contents = await open();
  contents.rules.push({ id: crypto.randomUUID().slice(0, 8), original: '', reason: '', caught: '', pictures: [], added: today(), ...r });
  await seal(contents);
  const h = halves(r);
  console.log(`Deed: ${h.deed}\nConsequence: ${h.outcome || '(not known)'}`);
} else console.log('Use: open | seal | relock | add');
