import { sfx } from '../audio';
import { lang, t } from '../i18n';
import { num, question } from '../math/format';
import { answers, shuffle, type Task } from '../math/tasks';
import type { View } from '../nav';
import { goHome } from '../nav';
import { recordAnswer } from '../store';
import { createSupply } from '../supply';
import { OP_COLOR, star } from '../ui/art';
import { h, svg } from '../ui/dom';
import { createPause } from '../ui/pause';
import { showResult } from '../views/result';

const PAIRS = 6;
interface Card { task: Task; text: string; el: HTMLButtonElement; open: boolean; done: boolean }

export const pairsGame: View = (root) => {
  const supply = createSupply(false);
  const tasks: Task[] = [];
  // Every result may appear once only, otherwise a correct pair could be refused.
  for (let i = 0; i < 200 && tasks.length < PAIRS; i++) {
    const task = supply((c) => tasks.every((x) => answers(x)[0] !== answers(c)[0]));
    if (task) tasks.push(task);
  }

  let open: Card[] = [];
  let misses = 0;
  let found = 0;
  let combo = 0;
  let bestCombo = 0;
  let timer = 0;

  const triesEl = h('strong', null, '0');
  const live = h('div', { class: 'sr-only', role: 'status' });
  const faces = shuffle(Math.random, tasks.flatMap((task) => [
    { task, text: question(task, lang()), color: OP_COLOR[task.op] },
    { task, text: num(answers(task)[0]!, lang()), color: 'yellow' },
  ]));
  const cards: Card[] = faces.map(({ task, text, color }) => {
    const card: Card = { task, text, open: false, done: false, el: h('button', { type: 'button', class: `card card-${color}` },
      h('span', { class: 'card-back' }, svg(star())),
      h('span', { class: 'card-face' }, text)) };
    card.el.addEventListener('click', () => flip(card));
    return card;
  });

  const pause = createPause(() => {}, () => (found ? finish() : goHome()));
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !pause.dialog.open) { e.preventDefault(); pause.open(); } };
  addEventListener('keydown', onKey);

  root.append(h('div', { class: 'game' },
    h('div', { class: 'hud' }, pause.button, h('span', { class: 'hud-score' }, `${t('moves')}: `, triesEl)),
    h('div', { class: 'field pairs-field' }, h('div', { class: 'cards' }, cards.map((c) => c.el))),
    live, pause.dialog));

  let tries = 0;
  function label() {
    cards.forEach((c, i) => {
      c.el.classList.toggle('open', c.open || c.done);
      c.el.classList.toggle('done', c.done);
      c.el.setAttribute('aria-label', c.open || c.done ? t('cardOpen', { n: i + 1, x: c.text }) : t('cardHidden', { n: i + 1 }));
    });
  }
  function close() {
    clearTimeout(timer);
    for (const c of open) c.open = false;
    open = [];
  }

  function flip(card: Card) {
    if (card.open || card.done) return;
    if (open.length === 2) close(); // tapping on is quicker than waiting
    card.open = true;
    open.push(card);
    live.textContent = card.text;
    sfx.flip();
    if (open.length === 2) {
      triesEl.textContent = String(++tries);
      const [a, b] = open as [Card, Card];
      if (a.task === b.task) {
        a.done = b.done = true;
        open = [];
        found++;
        combo++;
        bestCombo = Math.max(bestCombo, combo);
        recordAnswer(a.task, true);
        live.textContent = t('pairFound');
        sfx.right(combo);
        if (found === tasks.length) timer = window.setTimeout(finish, 1100);
      } else {
        misses++;
        combo = 0;
        timer = window.setTimeout(() => { close(); label(); }, 1800);
      }
    }
    label();
  }

  function finish() {
    stop();
    const score = found === tasks.length ? Math.max(20, 160 - misses * 8) : found * 5;
    // An unfinished round must not count as a flawless one.
    showResult(root, { game: 'pairs', score, solved: found, misses: found === tasks.length ? misses : 99, bestCombo }, []);
  }
  function stop() {
    clearTimeout(timer);
    removeEventListener('keydown', onKey);
    pause.destroy();
  }

  label();
  return stop;
};
