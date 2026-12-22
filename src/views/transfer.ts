import { lang, setLang, t } from '../i18n';
import { num } from '../math/format';
import { rerender } from '../nav';
import { hasProgress, save, solvedTotal, state, type State } from '../store';
import { parseBackup } from '../transfer';
import { h } from '../ui/dom';

function apply(next: State): void {
  Object.assign(state, next, { lang: next.lang ?? state.lang });
  if (state.lang) setLang(state.lang);
  save();
  rerender();
}

const summary = (s: State): string =>
  t('progressSummary', { stars: num(s.stars, lang()), n: num(solvedTotal(s), lang()) });

/** Takes over saved progress, but asks first when that would replace existing progress. */
export function offerImport(next: State): void {
  if (!hasProgress()) { apply(next); return; }
  const dialog = h('dialog', { class: 'dialog', 'aria-labelledby': 'import-title' },
    h('h2', { id: 'import-title' }, t('importTitle')),
    h('p', null, h('b', null, t('importNew')), ' ', summary(next)),
    h('p', null, h('b', null, t('importOld')), ' ', summary(state)),
    h('p', null, t('importText')),
    h('form', { method: 'dialog', class: 'dialog-actions' },
      h('button', { class: 'btn btn-main', value: 'cancel', autofocus: true }, t('cancel')),
      h('button', { class: 'btn btn-danger', value: 'import' }, t('importConfirm'))));
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (dialog.returnValue === 'import') apply(next);
  });
  document.body.append(dialog);
  dialog.showModal();
}

function download(): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
  const link = h('a', { href: url, download: `ziffernaut-${new Date().toLocaleDateString('sv')}.json` });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function transferSection(): HTMLElement {
  const status = h('p', { role: 'status' });
  const input = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  input.addEventListener('change', async () => {
    const file = input.files?.[0];
    if (!file) return;
    status.textContent = '';
    const next = parseBackup(await file.text().catch(() => ''));
    input.value = ''; // the same file may be chosen again
    if (next) offerImport(next); else status.textContent = t('importBad');
  });
  return h('section', null,
    h('h2', null, t('transfer')), h('p', null, t('transferIntro')),
    h('div', { class: 'actions' },
      h('button', { type: 'button', class: 'btn', onclick: download }, t('exportFile')),
      h('button', { type: 'button', class: 'btn', onclick: () => input.click() }, t('importFile'))),
    input, status);
}
