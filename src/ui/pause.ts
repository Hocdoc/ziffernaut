import { t } from '../i18n';
import { h, svg } from './dom';
import { ICONS } from './art';

export interface Pause { button: HTMLElement; dialog: HTMLDialogElement; open: () => void; destroy: () => void }

/** Pause button and dialog. Also pauses by itself when the tab or screen goes away. */
export function createPause(onChange: (paused: boolean) => void, onQuit: () => void): Pause {
  const dialog = h('dialog', { 'aria-labelledby': 'pause-title', class: 'dialog' },
    h('h2', { id: 'pause-title' }, t('paused')),
    h('form', { method: 'dialog', class: 'dialog-actions' },
      h('button', { class: 'btn btn-main', value: 'resume', autofocus: true }, t('resume')),
      h('button', { class: 'btn', value: 'quit' }, t('quit'))));
  dialog.addEventListener('close', () => {
    const quit = dialog.returnValue === 'quit';
    dialog.returnValue = '';
    if (quit) onQuit();
    else onChange(false);
  });
  const open = () => {
    if (dialog.open || !dialog.isConnected) return;
    onChange(true);
    dialog.showModal();
  };
  const button = h('button', { type: 'button', class: 'btn-icon', 'aria-label': t('pause'), onclick: open }, svg(ICONS.pause));
  const onHide = () => { if (document.hidden) open(); };
  document.addEventListener('visibilitychange', onHide);
  return { button, dialog, open, destroy: () => document.removeEventListener('visibilitychange', onHide) };
}
