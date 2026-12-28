// What a regulation is: one saying, word for word, and the place where its consequence starts.
// Nothing here changes her words. It only finds the two halves.
import { plain } from './vault.js';

const LINK = /^(or else|or|otherwise|then)\b[\s,:]*/i;
const LINK_END = /[\s,;:]*\b(or else|or|otherwise|then)?[\s,;:.\u2026]*$/i;
export const wordsOf = (saying) => saying.trim().split(/\s+/).filter(Boolean);

// { deed, link, outcome }: 'Do not X', 'or else', 'Y will happen.' The outcome is '' when it isn't known.
export function halves({ saying, turn }) {
  const words = wordsOf(saying);
  if (!turn || turn >= words.length) return { deed: saying.trim(), link: '', outcome: '' };
  const first = words.slice(0, turn).join(' '), second = words.slice(turn).join(' ');
  const link = (second.match(LINK) || first.match(LINK_END) || [])[1] || '';
  return { deed: first.replace(LINK_END, ''), link: link.toLowerCase(), outcome: second.replace(LINK, '') };
}

// A first guess at where the consequence starts, for the form. She can always be split elsewhere.
export function guessTurn(saying) {
  const words = wordsOf(saying), low = words.map((w) => plain(w));
  for (let i = 1; i < low.length - 1; i++) {
    if (low[i] === 'otherwise' || (low[i] === 'or' && low[i + 1] === 'else') || (low[i] === 'then' && /,$/.test(words[i - 1]))) return i;
  }
  if (/^(if|when|whenever|whoever|anyone)$/.test(low[0])) {
    const comma = words.findIndex((w, i) => i > 0 && i < words.length - 1 && /,$/.test(w));
    if (comma > 0) return comma + 1;
  }
  const or = low.indexOf('or');
  return or > 1 && /,$/.test(words[or - 1]) ? or : null;
}

// Adds each regulation's number and halves once, so every room agrees on them.
// Her own wording is only printed on a half when we know where it splits; otherwise it would
// give the consequence away before the card is opened, so it waits in the file underneath.
export const numbered = (rules) => rules.map((r, i) => {
  const h = halves(r), own = (r.original || '').trim();
  const mine = own && r.originalTurn ? halves({ saying: own, turn: r.originalTurn }) : null;
  return { ...r, no: i + 1, ...h, ownDeed: mine ? mine.deed : h.outcome ? '' : own, ownOutcome: mine && h.outcome ? mine.outcome : '' };
});
export const known = (rules) => rules.filter((r) => r.outcome);

export const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-'); };

// The words in a sentence worth matching on, trimmed so that "walking" meets "walk".
const DULL = new Set('a an and any are as at be been but by can cant could did didnt do does doesnt doing done dont else for from get gets give go goes going got had has have he her him his how i if ill im in into is isnt it its ive just let lets like made make makes me more most my never no not of off on once one or our out person she should similarly so some someone something that thats the their them then there they thing this to too up us was we well were what when where which while who why will with wont would you your youre youve yours another'.split(' '));
export const stem = (w) => { const s = w.replace(/(ies)$/, 'y').replace(/([^aeiou])\1(ing|ed)$/, '$1').replace(/(ing|ed|es|s|e)$/, ''); return s.length > 2 ? s : w; };
export const keen = (text) => new Set(plain(text || '').split(' ').filter((w) => w.length > 1 && !DULL.has(w)).map(stem));

// The consequence as it is shown, in her own words where we have them, and how many different ones there are.
export const shown = (r) => capital(r.ownOutcome || r.outcome);
export const enough = (rules) => new Set(rules.map(shown)).size >= 4;
