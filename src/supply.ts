import { createTask, inTables, pick, taskKey, type Rng, type Task } from './math/tasks';
import { state } from './store';

/** Hands out tasks for the current settings, mixing in ones that went wrong before. */
export function createSupply(deep: boolean, rng: Rng = Math.random): (accept?: (t: Task) => boolean) => Task | null {
  let recent: string[] = [];
  return (accept = () => true) => {
    const { grade, ops, tables } = state;
    const fits = (t: Task) => !recent.includes(taskKey(t)) && accept(t);
    const remember = (t: Task) => {
      recent = [...recent, taskKey(t)].slice(-6);
      return t;
    };
    if (rng() < 0.3) {
      const box = Object.values(state.trouble)
        .map((e) => e.task)
        .filter((t) => t.grade === grade && ops.includes(t.op) && inTables(t, tables)
          && (deep || (t.kind === 'result' && !t.written)) && fits(t));
      if (box.length) return remember(pick(rng, box));
    }
    for (let i = 0; i < 40; i++) {
      const task = createTask({ grade, ops, tables, deep }, rng);
      if (fits(task)) return remember(task);
    }
    return null;
  };
}
