// Fetches the locked register and remembers this device's key.
const KEY = 'consequences.key';

export async function loadVault() {
  const res = await fetch('data/register.json', { cache: 'no-cache' });
  if (!res.ok) throw new Error('The register could not be fetched.');
  return res.json();
}
export const savedKey = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
export const remember = (key) => { try { localStorage.setItem(KEY, key); } catch { /* private browsing */ } };
export const forget = () => { try { localStorage.removeItem(KEY); } catch { /* private browsing */ } };

// No movement for anyone who has asked for none, or on a page nobody can see: browsers pause it there, which would leave words hidden.
export const calm = () => document.hidden || matchMedia('(prefers-reduced-motion: reduce)').matches;

// el('p', { class: 'note' }, 'text', child) - text is always set as text, never as markup.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === null || v === undefined || v === false) continue;
    if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
    else if (k in node && k !== 'list') node[k] = v;
    else node.setAttribute(k === 'class' ? 'class' : k, v === true ? '' : v);
  }
  node.append(...children.filter((c) => c !== null && c !== undefined && c !== false));
  return node;
}

// Shares text through the phone's own menu, or copies it when there isn't one.
// Resolves to 'shared', 'copied', 'stopped' (they changed their mind) or 'failed'.
export async function pass(text) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try { await navigator.share({ text }); return 'shared'; } catch (err) { if (err.name === 'AbortError') return 'stopped'; }
  }
  try { await navigator.clipboard.writeText(text); return 'copied'; } catch { return 'failed'; }
}

// The lettering comes from Google Fonts. It's asked for here, not in the page, so that a slow or
// missing connection to Google never keeps the door shut: a stand-in is used until it arrives.
if (globalThis.document) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=Anek+Malayalam:wght@500;700&family=Figtree:wght@400;600;700&family=Source+Serif+4:opsz,wght@8..60,500;8..60,600&display=swap';
  document.head.append(link);
}
