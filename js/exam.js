// The examination: a deed, and up to four real consequences. Only opened once there are four to choose from.
import { shown } from './rules.js';
import { calm, el } from './visit.js';
import { poster } from './posters.js';

const $ = (id) => document.getElementById(id);
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const GRADES = [
  [1, 'Deputy Director', 'Full marks. You have stopped asking why. Excellent.'],
  [0.6, 'Senior clerk', 'You are certain about most things. Continue until nobody can reason with you.'],
  [0.3, 'Junior clerk', 'You hesitated. We saw it.'],
  [0, 'Member of the public', 'You appear to have used logic. Return to the regulations at once.'],
];

export function openExam(rules, director) {
  const length = Math.min(6, rules.length);
  let deck = [], round, at, right;
  function start() {
    // Work through every regulation before any comes round again.
    if (deck.length < length) deck = [...deck, ...shuffle(rules.filter((r) => !deck.includes(r)))];
    round = deck.splice(0, length);
    at = right = 0;
    ask();
  }
  function show(...nodes) {
    $('paper').replaceChildren(...nodes);
    if (!calm()) $('paper').animate([{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function ask() {
    const rule = round[at], sheet = poster(rule, { locked: true });
    const answers = new Map([[shown(rule), rule]]);
    for (const r of shuffle([...rules])) if (answers.size < 4 && !answers.has(shown(r))) answers.set(shown(r), r);
    const says = el('p', { class: 'mark', role: 'status' });
    const next = el('button', { type: 'button', class: 'primary', hidden: true, onclick: () => { at++; if (at < length) ask(); else finish(); scrollTo({ top: 0, behavior: 'instant' }); } }, at + 1 < length ? 'Next question' : 'See your result');
    const buttons = shuffle([...answers.keys()]).map((outcome) => el('button', { type: 'button', class: 'answer', onclick: (e) => mark(e.currentTarget, outcome) },
      el('span', answers.get(outcome).ownOutcome ? { lang: 'ml' } : {}, outcome)));
    function mark(button, outcome) {
      const correct = outcome === shown(rule);
      if (correct) right++;
      for (const b of buttons) { b.disabled = true; if (b.textContent === shown(rule)) b.classList.add('correct'); }
      if (!correct) button.classList.add('wrong');
      says.textContent = correct ? 'Correct. No thinking was detected.' : 'Incorrect. The right answer is in green, where it always was.';
      sheet.lift(true);
      next.hidden = false;
      next.focus({ preventScroll: true });
      next.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
    }
    show(sheet, el('div', { class: 'paper' },
      el('p', { class: 'case' }, el('span', {}, `Question ${at + 1} of ${length}`)),
      el('h2', {}, 'And then what?'),
      el('div', { class: 'answers' }, ...buttons), says, next));
  }
  function finish() {
    const [, grade, line] = GRADES.find(([n]) => right / length >= n);
    show(el('div', { class: 'paper result' },
      el('p', { class: 'case' }, el('span', {}, 'Result of examination'), el('span', {}, `${right} of ${length} correct`)),
      el('h2', {}, grade),
      el('p', {}, line),
      right === length && el('p', {}, `The final decision rests, as ever, with ${director.name}.`),
      el('div', { class: 'stamps' }, el('span', { class: 'stamp ' + (right / length >= 0.6 ? 'green' : '') }, right / length >= 0.6 ? 'Passed' : 'Resit')),
      el('button', { type: 'button', class: 'primary', onclick: start }, 'Sit it again')));
  }
  start();
}
