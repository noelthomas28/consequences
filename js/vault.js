// Locks and unlocks the register. Shared by the pages and by tools/register.mjs.
//
// Everything personal sits in one encrypted "box". The key to that box is random,
// and is itself locked once per accepted answer (the "slots"), so neither the
// answers nor the key ever appear in this code.

const text = new TextEncoder();
const untext = new TextDecoder();
const ROUNDS = 600000;

const toB64 = (bytes) => {
  let s = '';
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s);
};
const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const random = (n) => crypto.getRandomValues(new Uint8Array(n));
const importKey = (bytes) => crypto.subtle.importKey('raw', bytes, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function lock(key, bytes) {
  const iv = random(12);
  return { iv: toB64(iv), ct: toB64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, bytes)) };
}
const unlock = (key, { iv, ct }) => crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(iv) }, key, fromB64(ct));

async function keyFromAnswer(answer, kdf) {
  const base = await crypto.subtle.importKey('raw', text.encode(normalise(answer)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: fromB64(kdf.salt), iterations: kdf.rounds }, base, 256);
  return importKey(bits);
}

// Lower case, no punctuation, no accents on Latin letters. Malayalam vowel signs are kept, and
// the two ways a keyboard can type its "chillu" letters are treated as the same.
const CHILLU = { '\u0d23': '\u0d7a', '\u0d28': '\u0d7b', '\u0d30': '\u0d7c', '\u0d32': '\u0d7d', '\u0d33': '\u0d7e', '\u0d15': '\u0d7f' };
export function plain(words) {
  return words.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019]/g, '')
    .replace(/([\u0d23\u0d28\u0d30\u0d32\u0d33\u0d15])\u0d4d\u200d/g, (_, c) => CHILLU[c]).replace(/[\u200b-\u200d]/g, '')
    .toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}
// For the door: also forgives run-ups such as "it will..." and polite endings.
export function normalise(answer) {
  return plain(answer)
    .replace(/^((then|and|so|it|its|itll|that|thatll|this|whatever|what|you|youve|have|had|just|said|say|will|shall|would|must|is|are|going|gonna|to|be|definitely|surely|certainly|always|really|actually)\s+)+/, '')
    .replace(/(\s+(then|too|please|of course|for sure|one day))+$/, '');
}

export async function createVault(contents, answers) {
  const keyBytes = random(32);
  const kdf = { rounds: ROUNDS, salt: toB64(random(16)) };
  const slots = await Promise.all([...new Set(answers.map(normalise))]
    .map(async (a) => lock(await keyFromAnswer(a, kdf), keyBytes)));
  const key = toB64(keyBytes);
  return { key, vault: await reseal({ v: 1, kdf, slots }, key, contents) };
}

// Same locks, new contents.
export async function reseal(vault, key, contents) {
  const box = await lock(await importKey(fromB64(key)), text.encode(JSON.stringify(contents)));
  return { ...vault, box };
}

export async function openWithKey(vault, key) {
  return JSON.parse(untext.decode(await unlock(await importKey(fromB64(key)), vault.box)));
}

// Resolves to the key, or null when the answer fits none of the locks.
export async function keyFor(vault, answer) {
  if (!normalise(answer)) return null;
  const k = await keyFromAnswer(answer, vault.kdf);
  for (const slot of vault.slots) {
    try { return toB64(await unlock(k, slot)); } catch { /* not this one */ }
  }
  return null;
}

export const toBase64Text = (s) => toB64(text.encode(s));
export const fromBase64Text = (s) => untext.decode(fromB64(s.replace(/\s/g, '')));

// A short locked message that fits in a link, for reports sent from one family phone to another.
const toUrl = (b64) => b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const fromUrl = (s) => s.replace(/-/g, '+').replace(/_/g, '/');
export async function sealNote(key, contents) {
  const { iv, ct } = await lock(await importKey(fromB64(key)), text.encode(JSON.stringify(contents)));
  return `${toUrl(iv)}.${toUrl(ct)}`;
}
export async function openNote(key, note) {
  const [iv, ct] = note.split('.').map(fromUrl);
  return JSON.parse(untext.decode(await unlock(await importKey(fromB64(key)), { iv, ct })));
}
export const keyToUrl = toUrl;
export const keyFromUrl = (s) => { const b = fromUrl(s); return b + '='.repeat((4 - (b.length % 4)) % 4); };
