import { sfx } from '../audio';
import { lang, t } from '../i18n';
import { num } from '../math/format';
import { answers, effort, type Task } from '../math/tasks';
import type { View } from '../nav';
import { goHome } from '../nav';
import { recordAnswer, state } from '../store';
import { createSupply } from '../supply';
import { buddy, cloud, ground, planet, rocket, satellite, star } from '../ui/art';
import { h, svg } from '../ui/dom';
import { createKeypad } from '../ui/keypad';
import { createPause } from '../ui/pause';
import { sheet, solutionText } from '../ui/sheet';
import { showResult } from '../views/result';

const SECONDS = 60;
/** Things the rocket passes: height in points, side of the screen, drawing. */
const SIGHTS: [number, 'l' | 'r', () => string][] = [
  [40, 'l', cloud], [75, 'r', cloud], [120, 'l', satellite], [170, 'r', () => planet('grey')], [220, 'l', () => star()],
  [265, 'r', () => buddy('blob')], [310, 'l', () => planet('red')], [360, 'r', satellite], [410, 'l', () => planet('yellow', true)],
  [460, 'r', () => star()], [510, 'l', () => buddy('octo')], [570, 'r', () => planet('blue')], [630, 'l', () => star()],
  [690, 'r', () => planet('pink', true)], [760, 'l', () => buddy('sheep')], [840, 'r', () => planet('green', true)],
];

export const sprintGame: View = (root) => {
  const supply = createSupply(false);
  const missed: Task[] = [];
  let task = supply()!;
  let typed = '';
  let left = SECONDS;
  let score = 0;
  let solved = 0;
  let combo = 0;
  let bestCombo = 0;
  let paused = false;
  let showing = false;
  let last = 0;
  let frame = 0;
  let timer = 0;
  let shownSeconds = -1;

  const scoreEl = h('strong', null, '0');
  const timeEl = h('span', { class: 'hud-time' });
  const fuel = h('div', { class: 'fuel' }, h('i'));
  const live = h('div', { class: 'sr-only', role: 'status' });
  const slot = h('div', { class: 'sprint-task' });
  const sky = h('div', { class: 'sky' },
    h('div', { class: 'sky-ground' }, svg(ground())),
    SIGHTS.map(([height, side, art]) => h('div', { class: `sight sight-${side}`, style: `--at:${height}` }, svg(art()))));
  const ship = h('div', { class: 'sprint-ship' }, svg(rocket(state.skin, state.grade)));
  const field = h('div', { class: 'field sprint-field' }, sky, ship, slot);

  const pause = createPause((p) => { paused = p; last = 0; }, () => (solved ? finish() : goHome()));
  const keypad = createKeypad({
    digit(d) {
      if (paused || showing) return;
      typed += d;
      const answer = String(answers(task)[0]);
      if (typed === answer) right();
      else if (typed.length >= answer.length) wrong();
      else draw();
    },
    del() { if (!showing) { typed = typed.slice(0, -1); draw(); } },
    ok() { if (!paused && !showing && typed) wrong(); },
    escape: () => pause.open(),
  });

  root.append(h('div', { class: 'game' },
    h('div', { class: 'hud' }, pause.button, timeEl, fuel,
      h('span', { class: 'hud-score' }, h('span', { class: 'sr-only' }, `${t('score')}: `), scoreEl)),
    field, keypad.el, live, pause.dialog));

  function draw() { slot.replaceChildren(sheet(task, [typed], 0)); }

  function next() {
    task = supply() ?? task;
    typed = '';
    showing = false;
    draw();
  }

  function right() {
    recordAnswer(task, true);
    solved++;
    combo++;
    bestCombo = Math.max(bestCombo, combo);
    score += 10 + effort(task);
    scoreEl.textContent = num(score, lang());
    sky.style.setProperty('--height', String(score));
    ship.classList.add('boost');
    setTimeout(() => ship.classList.remove('boost'), 500);
    sfx.right(combo);
    next();
  }

  function wrong() {
    recordAnswer(task, false);
    missed.push(task);
    combo = 0;
    showing = true; // the clock waits while the solution is on screen
    sfx.wrong();
    live.textContent = solutionText(task);
    slot.replaceChildren(sheet(task, [typed], 0, true), h('p', { class: 'solution' }, solutionText(task)));
    timer = window.setTimeout(next, 1900);
  }

  function tickFrame(now: number) {
    frame = requestAnimationFrame(tickFrame);
    const dt = last ? Math.min(0.25, (now - last) / 1000) : 0;
    last = now;
    if (paused || showing) return;
    left -= dt;
    const seconds = Math.max(0, Math.ceil(left));
    if (seconds !== shownSeconds) {
      shownSeconds = seconds;
      timeEl.textContent = String(seconds);
      timeEl.setAttribute('aria-label', t('seconds', { n: seconds }));
      fuel.style.setProperty('--left', String(seconds / SECONDS));
      fuel.classList.toggle('low', seconds <= 10);
    }
    if (left <= 0) finish();
  }

  function finish() {
    stop();
    showResult(root, { game: 'sprint', score, solved, misses: missed.length, bestCombo }, missed);
  }
  function stop() {
    paused = true;
    cancelAnimationFrame(frame);
    clearTimeout(timer);
    keypad.destroy();
    pause.destroy();
  }

  draw();
  frame = requestAnimationFrame(tickFrame);
  return stop;
};
