import { sfx } from '../audio';
import { lang, t } from '../i18n';
import { num, question, symbol } from '../math/format';
import { GRADES, OPS, TABLES, createTask, type Op } from '../math/tasks';
import type { View } from '../nav';
import { TEMPOS, bestScore, save, state, type GameId } from '../store';
import { OP_COLOR, buddy, meteorScene, rocket, sticker } from '../ui/art';
import { h, svg } from '../ui/dom';

function option(type: 'radio' | 'checkbox', name: string, checked: boolean, content: (Node | string)[], cls: string, onchange: (on: boolean) => boolean): HTMLElement {
  const input = h('input', { type, name, checked });
  input.addEventListener('change', () => {
    sfx.tap();
    if (!onchange(input.checked)) input.checked = true; // the last choice has to stay
    save();
  });
  return h('label', { class: `chip ${cls}` }, input, h('span', null, content));
}

/** Switches one entry on or off but never leaves the list empty. */
function toggle<T>(list: T[], all: readonly T[], item: T, on: boolean): T[] | null {
  const next = all.filter((x) => (x === item ? on : list.includes(x)));
  return next.length ? next : null;
}

export const homeView: View = (root) => {
  const art = h('div', { class: 'hero-art' });
  const games = h('div', { class: 'games' });

  const sample = (op: Op) => question(createTask({ grade: 2, ops: [op], tables: TABLES }), lang());
  const samples: [string, string, string] = [sample('mul'), sample('add'), sample('div')];

  function bestLine(game: GameId): HTMLElement {
    const best = bestScore(game, state.grade);
    return h('span', { class: 'best' }, best ? t('best', { n: num(best, lang()) }) : t('noBest'));
  }
  function refresh() {
    art.replaceChildren(svg(rocket(state.skin, state.grade)), ...(state.buddy ? [svg(buddy(state.buddy))] : []));
    const small = (game: GameId, title: Node, icon: string) =>
      h('a', { class: 'game-link', href: `#/play/${game}` }, h('span', { class: 'game-icon' }, svg(icon)),
        h('span', { class: 'game-text' }, title, h('span', null, t(`${game}Desc`)), bestLine(game)));
    games.replaceChildren(
      h('a', { class: 'game-main', href: '#/play/meteor' },
        svg(meteorScene(samples, state.skin, state.grade)),
        h('span', { class: 'game-text' }, h('h3', null, t('meteor')), h('span', null, t('meteorDesc')), bestLine('meteor'))),
      small('sprint', h('h3', null, t('sprint')), sticker('60', 'orange', true)),
      small('pairs', h('h3', null, t('pairs')), sticker('=', 'blue', true)),
      small('training', h('h3', null, t('training')), sticker('✓', 'green', true)));
  }

  root.append(h('div', { class: 'home' },
    h('section', { class: 'page page-left' },
      h('div', { class: 'hero' }, h('div', null, h('h1', { tabindex: -1 }, 'Ziffernaut'), h('p', { class: 'tagline' }, t('tagline'))), art),
      h('fieldset', { class: 'choice choice-grade' }, h('legend', null, t('gradeLegend')),
        h('div', { class: 'chips' }, GRADES.map((g) => option('radio', 'grade', state.grade === g, [t('grade', { n: g })], '', () => {
          state.grade = g;
          refresh();
          return true;
        })))),
      h('fieldset', { class: 'choice choice-ops' }, h('legend', null, t('opsLegend')),
        h('div', { class: 'chips' }, OPS.map((op) => option('checkbox', 'op', state.ops.includes(op),
          [h('b', { 'aria-hidden': 'true' }, symbol(op, lang())), t(op)], `chip-op chip-${OP_COLOR[op]}`, (on) => {
            const next = toggle(state.ops, OPS, op, on);
            if (next) state.ops = next;
            return next !== null;
          })))),
      h('details', { class: 'more' }, h('summary', null, t('more')),
        h('fieldset', { class: 'choice' }, h('legend', null, t('tablesLegend')),
          h('div', { class: 'chips' }, TABLES.map((n) => {
            const chip = option('checkbox', 'table', state.tables.includes(n), [String(n)], 'chip-num', (on) => {
              const next = toggle(state.tables, TABLES, n, on);
              if (next) state.tables = next;
              return next !== null;
            });
            chip.querySelector('input')!.setAttribute('aria-label', t('tableRow', { n }));
            return chip;
          }))),
        h('fieldset', { class: 'choice' }, h('legend', null, t('tempoLegend')),
          h('div', { class: 'chips' }, TEMPOS.map((tempo) => option('radio', 'tempo', state.tempo === tempo, [t(tempo)], '', () => {
            state.tempo = tempo;
            return true;
          })))))),
    h('section', { class: 'page page-right' }, h('h2', null, t('gamesHeading')), games),
    h('footer', null, h('a', { href: '#/parents' }, t('parents')), h('a', { href: '#/imprint' }, t('imprint')))));
  refresh();
};
