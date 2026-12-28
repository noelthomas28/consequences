// A regulation as a card: the picture, then the words under it, then the consequence once it is opened.
// Each has a row of its own, so words and pictures can never share a space.
import { capital } from './rules.js';
import { el, calm } from './visit.js';
import { art, pictureFor } from './pictures.js';

const REMARKS = [
  'Science raised some concerns. Science was not invited.',
  'Cause, then effect. The Department sees no gap between them.',
  'Proven many times, by people who already agreed.',
  'An independent review was offered. We declined it on your behalf.',
  'Do not ask how one leads to the other. It does. Move along.',
  'There is no evidence against this. We looked in our own drawer.',
];
const sizeOf = (t) => (t.length < 28 ? 's' : t.length < 90 ? 'm' : t.length < 170 ? 'l' : 'xl');

// One half: the picture, and the words below it. Her own wording comes first when we have it.
function half(kind, text, own, picture, tag, ...more) {
  const main = own || text;
  return el('div', { class: `half ${kind} ${sizeOf(main)}` },
    picture !== 'letters' && art(picture, 'wide'),
    ...more,
    el(tag, own ? { class: 'main', lang: 'ml' } : { class: 'main' }, capital(main)),
    own && el('p', { class: 'english' }, capital(text)));
}
export function lowerHalf(rule) {
  const node = rule.outcome
    ? half('outcome', rule.outcome, rule.ownOutcome, pictureFor(rule.outcome, rule.pictures?.[1]), 'p')
    : half('outcome unknown', 'Not yet disclosed.', '', 'sealed', 'p');
  node.append(el('p', { class: 'aside' }, rule.outcome ? REMARKS[(rule.no - 1) % REMARKS.length] : 'Be afraid in general.'));
  return node;
}
// The whole card. card.lift(true) opens the second half; `changed` hears about it.
// `locked` leaves out the button, for the examination and the staff desk.
export function poster(rule, { tag = 'h3', locked = false, changed = () => {} } = {}) {
  const lower = lowerHalf(rule);
  lower.hidden = true;
  const ask = /else|otherwise/.test(rule.link) ? 'Or else what?' : 'And then what?';
  const more = locked ? null : el('button', { type: 'button', class: 'more', 'aria-expanded': 'false' }, ask);
  const node = el('article', { class: 'card' },
    half('deed', rule.deed, rule.ownDeed, pictureFor(rule.deed, rule.pictures?.[0]), tag, el('p', { class: 'no' }, `Regulation ${rule.no}`)),
    more, lower);
  node.lift = (open = lower.hidden) => {
    if (open !== lower.hidden) return;
    lower.hidden = !open;
    node.classList.toggle('up', open);
    if (more) { more.setAttribute('aria-expanded', String(open)); more.textContent = open ? 'Cover it up again' : ask; }
    changed(open);
    if (open && !calm()) lower.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: 'ease-out' }); // it never slides: that would carry the picture over the words
  };
  more?.addEventListener('click', () => node.lift());
  return node;
}
