import type { Lang } from './i18n';
import { GRADES, OPS, TABLES, isTask, taskKey, type Grade, type Op, type Task } from './math/tasks';

export type GameId = 'meteor' | 'sprint' | 'pairs' | 'training';
export const GAMES: readonly GameId[] = ['meteor', 'sprint', 'pairs', 'training'];
export type Tempo = 'calm' | 'normal' | 'fast';
export const TEMPOS: readonly Tempo[] = ['calm', 'normal', 'fast'];

export interface ScoreEntry { name: string; score: number; date: string }
export interface TroubleEntry { task: Task; weight: number }
export interface OpStats { ok: number; fail: number }

export interface State {
  lang: Lang | null;
  sound: boolean;
  grade: Grade;
  ops: Op[];
  tables: number[];
  tempo: Tempo;
  name: string;
  stars: number;
  owned: string[];
  skin: string;
  buddy: string | null;
  stickers: string[];
  scores: Record<string, ScoreEntry[]>;
  stats: Record<Op, OpStats>;
  /** Pairs found in the memory game, kept apart from the statistics. */
  paired: Record<Op, number>;
  trouble: Record<string, TroubleEntry>;
}

const KEY = 'ziffernaut:v1';
const MAX_SCORES = 5;
const MAX_TROUBLE = 60;
/** Correct answers needed before a missed task leaves the practice box. */
const TROUBLE_WEIGHT = 2;

export const defaults = (): State => ({
  lang: null,
  sound: true,
  grade: 2,
  ops: [...OPS],
  tables: [...TABLES],
  tempo: 'normal',
  name: '',
  stars: 0,
  owned: ['red'],
  skin: 'red',
  buddy: null,
  stickers: [],
  scores: {},
  stats: { add: { ok: 0, fail: 0 }, sub: { ok: 0, fail: 0 }, mul: { ok: 0, fail: 0 }, div: { ok: 0, fail: 0 } },
  paired: { add: 0, sub: 0, mul: 0, div: 0 },
  trouble: {},
});

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const count = (v: unknown): number => (Number.isFinite(v) && (v as number) > 0 ? Math.floor(v as number) : 0);
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);

/** Saved data may be old, damaged or edited by hand: keep only what is valid. */
export function sanitize(raw: unknown): State {
  const s = defaults();
  if (!isObject(raw)) return s;
  if (raw.lang === 'de' || raw.lang === 'en') s.lang = raw.lang;
  if (typeof raw.sound === 'boolean') s.sound = raw.sound;
  if (GRADES.includes(raw.grade as Grade)) s.grade = raw.grade as Grade;
  if (Array.isArray(raw.ops)) {
    const ops = OPS.filter((o) => (raw.ops as unknown[]).includes(o));
    if (ops.length) s.ops = ops;
  }
  if (Array.isArray(raw.tables)) {
    const tables = TABLES.filter((n) => (raw.tables as unknown[]).includes(n));
    if (tables.length) s.tables = tables;
  }
  if (TEMPOS.includes(raw.tempo as Tempo)) s.tempo = raw.tempo as Tempo;
  if (typeof raw.name === 'string') s.name = raw.name.slice(0, 16);
  s.stars = count(raw.stars);
  s.owned = [...new Set(['red', ...strings(raw.owned)])];
  if (typeof raw.skin === 'string' && s.owned.includes(raw.skin)) s.skin = raw.skin;
  if (typeof raw.buddy === 'string' && s.owned.includes(raw.buddy)) s.buddy = raw.buddy;
  s.stickers = strings(raw.stickers);
  if (isObject(raw.scores)) {
    for (const [key, list] of Object.entries(raw.scores)) {
      if (!Array.isArray(list)) continue;
      s.scores[key] = list
        .filter((e): e is ScoreEntry => isObject(e) && typeof e.name === 'string'
          && Number.isFinite(e.score) && typeof e.date === 'string')
        .slice(0, MAX_SCORES);
    }
  }
  if (isObject(raw.stats)) {
    for (const op of OPS) {
      const v = raw.stats[op];
      if (isObject(v)) s.stats[op] = { ok: count(v.ok), fail: count(v.fail) };
    }
  }
  if (isObject(raw.paired)) for (const op of OPS) s.paired[op] = count(raw.paired[op]);
  if (isObject(raw.trouble)) {
    for (const v of Object.values(raw.trouble)) {
      if (isObject(v) && isTask(v.task)) {
        s.trouble[taskKey(v.task)] = { task: v.task, weight: Math.max(1, count(v.weight)) };
      }
    }
  }
  return s;
}

function load(): State {
  try {
    return sanitize(JSON.parse(localStorage.getItem(KEY) ?? 'null'));
  } catch {
    return defaults();
  }
}

export const state: State = load();

export function save(): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Private mode or full storage: the game still works, progress just is not kept.
  }
}

export function resetProgress(): void {
  const { lang, sound, grade, ops, tables, tempo } = state;
  Object.assign(state, defaults(), { lang, sound, grade, ops, tables, tempo });
  save();
}

/** Record one answered task: statistics plus the box of tasks to practise again. */
export function recordAnswer(task: Task, ok: boolean): void {
  state.stats[task.op][ok ? 'ok' : 'fail']++;
  const key = taskKey(task);
  const entry = state.trouble[key];
  if (!ok) {
    delete state.trouble[key]; // re-insert at the end, so the oldest entry is dropped first
    state.trouble[key] = { task, weight: TROUBLE_WEIGHT };
    const keys = Object.keys(state.trouble);
    if (keys.length > MAX_TROUBLE) delete state.trouble[keys[0] as string];
  } else if (entry && --entry.weight <= 0) {
    delete state.trouble[key];
  }
  save();
}

/** A pair can be found by luck, so it counts as solved but says nothing about right or wrong. */
export function recordPair(task: Task): void {
  state.paired[task.op]++;
  save();
}

export const solvedOf = (op: Op, s: State = state): number => s.stats[op].ok + s.paired[op];
export const solvedTotal = (s: State = state): number => OPS.reduce((sum, op) => sum + solvedOf(op, s), 0);
export const hasProgress = (): boolean =>
  solvedTotal() > 0 || state.stars > 0 || state.owned.length > 1 || OPS.some((op) => state.stats[op].fail > 0);

const scoreKey = (game: GameId, grade: Grade): string => `${game}-${grade}`;
export const topScores = (game: GameId, grade: Grade): ScoreEntry[] => state.scores[scoreKey(game, grade)] ?? [];
export const bestScore = (game: GameId, grade: Grade): number => topScores(game, grade)[0]?.score ?? 0;

/** Returns the stored entry (so its name can still be edited) or null when it misses the list. */
export function addScore(game: GameId, grade: Grade, score: number, name: string, now = new Date()): ScoreEntry | null {
  if (score <= 0) return null;
  const entry: ScoreEntry = { name, score, date: now.toISOString() };
  const list = [...topScores(game, grade), entry].sort((a, b) => b.score - a.score).slice(0, MAX_SCORES);
  if (!list.includes(entry)) return null;
  state.scores[scoreKey(game, grade)] = list;
  save();
  return entry;
}
