// Draws a regulation as an official notice, addressed to whoever broke it, for the family chat.
// The name is only ever drawn into the picture on this device.
import { inksFor, paintArt, pictureFor, INKS } from './posters.js';
import { capital, today } from './rules.js';

const W = 1080, H = 1350, M = 40, HEAD = 150, FOOT = 214, NIGHT = '#15233b', RED = '#d2321f', PAPER = '#f7f2e4';
const POSTER = '"Sofia Sans Extra Condensed", "Arial Narrow", sans-serif', TYPED = '"Courier Prime", Courier, monospace', OWN = '"Anek Malayalam", sans-serif';
const $ = (id) => document.getElementById(id);

function wrap(ctx, words, width) {
  const lines = [''];
  for (const w of words) {
    const longer = (lines.at(-1) + ' ' + w).trim();
    if (ctx.measureText(longer).width > width && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = longer;
  }
  return lines;
}
// The largest size at which the words fit the box, drawn from its middle.
function fill(ctx, text, own, x, y, w, h, most) {
  const words = (own ? text : text.toUpperCase()).split(/\s+/), high = own ? 1.25 : 0.94;
  let size = own ? most * 0.62 : most, lines;
  do {
    size -= 2;
    ctx.font = own ? `800 ${size}px ${OWN}` : `900 ${size}px ${POSTER}`;
    lines = wrap(ctx, words, w);
  } while (size > 20 && (lines.length * size * high > h || lines.some((l) => ctx.measureText(l).width > w)));
  ctx.textBaseline = 'middle';
  const top = y + (h - lines.length * size * high) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, top + (i + 0.54) * size * high));
}

export async function draw(rule, to, director, sealUrl) {
  const words = `${rule.saying} ${rule.original || ''} ${director.name}`;
  await Promise.all([`900 80px ${POSTER}`, `700 40px ${TYPED}`, `400 40px ${TYPED}`, `800 60px ${OWN}`].map((f) => document.fonts.load(f, words))).catch(() => {});
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d'), [top, low] = inksFor(rule.no);
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = NIGHT;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `900 92px ${POSTER}`;
  ctx.fillText('OFFICIAL NOTICE', M, 112);
  ctx.textAlign = 'right';
  ctx.font = `900 40px ${POSTER}`;
  ctx.fillText('DEPARTMENT OF CONSEQUENCES', W - M, 74);
  ctx.fillText(`REGULATION ${rule.no}`, W - M, 114);
  ctx.textAlign = 'left';

  const tall = (H - HEAD - FOOT) / 2, known = !!rule.outcome;
  const halves = [
    [top, rule.ownDeed || rule.deed, !!rule.ownDeed, pictureFor(rule.deed, rule.pictures?.[0])],
    known ? [low, rule.ownOutcome || rule.outcome, !!rule.ownOutcome, pictureFor(rule.outcome, rule.pictures?.[1])] : [low, 'Not yet disclosed', false, 'sealed'],
  ];
  halves.forEach(([inks, text, own, picture], i) => {
    const y = HEAD + i * tall, bare = picture === 'letters', size = tall * 0.8;
    ctx.fillStyle = inks.ground;
    ctx.fillRect(M, y, W - 2 * M, tall);
    if (bare) { ctx.fillStyle = inks.c; ctx.fillRect(M + 44, y + tall - 52, W - 2 * M - 88, 16); }
    else paintArt(ctx, picture, inks, i ? M + 30 : W - M - 30 - size, y + (tall - size) / 2, size);
    ctx.fillStyle = inks.text;
    const wide = bare ? W - 2 * M - 88 : W - 2 * M - size - 110;
    fill(ctx, capital(text), own, i && !bare ? M + size + 66 : M + 44, y + 30, wide, tall - (bare ? 100 : 60), 150);
  });
  // where the flap was
  ctx.fillStyle = '#e4cf9c';
  ctx.fillRect(M, HEAD + tall - 9, W - 2 * M, 18);

  const foot = H - FOOT;
  ctx.fillStyle = NIGHT;
  ctx.textBaseline = 'alphabetic';
  const line = (label, text, y) => {
    ctx.font = `400 32px ${TYPED}`;
    ctx.fillText(label, M, y);
    const own = /[\u0d00-\u0d7f]/.test(text);
    let size = 46;
    do { size -= 2; ctx.font = own ? `800 ${size}px ${OWN}` : `700 ${size}px ${TYPED}`; } while (size > 18 && ctx.measureText(text).width > 480);
    ctx.fillText(text, M + 250, y);
    ctx.fillRect(M + 250, y + 12, 490, 3);
  };
  // the stamp shows the date until her face takes its place
  const rows = [['Served on:', to || ''], ['By order of:', director.name]];
  if (sealUrl) rows.push(['Dated:', new Date(today() + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })]);
  rows.forEach(([label, text], i) => line(label, text, foot + (sealUrl ? 60 + i * 58 : 76 + i * 74)));
  await seal(ctx, W - M - 98, foot + 111, sealUrl);
  return c;
}

// The Department's seal. Her profile goes in the middle once there is one.
async function seal(ctx, x, y, url) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.16);
  ctx.globalCompositeOperation = 'multiply';
  ctx.strokeStyle = ctx.fillStyle = RED;
  for (const [r, w] of [[97, 6], [66, 3]]) { ctx.lineWidth = w; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); }
  ctx.font = `900 25px ${POSTER}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = 'DEPARTMENT OF CONSEQUENCES \u2022 ';
  [...words].forEach((ch, i) => { ctx.save(); ctx.rotate((i / words.length) * Math.PI * 2 - 2.6); ctx.fillText(ch, 0, -81); ctx.restore(); });
  const face = url && new Image();
  if (face) { face.src = url; await face.decode().catch(() => {}); }
  if (face?.naturalWidth) {
    ctx.beginPath(); ctx.arc(0, 0, 63, 0, 7); ctx.clip();
    ctx.drawImage(face, -63, -63, 126, 126);
  } else {
    ctx.font = `900 38px ${POSTER}`;
    ctx.fillText(new Date(today() + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).toUpperCase(), 0, -14);
    ctx.fillText(String(new Date().getFullYear()), 0, 22);
  }
  ctx.restore();
}

let url;
export function openNotices(director, hung) {
  const box = $('notice'), says = $('notice-says'), image = $('notice-image');
  let rule, file, turn = 0, pending;
  async function make() {
    const mine = ++turn, to = $('to').value.trim();
    const canvas = await draw(rule, to, director, hung.seal);
    const blob = await new Promise((r) => canvas.toBlob(r, 'image/jpeg', 0.92));
    if (mine !== turn) return;
    file = new File([blob], 'official notice.jpg', { type: 'image/jpeg' });
    if (url) URL.revokeObjectURL(url);
    url = URL.createObjectURL(blob);
    image.src = $('notice-save').href = url;
    image.alt = `Official notice${to ? ' for ' + to : ''}, under regulation ${rule.no}: ${rule.saying}`;
    let can = false;
    try { can = !!navigator.canShare?.({ files: [file] }); } catch { /* not here */ }
    $('notice-send').hidden = !can;
  }
  $('to').addEventListener('input', () => { clearTimeout(pending); pending = setTimeout(make, 250); });
  $('to').addEventListener('keydown', (e) => { if (e.key === 'Enter') e.target.blur(); });
  $('notice-close').onclick = () => box.close();
  $('notice-send').onclick = async () => {
    try { await navigator.share({ files: [file] }); box.close(); } catch (err) {
      if (err.name !== 'AbortError') says.textContent = "Your phone wouldn't share it. Save the picture and send that.";
    }
  };
  return (r) => {
    rule = r;
    says.textContent = '';
    $('to').value = '';
    image.removeAttribute('src');
    $('notice-send').hidden = true;
    box.showModal();
    make();
  };
}
