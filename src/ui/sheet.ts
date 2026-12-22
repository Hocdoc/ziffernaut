import { lang, t } from '../i18n';
import { num, question, solved, symbol } from '../math/format';
import { result, type Task } from '../math/tasks';
import { h } from './dom';

/** Written addition and subtraction go below each other and are filled in from the ones. */
export const isStacked = (task: Task): boolean =>
  task.written && (task.op === 'add' || task.op === 'sub');

const cell = (text: string, cls = '') => h('span', { class: `cell ${cls}` }, text);

function numberCells(n: number): HTMLElement[] {
  const digits = String(n);
  return [...digits].map((d, i) =>
    cell(d, digits.length > 4 && i > 0 && (digits.length - i) % 3 === 0 ? 'group' : ''));
}

function slot(typed: string, active: boolean, min: number, fromRight = false): HTMLElement {
  const total = Math.max(min, typed.length + (active ? 1 : 0));
  const free = total - typed.length;
  const blanks = Array.from({ length: free }, (_, i) =>
    cell('', active && i === (fromRight ? free - 1 : 0) ? 'fill caret' : 'fill'));
  const digits = [...typed].map((d) => cell(d, 'fill'));
  return h('span', { class: 'slot' }, fromRight ? [...blanks, ...digits] : [...digits, ...blanks]);
}

/** The task written into exercise-book squares, one digit per square. */
export function sheet(task: Task, typed: readonly string[], part: number, locked = false): HTMLElement {
  const label = `${question(task, lang())}. ${t('answer')}: ${typed.filter(Boolean).join(' R ') || t('empty')}`;
  const active = (i: number) => !locked && part === i;
  const build = (cells: number, ...rows: HTMLElement[]) =>
    h('div', { class: 'sheet', role: 'img', 'aria-label': label, style: `--n:${cells}` }, rows);
  const row = (cls: string, ...content: (HTMLElement | HTMLElement[])[]) => h('div', { class: `row ${cls}` }, content);

  if (isStacked(task)) {
    const cols = Math.max(String(task.a).length, String(task.b).length) + 1;
    const line = (n: number, sign = '') => {
      const digits = [...String(n)];
      return [cell(sign), ...Array.from({ length: cols - 1 - digits.length }, () => cell('')), ...digits.map((d) => cell(d))];
    };
    return build(cols, row('', line(task.a)), row('underline', line(task.b, symbol(task.op, lang()))),
      row('', slot(typed[0] ?? '', active(0), cols, true)));
  }

  const min = task.kind === 'remainder' ? 1 : Math.min(task.grade, 3);
  const entry = (i: number) => slot(typed[i] ?? '', active(i), min);
  const sign = cell(symbol(task.op, lang()));
  const a = task.kind === 'first' ? [entry(0)] : numberCells(task.a);
  const b = task.kind === 'second' ? [entry(0)] : numberCells(task.b);
  const right = task.kind === 'first' || task.kind === 'second' ? numberCells(result(task.op, task.a, task.b))
    : task.kind === 'remainder' ? [entry(0), cell('R'), entry(1)] : [entry(0)];
  const count = (els: HTMLElement[]) => els.reduce((n, el) => n + (el.classList.contains('slot') ? el.childElementCount : 1), 0);
  const left = [...a, sign, ...b, cell('=')];
  if (count(left) + count(right) <= 10) return build(count(left) + count(right), row('', left, right));
  return build(Math.max(count(left), count(right)) + 0.4, row('', left), row('', right));
}

export const maxDigits = (task: Task): number =>
  isStacked(task) ? Math.max(String(task.a).length, String(task.b).length) + 1 : 7;

export const solutionText = (task: Task): string => solved(task, lang());
export { num };
