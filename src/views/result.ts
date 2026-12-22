import { sfx } from '../audio';
import { lang, t } from '../i18n';
import { num } from '../math/format';
import type { Task } from '../math/tasks';
import { rerender } from '../nav';
import { reward, type Round } from '../rewards';
import { addScore, bestScore, save, state } from '../store';
import { buddy, rocket, star, sticker } from '../ui/art';
import { h, svg } from '../ui/dom';
import { solutionText } from '../ui/sheet';
import { drawHeader } from './header';

export function showResult(root: HTMLElement, round: Round, missed: readonly Task[]): void {
  const before = bestScore(round.game, state.grade);
  const entry = addScore(round.game, state.grade, round.score, state.name || t('defaultName'));
  const record = round.score > before;
  const fresh = reward(round);
  if (record || fresh.length) sfx.win(); else sfx.end();

  const heading = h('h1', { tabindex: -1 }, record ? t('resultNew') : round.solved === 0 ? t('resultNone') : round.misses === 0 ? t('resultGood') : t('resultOk'));
  const unique = [...new Map(missed.map((m) => [solutionText(m), m])).keys()].slice(0, 6);

  document.body.classList.remove('playing');
  drawHeader(); // shows the stars just earned
  root.replaceChildren(h('section', { class: 'result' },
    h('div', { class: 'result-art' }, svg(rocket(state.skin, state.grade)), state.buddy ? svg(buddy(state.buddy)) : null),
    h('div', { class: 'result-body' },
      heading,
      h('p', { class: 'result-score' }, h('strong', null, num(round.score, lang())), ' ', t('score')),
      h('p', { class: 'result-line' }, round.solved === 1 ? t('solvedOne') : t('solvedCount', { n: round.solved })),
      round.solved > 0 && h('p', { class: 'result-stars' }, svg(star()), t('earned', { n: round.solved })),
      fresh.map((s) => h('p', { class: 'result-sticker' }, svg(sticker(s.mark, s.color, true)), t('newSticker', { x: t(s.label) }))),
      entry && h('label', { class: 'name-field' }, t('yourName'),
        h('input', {
          type: 'text', maxlength: 16, value: state.name, placeholder: t('defaultName'), autocomplete: 'off', spellcheck: 'false',
          oninput: (e: Event) => {
            state.name = (e.target as HTMLInputElement).value.trim();
            entry.name = state.name || t('defaultName');
            save();
          },
        })),
      h('div', { class: 'actions' },
        h('button', { type: 'button', class: 'btn btn-main', onclick: rerender }, t('again')),
        h('a', { class: 'btn', href: '#/' }, t('toHome'))),
      unique.length > 0 && h('div', { class: 'review' },
        h('h2', null, t('practiceAgain')),
        h('ul', null, unique.map((text) => h('li', null, text))),
        h('p', null, t('practiceNote'))))));
  scrollTo(0, 0);
  heading.focus();
}
