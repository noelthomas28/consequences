// The pictures: which one goes with which words, and how it is drawn.
//
// Every object sits in a 200 x 200 square on a soft plain ground, with a dark rounded outline and
// one shaded side. The square is what small places show; a card shows some ground either side of it.
// A picture listed in made.js has been made elsewhere, and assets/pictures/ is used instead.
import { keen, stem } from './rules.js';
import { MADE } from './made.js';

const INK = '#2a2520';
const RED = '#c2452f', CLAY = '#cf6f48', BUTTER = '#eab64f', LEAF = '#8fae6b', SKY = '#8fb6d3', CREAM = '#fffaf0', STEEL = '#a3afb5', WOOD = '#c08a58', SKIN = '#c98a5e', LILAC = '#ab9dd3', PINK = '#eba99a', NIGHT = '#41516b';
export const GROUNDS = { sage: '#d3e0d0', sky: '#d0dfe9', butter: '#f5e5b8', blush: '#f2dad1', lilac: '#ddd8ec' };

/* ---------- drawing ---------- */

const C = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const E = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const R = (x, y, w, h, r = 0) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const star = (x, y, out, inn, n, turn = 0) => 'M' + Array.from({ length: n * 2 }, (_, i) => {
  const r = i % 2 ? inn : out, t = turn + (Math.PI * i) / n - Math.PI / 2;
  return `${(x + r * Math.cos(t)).toFixed(1)} ${(y + r * Math.sin(t)).toFixed(1)}`;
}).join('L') + 'z';
const around = (n, f) => Array.from({ length: n }, (_, i) => { const t = (i * 2 * Math.PI) / n - Math.PI / 2; return f(Math.cos(t), Math.sin(t)); }).join('');
const at = (x, y) => `${x.toFixed(1)} ${y.toFixed(1)}`;

let shapes = 0;
// A solid thing: its colour, a shaded far side, and the outline. '@' becomes unique to each copy on the page.
const O = (fill, d, dx = 9, dy = 4) => {
  const id = `s${++shapes}-@`;
  return `<clipPath id="${id}"><path d="${d}"/></clipPath><g clip-path="url(#${id})"><path d="${d}" fill="${fill}"/><path d="${d}" fill="#4a2a10" opacity=".2"/><path d="${d}" fill="${fill}" transform="translate(${-dx} ${-dy})"/></g>` + L(d);
};
const F = (fill, d, opacity) => `<path d="${d}" fill="${fill}"${opacity ? ` opacity="${opacity}"` : ''}/>`;
const L = (d, w = 4, ink = INK) => `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
// A bar of any shape, with an outline of its own.
const T = (d, w, ink) => L(d, w + 8) + L(d, w, ink);
const G = (move, ...parts) => `<g transform="${move}">${parts.join('')}</g>`;
const shine = (d, w = 5) => `<path d="${d}" fill="none" stroke="#fff" stroke-width="${w}" stroke-linecap="round" opacity=".65"/>`;
const floor = (w = 62, y = 184, x = 100) => F(INK, E(x, y, w, 7), 0.13);

const MOUTHS = { happy: 'M-8 11q8 8 16 0', sad: 'M-9 16q9-9 18 0', flat: 'M-7 13h14', smug: 'M-9 11q10 7 18-3', oh: C(0, 14, 4) };
const face = (x, y, mood = 'happy', gap = 17, blush = true) => G(`translate(${x} ${y})`,
  mood === 'dead' ? L(`M${-gap - 5}-5l10 10M${-gap + 5}-5l-10 10M${gap - 5}-5l10 10M${gap + 5}-5l-10 10`, 3.6)
    : mood === 'asleep' ? L(`M${-gap - 6} 0q6 6 12 0M${gap - 6} 0q6 6 12 0`, 3.4)
      : mood === 'shut' ? L(`M${-gap - 5}-5l9 5-9 5M${gap + 5}-5l-9 5 9 5`, 3.4)
        : F(INK, C(-gap, 0, 4.2) + C(gap, 0, 4.2)),
  mood === 'cross' ? L(`M${-gap - 7}-11l13 5M${gap + 7}-11l-13 5`, 3.4) : '',
  blush ? F('#d9694a', E(-gap - 10, 9, 6, 3.6) + E(gap + 10, 9, 6, 3.6), 0.35) : '',
  L({ dead: MOUTHS.sad, cross: MOUTHS.flat, asleep: MOUTHS.happy, shut: MOUTHS.oh }[mood] || MOUTHS[mood], 3.4));

const PAGE = R(38, 44, 124, 134, 14);
const month = (mood, squares) => floor() + O(CREAM, PAGE) + O(CLAY, 'M38 82V58a14 14 0 0 1 14-14h96a14 14 0 0 1 14 14v24z') + L('M70 32v24M130 32v24', 7) + F('#d8cfba', [56, 91, 126].map((x) => R(x, 94, 18, 13, 4)).join('')) + squares + face(100, 130, mood, 20);

// name: [the words it stands for, ground, drawing].
// When several fit, the first in this list wins, so the particular comes before the general.
const PICTURES = {
  cancelled: ['cancel fail spoil postpone', 'lilac', month('dead', '')],
  true: ['true truth fulfil', 'butter', floor(46) + O(RED, 'M70 112l-16 68 26-13 18 20 8-66zM130 112l16 68-26-13-18 20-8-66z') + O(BUTTER, star(100, 82, 66, 55, 16)) + O(CREAM, C(100, 82, 41)) + L('M79 83l15 16 29-34', 10)],
  lizard: ['lizard gecko', 'sage', G('translate(-60 -8)',
    T('M206 170c50 8 74-16 62-44-8-16-30-10-24 6', 17, LEAF),
    O(LEAF, 'M122 140c-10 20-14 44-14 70h104c0-26-4-50-14-70z'), F('#dfe7bd', 'M140 156c-6 16-8 34-8 52h56c0-18-2-36-8-52z'),
    O(LEAF, 'M84 112c0-40 34-58 76-58s76 18 76 58c0 30-34 48-76 48s-76-18-76-48z', 13, 6),
    F('#fff', C(116, 94, 19) + C(204, 94, 19)), L(C(116, 94, 19)), L(C(204, 94, 19)),
    F(INK, C(120, 97, 8.5) + C(200, 97, 8.5)), F('#fff', C(123, 94, 3) + C(203, 94, 3)),
    L('M96 77l32 8M224 77l-32 8', 5), F('#d9694a', E(106, 127, 10, 6) + E(214, 127, 10, 6), 0.45), L('M134 131q28 14 54-4'), F(INK, C(153, 113, 2.4) + C(167, 113, 2.4)),
    O(NIGHT, 'M104 54c-4-28 28-40 56-40s60 12 56 40z'), O('#2b303b', 'M108 50h104c4 8-2 14-10 13-28-6-56-6-84 0-8 1-14-5-10-13z', 0, 0), O(BUTTER, C(160, 34, 9), 3, 2),
    O(WOOD, 'M-20 196h380v30H-20z', 0, -6), O(LEAF, 'M92 198c-2-14 6-20 18-20s18 8 16 20zM194 198c-2-12 4-20 16-20s20 6 18 20z', 5, 2))],
  salt: ['salt', 'butter', G('translate(-60 -4)', floor(74, 187, 166), O('#e4f0f1', 'M120 82h80l12 90c0 8-8 14-16 14h-72c-8 0-16-6-16-14z'),
    F('#fff', 'M114 128c18-9 32 5 46 0s28-8 46 0l4 44c0 7-7 12-14 12h-72c-8 0-14-5-14-12z'), F('#4a2a10', 'M194 124q7 0 12 4l4 44c0 7-7 12-14 12h-12c10-14 12-38 10-60z', 0.12), L('M114 128c18-9 32 5 46 0s28-8 46 0', 3), L('M120 82h80l12 90c0 8-8 14-16 14h-72c-8 0-16-6-16-14z'),
    O(STEEL, 'M114 80c-2-36 16-56 46-56s48 20 46 56z', 12, 3), O('#75838b', R(109, 77, 102, 14, 4)), F(INK, C(146, 43, 3.4) + C(160, 38, 3.4) + C(174, 43, 3.4) + C(153, 54, 3.4) + C(167, 54, 3.4)), shine('M126 62c1-10 5-17 11-21'),
    face(160, 146), O('#fff', 'M66 186c6-14 20-18 31-9 8 1 12 4 14 9z', 5, 3), F(INK, C(228, 176, 2) + C(236, 184, 2) + C(222, 186, 2)))],
  broom: ['broom sweep', 'sage', floor(56) + T('M150 26L100 98', 9, WOOD) + O(BUTTER, 'M84 92l38 24c2 30-8 52-26 66-30-4-54-16-70-36 26-10 46-28 58-54z', 12, 5) + L('M88 118l-34 40M100 126l-24 44M112 130l-14 44', 3) + O(CLAY, 'M80 86l48 30-7 14-50-30z', 5, 4) + L('M40 182h-14M24 168h-10', 3.4)],
  nail: ['nail nails clip', 'blush', floor(54) + O(SKIN, 'M66 184V78c0-46 68-46 68 0v106z', 12, 3) + O(PINK, 'M78 82c0-34 44-34 44 0v18c0 12-44 12-44 0z', 7, 2) + shine('M88 82c1-10 5-14 9-16') + L('M80 132q20 8 40 0M82 146q18 7 36 0', 3) + O(CREAM, 'M66 40c10-26 58-26 68 0-18-13-50-13-68 0z', 4, 2) + L('M44 34l8 8M156 34l-8 8M100 6v4', 3.6)],
  scissors: ['scissors cut cutting haircut', 'sky', floor(50) + O(STEEL, 'M62 18c14 24 36 66 48 92l-14 8C80 88 62 50 56 24z', 5, 0) + O(STEEL, 'M138 18c-14 24-36 66-48 92l14 8c16-30 34-68 40-94z', 6, 0) + T('M92 112l-16 22M108 112l16 22', 8, CLAY) + T(C(64, 152, 21), 9, CLAY) + T(C(136, 152, 21), 9, CLAY) + O(BUTTER, C(100, 102, 7), 2, 2)],
  comb: ['comb hair', 'lilac', floor(70, 160) + O(CLAY, 'M24 62a14 14 0 0 1 14-14h124a14 14 0 0 1 14 14v84h-10V96h-8v50h-10V96h-8v50h-10V96h-8v50h-10V96h-8v50h-10V96h-8v50h-10V96h-8v50h-10V96h-8v50H24z', 3, 3) + face(100, 68, 'happy', 20, false) + L('M52 176c26-10 44 8 70-2s30-6 38 0', 3.4)],
  mirror: ['mirror reflection', 'lilac', floor(40) + O(WOOD, R(87, 122, 26, 62, 11)) + O(WOOD, E(100, 78, 56, 64)) + O('#cfe5ee', E(100, 78, 43, 51), 6, 4) + shine('M76 66c3-12 9-20 17-25M74 84v0', 6) + face(102, 80, 'smug')],
  umbrella: ['umbrella', 'sky', floor(34) + T('M100 88v70c0 22-30 22-30 2', 7, WOOD) + L('M100 20v14', 6) + O(CLAY, 'M18 100c4-46 38-70 82-70s78 24 82 70c-12-12-28-12-41 0-12-12-28-12-41 0-13-12-29-12-41 0-13-12-29-12-41 0z', 12, 2) + L('M59 100c2-30 16-54 41-70 25 16 39 40 41 70', 3.4) + L('M34 128l-5 12M166 128l5 12M160 154l4 10M42 156l-4 10', 3.6, '#5d8fb3')],
  slipper: ['slipper shoe sandal chappal footwear', 'butter', floor(70) + G('rotate(-9 64 100)', O(WOOD, 'M64 20c26 0 34 26 30 54-2 18 4 34 2 56-2 28-14 46-32 46s-31-18-32-46c-1-20 4-36 2-54-3-30 6-56 30-56z'), T('M36 92l28-38 30 38', 9, CLAY), F(INK, C(64, 52, 4))) + G('translate(72 4) rotate(9 64 100)', O(WOOD, 'M64 20c26 0 34 26 30 54-2 18 4 34 2 56-2 28-14 46-32 46s-31-18-32-46c-1-20 4-36 2-54-3-30 6-56 30-56z'), T('M36 92l28-38 30 38', 9, CLAY), F(INK, C(64, 52, 4)))],
  knife: ['knife blade', 'sky', floor(56) + G('rotate(38 100 100)', O(STEEL, 'M84 116V18c26 14 38 52 34 98z', 8, 0), shine('M93 40v60'), O(WOOD, R(82, 114, 38, 72, 11)), F(INK, C(101, 136, 4) + C(101, 162, 4)))],
  chilli: ['chilli chili pepper lemon spicy', 'butter', floor(58) + O(RED, 'M58 54c40-22 96 6 96 62 0 34-34 62-86 66 28-18 40-40 34-66-4-22-22-40-50-46-8-4-4-12 6-16z', 11, 5) + shine('M118 72c12 10 18 24 18 38') + O(LEAF, 'M50 74c-6-22 8-32 34-24-2 18-14 28-34 24z', 4, 3) + T('M58 54c-6-10-4-20 6-28', 6, LEAF) + face(121, 112, 'cross', 13, false)],
  egg: ['egg', 'sky', floor(48) + O(CREAM, 'M100 22c36 0 58 52 58 92a58 66 0 0 1-116 0c0-40 22-92 58-92z', 13, 6) + L('M44 92l18 14 16-18 18 20 18-20 18 20 23-16', 3.6) + face(100, 134, 'oh')],
  milk: ['milk', 'sky', floor(44) + O('#eaf4f6', 'M80 40h40v24c0 14 24 18 24 46v60a12 12 0 0 1-12 12H68a12 12 0 0 1-12-12v-60c0-28 24-32 24-46z') + F('#fff', 'M58 106q21-10 42 0t42 0v64a10 10 0 0 1-10 10H68a10 10 0 0 1-10-10z') + L('M58 106q21-10 42 0t42 0', 3) + L('M80 40h40v24c0 14 24 18 24 46v60a12 12 0 0 1-12 12H68a12 12 0 0 1-12-12v-60c0-28 24-32 24-46z') + O(CLAY, R(74, 20, 52, 22, 6)) + face(100, 138)],
  crow: ['crow bird caw peacock pigeon', 'butter', floor(52) + L('M92 160l-6 22M112 160l4 22M76 184h18M108 184h18', 5) + O('#566079', 'M62 46c28-22 62-8 68 24 4 18 18 28 50 42-10 26-34 52-70 52-38 0-62-26-60-60 1-20-4-40 12-58z', 12, 6) + O('#3f475c', 'M92 104c22-12 46-6 62 14-10 22-44 28-60 8-4-8-6-16-2-22z', 5, 3) + O(BUTTER, 'M56 58L18 72l36 14z', 2, 4) + F('#fff', C(82, 66, 12)) + L(C(82, 66, 12)) + F(INK, C(79, 67, 5)) + L('M68 48l22 7')],
  owl: ['owl', 'lilac', floor(50) + O(WOOD, 'M44 22c14 14 28 18 56 18s42-4 56-18c6 24 8 48 8 82 0 48-28 78-64 78s-64-30-64-78c0-34 2-58 8-82z', 12, 5) + F('#ecd2ac', 'M100 116c28 0 38 16 36 32-4 18-18 28-36 28s-32-10-36-28c-2-16 8-32 36-32z') + L('M82 142l8 7 8-7M102 142l8 7 8-7M92 158l8 7 8-7', 3) + F('#fff', C(74, 82, 24) + C(126, 82, 24)) + L(C(74, 82, 24)) + L(C(126, 82, 24)) + F(INK, C(78, 84, 9) + C(122, 84, 9)) + F('#fff', C(81, 81, 3) + C(125, 81, 3)) + O(BUTTER, 'M88 96h24l-12 20z', 3, 0)],
  cat: ['cat kitten', 'blush', floor(56) + T('M142 160c34 4 34-34 18-46', 11, '#6d6a78') + O('#6d6a78', 'M62 124c-10 18-14 38-12 58h100c2-20-2-40-12-58z') + O('#6d6a78', 'M48 22l32 26h40l32-26v58c0 30-22 50-52 50S48 110 48 80z', 12, 5) + F(PINK, 'M58 42l13 11-13 12zM142 42l-13 11 13 12z') + F(BUTTER, E(78, 80, 13, 11) + E(122, 80, 13, 11)) + L(E(78, 80, 13, 11), 3) + L(E(122, 80, 13, 11), 3) + F(INK, E(79, 80, 4, 9) + E(121, 80, 4, 9)) + F(PINK, 'M94 96h12l-6 7z') + L('M100 103q-7 8-14 2M100 103q7 8 14 2M44 94l-18-4M44 104l-18 4M156 94l18-4M156 104l18 4', 3.2) + L('M84 182v-18M116 182v-18', 3.4)],
  snake: ['snake serpent cobra', 'sage', floor(66) + T('M36 168h100c36 0 36-42 0-42H72c-34 0-34-40 0-40h34', 24, LEAF) + F('#6f8d4c', C(60, 168, 5) + C(88, 168, 5) + C(116, 168, 5) + C(120, 126, 5) + C(92, 126, 5) + C(74, 86, 5)) + O(LEAF, 'M96 60c22-18 66-14 68 12 2 24-36 38-66 24-12-8-14-26-2-36z') + F('#fff', C(134, 66, 9)) + L(C(134, 66, 9), 3) + F(INK, C(137, 67, 4)) + L('M124 53l16 4', 3.6) + L('M163 80h16l8-6M179 80l8 6', 3.6, RED) + L('M138 88q10 0 16-6', 3.2)],
  paw: ['dog puppy animal cow goat', 'sky', floor(50) + O('#e2b27a', 'M48 70c0-32 24-46 52-46s52 14 52 46v48c0 36-24 58-52 58s-52-22-52-58z', 12, 5) + O(WOOD, 'M58 34C34 28 20 44 22 78c2 24 12 38 24 36 14-4 14-40 24-64zM142 34c24-6 38 10 36 44-2 24-12 38-24 36-14-4-14-40-24-64z', 6, 3) + O(CREAM, E(100, 130, 33, 29), 7, 4) + O(PINK, 'M90 142h20v18c0 14-20 14-20 0z', 3, 2) + L('M100 122v12q-10 12-20 3M100 134q10 12 20 3') + F(INK, 'M86 110c0-8 28-8 28 0 0 7-8 14-14 14s-14-7-14-14z' + C(78, 82, 6) + C(122, 82, 6))],
  comet: ['star wish', 'lilac', T('M34 168l40-40', 9, CLAY) + T('M62 180l26-26', 9, BUTTER) + T('M22 138l26-26', 9, BUTTER) + O(BUTTER, star(116, 82, 68, 35, 5), 11, 5) + face(116, 84)],
  moon: ['moon night evening dark midnight dusk', 'lilac', O(BUTTER, 'M118 22a80 80 0 1 0 56 112A66 66 0 0 1 118 22z', 10, 4) + face(66, 108, 'asleep', 13) + O(CREAM, star(150, 52, 20, 9, 5), 4, 2) + O(CREAM, star(136, 98, 13, 6, 5), 3, 2)],
  sun: ['sun morning noon daytime dawn afternoon', 'sky', around(10, (x, y) => T(`M${at(100 + 66 * x, 100 + 66 * y)}L${at(100 + 80 * x, 100 + 80 * y)}`, 8, CLAY)) + O(BUTTER, C(100, 100, 50), 11, 5) + face(100, 97)],
  rain: ['rain storm cloud thunder flood', 'sky', O(CREAM, 'M58 116a34 34 0 0 1-2-68 48 48 0 0 1 90-8 38 38 0 0 1 2 76z', 11, 6) + face(100, 76, 'cross') + ['M50 134l-9 26', 'M84 134l-9 26', 'M118 134l-9 26', 'M152 134l-9 26'].map((d) => T(d, 6, '#6ea3c8')).join('')],
  fire: ['fire burn flame stove hot', 'blush', floor(50) + O(CLAY, 'M108 16c6 36 50 54 50 104 0 40-28 62-58 62s-58-22-58-60c0-26 16-38 22-60 8 10 14 16 16 26 14-20 26-42 28-72z', 12, 4) + O(BUTTER, 'M104 92c4 20 26 28 26 52 0 22-14 34-30 34s-30-12-30-32c0-14 8-20 14-30 6 4 8 8 10 12 6-10 10-22 10-36z', 7, 3) + face(100, 146, 'smug', 11, false)],
  lamp: ['lamp light oil', 'lilac', floor(56) + O(CLAY, 'M100 16c18 20 26 34 26 48a26 26 0 0 1-52 0c0-14 8-28 26-48z') + F(BUTTER, 'M100 46c9 9 12 15 12 21a12 12 0 0 1-24 0c0-6 3-12 12-21z') + O(BUTTER, 'M90 128h20l6 30h22a8 8 0 0 1 8 8v16H54v-16a8 8 0 0 1 8-8h22z') + O(BUTTER, 'M26 88h148c-4 34-34 48-74 48s-70-14-74-48z', 12, 4) + shine('M44 100c4 9 10 14 18 18') + L('M24 88h152', 5)],
  candle: ['die death dead funeral ghost spirit', 'lilac', floor(56) + L('M100 72V56', 5) + O(CLAY, 'M100 10c14 16 18 26 18 34a18 18 0 0 1-36 0c0-8 4-18 18-34z', 5, 2) + F(BUTTER, C(100, 46, 8)) + O(CREAM, 'M68 80q32-16 64 0v90H68z', 10, 0) + O(CREAM, 'M66 78c10-12 58-12 68 0 2 10 0 36-8 36s-6-18-12-18-4 28-12 28-6-24-14-24-4 12-11 12-12-24-11-34z', 4, 3) + face(100, 142, 'oh', 14, false) + O(STEEL, 'M44 166h112c0 12-10 18-22 18H66c-12 0-22-6-22-18z')],
  bell: ['bell doorbell guest visitor visit arrive company', 'sage', floor(48) + O('#b67f2e', C(100, 164, 15), 4, 2) + T('M100 34V20', 8, '#b67f2e') + O(BUTTER, 'M100 32c36 0 46 26 46 56 0 34 10 46 22 64H32c12-18 22-30 22-64 0-30 10-56 46-56z', 14, 0) + L('M44 134h112', 3.6) + shine('M72 88c0-18 4-30 12-37') + face(102, 98) + L('M22 72c-8 10-10 22-7 34M178 72c8 10 10 22 7 34')],
  ring: ['marry marriage wedding husband wife ring bride groom', 'blush', floor(44) + T(C(100, 126, 44), 13, BUTTER) + O(SKY, 'M66 48l18-26h32l18 26-34 40z', 8, 0) + L('M66 48h68M86 48l14 38 14-38-14-24z', 3) + L('M42 34l-10-8M158 34l10-8M36 58H22M164 58h14')],
  cradle: ['baby child children pregnant son daughter birth', 'sky', floor(68) + T('M30 162c36 24 104 24 140 0', 8, WOOD) + T('M62 134l-8 34M138 134l8 34', 7, WOOD) + O(CREAM, 'M34 88q34-24 68 0z', 5, 2) + O(WOOD, 'M20 88h160c0 42-28 62-80 62s-80-20-80-62z', 13, 5) + O(SKY, 'M102 88V20c46 2 76 28 78 68z', 11, 0) + L('M102 20c18 18 28 42 30 68M102 20c36 18 50 42 54 68', 3) + face(82, 112, 'asleep')],
  suitcase: ['travel journey trip leave leaving luggage road bus train flight abroad', 'butter', floor(72) + T('M74 60V42c0-8 6-12 12-12h28c6 0 12 4 12 12v18', 8, WOOD) + O(CLAY, R(22, 58, 156, 122, 18), 12, 6) + O(BUTTER, 'M50 58h20v122H50zM130 58h20v122h-20z', 5, 0) + L(R(22, 58, 156, 122, 18)) + face(100, 114) + O(STEEL, R(90, 54, 20, 13, 3), 3, 2)],
  quarrel: ['quarrel fight argue argument enemy anger angry', 'blush', O(SKY, 'M26 26h84a12 12 0 0 1 12 12v44a12 12 0 0 1-12 12H60l-26 22V94h-8a12 12 0 0 1-12-12V38a12 12 0 0 1 12-12z') + O(CLAY, 'M174 94H90a12 12 0 0 0-12 12v44a12 12 0 0 0 12 12h50l26 22v-22h8a12 12 0 0 0 12-12v-44a12 12 0 0 0-12-12z') + face(68, 56, 'cross', 17, false) + face(132, 126, 'cross', 17, false) + O(BUTTER, 'M156 20l-24 34h16l-10 28 32-38h-16l14-24z', 4, 2)],
  thermometer: ['ill illness sick sickness fever cough cold disease health', 'sage', floor(36) + O(CREAM, 'M80 118V40c0-28 40-28 40 0v78a34 34 0 1 1-40 0z', 7, 2) + F(RED, R(94, 62, 12, 80, 6) + C(100, 148, 23)) + face(100, 146, 'sad', 10, false) + L('M134 40h20M134 62h13M134 84h20', 4) + shine('M88 42v30', 4)],
  coin: ['money coin rich wealth poor debt gold salary cash', 'sage', floor(72) + [168, 150, 132].map((y) => O('#d99a35', `M20 ${y - 10}h76v14c0 8-76 8-76 0z`, 6, 0) + O(BUTTER, E(58, y - 10, 38, 11), 6, 0)).join('') + O(BUTTER, C(126, 106, 52), 11, 5) + L(C(126, 106, 40), 3, '#b67f2e') + face(126, 102, 'smug')],
  purse: ['purse wallet bag', 'lilac', floor(58) + O(CLAY, 'M62 66C34 88 24 112 24 136c0 32 30 46 76 46s76-14 76-46c0-24-10-48-38-70z', 14, 6) + O(BUTTER, 'M56 70c0-18 16-30 44-30s44 12 44 30c-22 8-66 8-88 0z', 6, 3) + O(BUTTER, C(90, 34, 10) + C(110, 34, 10), 3, 2) + face(100, 122)],
  horseshoe: ['luck lucky unlucky fortune misfortune', 'sage', floor(60) + T('M54 166C14 88 42 34 100 34s86 54 46 132', 30, STEEL) + F(INK, C(48, 128, 4.5) + C(44, 92, 4.5) + C(62, 56, 4.5) + C(100, 36, 4.5) + C(138, 56, 4.5) + C(156, 92, 4.5) + C(152, 128, 4.5)) + O(BUTTER, star(100, 112, 30, 14, 5), 5, 2)],
  wilted: ['dry wither wilt fade ruin shrivel', 'butter', floor(50) + T('M100 118c2-44-6-72-30-78-16-4-26 6-28 20', 5, '#a39a5a') + T('M100 96c8-26 28-34 42-20', 5, '#a39a5a') + O('#b8a85e', 'M42 58c-20 12-26 34-16 54 16-10 24-32 16-54zM142 74c20 6 28 26 20 46-18-6-26-26-20-46z', 4, 3) + O('#d0b45c', 'M150 180c8-14 24-16 34-8-8 14-22 16-34 8z', 3, 2) + O(CLAY, 'M60 130h80l-10 52H70z', 9, 0) + O(CLAY, R(52, 114, 96, 22, 5)) + face(100, 154, 'sad', 14, false)],
  calendar: ['plan date appointment tomorrow today day week tuesday friday monday saturday sunday wednesday thursday birthday', 'sky', month('happy', '')],
  clock: ['clock time late early wait hour', 'butter', floor(52) + T('M62 156l-14 24M138 156l14 24', 9, WOOD) + O(CLAY, 'M34 62c-10-24 18-46 42-28zM166 62c10-24-18-46-42-28z', 4, 3) + O(CLAY, C(100, 102, 66), 11, 5) + O(CREAM, C(100, 102, 51), 7, 4) + F(INK, C(100, 60, 3) + C(142, 102, 3) + C(58, 102, 3)) + face(100, 118, 'cross', 18, false) + L('M100 102V76M100 102l24-10', 6) + F(INK, C(100, 102, 5))],
  bed: ['bed sleep nap pillow dream wake', 'lilac', floor(82) + O(WOOD, R(14, 50, 18, 132, 6), 5, 0) + O(WOOD, R(168, 98, 16, 84, 6), 5, 0) + O(WOOD, R(24, 142, 152, 24, 4)) + O(CREAM, R(30, 116, 142, 32, 8)) + O(CREAM, R(36, 84, 58, 36, 14)) + O(LILAC, 'M82 104h78a14 14 0 0 1 14 14v36H72v-36c0-8 4-14 10-14z', 10, 3) + L('M116 62h20l-20 22h20M146 28h26l-26 28h26', 4.5)],
  book: ['book study exam read school homework', 'sage', floor(80, 172) + O(CLAY, 'M14 48h172v118H14z', 7, 0) + O(CREAM, 'M100 54C76 34 46 32 22 38v118c24-6 54-4 78 14z', 0, 6) + O(CREAM, 'M100 54c24-20 54-22 78-16v118c-24-6-54-4-78 14z', 10, 3) + L('M38 64c16-2 32 1 46 9M38 88c16-2 32 1 46 9M38 112c16-2 32 1 46 9M116 97c14-8 30-11 46-9M116 121c14-8 30-11 46-9', 3.4) + O(RED, 'M138 32h20v44l-10-10-10 10z', 3, 0)],
  letter: ['letter news post message', 'blush', floor(78, 172) + O(CREAM, R(18, 42, 164, 122, 12), 10, 6) + L('M22 50l70 58q8 6 16 0l70-58') + O(RED, 'M100 132c-22-16-20-36-6-34 4 1 6 4 6 8 0-4 2-7 6-8 14-2 16 18-6 34z', 3, 2) + L('M34 140h30', 3.4)],
  phone: ['phone mobile call', 'sage', floor(36) + O(NIGHT, R(56, 16, 88, 168, 18), 7, 3) + F('#cfe5ee', R(66, 34, 68, 122, 6)) + L(R(66, 34, 68, 122, 6), 3) + face(100, 88, 'oh') + L('M92 169h16', 5, CREAM) + L('M36 58c-9 16-9 34 0 50M164 58c9 16 9 34 0 50M20 48c-13 24-13 46 0 70M180 48c13 24 13 46 0 70')],
  key: ['key lock', 'lilac', floor(70, 160) + T('M96 100h82M150 104v24M174 104v28', 13, BUTTER) + T(C(60, 100, 31), 15, BUTTER) + shine('M38 88c4-9 11-14 19-16', 4)],
  ladder: ['ladder climb', 'sky', floor(60) + T('M66 48h68M62 84h76M58 120h84M54 156h92', 9, BUTTER) + T('M70 18L48 182M130 18l22 164', 11, WOOD)],
  whistle: ['whistle sing song', 'butter', floor(56, 178) + O(RED, 'M70 72h104a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8h-52a50 50 0 1 1-52-40z', 12, 6) + O(CREAM, C(74, 122, 19), 4, 2) + F(INK, C(74, 122, 7)) + O('#7e2b1c', 'M104 72h22v14h-22z', 0, 0) + L('M96 48l-6-24M122 50l8-26M148 54l18-20')],
  burst: ['sneeze hiccup noise loud laugh cry suddenly', 'sky', O(CLAY, star(100, 100, 90, 60, 12), 9, 5) + O(BUTTER, star(100, 100, 66, 46, 12, 0.26), 8, 4) + face(100, 94, 'shut', 18)],
  chair: ['chair sit seat bench', 'blush', floor(62) + T('M62 120v60M138 120v60', 10, '#a06d40') + O(WOOD, R(50, 18, 100, 22, 9)) + T('M58 40v70M142 40v70', 10, WOOD) + T('M86 42v62M114 42v62', 6, WOOD) + O(CLAY, 'M46 104h108l12 28H34z', 8, 6) + T('M44 134v48M156 134v48', 10, WOOD)],
  flower: ['flower garland jasmine rose', 'sage', floor(34) + T('M100 100v80', 7, '#6f9150') + O(LEAF, 'M102 158c10-28 34-34 56-28-6 24-28 36-56 28zM98 170c-8-22-28-28-46-22 4 20 22 30 46 22z', 4, 3) + around(7, (x, y) => O(PINK, C(+(100 + 38 * x).toFixed(1), +(72 + 38 * y).toFixed(1), 21), 5, 3)) + O(BUTTER, C(100, 72, 29), 6, 4) + face(100, 69, 'happy', 11, false)],
  tree: ['tree plant leaf garden coconut banana jackfruit mango fruit', 'butter', floor(54) + O(WOOD, 'M86 112h28l6 70H78z') + O(LEAF, 'M58 126a34 34 0 0 1-14-64 42 42 0 0 1 56-42 42 42 0 0 1 56 42 34 34 0 0 1-14 64q-42 10-84 0z', 14, 7) + O(BUTTER, C(62, 66, 10) + C(142, 74, 10) + C(104, 42, 10) + C(78, 108, 10) + C(128, 112, 9), 3, 2) + face(100, 82, 'happy', 15, false)],
  window: ['window', 'butter', floor(72) + O(WOOD, R(28, 22, 144, 140, 8)) + O(SKY, R(42, 36, 116, 112, 3), 8, 5) + F('#fff', 'M88 76a12 12 0 0 1 2-24 18 18 0 0 1 32-2 13 13 0 0 1 0 26z', 0.9) + T('M100 38v108M44 92h112', 5, WOOD) + O(CLAY, 'M24 18h50c0 40-14 64-44 82zM176 18h-50c0 40 14 64 44 82z', 6, 4) + O(WOOD, R(16, 158, 168, 20, 6))],
  door: ['door threshold doorstep gate entrance step', 'sage', floor(72) + O(CREAM, 'M46 180V38a18 18 0 0 1 18-18h72a18 18 0 0 1 18 18v142z') + O(CLAY, 'M58 176V42a10 10 0 0 1 10-10h64a10 10 0 0 1 10 10v134z', 10, 0) + L(R(72, 48, 56, 40, 5), 3.4) + L(R(72, 126, 56, 38, 5), 3.4) + O(BUTTER, C(128, 108, 7), 2, 2) + face(94, 104, 'happy', 12, false) + O(WOOD, R(30, 170, 140, 14, 5))],
  house: ['house home family roof', 'sky', floor(74) + O(CREAM, 'M42 90h116v92H42z', 11, 0) + O(WOOD, 'M122 36h20v36h-20z', 4, 0) + O(CLAY, 'M100 20L14 92c6 10 14 8 20 6h132c6 2 14 4 20-6z', 9, 6) + O(SKY, R(54, 112, 28, 26, 4) + R(118, 112, 28, 26, 4), 4, 3) + O(WOOD, 'M86 182v-40a14 14 0 0 1 28 0v40z', 6, 0) + F(INK, C(107, 160, 2.6)) + L('M58 78h22M94 60h22M122 78h22', 3.2)],
  water: ['water drink glass tea coffee thirsty wash bath', 'blush', floor(46) + O('#e6f3f7', 'M46 26h108l-14 156H60z', 9, 0) + F('#8cc0de', 'M50 72q13-10 25 0t25 0 25 0 25 0l-10 108H60z') + F('#4a2a10', 'M136 71q7-4 14 1l-10 108h-14z', 0.14) + L('M50 72q13-10 25 0t25 0 25 0 25 0', 3.4) + L('M46 26h108l-14 156H60z') + face(100, 118) + shine('M62 44l2 18')],
  heart: ['heart love happy happiness friend', 'blush', floor(46) + O(RED, 'M100 178C48 140 20 110 20 70c0-46 58-54 80-14 22-40 80-32 80 14 0 40-28 70-80 108z', 13, 6) + shine('M42 72c0-14 7-22 18-24', 7) + face(100, 98)],
  plate: ['meal food eat eating dinner lunch breakfast supper table dish cook rice hungry curry', 'blush', G('translate(-60 4)', floor(84, 180, 160), L('M138 36c-8-8 8-12 0-22M160 30c-8-8 8-12 0-22M182 36c-8-8 8-12 0-22', 3.6),
    O(CREAM, 'M98 106c4-34 34-50 62-48 30 0 54 22 58 48z', 10, 0), O(LEAF, 'M196 102c-4-24 16-40 38-40-2 18-10 34-24 42z', 4, 3), L('M206 92c6-8 12-14 18-20', 3),
    O(BUTTER, 'M130 76c10-16 46-18 60-2 4 12-8 10-12 20-6 6-10 0-14-6-6 10-12 4-16-2-8 0-18 0-18-10z', 6, 4), O(CLAY, C(112, 92, 9), 3, 2),
    O('#b7552f', 'M70 102h180c0 48-36 76-90 76s-90-28-90-76z', 14, 6), L('M68 102h184', 5), shine('M88 120c4 16 14 28 28 36', 6), face(160, 132, 'happy', 18))],
  foot: ['foot feet leg walk run toe', 'sky', floor(48) + O(SKIN, 'M78 82c30-14 60 0 60 34 0 20-14 26-14 40s-8 28-28 28-30-14-30-34 6-22 2-36c-2-14 0-26 10-32z', 11, 5) + O(SKIN, E(70, 50, 15, 19) + E(98, 40, 11, 14) + E(121, 46, 9.5, 12) + E(140, 60, 8.5, 10.5) + E(153, 78, 7.5, 9), 4, 3) + F(PINK, E(70, 40, 7, 5) + E(98, 33, 5, 4) + E(121, 40, 4.5, 3.4)) + face(103, 120, 'happy', 13, false)],
  eye: ['eye look see watch twitch stare', 'butter', O('#fff', 'M12 104c30-46 58-62 88-62s58 16 88 62c-30 40-58 56-88 56s-58-16-88-56z', 9, 6) + O(SKY, C(100, 100, 41), 7, 4) + F(INK, C(100, 100, 21)) + F('#fff', C(110, 89, 8)) + L('M34 60L20 44M66 42l-8-20M100 34V12M134 42l8-20M166 60l14-16', 5)],
  hand: ['hand finger palm touch', 'sky', G('translate(-62 -14)', O(SKIN, 'M118 212c-4-34-8-44-24-64-10-14 4-26 18-16l16 14V54c0-15 21-15 21 0v44-60c0-15 22-15 22 0v60-50c0-14 21-14 21 0v56-30c0-13 19-13 19 0v62c0 34-12 50-14 76z', 9, 3), L('M149 98v18M171 98v18M192 104v16', 3.6),
    O(BUTTER, 'M138 142c2-14 20-18 32-12 14 2 18 14 10 22 0 12-16 16-26 10-12 0-18-10-16-20z', 5, 3), O(BUTTER, 'M152 48c2-8 16-8 17 0 1 7-3 12-8 12s-10-5-9-12z', 2, 2), ['M136 60l5-7', 'M178 64l7 4', 'M157 52l7-3', 'M148 140l8 5', 'M164 136l7-5', 'M160 154l9 2', 'M176 148l4-8', 'M142 174l9-3', 'M178 170l5 6'].map((d) => T(d, 5, CREAM)).join(''),
    L('M88 60l14 10M80 96h16M244 62l-14 10M250 98h-16'))],
  speech: ['speak talk say said tell discuss word promise lie gossip name', 'lilac', O(CREAM, 'M42 24h116a22 22 0 0 1 22 22v72a22 22 0 0 1-22 22H98l-38 38v-38H42a22 22 0 0 1-22-22V46a22 22 0 0 1 22-22z', 11, 6) + face(100, 74, 'smug', 22)],
  sealed: ['secret unknown', 'butter', floor(78, 172) + O('#efdcb4', R(18, 42, 164, 122, 12), 10, 6) + L('M22 156l54-50M178 156l-54-50') + L('M22 50l70 58q8 6 16 0l70-58') + O(RED, star(100, 108, 32, 28, 11), 5, 3) + face(100, 104, 'flat', 9, false)],
  // Shown when nothing else fits: a decree is right about everything.
  decree: ['', 'butter', floor(66) + O(CREAM, 'M46 40h108v126H46z', 9, 0) + O('#eadfc6', R(32, 22, 136, 26, 13)) + O('#eadfc6', R(32, 154, 136, 26, 13)) + L('M66 70h68M66 88h46', 3.8) + face(92, 116, 'smug', 15, false) + O(RED, star(138, 132, 19, 15, 10), 3, 2)],
};

/* ---------- choosing ---------- */

export const pictures = Object.keys(PICTURES);
export const groundOf = (name) => GROUNDS[PICTURES[name][1]];
const MEANS = Object.fromEntries(pictures.map((p) => [p, new Set(PICTURES[p][0].split(' ').filter(Boolean).map(stem))]));

// Which picture suits these words. 'letters' is only ever chosen by hand: it means no picture.
export function pictureFor(text, chosen) {
  if (chosen === 'letters' || PICTURES[chosen]) return chosen;
  if (/\b(not|never|won'?t)\b[^.]*\b(happen|succeed|work out)/i.test(text)) return 'cancelled';
  const words = keen(text);
  return pictures.find((p) => [...words].some((w) => MEANS[p].has(w))) || 'decree';
}
// Every idea in a sentence, so that different words for the same thing still find the right rule.
export const ideas = (text) => { const words = keen(text); return new Set(pictures.filter((p) => [...words].some((w) => MEANS[p].has(w)))); };

/* ---------- showing ---------- */

const made = new Set(MADE);
let copies = 0;
// The drawing as markup: 'wide' for a card, 'square' for anywhere small. It contains nothing but the shapes above.
export function drawing(name, shape = 'square') {
  const box = shape === 'wide' ? '-60 0 320 200' : '0 0 200 200', [x, , w] = box.split(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" aria-hidden="true"><path fill="${groundOf(name)}" d="M${x} 0h${w}v200H${x}z"/>${PICTURES[name][2].replaceAll('@', String(++copies))}</svg>`;
}
export function art(name, shape) {
  const box = document.createElement('div');
  box.className = 'art ' + (shape || 'square');
  if (made.has(name)) {
    const img = new Image();
    img.src = `assets/pictures/${name}.webp`;
    img.alt = '';
    img.loading = 'lazy';
    // If it can't be fetched, the drawing takes its place.
    img.onerror = () => { box.innerHTML = drawing(name, shape); };
    box.append(img);
  } else box.innerHTML = drawing(name, shape);
  return box;
}
// The same picture for drawing on a canvas.
export async function picture(name) {
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  if (made.has(name)) { try { return await load(`assets/pictures/${name}.webp`); } catch { /* use the drawing */ } }
  return load('data:image/svg+xml,' + encodeURIComponent(drawing(name).replace('<svg ', '<svg width="600" height="600" ')));
}
