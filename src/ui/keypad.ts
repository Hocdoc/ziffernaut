import { t } from '../i18n';
import { sfx } from '../audio';
import { h, svg } from './dom';
import { ICONS } from './art';

export interface KeypadHandlers {
  digit: (d: string) => void;
  del: () => void;
  ok: () => void;
  escape: () => void;
}

export interface Keypad {
  el: HTMLElement;
  setOk: (label: string, icon?: keyof typeof ICONS) => void;
  destroy: () => void;
}

/** On-screen keys plus the physical keyboard, feeding the same handlers. */
export function createKeypad(on: KeypadHandlers): Keypad {
  const key = (cls: string, label: string, content: Node | string, act: () => void) => {
    const run = () => { sfx.tap(); act(); };
    return h('button', {
      type: 'button',
      class: `key ${cls}`,
      'aria-label': label,
      // React on touch-down: a click arrives noticeably later in a fast game.
      onpointerdown: (e: PointerEvent) => { if (e.button === 0) { e.preventDefault(); run(); } },
      // Keyboard and assistive tech activate without a pointer.
      onclick: (e: MouseEvent) => { if (e.detail === 0) run(); },
    }, content);
  };

  const ok = key('key-ok', t('check'), svg(ICONS.check), on.ok);
  const el = h('div', { class: 'keypad' },
    [...'1234567890'].map((d) => key(`key-${d}`, d, d, () => on.digit(d))),
    key('key-del', t('del'), svg(ICONS.del), on.del),
    ok);

  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return;
    if (/^\d$/.test(e.key)) { if (!e.repeat) on.digit(e.key); }
    else if (e.key === 'Backspace') on.del();
    else if (e.key === 'Escape') on.escape();
    else if (e.key === 'Enter') {
      if (e.repeat) { e.preventDefault(); return; }
      if (e.target instanceof HTMLButtonElement) return; // let the focused button do its own thing
      on.ok();
    } else return;
    e.preventDefault();
  };
  addEventListener('keydown', onKey);

  return {
    el,
    setOk(label, icon = 'check') {
      if (ok.getAttribute('aria-label') === label) return;
      ok.setAttribute('aria-label', label);
      ok.replaceChildren(svg(ICONS[icon]));
    },
    destroy: () => removeEventListener('keydown', onKey),
  };
}
