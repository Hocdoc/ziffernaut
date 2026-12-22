/**
 * Task generation, following the Austrian primary school curriculum (Lehrplan 2023):
 *  - grade 2: number range 100, times tables, mental arithmetic only
 *  - grade 3: number range 1000, written methods with a one-digit multiplier/divisor
 *  - grade 4: number range 1 000 000, multiplier/divisor with one or two digits
 */
export type Op = 'add' | 'sub' | 'mul' | 'div';
export type Grade = 2 | 3 | 4;
/** result: a+b=?   first: ?+b=c   second: a+?=c   remainder: a:b = q R r */
export type Kind = 'result' | 'first' | 'second' | 'remainder';

export const OPS: readonly Op[] = ['add', 'sub', 'mul', 'div'];
export const GRADES: readonly Grade[] = [2, 3, 4];
export const TABLES: readonly number[] = [2, 3, 4, 5, 6, 7, 8, 9, 10];

export interface Task {
  grade: Grade;
  op: Op;
  a: number;
  b: number;
  kind: Kind;
  /** Meant for paper-and-pencil methods, shown in columns where that applies. */
  written: boolean;
}

export type Rng = () => number;

export interface TaskOptions {
  grade: Grade;
  ops: readonly Op[];
  tables: readonly number[];
  /** Allow written methods, remainders and gap tasks. Off in the action games. */
  deep?: boolean;
}

export const int = (rng: Rng, min: number, max: number): number =>
  min + Math.floor(rng() * (max - min + 1));

export const pick = <T>(rng: Rng, list: readonly T[]): T => {
  if (list.length === 0) throw new Error('pick() needs a non-empty list');
  return list[Math.floor(rng() * list.length)] as T;
};

export function shuffle<T>(rng: Rng, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = int(rng, 0, i);
    [out[i], out[j]] = [out[j] as T, out[i] as T];
  }
  return out;
}

export function result(op: Op, a: number, b: number): number {
  switch (op) {
    case 'add': return a + b;
    case 'sub': return a - b;
    case 'mul': return a * b;
    case 'div': return Math.floor(a / b);
  }
}

/** The numbers the child has to enter: one, or two for division with remainder. */
export function answers(task: Task): number[] {
  const { op, a, b, kind } = task;
  switch (kind) {
    case 'result': return [result(op, a, b)];
    case 'first': return [a];
    case 'second': return [b];
    case 'remainder': return [Math.floor(a / b), a % b];
  }
}

export const taskKey = (t: Task): string => [t.grade, t.op, t.a, t.b, t.kind].join('|');

/** Rough thinking time in seconds. Drives falling speed and points. */
export function effort(t: Task): number {
  const { op, a, b } = t;
  if (t.written) return 40;
  if (op === 'add' || op === 'sub') {
    // Trailing zeros make numbers easier: 340 + 70 is thought of as 34 + 7.
    let [x, y] = [a, b];
    let scale = 0;
    while (x % 10 === 0 && y % 10 === 0 && x > 0 && y > 0) { x /= 10; y /= 10; scale++; }
    const small = Math.min(x, y);
    const carry = op === 'add' ? (x % 10) + (y % 10) >= 10 : x % 10 < y % 10;
    let sec = small < 10 ? 5 : small % 10 === 0 ? 7 : 11;
    if (carry) sec += 2;
    if (Math.max(x, y) >= 100) sec += 3;
    return sec + Math.min(scale, 2);
  }
  const [x, y] = op === 'mul' ? [a, b] : [result('div', a, b), b];
  if (x <= 10 && y <= 10) return x === 10 || y === 10 || x <= 2 || y <= 2 ? 4 : 6;
  return x % 10 === 0 || y % 10 === 0 ? 8 : 12;
}

const make = (grade: Grade, op: Op, a: number, b: number, extra: Partial<Task> = {}): Task =>
  ({ grade, op, a, b, kind: 'result', written: false, ...extra });

/** Two summands whose sum stays inside `limit`. */
function summands(rng: Rng, grade: Grade): [number, number] {
  if (grade === 2) {
    const form = int(rng, 0, 3);
    if (form === 0) { const b = int(rng, 2, 9); return [int(rng, 11, 100 - b), b]; }
    if (form === 1) { const b = int(rng, 1, 7) * 10; return [int(rng, 11, 100 - b), b]; }
    const a = int(rng, 11, 79);
    return [a, int(rng, 11, 100 - a)];
  }
  if (grade === 3) {
    const form = int(rng, 0, 3);
    if (form === 0) { const b = int(rng, 2, 9) * 10; return [int(rng, 101, 1000 - b), b]; }
    if (form === 1) { const a = int(rng, 11, 85) * 10; return [a, int(rng, 2, 100 - a / 10) * 10]; }
    if (form === 2) { const b = int(rng, 1, 7) * 100; return [int(rng, 101, 1000 - b), b]; }
    return [int(rng, 25, 99), int(rng, 25, 99)];
  }
  const unit = pick(rng, [100, 1000, 1000, 10000]);
  const max = 1_000_000 / unit;
  const a = int(rng, 11, Math.min(94, max - 5));
  const b = int(rng, 2, Math.min(max - a, 60));
  return [a * unit, b * unit];
}

function quickTask(rng: Rng, grade: Grade, op: Op, tables: readonly number[]): Task {
  if (op === 'add') {
    const [a, b] = summands(rng, grade);
    return make(grade, op, a, b);
  }
  if (op === 'sub') {
    // Built from a sum, so results are never negative and never need borrowing past the range.
    const [a, b] = summands(rng, grade);
    return make(grade, op, a + b, b);
  }

  const row = pick(rng, tables);
  const other = int(rng, 1, 10);
  let [x, y] = [other, row];
  if (grade === 3 && rng() < 0.45) {
    if (rng() < 0.6) x = int(rng, 2, 9) * 10;
    else x = int(rng, 11, 19);
  } else if (grade === 4 && rng() < 0.7) {
    const form = int(rng, 0, 2);
    if (form === 0) x = int(rng, 2, 9) * pick(rng, [100, 1000]);
    else if (form === 1) { x = int(rng, 2, 9) * 10; y = row * 10; }
    else x = int(rng, 12, 49);
  }
  if (op === 'div') return make(grade, op, x * y, y);
  return rng() < 0.5 ? make(grade, op, x, y) : make(grade, op, y, x);
}

function remainderTask(rng: Rng, grade: Grade, tables: readonly number[]): Task {
  const b = pick(rng, tables);
  const q = int(rng, 1, 9);
  return make(grade, 'div', q * b + int(rng, 1, b - 1), b, { kind: 'remainder' });
}

function writtenTask(rng: Rng, grade: 3 | 4, op: Op): Task {
  const big = grade === 4;
  const w = { written: true };
  if (op === 'add') {
    const digits = big ? pick(rng, [1000, 10000, 100000]) : 100;
    const a = int(rng, digits + 1, digits * 6);
    return make(grade, op, a, int(rng, Math.floor(digits * 0.3), Math.min(digits * 10, 1_000_000) - a), w);
  }
  if (op === 'sub') {
    const digits = big ? pick(rng, [1000, 10000, 100000]) : 100;
    const a = int(rng, digits * 3, digits * 10 - 1);
    return make(grade, op, a, int(rng, Math.floor(digits * 0.3), a - Math.floor(digits / 10)), w);
  }
  if (op === 'mul') {
    if (!big) {
      const b = int(rng, 2, 9);
      return make(grade, op, int(rng, 21, Math.floor(1000 / b)), b, w);
    }
    const b = rng() < 0.5 ? int(rng, 3, 9) : int(rng, 11, 99);
    return make(grade, op, int(rng, 112, b > 9 ? 999 : 9999), b, w);
  }
  const b = big && rng() < 0.4 ? int(rng, 11, 40) : int(rng, 2, 9);
  const a = big ? int(rng, 1000, b > 9 ? 9999 : 99999) : int(rng, 100, 999);
  return make(grade, op, a, b, { written: true, kind: a % b === 0 ? 'result' : 'remainder' });
}

export function createTask(options: TaskOptions, rng: Rng = Math.random): Task {
  const { grade } = options;
  const op = pick(rng, options.ops.length ? options.ops : OPS);
  const tables = options.tables.length ? options.tables : TABLES;
  if (options.deep) {
    if (grade !== 2 && rng() < 0.3) return writtenTask(rng, grade, op);
    if (grade !== 2 && op === 'div' && rng() < 0.35) return remainderTask(rng, grade, tables);
    if (rng() < 0.2) {
      const base = quickTask(rng, grade, op, tables);
      // "? : 7 = 6" and "42 : ? = 6" are fine, but keep big numbers out of gap tasks.
      if (base.a <= 1000) return { ...base, kind: rng() < 0.5 ? 'first' : 'second' };
      return base;
    }
  }
  return quickTask(rng, grade, op, tables);
}

/** Whether a task belongs to one of the chosen times tables. Tables do not limit sums and written methods. */
export function inTables(t: Task, tables: readonly number[]): boolean {
  if (t.op === 'add' || t.op === 'sub' || t.written) return true;
  const fits = (n: number) => tables.includes(n);
  if (t.op === 'div') return fits(t.b) || (t.b > 10 && fits(t.b / 10));
  // 30 · 70 practises the tables of 3 and 7.
  return fits(t.a) || fits(t.b) || (t.a > 10 && t.b > 10 && (fits(t.a / 10) || fits(t.b / 10)));
}

/** True when typing one answer could be mistaken for the start of the other. */
export function answersCollide(x: number, y: number): boolean {
  const [a, b] = [String(x), String(y)];
  return a.startsWith(b) || b.startsWith(a);
}

export function isTask(value: unknown): value is Task {
  if (typeof value !== 'object' || value === null) return false;
  const t = value as Record<string, unknown>;
  return GRADES.includes(t.grade as Grade) && OPS.includes(t.op as Op)
    && Number.isInteger(t.a) && Number.isInteger(t.b)
    && ['result', 'first', 'second', 'remainder'].includes(t.kind as string)
    && typeof t.written === 'boolean' && !(t.op === 'div' && t.b === 0);
}
