// The incident desk: say what you did, and she issues the consequence. Only what is in the
// regulations is ever issued. Anything else is under review.
import { keen, capital } from './rules.js';
import { calm, el } from './visit.js';
import { art, ideas, pictureFor } from './posters.js';

const $ = (id) => document.getElementById(id);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const REMARKS = [
  'You were told.',
  'No further questions. The Department has none.',
  'Ignorance of a regulation has never helped anyone.',
  'Appeals may be made to the Director, at your own risk.',
  'Your cooperation is noted. It changes nothing.',
];
const AGAIN = ['This is your second offence under this regulation.', 'A third offence. Your family will be informed.', 'The Department is no longer surprised.'];

// How well each regulation fits. A word they share counts double; a shared idea counts once.
export function fit(said, rules) {
  const words = keen(said), about = ideas(said);
  return rules.map((rule) => {
    const its = keen(`${rule.deed} ${rule.ownDeed}`);
    const same = [...words].filter((w) => its.has(w)).length;
    const near = [...ideas(rule.deed)].filter((i) => about.has(i)).length;
    return { rule, same, score: same * 2 + near };
  }).filter((x) => x.score).sort((a, b) => b.score - a.score);
}

export function openIncidents(rules, witnessed, serve, report) {
  const offences = new Map(), slip = $('ruling'), lizard = $('lizard');
  let remark = Math.floor(Math.random() * REMARKS.length), quiet = 0;

  const count = () => {
    let n = 1;
    try { n = Number(localStorage.getItem('consequences.cases') || 0) + 1; localStorage.setItem('consequences.cases', n); } catch { n = [...offences.values()].reduce((a, b) => a + b, 0) + 1; }
    return n;
  };
  const again = () => el('button', { type: 'button', class: 'plain', onclick: () => { slip.hidden = true; $('confess').hidden = false; $('deed').value = ''; $('deed').focus(); } }, 'Report something else');
  function issue(...nodes) {
    slip.replaceChildren(...nodes.filter(Boolean));
    slip.hidden = false;
    $('confess').hidden = true;
    document.activeElement?.blur();
    if (!calm()) slip.animate([{ transform: 'translateY(-40px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
    slip.focus({ preventScroll: true });
    slip.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  const heading = (what) => el('p', { class: 'case' }, el('span', {}, `Case ${count()}`), el('span', {}, new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })), el('b', {}, what));

  function rule(r, said) {
    const times = offences.get(r.id) || 0;
    offences.set(r.id, times + 1);
    const stamps = el('div', { class: 'stamps' }, el('span', { class: 'stamp' }, r.outcome ? 'Issued' : 'Noted'));
    issue(
      heading(`Regulation ${r.no} applies`),
      said && el('p', { class: 'said' }, 'You reported: ', el('q', {}, said)),
      el('p', { class: 'rule' }, r.ownDeed ? el('span', { lang: 'ml' }, r.ownDeed) : capital(r.deed)),
      el('p', { class: 'verdict' }, r.outcome ? (r.ownOutcome ? el('span', { lang: 'ml' }, r.ownOutcome) : capital(r.outcome)) : 'The consequence has not yet been disclosed.'),
      r.ownOutcome && el('p', { class: 'rule' }, capital(r.outcome)),
      stamps,
      el('p', { class: 'remark' }, times ? AGAIN[Math.min(times - 1, AGAIN.length - 1)] : r.outcome ? REMARKS[remark++ % REMARKS.length] : 'The Department recommends not waiting to find out.'),
      el('div', { class: 'do' }, el('button', { type: 'button', class: 'primary', onclick: () => serve(r) }, 'Serve this notice'), again()));
    if (r.outcome) witness(stamps);
  }
  function review(said) {
    issue(
      heading('Under review'),
      el('p', { class: 'said' }, 'You reported: ', el('q', {}, said)),
      el('p', { class: 'verdict' }, 'No regulation covers this.'),
      el('p', { class: 'remark' }, 'That does not mean it is allowed. If she has ever said anything about it, the Department would like to know.'),
      el('div', { class: 'stamps' }, el('span', { class: 'stamp night' }, 'Under review')),
      el('div', { class: 'do' }, el('button', { type: 'button', class: 'primary', onclick: () => report() }, 'Report a saying'), again()));
  }
  function which(found, said) {
    slip.replaceChildren(
      el('p', { class: 'said' }, 'You reported: ', el('q', {}, said)),
      el('p', { class: 'verdict small' }, found.length > 1 ? 'Which of these was it?' : 'Was it this?'),
      el('div', { class: 'choices' }, ...found.map(({ rule: r }) => choice(r, said)),
        el('button', { type: 'button', onclick: () => review(said) }, el('span', {}, found.length > 1 ? 'None of these' : 'No, something else'))));
    slip.hidden = false;
    $('confess').hidden = true;
    slip.focus({ preventScroll: true });
    slip.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  const PALE = { a: '#fffdf5', b: '#15233b', c: '#d2321f' };
  const choice = (r, said) => {
    const picture = pictureFor(r.deed, r.pictures?.[0]);
    return el('button', { type: 'button', onclick: () => rule(r, said) }, picture === 'letters' ? el('b', {}, r.no) : art(picture, PALE), el('span', {}, capital(r.ownDeed || r.deed)));
  };

  $('confess').addEventListener('submit', (e) => {
    e.preventDefault();
    const said = $('deed').value.trim();
    if (!said) { $('deed-says').textContent = 'The Department needs to know what you did. It may already.'; $('deed').focus(); return; }
    $('deed-says').textContent = '';
    const found = fit(said, rules);
    if (!found.length) return review(said);
    if (found[0].same && found[0].score > (found[1]?.score || 0)) return rule(found[0].rule, said);
    which(found.slice(0, 3), said);
  });
  $('deed').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); $('confess').requestSubmit(); } });
  const offer = rules.length > 5 ? shuffle([...rules]).slice(0, 5) : rules;
  $('usual').hidden = !rules.length;
  $('usual').querySelector('.choices').replaceChildren(...offer.map((r) => choice(r, '')));

  /* ---------- the resident lizard ---------- */

  // It lives on the wall whatever happens, but only vouches for a ruling if a regulation says it can.
  const official = witnessed && rules.some((r) => r.witness);
  const spots = [[84, 12, 24], [90, 48, -12], [6, 16, 150], [8, 52, 40], [80, 26, 200]];
  let at = 0;
  const settle = () => { const [x, y, turn] = spots[at]; lizard.style.cssText = `left:${x}%;top:${y}%;--turn:${turn}deg`; };
  lizard.append(art('lizard', { a: '#3d5a49', b: '#c3d6c2', c: 'transparent' }));
  settle();
  if (!calm()) setInterval(() => { if (!$('incident').hidden && !document.hidden) { at = (at + 1 + Math.floor(Math.random() * (spots.length - 1))) % spots.length; settle(); } }, 14000);

  function witness(stamps) {
    if (!official) return;
    if (Math.random() > 0.3 && quiet < 3) { quiet++; return; }
    quiet = 0;
    setTimeout(() => {
      if (!stamps.isConnected) return;
      chirp();
      lizard.classList.add('speaking');
      setTimeout(() => lizard.classList.remove('speaking'), 1400);
      const mark = el('span', { class: 'stamp green' }, witnessed);
      stamps.append(mark);
      if (!calm()) mark.animate([{ transform: 'rotate(3deg) scale(1.7)', opacity: 0 }, { transform: 'rotate(3deg) scale(1)', opacity: 1 }], { duration: 220, delay: 500, fill: 'backwards', easing: 'ease-in' });
    }, calm() ? 0 : 900);
  }
}

// A house lizard's call: a run of short, dry clicks.
let sound;
function chirp() {
  try {
    sound ||= new (window.AudioContext || window.webkitAudioContext)();
    sound.resume();
    const start = sound.currentTime + 0.05;
    for (let i = 0; i < 7; i++) {
      const t = start + i * 0.115, osc = sound.createOscillator(), vol = sound.createGain(), band = sound.createBiquadFilter();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2500, t);
      osc.frequency.exponentialRampToValueAtTime(1300, t + 0.035);
      band.type = 'bandpass'; band.frequency.value = 2100; band.Q.value = 2.5;
      vol.gain.setValueAtTime(0.0001, t);
      vol.gain.exponentialRampToValueAtTime(0.16 - i * 0.012, t + 0.004);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      osc.connect(band).connect(vol).connect(sound.destination);
      osc.start(t); osc.stop(t + 0.06);
    }
  } catch { /* a quiet lizard is still a lizard */ }
}
