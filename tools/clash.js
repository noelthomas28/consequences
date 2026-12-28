// Runs inside the page, in both browsers. Finds words that touch a picture, or stick out of the card they belong to.
// Also finds ordinary words broken in the middle.
// (The bar that stays at the top as you scroll is meant to pass over things, so it is left out.)
const clash = (loose) => {
  const found = [], see = (n) => n.checkVisibility({ visibilityProperty: true, opacityProperty: true }), top = document.querySelector('dialog[open]') || document.body;
  const pictures = [...top.querySelectorAll('.art, .mount img, .pane img, #notice-image')].filter(see).map((n) => n.getBoundingClientRect());
  const walk = document.createTreeWalker(top, NodeFilter.SHOW_TEXT);
  for (let t; (t = walk.nextNode());) {
    const e = t.parentElement;
    if (!t.data.trim() || !see(e) || e.closest('svg, script')) continue;
    if (!loose) for (const m of t.data.matchAll(/[a-z']{2,16}/gi)) {
      const word = document.createRange();
      word.setStart(t, m.index); word.setEnd(t, m.index + m[0].length);
      const lines = [...word.getClientRects()].filter((r) => r.width > 0);
      if (lines.some((r) => r.top > lines[0].bottom - 2)) found.push('a word split in two: ' + m[0]);
    }
    if (e.closest('header')) continue;
    // what a clipping box hides can't cover anything
    let from = -Infinity, to = Infinity;
    for (let a = e; a !== top; a = a.parentElement) if (getComputedStyle(a).overflowX !== 'visible') { const b = a.getBoundingClientRect(); from = Math.max(from, b.left); to = Math.min(to, b.right); }
    const range = document.createRange(), holder = e.closest('.card, .paper, .bubble, dialog'), card = holder?.getBoundingClientRect(), scrolls = holder?.localName === 'dialog';
    range.selectNodeContents(t);
    for (const r of range.getClientRects()) {
      const left = Math.max(r.left, from), right = Math.min(r.right, to);
      if (right - left < 1) continue;
      if (pictures.some((p) => left < p.right - 1 && right > p.left + 1 && r.top < p.bottom - 1 && r.bottom > p.top + 1)) found.push('words over a picture: ' + t.data.trim().slice(0, 30));
      if (!loose && card && (r.left < card.left - 1 || r.right > card.right + 1 || (!scrolls && (r.top < card.top - 1 || r.bottom > card.bottom + 1)))) found.push('words outside their card: ' + t.data.trim().slice(0, 30));
    }
  }
  return [...new Set(found)];
};
