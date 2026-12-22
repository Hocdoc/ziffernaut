import { ITEMS, STICKERS } from './rewards';
import { GAMES, sanitize, type State } from './store';
import { GRADES } from './math/tasks';

/** Links of the form `#/import/<encodeURIComponent(saved JSON)>` carry progress to another address. */
export const IMPORT_ROUTE = 'import/';

/**
 * Reads a backup from a file or link. Returns null when it is not one of ours, so that a
 * wrong file never replaces real progress. The content is foreign: unknown ids are dropped.
 */
export function parseBackup(text: string): State | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const { stars, stats } = raw as Record<string, unknown>;
  if (typeof stars !== 'number' || typeof stats !== 'object' || stats === null) return null;

  const s = sanitize(raw);
  s.owned = ITEMS.filter((i) => s.owned.includes(i.id)).map((i) => i.id);
  if (!ITEMS.some((i) => i.type === 'skin' && i.id === s.skin)) s.skin = 'red';
  if (!ITEMS.some((i) => i.type === 'buddy' && i.id === s.buddy)) s.buddy = null;
  s.stickers = STICKERS.filter((x) => s.stickers.includes(x.id)).map((x) => x.id);
  const boards = GAMES.flatMap((game) => GRADES.map((grade) => `${game}-${grade}`));
  s.scores = Object.fromEntries(Object.entries(s.scores)
    .filter(([key]) => boards.includes(key))
    .map(([key, list]) => [key, list.map(({ name, score, date }) => ({ name: name.slice(0, 16), score, date }))]));
  return s;
}

export function parseImportRoute(route: string): State | null {
  try {
    return parseBackup(decodeURIComponent(route.slice(IMPORT_ROUTE.length)));
  } catch {
    return null; // cut-off link
  }
}
