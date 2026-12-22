/**
 * All drawings: ink outlines filled with coloured-pencil hatching, as if drawn
 * into a squared exercise book. Everything here is original artwork.
 */
import type { Op } from '../math/tasks';

export const INK = '#20285e';

const CRAYONS: Record<string, [tint: string, stroke: string]> = {
  red: ['#ffc4bd', '#e8473f'],
  orange: ['#ffdcb8', '#ff9142'],
  yellow: ['#ffeeb0', '#ffc931'],
  green: ['#c8ecd0', '#4db36b'],
  blue: ['#cbe5fb', '#5aa9f0'],
  pink: ['#fdd6e6', '#f47ba6'],
  grey: ['#e3e8f2', '#a9b4cc'],
};

export const OP_COLOR: Record<Op, string> = { add: 'green', sub: 'orange', mul: 'blue', div: 'pink' };

const hatch = (id: string, tint: string, stroke: string): string => `
  <pattern id="h-${id}" width="7" height="42" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
    <rect width="7" height="42" fill="${tint}"/>
    <path d="M3 -1C4.4 9 1.8 17 3.2 25S2.2 37 3 43" fill="none" stroke="${stroke}" stroke-width="4.6"/>
  </pattern>`;

/** Shared patterns; must be in the document once, before any drawing is shown. */
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  ${Object.entries(CRAYONS).map(([id, [tint, stroke]]) => hatch(id, tint, stroke)).join('')}
  <pattern id="p-dots" width="26" height="26" patternUnits="userSpaceOnUse">
    <rect width="26" height="26" fill="url(#h-red)"/><circle cx="7" cy="7" r="5" fill="#fff"/><circle cx="20" cy="20" r="4" fill="#fff"/>
  </pattern>
  <pattern id="p-tiger" width="60" height="30" patternUnits="userSpaceOnUse">
    <rect width="60" height="30" fill="url(#h-orange)"/>
    <path d="M0 3Q14 6 22 13Q10 12 0 9ZM60 16Q46 18 38 26Q50 26 60 22Z" fill="${INK}"/>
  </pattern>
  <pattern id="p-melon" width="24" height="28" patternUnits="userSpaceOnUse">
    <rect width="24" height="28" fill="url(#h-red)"/>
    <ellipse cx="6" cy="7" rx="2" ry="3.4" fill="${INK}"/><ellipse cx="18" cy="20" rx="2" ry="3.4" fill="${INK}"/>
  </pattern>
  <pattern id="p-rainbow" width="120" height="100" patternUnits="userSpaceOnUse">
    ${['red', 'orange', 'yellow', 'green', 'blue'].map((c, i) => `<rect y="${i * 20}" width="120" height="20" fill="url(#h-${c})"/>`).join('')}
  </pattern>
</defs></svg>`;

const SKINS: Record<string, [body: string, trim: string]> = {
  red: ['h-red', 'h-yellow'],
  blue: ['h-blue', 'h-orange'],
  green: ['h-green', 'h-yellow'],
  pink: ['h-pink', 'h-blue'],
  dots: ['p-dots', 'h-green'],
  tiger: ['p-tiger', 'h-yellow'],
  melon: ['p-melon', 'h-green'],
  rainbow: ['p-rainbow', 'h-pink'],
};

const line = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;

/** The rocket. Its pilot, the Ziffernaut, is the digit of the chosen grade. */
export function rocket(skin: string, digit: number | string, flame = true): string {
  const [body, trim] = SKINS[skin] ?? SKINS.red!;
  return `<svg class="art rocket" viewBox="0 0 120 200" aria-hidden="true">
    ${flame ? `<g class="flame"><path d="M42 148Q36 176 60 197Q84 174 78 148Z" fill="url(#h-orange)" ${line}/>
      <path d="M51 150Q48 168 60 181Q72 168 69 150Z" fill="url(#h-yellow)"/></g>` : ''}
    <path d="M31 92Q8 112 9 152Q22 140 38 138Z" fill="url(#${trim})" ${line}/>
    <path d="M89 92Q112 111 111 152Q98 140 82 138Z" fill="url(#${trim})" ${line}/>
    <path d="M60 5C88 32 97 86 85 146Q60 153 35 146C23 86 32 32 60 5Z" fill="url(#${body})" ${line}/>
    <path d="M60 5Q76 20 84 43Q60 51 36 43Q44 20 60 5Z" fill="url(#${trim})" ${line}/>
    <circle cx="60" cy="81" r="23" fill="#fff" ${line}/>
    <text x="60" y="100" text-anchor="middle" class="pilot">${digit}</text>
    <g fill="#fff" stroke="${INK}" stroke-width="2"><circle cx="54" cy="68" r="5"/><circle cx="66" cy="68" r="5"/></g>
    <g fill="${INK}"><circle cx="55" cy="67.5" r="2.1"/><circle cx="67" cy="67.5" r="2.1"/></g>
    <path d="M44 128Q60 133 76 128" fill="none" ${line}/>
  </svg>`;
}

const eyes = (x1: number, x2: number, y: number, r = 7): string => `
  <g fill="#fff" stroke="${INK}" stroke-width="2.5"><circle cx="${x1}" cy="${y}" r="${r}"/><circle cx="${x2}" cy="${y}" r="${r}"/></g>
  <g fill="${INK}"><circle cx="${x1 + 1.5}" cy="${y}" r="${r / 2.2}"/><circle cx="${x2 + 1.5}" cy="${y}" r="${r / 2.2}"/></g>`;
const smile = (x: number, y: number, w = 8): string =>
  `<path d="M${x - w} ${y}Q${x} ${y + w} ${x + w} ${y}" fill="none" ${line}/>`;

const BUDDIES: Record<string, string> = {
  blob: `<path d="M36 30Q30 14 24 10M64 30Q70 14 76 10" fill="none" ${line}/>
    <circle cx="23" cy="9" r="5" fill="url(#h-yellow)" ${line}/><circle cx="77" cy="9" r="5" fill="url(#h-yellow)" ${line}/>
    <path d="M50 22C78 22 86 48 85 72Q86 92 74 90Q66 82 58 91Q50 97 42 91Q34 82 26 90Q14 92 15 72C14 48 22 22 50 22Z" fill="url(#h-green)" ${line}/>
    ${eyes(39, 61, 50, 9)}${smile(50, 68)}`,
  cat: `<path d="M18 46L20 12L42 26Q50 24 58 26L80 12L82 46Q90 90 50 91Q10 90 18 46Z" fill="url(#h-orange)" ${line}/>
    ${eyes(36, 64, 50)}<path d="M46 62L54 62L50 67Z" fill="${INK}"/>${smile(43, 69, 7)}${smile(57, 69, 7)}
    <path d="M22 62L6 58M22 69L7 73M78 62L94 58M78 69L93 73" ${line}/>`,
  robot: `<path d="M50 22L50 9" ${line}/><circle cx="50" cy="8" r="5" fill="url(#h-red)" ${line}/>
    <path d="M10 48L18 48L18 64L10 64ZM90 48L82 48L82 64L90 64Z" fill="url(#h-yellow)" ${line}/>
    <path d="M20 23L80 21L82 88L18 90Z" fill="url(#h-grey)" ${line}/>
    ${eyes(37, 63, 45, 9)}<path d="M32 67L68 66L68 78L32 79ZM44 67L44 78M56 67L56 78" fill="#fff" ${line}/>`,
  octo: `<path d="M50 10C78 10 84 34 80 56Q94 66 88 86Q80 92 76 76Q72 96 60 88Q54 74 50 74Q46 74 40 88Q28 96 24 76Q20 92 12 86Q6 66 20 56C16 34 22 10 50 10Z" fill="url(#h-pink)" ${line}/>
    ${eyes(38, 62, 38, 9)}${smile(50, 54)}`,
  owl: `<path d="M20 14Q34 24 50 22Q66 24 80 14Q90 50 78 78Q64 94 50 93Q36 94 22 78Q10 50 20 14Z" fill="url(#h-blue)" ${line}/>
    <path d="M34 62Q50 54 66 62Q66 86 50 88Q34 86 34 62Z" fill="#fff" ${line}/>
    ${eyes(35, 65, 42, 13)}<path d="M44 50L56 50L50 62Z" fill="url(#h-orange)" ${line}/>`,
  sheep: `<path d="M34 78L34 94M66 78L66 94" ${line}/>
    <path d="M26 74Q8 74 12 56Q2 42 18 34Q20 16 38 20Q50 8 62 20Q80 16 82 34Q98 42 88 56Q92 74 74 74Q62 86 50 78Q38 86 26 74Z" fill="#fff" ${line}/>
    <path d="M34 38Q50 30 66 38Q68 66 50 68Q32 66 34 38Z" fill="url(#h-grey)" ${line}/>
    <path d="M34 40Q22 38 20 48Q28 52 35 47M66 40Q78 38 80 48Q72 52 65 47" fill="url(#h-grey)" ${line}/>
    ${eyes(43, 57, 46, 5.5)}${smile(50, 57, 5)}`,
};

export const buddy = (id: string): string =>
  `<svg class="art buddy" viewBox="0 0 100 100" aria-hidden="true">${BUDDIES[id] ?? ''}</svg>`;

const ROCKS = [
  'M22 6L58 2L86 8L98 34L95 66L78 92L44 98L14 90L2 62L6 26Z',
  'M14 14L40 3L74 5L94 24L98 60L84 88L56 97L22 93L5 70L2 38Z',
  'M28 4L66 6L90 18L97 48L90 80L62 97L30 95L8 78L3 44L10 20Z',
];

/** Stretches behind the task text, hence the non-scaling outline. */
export function rock(color: string, variant: number): string {
  return `<svg class="rock" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path d="${ROCKS[variant % ROCKS.length]}" fill="url(#h-${color})" stroke="${INK}" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`;
}

const STAR = 'M50 6L63 37L96 40L71 62L79 95L50 77L21 95L29 62L4 40L37 37Z';
export const star = (cls = ''): string =>
  `<svg class="art star ${cls}" viewBox="0 0 100 100" aria-hidden="true"><path d="${STAR}" fill="url(#h-yellow)" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/></svg>`;

export const heart = (full: boolean): string =>
  `<svg class="art heart" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 90C16 64 4 48 8 30C13 10 38 8 50 28C62 8 88 10 92 30C96 48 84 64 50 90Z" fill="${full ? 'url(#h-red)' : '#fff'}" stroke="${INK}" stroke-width="6" ${full ? '' : 'stroke-dasharray="9 9"'} stroke-linejoin="round"/></svg>`;

export const tick = (): string =>
  `<svg class="tick" viewBox="0 0 100 80" aria-hidden="true"><path pathLength="1" d="M8 44Q22 52 32 70Q50 28 92 8" fill="none" stroke="#d3222f" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const icon = (body: string): string =>
  `<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const ICONS = {
  pause: icon('<path d="M8.5 5v14M15.5 5v14"/>'),
  soundOn: icon('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9q2 3 0 6M18.5 6.5q4 5.5 0 11"/>'),
  soundOff: icon('<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM16 9.500l5 5M21 9.500l-5 5"/>'),
  del: icon('<path d="M9 6h11v12H9l-6-6zM12.5 10l4 4M16.5 10l-4 4"/>'),
  check: icon('<path d="M4.5 13l5 5L19.5 6.5"/>'),
  next: icon('<path d="M5 12h14M13 6l6 6-6 6"/>'),
  back: icon('<path d="M19 12H5M11 6l-6 6 6 6"/>'),
};

export function sticker(mark: string, color: string, have: boolean): string {
  const size = mark.length > 3 ? 25 : mark.length > 2 ? 32 : 42;
  return `<svg class="art sticker-art" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 4L62 14L78 11L84 26L97 35L92 50L97 65L84 74L78 89L62 86L50 96L38 86L22 89L16 74L3 65L8 50L3 35L16 26L22 11L38 14Z"
      fill="${have ? `url(#h-${color})` : 'none'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round" ${have ? '' : 'stroke-dasharray="5 6" opacity=".55"'}/>
    ${have ? '<circle cx="50" cy="50" r="30" fill="#fff"/>' : ''}
    <g ${have ? '' : 'opacity=".55"'}>${mark === '✓'
      ? `<path d="M36 52L46 62L65 38" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
      : `<text x="50" y="${50 + size * 0.36}" text-anchor="middle" font-size="${size}" class="mark">${mark}</text>`}</g></svg>`;
}

/** Hilly ground of the action games. */
export const ground = (): string => `<svg class="ground" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true">
  <path d="M0 34Q60 14 120 28T240 20T400 32V70H0Z" fill="url(#h-green)" stroke="${INK}" stroke-width="3" vector-effect="non-scaling-stroke"/></svg>`;

export const planet = (color: string, ring = false): string => `<svg class="art planet" viewBox="0 0 140 100" aria-hidden="true">
  <circle cx="70" cy="50" r="34" fill="url(#h-${color})" ${line}/>
  <path d="M52 34Q62 28 70 34M78 62Q88 58 92 64" fill="none" ${line}/>
  ${ring ? `<path d="M38 58C4 74 6 84 40 76S140 34 134 26Q128 20 101 34" fill="none" ${line}/>` : ''}</svg>`;

export const cloud = (): string => `<svg class="art cloud" viewBox="0 0 140 70" aria-hidden="true">
  <path d="M28 60Q6 58 10 42Q14 28 32 32Q38 10 62 12Q82 12 88 28Q112 20 120 38Q134 44 126 58Q80 64 28 60Z" fill="#fff" ${line}/></svg>`;

export const satellite = (): string => `<svg class="art satellite" viewBox="0 0 140 70" aria-hidden="true">
  <path d="M6 22L48 18L50 46L8 50ZM92 18L134 22L132 50L90 46Z" fill="url(#h-blue)" ${line}/>
  <path d="M27 20L29 48M113 20L111 48M50 32L90 32" ${line}/><path d="M56 14L84 14L86 52L54 52Z" fill="url(#h-yellow)" ${line}/></svg>`;

/** Preview scene on the home page for the falling game. */
export function meteorScene(tasks: [string, string, string], skin: string, digit: number): string {
  const rockAt = (x: number, y: number, color: string, text: string, v: number) => {
    const w = 50 + text.length * 14;
    return `
    <g class="scene-rock" transform="translate(${x} ${y})">
      <path d="M${w * 0.3} -4L${w * 0.3 + 6} -26M${w * 0.52} -8L${w * 0.52 + 8} -40M${w * 0.74} -3L${w * 0.74 + 6} -22" ${line} opacity=".5"/>
      <path d="${ROCKS[v]}" transform="scale(${w / 100} .62)" fill="url(#h-${color})" stroke="${INK}" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
      <rect x="${w * 0.13}" y="15" width="${w * 0.74}" height="32" rx="5" fill="#fff"/>
      <text x="${w / 2}" y="40" text-anchor="middle" class="scene-text">${text}</text></g>`;
  };
  return `<svg class="scene" viewBox="0 0 520 250" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    ${rockAt(40, 46, 'blue', tasks[0], 0)}${rockAt(196, 86, 'green', tasks[1], 1)}${rockAt(350, 40, 'pink', tasks[2], 2)}
    <path d="M-5 222Q90 196 190 212T360 204T525 216V255H-5Z" fill="url(#h-green)" stroke="${INK}" stroke-width="3"/>
    <svg x="62" y="130" width="62" height="103" viewBox="0 0 120 200">${rocket(skin, digit, false).replace(/^<svg[^>]*>|<\/svg>$/g, '')}</svg>
    <path d="M112 130L196 122" stroke="#d3222f" stroke-width="4" stroke-dasharray="10 9" stroke-linecap="round"/></svg>`;
}
