// Report a saying: the family's way to send one in. Nothing is saved here. It becomes a message
// with a locked link in it, which opens the staff desk with the form already filled in.
import { sealNote } from './vault.js';
import { pass } from './visit.js';

const $ = (id) => document.getElementById(id);
export function openReports(key, director) {
  const box = $('report'), says = $('report-says');
  $('report-close').onclick = () => box.close();
  $('report-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const note = Object.fromEntries(['saying', 'original', 'reason', 'caught'].map((f) => [f, $('r-' + f).value.trim()]).filter(([, v]) => v));
    if (!note.saying && !note.original) { says.textContent = 'Please write down what she said. We cannot enforce a blank page.'; $('r-saying').focus(); return; }
    const link = new URL('desk.html', location.href.split('#')[0]).href + '#report=' + await sealNote(key, note);
    const done = await pass(`A saying of ${director.name}'s for the Department:\n\n\u201c${note.original || note.saying}\u201d\n\nTo add it, open: ${link}`);
    if (done === 'stopped') return;
    says.textContent = { shared: 'Reported. We already agreed with it, but now it has paperwork.', copied: 'Copied. Now paste it into a message to whoever sent you here.', failed: "Your phone wouldn't share it. Please send the saying in an ordinary message." }[done];
    if (done === 'shared') e.target.reset();
  });
  return () => { says.textContent = ''; box.showModal(); };
}
