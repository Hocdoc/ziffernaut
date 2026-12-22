import type { Lang } from '../i18n';
import { answers, result, type Op, type Task } from './tasks';

const SYMBOLS: Record<Lang, Record<Op, string>> = {
  de: { add: '+', sub: '−', mul: '·', div: ':' },
  en: { add: '+', sub: '−', mul: '×', div: '÷' },
};

export const symbol = (op: Op, lang: Lang): string => SYMBOLS[lang][op];

/** Austrian schools group with a small gap (10 000), English uses commas (10,000). */
export function num(n: number, lang: Lang): string {
  const digits = String(n);
  if (n < (lang === 'de' ? 10_000 : 1_000)) return digits;
  return digits.replace(/\B(?=(\d{3})+$)/g, lang === 'de' ? '\u00a0' : ',');
}

export const GAP = '?';

/** The question as shown to the child, without the answer. */
export function question(t: Task, lang: Lang): string {
  const s = symbol(t.op, lang);
  const [a, b] = [num(t.a, lang), num(t.b, lang)];
  const c = num(result(t.op, t.a, t.b), lang);
  if (t.kind === 'first') return `${GAP} ${s} ${b} = ${c}`;
  if (t.kind === 'second') return `${a} ${s} ${GAP} = ${c}`;
  return `${a} ${s} ${b}`;
}

/** The complete, solved equation. */
export function solved(t: Task, lang: Lang): string {
  const left = `${num(t.a, lang)} ${symbol(t.op, lang)} ${num(t.b, lang)} = `;
  if (t.kind === 'remainder') {
    const [q, r] = answers(t) as [number, number];
    return `${left}${num(q, lang)} R ${r}`;
  }
  return left + num(result(t.op, t.a, t.b), lang);
}
