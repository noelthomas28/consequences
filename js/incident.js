// The incident desk: say what you did, and she issues the consequence. Only what is in the
// regulations is ever issued. Anything else is under review.
import { keen, capital } from './rules.js';
import { calm, el } from './visit.js';
import { art, ideas, pictureFor } from './pictures.js';

const $ = (id) => document.getElementById(id);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const REMARKS = [
  'A coincidence? The Department has abolished those.',
  'You were told. That concludes the investigation.',
  'The evidence is that she said so. Case closed.',
  'You may appeal. The appeal will be heard by the same person.',
  'Your cooperation is noted. It changes nothing.',
  'If nothing happens, that only means it is taking its time.',
];
const AGAIN = ['Second offence. The Department is not angry. It is delighted to be right again.', 'Third offence. Your family has been told. Nobody was surprised.', 'At this point, you are our best evidence.'];
const DEMANDS = ['Confess. The form is a formality.', 'Innocent people rarely visit this desk. Go on.', 'We already know. We would like to hear you say it.'];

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
  const offences = new Map(), slip = $('ruling');
  $('demand').textContent = DEMANDS[Math.floor(Math.random() * DEMANDS.length)];
  let remark = Math.floor(Math.random() * REMARKS.length), quiet = 3; // so it vouches for the first ruling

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
    if (!calm()) slip.animate([{ transform: 'translateY(16px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 340, easing: 'cubic-bezier(.2,.8,.2,1)' });
    slip.focus({ preventScroll: true });
    slip.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  // The clerk comes along on the ruling: on a phone, its place at the desk has scrolled away by then.
  const remarks = (words) => el('div', { class: 'says-so' }, el('div', { class: 'clerk' }, art('lizard', 'square')), el('p', { class: 'bubble remark' }, words));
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
      remarks(times ? AGAIN[Math.min(times - 1, AGAIN.length - 1)] : r.outcome ? REMARKS[remark++ % REMARKS.length] : 'We strongly advise against finding out.'),
      el('div', { class: 'do' }, el('button', { type: 'button', class: 'primary', onclick: () => serve(r) }, 'Serve this notice'), again()));
    if (r.outcome) witness(stamps);
  }
  function review(said) {
    issue(
      heading('Under review'),
      el('p', { class: 'said' }, 'You reported: ', el('q', {}, said)),
      el('p', { class: 'verdict' }, 'No regulation covers this. Yet.'),
      el('div', { class: 'stamps' }, el('span', { class: 'stamp' }, 'Under review')),
      remarks('Do not look so relieved. If she has ever said anything about it, report it, and we will be right about that too.'),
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
  const choice = (r, said) => {
    const picture = pictureFor(r.deed, r.pictures?.[0]);
    return el('button', { type: 'button', onclick: () => rule(r, said) }, picture === 'letters' ? el('b', {}, r.no) : art(picture), el('span', {}, capital(r.ownDeed || r.deed)));
  };

  $('confess').addEventListener('submit', (e) => {
    e.preventDefault();
    const said = $('deed').value.trim();
    if (!said) { $('deed-says').textContent = 'Silence is also a confession, but we need the details.'; $('deed').focus(); return; }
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

  // Phones only let a page make a sound if it asks during a tap, and the lizard calls a moment later.
  for (const touch of ['click', 'keydown']) $('incident').addEventListener(touch, wake, true);

  // The clerk is always at the desk, but only vouches for a ruling if a regulation says it can.
  const official = witnessed && rules.some((r) => r.witness);

  function witness(stamps) {
    if (!official) return;
    if (Math.random() > 0.3 && quiet < 3) { quiet++; return; }
    quiet = 0;
    setTimeout(() => {
      if (!stamps.isConnected) return;
      chirp();
      const mark = el('span', { class: 'stamp green' }, witnessed);
      stamps.append(mark);
      const clerk = slip.querySelector('.clerk');
      clerk.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' }); // moves only if it is off the screen
      clerk.classList.add('speaking');
      if (!calm()) mark.animate([{ transform: 'scale(1.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 220, delay: 500, fill: 'backwards', easing: 'ease-in' });
    }, calm() ? 0 : 900);
  }
}

// A house lizard's call: a run of short, dry clicks.
let sound;
function wake() {
  try {
    sound ||= new (window.AudioContext || window.webkitAudioContext)();
    if (sound.state !== 'running') sound.resume().catch(() => {});
  } catch { /* a quiet lizard is still a lizard */ }
}
function chirp() {
  try {
    wake();
    const start = sound.currentTime + 0.05;
    for (let i = 0; i < 7; i++) {
      const t = start + i * 0.115, osc = sound.createOscillator(), vol = sound.createGain(), band = sound.createBiquadFilter();
      osc.type = 'square';
      osc.frequency.setValueAtTime(2500, t);
      osc.frequency.exponentialRampToValueAtTime(1300, t + 0.035);
      band.type = 'bandpass'; band.frequency.value = 2100; band.Q.value = 2.5;
      vol.gain.setValueAtTime(0.0001, t);
      vol.gain.exponentialRampToValueAtTime(0.5 - i * 0.035, t + 0.004);
      vol.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      osc.connect(band).connect(vol).connect(sound.destination);
      osc.start(t); osc.stop(t + 0.06);
    }
  } catch { /* a quiet lizard is still a lizard */ }
}
