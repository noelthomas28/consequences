// Draws a regulation as an official notice, addressed to whoever broke it, for the family chat.
// The name is only ever drawn into the picture on this device.
import { picture, pictureFor } from './pictures.js';
import { capital, today } from './rules.js';

const W = 1080, H = 1350, M = 48, INK = '#26221c', QUIET = '#57524a', CLAY = '#a84b2a', LINE = '#dcd9cf', RED = '#b8321f';
const SERIF = '"Source Serif 4", Georgia, serif', PLAIN = 'Figtree, "Helvetica Neue", Arial, sans-serif', OWN = '"Anek Malayalam", sans-serif';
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
  const words = text.split(/\s+/), high = own ? 1.4 : 1.16;
  let size = own ? most * 0.8 : most, lines;
  do {
    size -= 2;
    ctx.font = own ? `700 ${size}px ${OWN}` : `600 ${size}px ${SERIF}`;
    lines = wrap(ctx, words, w);
  } while (size > 18 && (lines.length * size * high > h || lines.some((l) => ctx.measureText(l).width > w)));
  ctx.textBaseline = 'middle';
  const top = y + (h - lines.length * size * high) / 2;
  lines.forEach((l, i) => ctx.fillText(l, x, top + (i + 0.5) * size * high));
}
const box = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

export async function draw(rule, to, director, sealUrl) {
  const words = `${rule.saying} ${rule.original || ''} ${director.name}`;
  await Promise.all([`600 80px ${SERIF}`, `400 40px ${PLAIN}`, `700 40px ${PLAIN}`, `700 60px ${OWN}`].map((f) => document.fonts.load(f, words))).catch(() => {});
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fbfaf6';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = INK;
  ctx.textBaseline = 'alphabetic';
  ctx.font = `600 76px ${SERIF}`;
  ctx.fillText('Official notice', M, 116);
  ctx.textAlign = 'right';
  ctx.font = `700 29px ${PLAIN}`;
  ctx.fillText('Department of Consequences', W - M, 82);
  ctx.fillStyle = QUIET;
  ctx.font = `400 29px ${PLAIN}`;
  ctx.fillText(`Regulation ${rule.no}`, W - M, 120);
  ctx.textAlign = 'left';

  const tall = 460, known = !!rule.outcome;
  const halves = [
    [rule.ownDeed || rule.deed, !!rule.ownDeed, pictureFor(rule.deed, rule.pictures?.[0]), INK],
    known ? [rule.ownOutcome || rule.outcome, !!rule.ownOutcome, pictureFor(rule.outcome, rule.pictures?.[1]), CLAY] : ['Not yet disclosed. Be afraid in general.', false, 'sealed', CLAY],
  ];
  for (const [i, [text, own, name, colour]] of halves.entries()) {
    const y = 160 + i * (tall + 24), bare = name === 'letters', size = tall - 36;
    box(ctx, M, y, W - 2 * M, tall, 34);
    ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.stroke();
    if (!bare) {
      const image = await picture(name), side = Math.min(image.naturalWidth, image.naturalHeight);
      ctx.save();
      box(ctx, M + 18, y + 18, size, size, 22);
      ctx.clip();
      ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, M + 18, y + 18, size, size);
      ctx.restore();
    }
    ctx.fillStyle = colour;
    const x = M + (bare ? 50 : size + 58);
    fill(ctx, capital(text), own, x, y + 30, W - M - 40 - x, tall - 60, 84);
  }

  const foot = 1112 + 40;
  ctx.textBaseline = 'alphabetic';
  // the seal shows the date until her face takes its place
  const rows = [['Served on', to || ''], ['By order of', director.name]];
  if (sealUrl) rows.push(['Dated', new Date(today() + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })]);
  rows.forEach(([label, text], i) => {
    const y = foot + (sealUrl ? 38 + i * 56 : 56 + i * 68), own = /[\u0d00-\u0d7f]/.test(text);
    ctx.fillStyle = QUIET;
    ctx.font = `400 30px ${PLAIN}`;
    ctx.fillText(label, M, y);
    ctx.fillStyle = INK;
    let size = 42;
    do { size -= 2; ctx.font = own ? `700 ${size}px ${OWN}` : `600 ${size}px ${SERIF}`; } while (size > 18 && ctx.measureText(text).width > 510);
    ctx.fillText(text, M + 190, y);
    ctx.fillStyle = LINE;
    ctx.fillRect(M + 190, y + 13, 520, 2);
  });
  await seal(ctx, W - M - 98, foot + 84, sealUrl);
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
  ctx.font = `700 19px ${PLAIN}`;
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
    ctx.font = `700 29px ${PLAIN}`;
    ctx.fillText(new Date(today() + 'T00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }).toUpperCase(), 0, -14);
    ctx.fillText(String(new Date().getFullYear()), 0, 22);
  }
  ctx.restore();
}

let url;
export function openNotices(director, hung) {
  const dialog = $('notice'), says = $('notice-says'), image = $('notice-image');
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
  $('notice-close').onclick = () => dialog.close();
  $('notice-send').onclick = async () => {
    try { await navigator.share({ files: [file] }); dialog.close(); } catch (err) {
      if (err.name !== 'AbortError') says.textContent = "Your phone wouldn't share it. Save the picture and send that.";
    }
  };
  return (r) => {
    rule = r;
    says.textContent = '';
    $('to').value = '';
    image.removeAttribute('src');
    $('notice-send').hidden = true;
    dialog.showModal();
    make();
  };
}
