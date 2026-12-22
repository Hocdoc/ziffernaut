import type { Key } from './i18n';
import { OPS } from './math/tasks';
import { save, solvedOf, solvedTotal, state, type GameId } from './store';

export interface Item { id: string; type: 'skin' | 'buddy'; price: number; label: Key }

export const ITEMS: readonly Item[] = [
  { id: 'red', type: 'skin', price: 0, label: 'skin_red' },
  { id: 'blue', type: 'skin', price: 20, label: 'skin_blue' },
  { id: 'green', type: 'skin', price: 30, label: 'skin_green' },
  { id: 'pink', type: 'skin', price: 40, label: 'skin_pink' },
  { id: 'dots', type: 'skin', price: 80, label: 'skin_dots' },
  { id: 'tiger', type: 'skin', price: 120, label: 'skin_tiger' },
  { id: 'melon', type: 'skin', price: 180, label: 'skin_melon' },
  { id: 'rainbow', type: 'skin', price: 300, label: 'skin_rainbow' },
  { id: 'blob', type: 'buddy', price: 25, label: 'buddy_blob' },
  { id: 'cat', type: 'buddy', price: 60, label: 'buddy_cat' },
  { id: 'robot', type: 'buddy', price: 100, label: 'buddy_robot' },
  { id: 'octo', type: 'buddy', price: 150, label: 'buddy_octo' },
  { id: 'owl', type: 'buddy', price: 220, label: 'buddy_owl' },
  { id: 'sheep', type: 'buddy', price: 350, label: 'buddy_sheep' },
];

export function buy(item: Item): boolean {
  if (state.owned.includes(item.id) || state.stars < item.price) return false;
  state.stars -= item.price;
  state.owned.push(item.id);
  equip(item);
  return true;
}

export function equip(item: Item): void {
  if (!state.owned.includes(item.id)) return;
  if (item.type === 'skin') state.skin = item.id;
  else state.buddy = state.buddy === item.id ? null : item.id;
  save();
}

/** What a finished round reports back. */
export interface Round {
  game: GameId;
  score: number;
  solved: number;
  misses: number;
  bestCombo: number;
  level?: number;
}

export interface Sticker { id: string; mark: string; color: string; label: Key; desc: Key; earned: (r: Round) => boolean }

export const STICKERS: readonly Sticker[] = [
  { id: 'first', mark: '1', color: 'yellow', label: 'st_first', desc: 'st_first_d', earned: (r) => r.solved > 0 },
  { id: 'combo10', mark: '10', color: 'green', label: 'st_combo10', desc: 'st_combo10_d', earned: (r) => r.bestCombo >= 10 },
  { id: 'combo25', mark: '25', color: 'orange', label: 'st_combo25', desc: 'st_combo25_d', earned: (r) => r.bestCombo >= 25 },
  { id: 'level5', mark: '5', color: 'blue', label: 'st_level5', desc: 'st_level5_d', earned: (r) => r.game === 'meteor' && (r.level ?? 0) >= 5 },
  { id: 'sprint15', mark: '15', color: 'pink', label: 'st_sprint15', desc: 'st_sprint15_d', earned: (r) => r.game === 'sprint' && r.solved >= 15 },
  { id: 'perfect', mark: '✓', color: 'red', label: 'st_perfect', desc: 'st_perfect_d', earned: (r) => r.game === 'training' && r.solved >= 10 && r.misses === 0 },
  { id: 'memory', mark: '=', color: 'blue', label: 'st_memory', desc: 'st_memory_d', earned: (r) => r.game === 'pairs' && r.misses <= 6 },
  { id: 'allops', mark: '+', color: 'green', label: 'st_allops', desc: 'st_allops_d', earned: () => OPS.every((op) => solvedOf(op) >= 25) },
  { id: 'solved100', mark: '100', color: 'yellow', label: 'st_100', desc: 'st_100_d', earned: () => solvedTotal() >= 100 },
  { id: 'solved1000', mark: '1000', color: 'pink', label: 'st_1000', desc: 'st_1000_d', earned: () => solvedTotal() >= 1000 },
];

/** Adds stars and stickers for a round; returns the stickers that are new. */
export function reward(round: Round): Sticker[] {
  state.stars += round.solved;
  const fresh = STICKERS.filter((s) => !state.stickers.includes(s.id) && s.earned(round));
  state.stickers.push(...fresh.map((s) => s.id));
  save();
  return fresh;
}
