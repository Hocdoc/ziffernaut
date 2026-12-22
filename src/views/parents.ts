import { lang, t } from '../i18n';
import { solved } from '../math/format';
import { OPS } from '../math/tasks';
import { rerender, type View } from '../nav';
import { resetProgress, state } from '../store';
import { h } from '../ui/dom';
import { transferSection } from './transfer';

export const parentsView: View = (root) => {
  const trouble = Object.values(state.trouble).reverse().slice(0, 24);
  const answered = OPS.reduce((n, op) => n + state.stats[op].ok + state.stats[op].fail, 0);

  const dialog = h('dialog', { class: 'dialog', 'aria-labelledby': 'reset-title' },
    h('h2', { id: 'reset-title' }, t('resetTitle')), h('p', null, t('resetText')),
    h('form', { method: 'dialog', class: 'dialog-actions' },
      h('button', { class: 'btn btn-main', value: 'cancel', autofocus: true }, t('cancel')),
      h('button', { class: 'btn btn-danger', value: 'reset' }, t('resetConfirm'))));
  dialog.addEventListener('close', () => { if (dialog.returnValue === 'reset') { resetProgress(); rerender(); } });

  root.append(h('div', { class: 'sub' },
    h('h1', { tabindex: -1 }, t('parents')), h('p', { class: 'intro' }, t('parentsIntro')),
    h('h2', null, t('byOp')),
    answered ? h('table', { class: 'stats' },
      h('thead', null, h('tr', null, ['opName', 'right', 'wrong', 'rate'].map((k) => h('th', { scope: 'col' }, t(k as 'opName'))))),
      h('tbody', null, OPS.map((op) => {
        const { ok, fail } = state.stats[op];
        return h('tr', null, h('th', { scope: 'row' }, t(op)), h('td', null, ok), h('td', null, fail),
          h('td', null, ok + fail ? `${Math.round((ok / (ok + fail)) * 100)} %` : '–'));
      }))) : h('p', null, t('noData')),
    h('p', { class: 'aside' }, t('rateNote')),
    h('h2', null, t('trouble')),
    trouble.length ? [h('p', null, t('troubleIntro')), h('ul', { class: 'trouble' }, trouble.map((e) => h('li', null, solved(e.task, lang()))))]
      : h('p', null, t('noTrouble')),
    h('h2', null, t('curriculum')), h('p', null, t('curriculumIntro')),
    h('ul', { class: 'plain' }, h('li', null, t('cur2')), h('li', null, t('cur3')), h('li', null, t('cur4'))),
    transferSection(),
    h('button', { type: 'button', class: 'btn', onclick: () => dialog.showModal() }, t('reset')),
    dialog));
};
