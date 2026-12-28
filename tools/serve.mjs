// Local preview: `node tools/serve.mjs`, then open http://localhost:4273
//
// It also stands in for GitHub: on localhost the staff form saves here, in memory
// only, so trying things out never touches the real site. The dummy token is
// "test-token". Restart, or open /__samples?n=0, to go back to the real register;
// /__samples?n=100 fills the page with rules plainly marked as samples (n=1 leaves only the first).
// Add &portraits to hang stand-in portraits.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openWithKey, reseal } from '../js/vault.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT || 4273);
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
};
const file = 'data/register.json';
const api = '/api/repos/noelthomas28/consequences';
let kept = null, faces = null;
const current = async () => kept ?? readFile(path.join(root, file), 'utf8');
const sha = (s) => createHash('sha1').update(s).digest('hex');

// Samples are labelled as samples. Never make them sound like something she might say.
const SAMPLES = [
  { saying: 'Sample rule: if this, then that.', turn: 4 },
  { saying: 'Sample.', turn: null },
  { saying: 'Sample rule about an umbrella and a clock, or else there will be a sample consequence.', turn: 8, original: '\u0d05\u0d05 \u0d06\u0d06 \u0d07\u0d07 \u0d08\u0d08 \u0d09\u0d09 \u0d0a\u0d0a', originalTurn: 3, reason: 'A sample reason.', caught: 'Sample Person, twice' },
  { saying: 'If a sample rule goes on for a very long time, because there was a great deal to say about it and nobody at the table felt able to interrupt before the end of the sentence, then the sample consequence will also go on for a very long time, and the card must still have room for every word of it.', turn: 36 },
];
const face = (w, h) => ({ type: 'image/svg+xml', data: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><path fill="#8aa" d="M${w * 0.1} ${h}V${h * 0.2}h${w * 0.8}V${h}z"/><text x="50%" y="60%" font-size="${w / 9}" text-anchor="middle">Sample</text></svg>`).toString('base64') });
async function samples(n, portraits) {
  kept = faces = null;
  if (portraits) faces = JSON.stringify(await reseal({ v: 1 }, (await readFile(path.join(root, 'private/key.txt'), 'utf8')).trim(), { director: face(800, 1000), desk: face(1000, 800), seal: face(600, 600) }));
  if (n < 1) return;
  const vault = JSON.parse(await current()), key = (await readFile(path.join(root, 'private/key.txt'), 'utf8')).trim();
  const c = await openWithKey(vault, key);
  c.rules = c.rules.slice(0, n);
  for (let i = 0; c.rules.length < n; i++) {
    const s = SAMPLES[i % 4], extra = i > 3 ? ` Sample ${i}.` : '';
    c.rules.push({ id: 'sample' + i, original: '', reason: '', caught: '', pictures: [], added: '2020-01-01', ...s, saying: s.saying + extra });
  }
  kept = JSON.stringify(await reseal(vault, key, c));
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  const send = (code, body, type = 'application/json') => {
    res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
  };
  let p = path.posix.normalize(decodeURIComponent(url.pathname));
  try {
    if (p === '/__samples') { await samples(Number(url.searchParams.get('n')), url.searchParams.has('portraits')); return send(200, 'ok', 'text/plain'); }
    if (p.startsWith('/api/')) {
      if (req.headers.authorization !== 'Bearer test-token') return send(401, { message: 'Bad credentials' });
      if (p === api) return send(200, { permissions: { push: true } });
      if (p !== `${api}/contents/${file}`) return send(404, { message: 'Not Found' });
      const now = await current();
      if (req.method === 'GET') return send(200, { sha: sha(now), content: Buffer.from(now).toString('base64') });
      let raw = '';
      for await (const chunk of req) raw += chunk;
      const body = JSON.parse(raw);
      if (body.sha !== sha(now)) return send(409, { message: 'does not match' });
      kept = Buffer.from(body.content, 'base64').toString('utf8');
      return send(200, { content: { sha: sha(kept) } });
    }
    if (p.endsWith('/')) p += 'index.html';
    if (/^\/(private|\.)/.test(p)) throw new Error('not served');
    if (p === '/data/portraits.json' && faces) return send(200, faces);
    send(200, p === '/' + file ? await current() : await readFile(path.join(root, p)), types[path.extname(p)] || 'application/octet-stream');
  } catch (err) {
    send(404, 'Not found', 'text/plain');
  }
}).listen(port, () => console.log(`Department preview on http://localhost:${port}`));
