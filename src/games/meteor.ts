import { sfx } from '../audio';
import { lang, t } from '../i18n';
import { num, question } from '../math/format';
import { answers, answersCollide, effort, type Task } from '../math/tasks';
import type { View } from '../nav';
import { goHome } from '../nav';
import { recordAnswer, state, type Tempo } from '../store';
import { createSupply } from '../supply';
import { OP_COLOR, buddy, ground, heart, planet, rock, rocket, star, tick } from '../ui/art';
import { h, reducedMotion, replay, svg } from '../ui/dom';
import { createKeypad } from '../ui/keypad';
import { createPause } from '../ui/pause';
import { solutionText } from '../ui/sheet';
import { showResult } from '../views/result';

interface Meteor { task: Task; answer: number; el: HTMLElement; x: number; w: number; h: number; y: number; time: number }

const TEMPO: Record<Tempo, { time: number; bonus: number }> = {
  calm: { time: 1.7, bonus: 1 },
  normal: { time: 1.15, bonus: 1.25 },
  fast: { time: 0.8, bonus: 1.5 },
};
const LIVES = 3;
const HITS_PER_LEVEL = 8;

export const meteorGame: View = (root) => {
  const tempo = TEMPO[state.tempo];
  const supply = createSupply(false);
  const meteors: Meteor[] = [];
  const missed: Task[] = [];
  let typed = '';
  let lives = LIVES;
  let level = 1;
  let score = 0;
  let solved = 0;
  let combo = 0;
  let bestCombo = 0;
  /** A wrong shot is charged to the next meteor hit, most likely the one it was meant for. */
  let slipped = false;
  let spawnIn = 0.6;
  let paused = false;
  let over = false;
  let last = 0;
  let frame = 0;
  let endTimer = 0;

  const scoreEl = h('strong', null, '0');
  const levelEl = h('span', { class: 'hud-level' }, t('level', { n: 1 }));
  const livesEl = h('span', { class: 'hud-lives', role: 'img' });
  const live = h('div', { class: 'sr-only', role: 'status' });
  const typedEl = h('output', { class: 'typed', 'aria-label': t('answer') });
  const ship = h('div', { class: 'ship' }, svg(rocket(state.skin, state.grade, false)));
  const field = h('div', { class: 'field meteor-field' },
    h('div', { class: 'deco deco-a' }, svg(planet('orange', true))),
    h('div', { class: 'deco deco-b' }, svg(star())),
    svg(ground()), ship,
    state.buddy ? h('div', { class: 'field-buddy' }, svg(buddy(state.buddy))) : null,
    typedEl);

  const pause = createPause((p) => { paused = p; last = 0; }, () => (solved ? finish() : goHome()));
  const keypad = createKeypad({
    digit(d) {
      if (paused || over) return;
      if (typed.length < 7) typed += d;
      judge(false);
    },
    del() { typed = typed.slice(0, -1); drawTyped(); },
    ok() { if (!paused && !over && typed) judge(true); },
    escape: () => pause.open(),
  });
  keypad.setOk(t('fire'));

  root.append(h('div', { class: 'game' },
    h('div', { class: 'hud' }, pause.button, livesEl, levelEl,
      h('span', { class: 'hud-score' }, h('span', { class: 'sr-only' }, `${t('score')}: `), scoreEl)),
    field, keypad.el, live, pause.dialog));

  function drawTyped() {
    typedEl.textContent = typed || '\u00a0';
    typedEl.classList.toggle('is-empty', !typed);
  }
  function drawLives() {
    livesEl.setAttribute('aria-label', t('lives', { n: lives }));
    livesEl.replaceChildren(...Array.from({ length: LIVES }, (_, i) => svg(heart(i < lives))));
  }
  function banner(text: string) {
    const el = h('div', { class: 'banner' }, text);
    el.addEventListener('animationend', () => el.remove());
    field.append(el);
  }

  function spawn() {
    const task = supply((c) => meteors.every((m) => !answersCollide(m.answer, answers(c)[0]!)));
    if (!task) return;
    const el = h('div', { class: 'meteor' },
      h('span', { class: 'tail' }),
      svg(rock(OP_COLOR[task.op], Math.floor(Math.random() * 3))),
      h('span', { class: 'meteor-text' }, question(task, lang())));
    field.append(el);
    const [w, height] = [el.offsetWidth, el.offsetHeight];
    // Of a few random spots take the one farthest from meteors still near the top.
    const room = Math.max(0, field.clientWidth - w);
    const near = meteors.filter((m) => m.y < height * 2);
    let x = room / 2;
    let bestGap = -1;
    for (let i = 0; i < 10; i++) {
      const candidate = Math.random() * room;
      const gap = near.length ? Math.min(...near.map((m) => Math.abs(m.x * room + m.w / 2 - candidate - w / 2))) : Infinity;
      if (gap > bestGap) { bestGap = gap; x = candidate; }
    }
    const time = Math.max(4, (4 + effort(task) * 1.8) * tempo.time * 0.92 ** (level - 1));
    meteors.push({ task, answer: answers(task)[0]!, el, x: room ? x / room : 0.5, w, h: height, y: -height, time });
  }

  const place = (m: Meteor) => {
    m.el.style.transform = `translate(${m.x * Math.max(0, field.clientWidth - m.w)}px, ${m.y}px)`;
  };

  function judge(final: boolean) {
    const value = Number(typed);
    const target = meteors.find((m) => String(m.answer) === typed || (final && m.answer === value));
    if (target) {
      typed = '';
      drawTyped();
      shoot(target);
      return;
    }
    const longest = Math.max(1, ...meteors.map((m) => String(m.answer).length));
    if (final || typed.length >= longest) {
      combo = 0;
      if (meteors.length) slipped = true;
      sfx.wrong();
      drawTyped();
      replay(typedEl, 'shake');
      typed = '';
      setTimeout(() => { if (!typed) drawTyped(); }, 350);
    } else drawTyped();
  }

  function shoot(m: Meteor) {
    meteors.splice(meteors.indexOf(m), 1);
    recordAnswer(m.task, !slipped); // as in training, the first try counts
    if (slipped) missed.push(m.task);
    slipped = false;
    solved++;
    combo++;
    bestCombo = Math.max(bestCombo, combo);
    const times = Math.min(4, 1 + Math.floor(combo / 5));
    score += Math.round((10 + effort(m.task)) * tempo.bonus) * times;
    scoreEl.textContent = num(score, lang());
    sfx.hit(combo);
    if (combo % 5 === 0) banner(t('combo', { n: combo }));

    const box = field.getBoundingClientRect();
    const from = ship.getBoundingClientRect();
    const sx = from.left + from.width / 2 - box.left;
    const sy = from.top + from.height / 2 - box.top;
    const tx = m.x * Math.max(0, field.clientWidth - m.w) + m.w / 2;
    const ty = m.y + m.h / 2;
    const angle = Math.atan2(tx - sx, sy - ty);
    ship.style.rotate = `${Math.max(-1.1, Math.min(1.1, angle))}rad`;
    const shot = h('div', { class: 'shot' }, svg(star()));
    field.append(shot);
    shot.animate([{ transform: `translate(${sx}px, ${sy}px)` }, { transform: `translate(${tx}px, ${ty}px)` }],
      { duration: 160, easing: 'linear' }).onfinish = () => { shot.remove(); burst(m, tx, ty); };

    if (solved % HITS_PER_LEVEL === 0) {
      level++;
      levelEl.textContent = t('level', { n: level });
      const extra = level % 3 === 0 && lives < LIVES;
      if (extra) { lives++; drawLives(); }
      setTimeout(sfx.level, 350);
      banner(extra ? t('extraLife') : t('levelUp', { n: level }));
    }
    if (!meteors.length) spawnIn = Math.min(spawnIn, 0.5);
  }

  function burst(m: Meteor, x: number, y: number) {
    m.el.remove();
    const mark = h('div', { class: 'hit-mark', style: `left:${x}px;top:${y}px` }, svg(tick()), h('b', null, num(m.answer, lang())));
    field.append(mark);
    mark.animate([{ opacity: 1 }, { opacity: 1, offset: 0.6 }, { opacity: 0 }], { duration: 900 }).onfinish = () => mark.remove();
    if (reducedMotion()) return;
    for (let i = 0; i < 9; i++) {
      const bit = h('i', { class: `bit bit-${OP_COLOR[m.task.op]}` });
      const dir = (i / 9) * Math.PI * 2 + Math.random() * 0.5;
      const far = 45 + Math.random() * 45;
      field.append(bit);
      bit.animate([
        { transform: `translate(${x}px, ${y}px) rotate(0)`, opacity: 1 },
        { transform: `translate(${x + Math.cos(dir) * far}px, ${y + Math.sin(dir) * far + 25}px) rotate(${200 + i * 40}deg)`, opacity: 0 },
      ], { duration: 550 + Math.random() * 200, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => bit.remove();
    }
  }

  function land(m: Meteor) {
    meteors.splice(meteors.indexOf(m), 1);
    recordAnswer(m.task, false);
    slipped = false;
    if (!missed.includes(m.task)) missed.push(m.task);
    combo = 0;
    lives--;
    drawLives();
    sfx.land();
    if (!reducedMotion()) replay(field, 'quake');
    live.textContent = solutionText(m.task);
    // Leave the solved equation where it hit, long enough to read.
    const note = h('div', { class: 'crash' }, solutionText(m.task));
    field.append(note);
    const x = Math.max(4, Math.min(field.clientWidth - note.offsetWidth - 4, m.x * (field.clientWidth - m.w) + m.w / 2 - note.offsetWidth / 2));
    note.style.left = `${x}px`;
    m.el.remove();
    setTimeout(() => note.remove(), 3200);
    if (lives <= 0) {
      over = true;
      endTimer = window.setTimeout(finish, 1800);
    }
  }

  function tickFrame(now: number) {
    frame = requestAnimationFrame(tickFrame);
    const dt = last ? Math.min(0.1, (now - last) / 1000) : 0;
    last = now;
    if (paused || over) return;
    const floor = field.clientHeight - 58;
    for (const m of [...meteors]) {
      m.y += ((floor + m.h * 0.2) / m.time) * dt;
      place(m);
      if (m.y + m.h >= floor) land(m);
      if (over) return;
    }
    spawnIn -= dt;
    const max = Math.min(5, 1 + Math.ceil(level / 2));
    if (spawnIn <= 0 && meteors.length < max) {
      spawn();
      const newest = meteors.at(-1);
      if (newest) place(newest);
      spawnIn = (newest?.time ?? 8) / (max * 0.85);
    }
  }

  function finish() {
    stop();
    showResult(root, { game: 'meteor', score, solved, misses: missed.length, bestCombo, level }, missed);
  }
  function stop() {
    over = true;
    cancelAnimationFrame(frame);
    clearTimeout(endTimer);
    keypad.destroy();
    pause.destroy();
  }

  drawLives();
  drawTyped();
  frame = requestAnimationFrame(tickFrame);
  return stop;
};
