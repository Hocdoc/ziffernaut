import type { Lang } from '../i18n';
import { num, symbol } from './format';
import { result, type Op, type Task } from './tasks';

/**
 * A helping step after a wrong answer. Times tables are derived from known core facts
 * (·5, ·10), sums and differences are split into tens and ones. Never gives the answer
 * away on its own; returns null when there is no simple step.
 */
export function hint(t: Task, lang: Lang): string | null {
  const eq = (op: Op, a: number, b: number) =>
    `${num(a, lang)} ${symbol(op, lang)} ${num(b, lang)} = ${num(result(op, a, b), lang)}`;
  const open = (op: Op, a: number, b: number) =>
    `${num(a, lang)} ${symbol(op, lang)} ${num(b, lang)} = ?`;

  if (t.written) return null;

  if (t.kind === 'first' || t.kind === 'second') {
    const c = result(t.op, t.a, t.b);
    const known = t.kind === 'first' ? t.b : t.a;
    switch (t.op) {
      case 'add': return open('sub', c, known);
      case 'sub': return t.kind === 'first' ? open('add', c, known) : open('sub', known, c);
      case 'mul': return open('div', c, known);
      case 'div': return t.kind === 'first' ? open('mul', c, known) : open('div', known, c);
    }
  }

  const { a, b } = t;
  if (t.op === 'add' || t.op === 'sub') {
    if (b < 10) {
      const toTen = t.op === 'add' ? (10 - (a % 10)) % 10 : a % 10;
      if (toTen === 0 || toTen >= b) return null;
      return `${eq(t.op, a, toTen)}, ${open(t.op, result(t.op, a, toTen), b - toTen)}`;
    }
    const top = 10 ** (String(b).length - 1);
    const head = Math.floor(b / top) * top;
    if (head === b) return null;
    return `${eq(t.op, a, head)}, ${open(t.op, result(t.op, a, head), b - head)}`;
  }

  if (t.op === 'mul') {
    const [x, y] = a <= b ? [a, b] : [b, a];
    if (y > 10) {
      // 14 · 6 -> 10 · 6 and 4 · 6; 30 · 7 -> 3 · 7
      if (y % 10 === 0) return x % 10 === 0 ? eq('mul', x / 10, y / 10) : open('mul', x, y / (10 ** trailingZeros(y)));
      if (y < 100 && x <= 10) return `${eq('mul', y - (y % 10), x)}, ${eq('mul', y % 10, x)}`;
      return null;
    }
    if (x === 1 || y === 10) return null;
    if (y === 9) return `${eq('mul', x, 10)}, ${open('sub', x * 10, x)}`;
    if (y > 5) return `${eq('mul', x, 5)}, ${eq('mul', x, y - 5)}`;
    return `${eq('mul', x, y - 1)}, ${open('add', x * (y - 1), x)}`;
  }

  const q = Math.floor(a / b);
  if (t.kind === 'remainder') return `${eq('mul', q, b)}`;
  return `? ${symbol('mul', lang)} ${num(b, lang)} = ${num(a, lang)}`;
}

function trailingZeros(n: number): number {
  let z = 0;
  while (n % 10 === 0 && n > 0) { n /= 10; z++; }
  return z;
}
