// The posters: which picture goes with which words, and how it is printed.
//
// Pictures are cut from flat shapes on a 100 x 100 sheet, printed in three inks:
//   a  the light ink     b  the dark ink     c  the bright ink
// The same shapes are used on the page (as SVG) and on notices (on a canvas).
import { keen, stem, capital } from './rules.js';
import { el, calm } from './visit.js';

const C = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const E = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
const R = (x, y, w, h, r = 0) => `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
const star = (x, y, out, inn, n, turn = 0) => 'M' + Array.from({ length: n * 2 }, (_, i) => {
  const r = i % 2 ? inn : out, t = turn + (Math.PI * i) / n - Math.PI / 2;
  return `${(x + r * Math.cos(t)).toFixed(1)} ${(y + r * Math.sin(t)).toFixed(1)}`;
}).join('L') + 'z';
const toes = (x, y, deg) => [-42, 0, 42].map((d) => { const t = ((deg + d) * Math.PI) / 180; return `M${x} ${y}l${(6.5 * Math.cos(t)).toFixed(1)} ${(6.5 * Math.sin(t)).toFixed(1)}`; }).join('');

// name: [the words it stands for, ...shapes]. A shape is [ink, path] or [ink, path, line width].
// When several fit, the first in this list wins, so the particular comes before the general.
const PICTURES = {
  cancelled: ['cancel fail spoil postpone', ['b', R(33, 8, 6, 18, 3) + R(62, 8, 6, 18, 3)], ['a', R(12, 18, 76, 72, 4)], ['b', 'M12 22a4 4 0 0 1 4-4h68a4 4 0 0 1 4 4v14H12z'], ['c', 'M30 47l40 34M70 47L30 81', 10]],
  true: ['true truth fulfil', ['c', star(50, 50, 46, 38, 18)], ['a', C(50, 50, 31)], ['b', 'M35 51l11 12 21-26', 9]],
  lizard: ['lizard gecko', ['a', 'M47 38L31 33 25 21M55 38l15 3 7-12M46 62l-15 4-4 13M57 61l14 1 8 12', 5.5], ['a', toes(25, 21, 255) + toes(77, 29, 300) + toes(27, 79, 105) + toes(79, 74, 60), 3.2],
    ['a', 'M51 5c8 0 12 7 11 15-1 6-4 9-4 13 6 9 6 21 1 31-1 8 6 11 9 18 3 8-1 15-12 15 5-2 6-6 4-11-4-8-14-10-15-22-5-10-5-22 0-31 0-4-4-7-5-13C39 12 43 5 51 5z'], ['b', C(46, 16, 2.4) + C(56, 16, 2.4)], ['c', 'M50 36v24M46 42h8M46 50h8', 3], ['c', 'M70 6c5 3 7 8 6 13M79 1c7 5 10 12 9 20', 4]],
  salt: ['salt', ['a', 'M35 38h30l8 46a7 7 0 0 1-7 8H34a7 7 0 0 1-7-8z'], ['b', 'M35 37V24a15 14 0 0 1 30 0v13z'], ['a', C(44, 23, 2) + C(50, 19, 2) + C(56, 23, 2) + C(50, 27, 2)], ['c', 'M31 58h38l3 18H28z'], ['b', C(12, 78, 2) + C(18, 86, 2) + C(10, 90, 2) + C(84, 82, 2) + C(90, 90, 2) + C(81, 91, 2)]],
  broom: ['broom sweep', ['b', 'M76 6L54 48', 6], ['a', 'M43 44l24 12-9 38c-17 0-34-8-45-22z'], ['b', 'M42 56L28 80M50 60L42 88M58 64l-3 28', 2.5], ['c', 'M43 43l25 12-3 8-26-13z']],
  nail: ['nail nails clip', ['a', 'M50 100V46', 36], ['c', R(38, 30, 24, 30, 11)], ['b', 'M30 20c8-14 32-14 40 0-10-7-30-7-40 0z'], ['b', 'M40 78c6 3 14 3 20 0M41 86c6 3 12 3 18 0', 2.5]],
  scissors: ['scissors cut cutting haircut', ['a', 'M28 6L60 62M72 6L40 62', 8], ['b', C(31, 77, 12) + C(69, 77, 12), 7], ['c', C(50, 45, 5)]],
  comb: ['comb hair', ['c', 'M6 84C24 60 20 40 44 34s34-12 46-26', 4], ['a', R(10, 30, 80, 20, 5)], ['a', [16, 25, 34, 43, 52, 61, 70, 79, 84].map((x) => `M${x} 46v30`).join(''), 4.5], ['b', 'M18 39h64', 3]],
  mirror: ['mirror reflection', ['b', E(50, 40, 32, 36)], ['b', R(45, 72, 10, 24, 4)], ['a', E(50, 40, 25, 29)], ['c', 'M40 46l18-22M48 52l14-17', 4]],
  umbrella: ['umbrella', ['b', 'M50 6v76a9 9 0 0 1-18 0', 5], ['a', 'M6 52a44 42 0 0 1 88 0c-6-7-16-7-22 0-6-7-16-7-22 0-6-7-16-7-22 0-6-7-16-7-22 0z'], ['c', 'M28 52c0-18 8-34 22-42 14 8 22 24 22 42-6-7-16-7-22 0-6-7-16-7-22 0z']],
  slipper: ['slipper shoe sandal chappal footwear', ['b', 'M56 10c14-2 21 10 19 28-1 12 2 20 2 32 0 14-6 23-15 23S47 83 47 71c0-16-4-23-4-37 0-14 4-23 13-24z'], ['a', 'M38 7c14-2 21 10 19 28-1 12 2 20 2 32 0 14-6 23-15 23S29 80 29 68c0-16-4-23-4-37C25 17 29 8 38 7z'], ['c', 'M27 44l14-20 15 18', 7]],
  knife: ['knife blade', ['a', 'M42 4c16 10 20 34 16 58H42z'], ['b', R(40, 62, 20, 34, 5)], ['c', C(50, 71, 3) + C(50, 86, 3)]],
  chilli: ['chilli chili pepper lemon spicy', ['b', 'M34 24c-3-9 2-15 10-17', 6], ['c', 'M26 24c26-10 46 8 46 34 0 20-18 34-44 38 16-10 22-22 20-38-2-14-12-24-22-34z'], ['a', 'M50 30c8 6 12 16 11 28', 4]],
  egg: ['egg', ['a', 'M50 6c19 0 31 30 31 52a31 34 0 0 1-62 0C19 36 31 6 50 6z'], ['b', 'M20 54l12-9 9 11 10-12 10 12 9-11 10 9', 4], ['c', C(40, 76, 5) + C(58, 80, 4)]],
  milk: ['milk', ['a', 'M39 12h22v16c0 9 11 11 11 24v36a7 7 0 0 1-7 7H35a7 7 0 0 1-7-7V52c0-13 11-15 11-24z'], ['b', R(37, 4, 26, 10, 3)], ['c', R(28, 56, 44, 22)]],
  crow: ['crow bird caw peacock pigeon', ['c', 'M46 74l-6 20M58 70l2 24', 4], ['b', 'M16 42c6-20 32-24 46-8l32-8-20 24c2 20-16 32-36 28L12 92l12-24c-8-8-11-17-8-26z'], ['c', 'M17 40L0 50l19 6z'], ['a', C(31, 41, 4)], ['a', 'M46 52c8 6 18 6 26-2', 4]],
  owl: ['owl', ['b', 'M20 10l14 12h32l14-12v52a30 32 0 0 1-60 0z'], ['a', C(37, 42, 13) + C(63, 42, 13)], ['b', C(39, 43, 5) + C(61, 43, 5)], ['c', 'M50 48l7 12H43z'], ['a', 'M38 70l6 5 6-5 6 5 6-5M42 81l5 4 5-4 5 4', 3]],
  cat: ['cat kitten', ['b', 'M72 90c18 0 22-18 12-32', 7], ['b', 'M28 6l13 13h18L72 6v32c0 8-4 13-8 16 10 12 14 26 12 40H24c-2-14 2-28 12-40-4-3-8-8-8-16z'], ['c', E(41, 32, 5, 4) + E(59, 32, 5, 4)], ['a', 'M44 43l6 4 6-4', 3]],
  snake: ['snake serpent cobra', ['a', 'M18 88h44c22 0 22-26 0-26H42c-22 0-22-26 0-26h18', 12], ['a', 'M56 26c14-4 28 0 28 10s-14 14-28 10z'], ['b', C(72, 33, 2.6)], ['c', 'M84 37h9l5-4M93 37l5 5', 2.6], ['c', 'M28 88h8M48 88h8M50 62h8M40 36h0', 5]],
  paw: ['dog puppy animal cow goat', ['a', 'M50 46c14 0 27 15 25 30-2 13-15 9-25 9s-23 4-25-9c-2-15 11-30 25-30z'], ['c', E(19, 46, 9, 11) + E(38, 25, 9, 12) + E(62, 25, 9, 12) + E(81, 46, 9, 11)]],
  comet: ['star wish', ['c', 'M8 92L46 54M22 96l30-30M4 78l32-32', 5], ['a', star(64, 36, 32, 13, 5)]],
  moon: ['moon night evening dark midnight dusk', ['a', 'M58 6a45 45 0 1 0 36 62A37 37 0 0 1 58 6z'], ['c', star(80, 22, 11, 4.5, 5) + star(66, 46, 7, 3, 5)]],
  sun: ['sun morning noon daytime dawn afternoon', ['a', Array.from({ length: 12 }, (_, i) => { const t = (i * Math.PI) / 6; return `M${(50 + 33 * Math.cos(t)).toFixed(1)} ${(50 + 33 * Math.sin(t)).toFixed(1)}L${(50 + 45 * Math.cos(t)).toFixed(1)} ${(50 + 45 * Math.sin(t)).toFixed(1)}`; }).join(''), 6], ['c', C(50, 50, 25)]],
  rain: ['rain storm cloud thunder flood', ['a', 'M26 58a18 18 0 0 1 0-36A25 25 0 0 1 73 20a19 19 0 0 1 3 38z'], ['c', 'M30 68l-7 18M48 68l-7 18M66 68l-7 18M82 68l-7 18', 5]],
  fire: ['fire burn flame stove hot', ['c', 'M54 4c4 20 28 30 28 56a32 34 0 0 1-64 0c0-14 8-20 12-32 4 6 6 8 8 14 8-10 14-22 16-38z'], ['a', 'M51 44c2 12 14 16 14 30a15 17 0 0 1-30 0c0-8 5-11 8-17 2 3 3 5 4 7 2-6 4-12 4-20z']],
  lamp: ['lamp light oil', ['c', 'M50 2c11 14 15 22 15 30a15 15 0 0 1-30 0c0-8 4-16 15-30z'], ['a', 'M50 20c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z'], ['b', 'M8 54h84c0 20-18 28-34 28v6h14v8H28v-8h14v-6C26 82 8 74 8 54z'], ['a', 'M22 62h50', 4]],
  candle: ['die death dead funeral ghost spirit', ['c', 'M50 32c-14-8 10-14 0-28', 5], ['b', 'M50 44V34', 4], ['a', R(36, 42, 28, 46, 3)], ['b', R(24, 86, 52, 8, 4)], ['c', 'M36 46h28v9c-4 0-4 9-8 9s-4-7-8-7-4 5-7 5-5-7-5-7z']],
  bell: ['bell doorbell guest visitor visit arrive company', ['c', C(50, 84, 9)], ['a', 'M50 12c18 0 25 12 25 28 0 20 7 26 13 36H12c6-10 13-16 13-36 0-16 7-28 25-28z'], ['b', 'M50 12V4', 7], ['b', 'M20 66h60', 4]],
  ring: ['marry marriage wedding husband wife ring bride groom', ['c', C(50, 64, 27), 9], ['a', 'M30 24l10-16h20l10 16-20 21z'], ['b', 'M30 24h40M42 24l8 20 8-20', 2.5]],
  cradle: ['baby child children pregnant son daughter birth', ['b', 'M12 84c22 13 54 13 76 0', 7], ['a', 'M8 44h84c0 24-16 36-42 36S8 68 8 44z'], ['c', 'M52 44V8c24 0 38 14 40 36z'], ['b', 'M20 58h60', 3]],
  suitcase: ['travel journey trip leave leaving luggage road bus train flight abroad', ['b', 'M36 32V18h28v14', 7], ['a', R(8, 30, 84, 56, 7)], ['c', R(22, 30, 10, 56) + R(68, 30, 10, 56)], ['b', R(43, 52, 14, 10, 2)]],
  quarrel: ['quarrel fight argue argument enemy anger angry', ['a', 'M4 12h48v38H30L16 64V50H4z'], ['b', 'M48 40h48v38H86v14L70 78H48z'], ['c', 'M62 2L44 38h14l-10 34 32-44H64l10-26z']],
  thermometer: ['ill illness sick sickness fever cough cold disease health', ['a', R(40, 4, 20, 68, 10)], ['a', C(50, 78, 18)], ['c', R(46, 28, 8, 50, 4) + C(50, 78, 11)], ['b', 'M66 18h12M66 32h8M66 46h12', 4]],
  coin: ['money coin rich wealth poor debt gold salary cash', ['c', C(37, 60, 31)], ['a', C(61, 40, 33)], ['b', C(61, 40, 24), 3], ['b', star(61, 40, 14, 6, 5)]],
  purse: ['purse wallet bag', ['c', 'M34 20L26 5h48l-8 15z'], ['a', 'M34 26C16 40 8 56 8 70c0 16 14 24 42 24s42-8 42-24c0-14-8-30-26-44z'], ['b', R(30, 19, 40, 9, 4)], ['b', C(50, 62, 14), 4]],
  horseshoe: ['luck lucky unlucky fortune misfortune', ['a', 'M27 88C0 44 22 12 50 12s50 32 23 76', 16], ['b', C(24, 66, 3) + C(20, 44, 3) + C(31, 24, 3) + C(50, 13, 3) + C(69, 24, 3) + C(80, 44, 3) + C(76, 66, 3)], ['c', star(50, 58, 14, 6, 5)]],
  wilted: ['dry wither wilt fade ruin shrivel', ['c', R(28, 60, 44, 11, 2)], ['c', 'M32 73h36l-5 23H37z'], ['a', 'M50 60C51 36 46 20 34 17c-9-2-14 5-15 14M50 48c5-14 18-17 24-7', 4.5], ['a', 'M20 28c-13 9-15 24-7 35 10-8 14-22 7-35zM74 38c12 6 14 19 8 29-10-6-14-18-8-29z'], ['b', 'M78 92c5-8 14-9 20-5-4 8-13 9-20 5zM4 92c4-6 11-7 16-3-3 6-10 7-16 3z'], ['b', 'M18 36c-2 7-3 13-4 20M76 45c2 6 3 10 5 16', 2]],
  calendar: ['plan date appointment tomorrow today day week tuesday friday monday saturday sunday wednesday thursday birthday', ['b', R(33, 8, 6, 18, 3) + R(62, 8, 6, 18, 3)], ['a', R(12, 18, 76, 72, 4)], ['c', 'M12 22a4 4 0 0 1 4-4h68a4 4 0 0 1 4 4v14H12z'], ['b', [22, 38, 54, 70].flatMap((x) => [46, 60, 74].map((y) => R(x, y, 9, 8, 1))).join('')], ['c', C(58.5, 64, 10), 4]],
  clock: ['clock time late early wait hour', ['a', C(50, 50, 44)], ['b', C(50, 50, 37), 4], ['b', 'M50 50V24', 6], ['c', 'M50 50l19 13', 6], ['b', C(50, 50, 4)]],
  bed: ['bed sleep nap pillow dream wake', ['b', R(4, 20, 9, 70, 3) + R(88, 60, 8, 30, 3)], ['a', R(10, 56, 82, 20, 4)], ['a', R(16, 42, 24, 17, 7)], ['c', 'M42 46h40a10 10 0 0 1 10 10v16H42z']],
  book: ['book study exam read school homework', ['a', 'M48 26C36 15 20 14 4 18v62c16-4 32-3 44 8zM52 26c12-11 28-12 44-8v62c-16-4-32-3-44 8z'], ['b', 'M14 34c9-1 17 1 24 5M14 48c9-1 17 1 24 5M14 62c9-1 17 1 24 5M62 53c7-4 15-6 24-5M62 67c7-4 15-6 24-5', 3], ['c', 'M66 15c5-2 9-3 14-3v30l-7-6-7 8z']],
  letter: ['letter news post message', ['a', R(6, 20, 88, 62, 4)], ['b', 'M16 54h34M16 66h24', 4], ['c', R(68, 28, 18, 22, 1)]],
  phone: ['phone mobile call', ['b', R(26, 3, 48, 94, 9)], ['a', R(32, 14, 36, 66, 2)], ['c', C(50, 88, 4)], ['c', 'M42 44c0-12 16-12 16-2 0 6-8 6-8 14M50 64v1', 5]],
  key: ['key lock', ['c', C(27, 50, 17), 11], ['a', 'M45 50h48M74 52v16M89 52v20', 9]],
  ladder: ['ladder climb', ['a', 'M32 4L22 96M68 4l10 92', 7], ['c', 'M31 20h38M29 38h42M27 56h46M25 74h50', 6]],
  whistle: ['whistle sing song', ['a', C(34, 60, 26)], ['a', R(34, 34, 60, 19, 3)], ['b', C(34, 60, 10)], ['c', 'M50 22l4-16M66 24l10-14M34 24l-4-15', 5]],
  burst: ['sneeze hiccup noise loud laugh cry suddenly', ['c', star(50, 50, 48, 27, 11)], ['a', star(50, 50, 31, 18, 11, 0.2)], ['b', R(46, 34, 8, 20, 3) + C(50, 64, 5)]],
  chair: ['chair sit seat bench', ['a', 'M26 4v92M26 56h48v40', 9], ['c', R(30, 42, 48, 13, 5)], ['b', 'M30 18h22M30 30h22', 5]],
  flower: ['flower garland jasmine rose', ['b', 'M50 56v40', 6], ['b', 'M50 84c4-14 16-18 28-16-2 12-14 18-28 16z'], ['a', [0, 1, 2, 3, 4, 5].map((i) => C(+(50 + 19 * Math.cos((i * Math.PI) / 3)).toFixed(1), +(34 + 19 * Math.sin((i * Math.PI) / 3)).toFixed(1), 12)).join('')], ['c', C(50, 34, 11)]],
  tree: ['tree plant leaf garden coconut banana jackfruit mango fruit', ['b', R(44, 52, 12, 44, 2)], ['a', C(50, 32, 27) + C(27, 46, 18) + C(73, 46, 18)], ['c', C(38, 30, 5) + C(60, 24, 5) + C(68, 46, 5) + C(28, 48, 5) + C(49, 46, 5)]],
  window: ['window', ['a', R(10, 8, 80, 78, 3)], ['b', R(18, 16, 29, 29) + R(53, 16, 29, 29) + R(18, 51, 29, 29) + R(53, 51, 29, 29)], ['c', 'M10 8h24c0 26-8 40-24 52zM90 8H66c0 26 8 40 24 52z'], ['b', R(4, 86, 92, 8, 2)]],
  door: ['door threshold doorstep gate entrance step', ['a', R(24, 5, 52, 86, 2)], ['b', R(32, 14, 36, 28) + R(32, 50, 36, 32)], ['c', C(69, 47, 3.6)], ['c', R(8, 90, 84, 7, 2)]],
  house: ['house home family roof', ['a', R(16, 42, 68, 52)], ['b', 'M2 50L50 8l48 42z'], ['c', R(42, 62, 18, 32)], ['b', R(24, 60, 11, 12) + R(67, 60, 11, 12)]],
  water: ['water drink glass tea coffee thirsty wash bath', ['a', 'M18 8h64l-9 86H27z'], ['c', 'M25 40h50l-5 47H30z'], ['b', 'M25 40c8-6 17 5 25 0s17 5 25 0', 4]],
  heart: ['heart love happy happiness friend', ['c', 'M50 90C22 68 6 52 6 32 6 8 38 4 50 26 62 4 94 8 94 32c0 20-16 36-44 58z'], ['a', 'M22 34c0-9 6-14 13-14', 6]],
  plate: ['meal food eat eating dinner lunch breakfast supper table dish cook rice hungry curry', ['a', C(50, 50, 46)], ['b', C(50, 50, 34), 2.5], ['c', 'M30 54c-3-14 9-25 22-23 11 2 19 11 17 23-2 11-11 14-20 13s-17-3-19-13z'], ['b', C(42, 46, 2.2) + C(50, 41, 2.2) + C(58, 47, 2.2) + C(48, 53, 2.2) + C(57, 57, 2.2) + C(40, 57, 2.2)]],
  foot: ['foot feet leg walk run toe', ['a', 'M36 42c14-7 28 1 28 17 0 10-7 14-7 21s-4 16-14 16-15-8-15-18 3-10 1-18 0-14 7-18z'], ['c', E(33, 24, 8, 10) + C(49, 19, 7) + C(61, 24, 6) + C(70, 32, 5.2) + C(76, 42, 4.6)]],
  eye: ['eye look see watch twitch stare', ['a', 'M2 50C18 24 34 15 50 15s32 9 48 35C82 76 66 85 50 85S18 76 2 50z'], ['c', C(50, 50, 23)], ['b', C(50, 50, 11)], ['a', C(57, 43, 4)]],
  hand: ['hand finger palm touch', ['a', 'M33 56V26M45.5 52V13M58 52V15M70 58V28', 11], ['a', 'M27.5 50h48v18c0 16-10 27-24 27S27.5 84 27.5 68z'], ['a', 'M34 74L14 53', 12], ['c', C(45.5, 14, 4.5) + C(58, 17, 4) + C(33, 27, 4) + C(47, 62, 5.5) + C(60, 58, 4) + C(56, 72, 4.5) + C(41, 73, 3.5)], ['b', C(52, 64, 2) + C(63, 67, 2) + C(47, 80, 2) + C(58, 28, 1.8) + C(34, 38, 1.8)]],
  speech: ['speak talk say said tell discuss word promise lie gossip name', ['a', 'M6 12h88v54H46L26 88V66H6z'], ['c', 'M22 30h56', 7], ['b', 'M22 48h34', 7]],
  sealed: ['secret unknown', ['a', R(6, 20, 88, 62, 4)], ['b', 'M8 22l42 34 42-34', 4], ['c', star(50, 58, 17, 14, 14)], ['b', C(50, 58, 8), 2.5]],
};
export const pictures = Object.keys(PICTURES);
const MEANS = Object.fromEntries(pictures.map((p) => [p, new Set(PICTURES[p][0].split(' ').map(stem))]));

// Which picture suits these words. 'letters' means none does: print the words themselves, large.
export function pictureFor(text, chosen) {
  if (chosen === 'letters' || PICTURES[chosen]) return chosen;
  if (/\b(not|never|won'?t)\b[^.]*\b(happen|succeed|work out)/i.test(text)) return 'cancelled';
  const words = keen(text);
  return pictures.find((p) => [...words].some((w) => MEANS[p].has(w))) || 'letters';
}
// Every idea in a sentence, so that different words for the same thing still find the right rule.
export const ideas = (text) => { const words = keen(text); return new Set(pictures.filter((p) => [...words].some((w) => MEANS[p].has(w)))); };

/* ---------- ink ---------- */

const RED = '#d2321f', MUSTARD = '#eeb021', NIGHT = '#15233b', PAPER = '#f7f2e4', GREEN = '#17695b';
export const INKS = {
  red: { ground: RED, text: PAPER, a: PAPER, b: NIGHT, c: MUSTARD },
  mustard: { ground: MUSTARD, text: NIGHT, a: PAPER, b: NIGHT, c: RED },
  night: { ground: NIGHT, text: PAPER, a: PAPER, b: RED, c: MUSTARD },
  green: { ground: GREEN, text: PAPER, a: PAPER, b: NIGHT, c: MUSTARD },
  paper: { ground: PAPER, text: NIGHT, a: RED, b: NIGHT, c: MUSTARD },
};
// Each poster takes the next pair, so neighbours on the wall never match.
const PAIRS = [['red', 'night'], ['mustard', 'red'], ['night', 'mustard'], ['green', 'paper'], ['paper', 'red'], ['red', 'mustard'], ['mustard', 'night'], ['night', 'paper'], ['green', 'mustard']];
export const inksFor = (no) => PAIRS[(no - 1) % PAIRS.length].map((n) => INKS[n]);

const SVG = 'http://www.w3.org/2000/svg';
export function art(name, inks) {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '-4 -4 108 108');
  svg.setAttribute('aria-hidden', 'true');
  for (const [ink, d, line] of (PICTURES[name] || []).slice(1)) {
    const p = document.createElementNS(SVG, 'path');
    p.setAttribute('d', d);
    p.setAttribute('fill', line ? 'none' : inks[ink]);
    if (line) { p.setAttribute('stroke', inks[ink]); p.setAttribute('stroke-width', line); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); }
    svg.append(p);
  }
  return svg;
}
export function paintArt(ctx, name, inks, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.lineCap = ctx.lineJoin = 'round';
  for (const [ink, d, line] of (PICTURES[name] || []).slice(1)) {
    const p = new Path2D(d);
    if (line) { ctx.lineWidth = line; ctx.strokeStyle = inks[ink]; ctx.stroke(p); } else { ctx.fillStyle = inks[ink]; ctx.fill(p); }
  }
  ctx.restore();
}

/* ---------- the poster itself ---------- */

const sizeOf = (t) => (t.length < 28 ? 's' : t.length < 70 ? 'm' : t.length < 130 ? 'l' : 'xl');

// The longest word limits the size of the lettering, so that no word is ever broken in two.
const longest = (t) => Math.max(5, ...t.split(/[\s-]+/).map((w) => w.length));

// One half: the words, and the picture that goes with them. Her own wording comes first when we have it.
export function half(kind, text, own, inks, picture, tag = 'p') {
  const main = own || text;
  return el('div', { class: `half ${kind} ${sizeOf(main)}${picture === 'letters' ? ' letters' : ''}`, style: `--ground:${inks.ground};--text:${inks.text};--bar:${inks.c};--longest:${longest(main)}` },
    el('div', { class: 'words' },
      el(tag, own ? { class: 'main', lang: 'ml' } : { class: 'main' }, capital(main)),
      own && el('p', { class: 'english' }, capital(text))),
    picture !== 'letters' && el('div', { class: 'art' }, art(picture, inks)));
}
export function lowerHalf(rule) {
  const inks = inksFor(rule.no)[1];
  if (!rule.outcome) return half('outcome unknown', 'Not yet disclosed', '', inks, 'sealed');
  return half('outcome', rule.outcome, rule.ownOutcome, inks, pictureFor(rule.outcome, rule.pictures?.[1]));
}
// The whole poster. poster.lift(true) opens the flap; `changed` hears about it.
export function poster(rule, { tag = 'h2', locked = false, changed = () => {} } = {}) {
  const lower = lowerHalf(rule);
  const flap = el('button', { type: 'button', class: 'flap', 'aria-expanded': 'false', disabled: locked },
    el('span', { class: 'link', style: `--longest:${longest(rule.link || 'consequence') + 1}` }, rule.link ? capital(rule.link) + '\u2026' : 'Consequence'),
    locked ? null : el('span', { class: 'lift' }, 'Lift the flap'));
  const node = el('article', { class: 'poster' },
    el('p', { class: 'no' }, el('span', {}, `Regulation ${rule.no}`), el('span', {}, 'Dept. of Consequences')),
    half('deed', rule.deed, rule.ownDeed, inksFor(rule.no)[0], pictureFor(rule.deed, rule.pictures?.[0]), tag),
    el('div', { class: 'lower' }, lower, flap));
  let up = false;
  lower.style.visibility = 'hidden';
  node.lift = async (open = !up) => {
    if (open === up) return;
    up = open;
    node.classList.toggle('up', up);
    flap.setAttribute('aria-expanded', String(up));
    flap.style.visibility = lower.style.visibility = '';
    changed(up);
    if (!calm()) {
      const turns = [{ transform: 'rotateX(0deg)' }, { transform: 'rotateX(105deg)' }];
      await flap.animate(up ? turns : turns.reverse(), { duration: up ? 460 : 320, easing: up ? 'cubic-bezier(.3,0,.2,1)' : 'cubic-bezier(.5,0,.6,1)' }).finished.catch(() => {});
    }
    if (up !== open) return;
    (up ? flap : lower).style.visibility = 'hidden';
  };
  flap.addEventListener('click', () => node.lift(true));
  lower.addEventListener('click', () => { if (up && !locked) node.lift(false); });
  return node;
}
