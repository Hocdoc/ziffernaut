import { beforeEach, describe, expect, it } from 'vitest';
import { detectLang } from '../src/i18n';
import { addScore, bestScore, defaults, recordAnswer, sanitize, state, topScores } from '../src/store';
import { ITEMS, buy, equip, reward } from '../src/rewards';
import { createSupply } from '../src/supply';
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
