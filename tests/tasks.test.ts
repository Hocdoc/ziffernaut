import { describe, expect, it } from 'vitest';
import { GRADES, OPS, TABLES, answers, answersCollide, createTask, effort, inTables, result, type Rng, type Task } from '../src/math/tasks';
import { num, question, solved } from '../src/math/format';
import { hint } from '../src/math/hints';

function seeded(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32;
  };
}

const LIMIT = { 2: 100, 3: 1000, 4: 1_000_000 } as const;
const task = (op: Task['op'], a: number, b: number, extra: Partial<Task> = {}): Task =>
  ({ grade: 2, op, a, b, kind: 'result', written: false, ...extra });

describe('createTask', () => {
  for (const grade of GRADES) for (const op of OPS) for (const deep of [false, true]) {
    it(`grade ${grade} ${op}${deep ? ' deep' : ''} stays in the number range and is solvable`, () => {
      // Plain checks and one expect per test: a million expect() calls take over a minute.
      const rng = seeded(grade * 100 + OPS.indexOf(op));
      const broken: string[] = [];
      for (let i = 0; i < 4000; i++) {
        const t = createTask({ grade, ops: [op], tables: TABLES, deep }, rng);
        const inRange = [t.a, t.b, result(op, t.a, t.b), ...answers(t)]
          .every((n) => Number.isInteger(n) && n >= 0 && n <= LIMIT[grade]);
        const rules = {
          op: t.op === op,
          inRange,
          divisor: t.b > 0,
          remainder: op !== 'div' || (t.a % t.b === 0) === (t.kind !== 'remainder'),
          quickIsPlain: deep || (t.kind === 'result' && !t.written),
          grade2IsMental: grade !== 2 || (!t.written && t.kind !== 'remainder'),
          writtenDigits: !t.written || op === 'add' || op === 'sub' || t.b < (grade === 3 ? 10 : 100),
          effort: effort(t) > 0,
        };
        for (const [rule, ok] of Object.entries(rules)) if (!ok) broken.push(`${rule}: ${JSON.stringify(t)}`);
      }
      expect(broken).toEqual([]);
    });
  }

  it('only uses the chosen times tables', () => {
    const rng = seeded(1);
    for (let i = 0; i < 500; i++) {
      const t = createTask({ grade: 2, ops: ['mul', 'div'], tables: [7] }, rng);
      expect(t.b === 7 || (t.op === 'mul' && t.a === 7)).toBe(true);
    }
  });
  it('recognises its own tasks as part of the chosen tables', () => {
    const rng = seeded(2);
    for (const grade of GRADES) for (const row of TABLES) for (let i = 0; i < 300; i++) {
      const t = createTask({ grade, ops: OPS, tables: [row], deep: true }, rng);
      expect(inTables(t, [row]), JSON.stringify(t)).toBe(true);
    }
    expect(inTables(task('mul', 7, 8), [2])).toBe(false);
    expect(inTables(task('div', 56, 8), [7])).toBe(false);
  });
});

describe('answers', () => {
  it('covers all kinds', () => {
    expect(answers(task('sub', 52, 17))).toEqual([35]);
    expect(answers(task('add', 8, 7, { kind: 'first' }))).toEqual([8]);
    expect(answers(task('add', 8, 7, { kind: 'second' }))).toEqual([7]);
    expect(answers(task('div', 17, 5, { kind: 'remainder' }))).toEqual([3, 2]);
  });
  it('detects ambiguous answers', () => {
    expect(answersCollide(5, 56)).toBe(true);
    expect(answersCollide(56, 56)).toBe(true);
    expect(answersCollide(56, 65)).toBe(false);
  });
});

describe('format', () => {
  it('uses local symbols and grouping', () => {
    expect(question(task('mul', 7, 8), 'de')).toBe('7 · 8');
    expect(question(task('div', 56, 8), 'en')).toBe('56 ÷ 8');
    expect(question(task('add', 8, 7, { kind: 'second' }), 'de')).toBe('8 + ? = 15');
    expect(solved(task('div', 17, 5, { kind: 'remainder' }), 'de')).toBe('17 : 5 = 3 R 2');
    expect(num(1000000, 'de')).toBe('1\u00a0000\u00a0000');
    expect(num(1000, 'de')).toBe('1000');
    expect(num(1000, 'en')).toBe('1,000');
  });
});

describe('hint', () => {
  it('derives from easier facts', () => {
    expect(hint(task('mul', 7, 8), 'de')).toBe('7 · 5 = 35, 7 · 3 = 21');
    expect(hint(task('mul', 9, 6), 'de')).toBe('6 · 10 = 60, 60 − 6 = ?');
    expect(hint(task('add', 47, 38), 'de')).toBe('47 + 30 = 77, 77 + 8 = ?');
    expect(hint(task('sub', 52, 7), 'de')).toBe('52 − 2 = 50, 50 − 5 = ?');
    expect(hint(task('div', 56, 8), 'de')).toBe('? · 8 = 56');
  });
  it('states only true equations', () => {
    const rng = seeded(9);
    const broken: string[] = [];
    for (const grade of GRADES) for (let i = 0; i < 5000; i++) {
      const t = createTask({ grade, ops: OPS, tables: TABLES, deep: true }, rng);
      const text = hint(t, 'de');
      if (!text) continue;
      if (/NaN|undefined|-|\d[.,]\d/.test(text)) broken.push(text);
      for (const part of text.split(', ')) {
        const m = part.replaceAll('\u00a0', '').match(/^(\d+) (.) (\d+) = (\d+)$/);
        if (!m) continue;
        const op = ({ '+': 'add', '−': 'sub', '·': 'mul', ':': 'div' } as const)[m[2] as '+'];
        if (result(op, Number(m[1]), Number(m[3])) !== Number(m[4])) broken.push(`${JSON.stringify(t)} ${text}`);
      }
    }
    expect(broken).toEqual([]);
  });
});
