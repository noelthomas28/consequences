// Puts pictures made elsewhere on the site in place of the drawings.
// Save each one in private/pictures/ under the name its prompt gives, then: node tools/pictures.mjs
// Taking one out of that folder and running this again brings the drawing back.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pictures } from '../js/pictures.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), from = path.join(root, 'private/pictures'), to = path.join(root, 'assets/pictures');
mkdirSync(from, { recursive: true });
const found = new Map(), strange = [];
for (const f of readdirSync(from)) {
  const [, name, type] = f.match(/^(.+)\.(\w+)$/) || [];
  if (f.startsWith('.')) continue;
  if (pictures.includes(name?.toLowerCase()) && /^(png|jpe?g|webp)$/i.test(type)) found.set(name.toLowerCase(), f); else strange.push(f);
}
rmSync(to, { recursive: true, force: true });
if (found.size) mkdirSync(to, { recursive: true });
let size = 0;
for (const [name, f] of found) {
  const out = path.join(to, name + '.webp');
  execFileSync('cwebp', ['-quiet', '-q', '80', '-metadata', 'none', '-resize', '960', '0', path.join(from, f), '-o', out]);
  size += statSync(out).size;
}
const names = pictures.filter((p) => found.has(p));
writeFileSync(path.join(root, 'js/made.js'), `// Pictures made elsewhere, which replace the drawings in pictures.js. Written by tools/pictures.mjs.\nexport const MADE = [${names.map((n) => `'${n}'`).join(', ')}];\n`);
console.log(`${names.length} of ${pictures.length} pictures replace a drawing (${Math.round(size / 1024)} KB).`);
if (strange.length) console.log('Not used, because the name matches no picture: ' + strange.join(', '));
