import { lang, t } from '../i18n';
import { num } from '../math/format';
import { GRADES } from '../math/tasks';
import type { View } from '../nav';
import { STICKERS } from '../rewards';
import { GAMES, save, state, topScores } from '../store';
import { sticker } from '../ui/art';
import { h, svg } from '../ui/dom';

export const scoresView: View = (root) => {
  const lists = h('div', { class: 'boards' });
  const date = new Intl.DateTimeFormat(lang() === 'de' ? 'de-AT' : 'en-GB', { day: 'numeric', month: 'numeric', year: '2-digit' });
  const day = (iso: string) => { const d = new Date(iso); return Number.isNaN(d.getTime()) ? '' : date.format(d); };

  function draw() {
    const boards = GAMES.map((game) => ({ game, list: topScores(game, state.grade) })).filter((b) => b.list.length);
    lists.replaceChildren(...(boards.length ? boards.map(({ game, list }) => h('table', null,
      h('caption', null, t(game)),
      h('thead', { class: 'sr-only' }, h('tr', null, h('th', { scope: 'col' }, t('place')), h('th', { scope: 'col' }, t('name')), h('th', { scope: 'col' }, t('date')), h('th', { scope: 'col' }, t('score')))),
      h('tbody', null, list.map((e, i) => h('tr', null, h('td', null, `${i + 1}.`), h('td', null, e.name),
        h('td', null, day(e.date)), h('td', null, num(e.score, lang())))))))
      : [h('p', null, t('noScores'))]));
  }

  root.append(h('div', { class: 'sub' },
    h('h1', { tabindex: -1 }, t('scores')), h('p', { class: 'intro' }, t('scoresIntro')),
    h('fieldset', { class: 'choice choice-grade' }, h('legend', { class: 'sr-only' }, t('gradeLegend')),
      h('div', { class: 'chips' }, GRADES.map((g) => h('label', { class: 'chip' },
        h('input', { type: 'radio', name: 'grade', checked: g === state.grade, onchange: () => { state.grade = g; save(); draw(); } }),
        h('span', null, t('grade', { n: g })))))),
    lists,
    h('h2', null, t('stickers')),
    h('p', null, t('stickersCount', { n: STICKERS.filter((s) => state.stickers.includes(s.id)).length, m: STICKERS.length })),
    h('ul', { class: 'stickers' }, STICKERS.map((s) => {
      const have = state.stickers.includes(s.id);
      return h('li', { class: have ? 'have' : '' }, svg(sticker(s.mark, s.color, have)), h('div', null, h('h3', null, t(s.label)), h('p', null, t(s.desc))));
    }))));
  draw();
};
