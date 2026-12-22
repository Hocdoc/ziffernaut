import { beforeEach, describe, expect, it } from 'vitest';
import { detectLang } from '../src/i18n';
import { addScore, bestScore, defaults, recordAnswer, recordPair, sanitize, solvedTotal, state, topScores } from '../src/store';
import { ITEMS, buy, equip, reward } from '../src/rewards';
import { createSupply } from '../src/supply';
import { parseBackup, parseImportRoute } from '../src/transfer';
import type { Task } from '../src/math/tasks';

const seven8: Task = { grade: 2, op: 'mul', a: 7, b: 8, kind: 'result', written: false };
beforeEach(() => { Object.assign(state, defaults()); });

describe('language', () => {
  it('follows the browser, English as fallback', () => {
    expect(detectLang(['de-AT', 'en'])).toBe('de');
    expect(detectLang(['fr-FR', 'de'])).toBe('de');
    expect(detectLang(['en-GB', 'de'])).toBe('en');
    expect(detectLang(['fr'])).toBe('en');
    expect(detectLang([])).toBe('en');
  });
});

describe('sanitize', () => {
  it('survives damaged data', () => {
    for (const bad of [null, 5, 'x', [], { ops: [], tables: 'no', stars: -4, skin: 'gold', trouble: { x: { task: {} } }, scores: { a: 3 } }]) {
      expect(sanitize(bad)).toEqual({ ...defaults(), scores: {} });
    }
  });
  it('round-trips valid data', () => {
    recordAnswer(seven8, false);
    addScore('meteor', 2, 120, 'Mia');
    const copy: unknown = JSON.parse(JSON.stringify(state));
    expect(sanitize(copy)).toEqual(state);
  });
});

describe('practice box', () => {
  it('keeps a missed task until it was solved twice', () => {
    recordAnswer(seven8, false);
    recordAnswer(seven8, true);
    expect(Object.keys(state.trouble)).toHaveLength(1);
    recordAnswer(seven8, true);
    expect(Object.keys(state.trouble)).toHaveLength(0);
    expect(state.stats.mul).toEqual({ ok: 2, fail: 1 });
  });
  it('is mixed into new tasks', () => {
    recordAnswer(seven8, false);
    const next = createSupply(false, () => 0.1);
    expect(next()).toEqual(seven8);
  });
  it('respects the chosen times tables', () => {
    recordAnswer(seven8, false);
    Object.assign(state, { ops: ['mul'], tables: [2] });
    const next = createSupply(false);
    for (let i = 0; i < 300; i++) {
      const { a, b } = next()!;
      expect([a, b]).toContain(2);
    }
  });
  it('ignores lucky pairs', () => {
    recordAnswer(seven8, false);
    recordPair(seven8);
    recordPair(seven8);
    expect(Object.keys(state.trouble)).toHaveLength(1);
    expect(state.stats.mul).toEqual({ ok: 0, fail: 1 });
    expect(solvedTotal()).toBe(2);
  });
});

describe('scores and rewards', () => {
  it('keeps the best five', () => {
    for (const s of [10, 60, 30, 50, 20, 40]) addScore('sprint', 3, s, 'A');
    expect(topScores('sprint', 3).map((e) => e.score)).toEqual([60, 50, 40, 30, 20]);
    expect(addScore('sprint', 3, 5, 'A')).toBeNull();
    expect(bestScore('sprint', 2)).toBe(0);
  });
  it('pays with stars and never twice', () => {
    const blue = ITEMS.find((i) => i.id === 'blue')!;
    equip(blue);
    expect(state.skin).toBe('red');
    expect(buy(blue)).toBe(false);
    state.stars = 25;
    expect(buy(blue)).toBe(true);
    expect(buy(blue)).toBe(false);
    expect([state.stars, state.skin]).toEqual([5, 'blue']);
  });
  it('gives each sticker once', () => {
    const round = { game: 'training', score: 100, solved: 10, misses: 0, bestCombo: 10 } as const;
    expect(reward(round).map((s) => s.id)).toEqual(['first', 'combo10', 'perfect']);
    expect(reward(round)).toEqual([]);
    expect(state.stars).toBe(20);
  });
});

describe('backup', () => {
  it('comes back unchanged, from a file and from a link', () => {
    recordAnswer(seven8, false);
    recordPair(seven8);
    addScore('meteor', 2, 120, 'Zoë 100%');
    Object.assign(state, { stars: 7, owned: ['red', 'blue', 'cat'], skin: 'blue', buddy: 'cat', stickers: ['first'] });
    const text = JSON.stringify(state);
    expect(parseBackup(text)).toEqual(state);
    expect(parseImportRoute(`import/${encodeURIComponent(text)}`)).toEqual(state);
  });
  it('refuses anything else', () => {
    for (const bad of ['', 'x', 'null', '[]', '{}', '{"stars":3}']) expect(parseBackup(bad)).toBeNull();
    expect(parseImportRoute('import/%E0%A4%A')).toBeNull();
  });
  it('drops unknown ids', () => {
    const evil = { ...defaults(), owned: ['constructor', 'cat'], skin: 'constructor', buddy: 'constructor', stickers: ['x'], scores: { x: [] } };
    expect(parseBackup(JSON.stringify(evil))).toEqual({ ...defaults(), owned: ['red', 'cat'] });
    expect(parseBackup(JSON.stringify({ ...evil, skin: 'cat' }))?.skin).toBe('red');
  });
});
