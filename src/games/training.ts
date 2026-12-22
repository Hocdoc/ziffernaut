import { sfx } from '../audio';
import { lang, t } from '../i18n';
import { hint } from '../math/hints';
import { answers, effort, type Task } from '../math/tasks';
import type { View } from '../nav';
import { goHome } from '../nav';
import { recordAnswer, state } from '../store';
import { createSupply } from '../supply';
import { buddy, rocket, tick } from '../ui/art';
import { h, replay, svg } from '../ui/dom';
import { createKeypad } from '../ui/keypad';
import { createPause } from '../ui/pause';
import { isStacked, maxDigits, sheet, solutionText } from '../ui/sheet';
import { showResult } from '../views/result';

const ROUND = 10;
type Phase = 'typing' | 'right' | 'solution';

export const trainingGame: View = (root) => {
  const supply = createSupply(true);
  const missed: Task[] = [];
  const marks: ('ok' | 'late' | 'miss')[] = [];
  let task = supply()!;
  let typed = ['', ''];
  let part = 0;
  let tries = 0;
  let phase: Phase = 'typing';
  let score = 0;
  let solved = 0;
  let combo = 0;
  let bestCombo = 0;
  let timer = 0;

  const progress = h('ol', { class: 'marks' });
  const paper = h('div', { class: 'paper' });
  const note = h('div', { class: 'note', role: 'status' });
  const coach = h('div', { class: 'coach' }, svg(state.buddy ? buddy(state.buddy) : rocket(state.skin, state.grade, false)));

  const pause = createPause(() => {}, () => (solved ? finish() : goHome()));
  const keypad = createKeypad({
    digit(d) {
      if (phase !== 'typing') return;
      const now = typed[part] as string;
      if (now.length >= maxDigits(task)) return;
      typed[part] = isStacked(task) ? d + now : now + d;
      draw();
    },
    del() {
      if (phase !== 'typing') return;
      if (!typed[part] && part > 0) part--;
      else typed[part] = isStacked(task) ? (typed[part] as string).slice(1) : (typed[part] as string).slice(0, -1);
      draw();
    },
    ok() {
      if (phase !== 'typing') next();
      else if (typed[part]) {
        if (part < answers(task).length - 1) { part++; draw(); } else check();
      }
    },
    escape: () => pause.open(),
  });

  root.append(h('div', { class: 'game' },
    h('div', { class: 'hud' }, pause.button, progress),
    h('div', { class: 'field training-field' }, paper, h('div', { class: 'coach-row' }, coach, note)),
    keypad.el, pause.dialog));

  function draw() {
    paper.replaceChildren(sheet(task, typed, part, phase !== 'typing'));
    if (phase === 'right') paper.append(svg(tick()));
    progress.setAttribute('aria-label', t('taskOf', { n: Math.min(marks.length + 1, ROUND), m: ROUND }));
    progress.replaceChildren(...Array.from({ length: ROUND }, (_, i) =>
      h('li', { class: marks[i] ?? (i === marks.length ? 'now' : '') }, marks[i] === 'miss' ? '·' : marks[i] ? svg(tick()) : null)));
    if (phase !== 'typing') keypad.setOk(t('next'), 'next');
    else if (part < answers(task).length - 1) keypad.setOk(t('toRemainder'), 'next');
    else keypad.setOk(t('check'), 'check');
  }

  function check() {
    const ok = answers(task).every((n, i) => Number(typed[i]) === n);
    if (ok) {
      if (tries === 0) {
        recordAnswer(task, true);
        combo++;
        bestCombo = Math.max(bestCombo, combo);
      }
      score += tries === 0 ? 10 + effort(task) : 5;
      solved++;
      marks.push(tries === 0 ? 'ok' : 'late');
      phase = 'right';
      sfx.right(combo);
      note.replaceChildren(h('p', { class: 'good' }, t('correct')));
      timer = window.setTimeout(next, 1300);
    } else {
      sfx.wrong();
      if (tries === 0) {
        recordAnswer(task, false);
        missed.push(task);
        combo = 0;
        const help = hint(task, lang());
        note.replaceChildren(h('p', null, t('tryAgain')),
          ...(help ? [h('p', { class: 'hint' }, h('b', null, t('hintLabel')), ' ', help)] : []));
        replay(paper, 'shake');
        typed = ['', ''];
        part = 0;
      } else {
        marks.push('miss');
        phase = 'solution';
        note.replaceChildren(h('p', null, t('solutionIs')), h('p', { class: 'solution' }, solutionText(task)));
      }
      tries++;
    }
    draw();
  }

  function next() {
    clearTimeout(timer);
    if (marks.length >= ROUND) { finish(); return; }
    task = supply() ?? task;
    typed = ['', ''];
    part = 0;
    tries = 0;
    phase = 'typing';
    note.replaceChildren(...(isStacked(task) ? [h('p', null, t('inColumns'))] : task.written ? [h('p', null, t('onPaper'))] : []));
    draw();
  }

  function finish() {
    stop();
    showResult(root, { game: 'training', score, solved, misses: missed.length, bestCombo }, missed);
  }
  function stop() {
    clearTimeout(timer);
    keypad.destroy();
    pause.destroy();
  }

  next();
  return stop;
};
