import { sfx } from '../audio';
import { lang, setLang, t } from '../i18n';
import { rerender } from '../nav';
import { save, state } from '../store';
import { ICONS, star } from '../ui/art';
import { h, svg } from '../ui/dom';

export function drawHeader(): void {
  const header = document.querySelector('header')!;
  const route = location.hash.replace(/^#\/?/, '');
  const link = (path: string, ...content: (Node | string)[]) =>
    h('a', { href: `#/${path}`, 'aria-current': route === path ? 'page' : null }, content);
  header.replaceChildren(
    h('nav', { 'aria-label': 'Ziffernaut' },
      route ? h('a', { href: '#/', class: 'to-home', 'aria-label': t('home') }, svg(ICONS.back)) : null,
      link('hangar', svg(star()), h('span', { class: 'star-count', 'aria-label': t('starsCount', { n: state.stars }) }, String(state.stars)), t('hangar')),
      link('scores', t('scores'))),
    h('div', { class: 'tools' },
      h('button', {
        type: 'button', class: 'btn-icon', 'aria-label': state.sound ? t('soundOn') : t('soundOff'), id: 'sound',
        onclick: () => { state.sound = !state.sound; save(); sfx.tap(); drawHeader(); document.getElementById('sound')?.focus(); },
      }, svg(state.sound ? ICONS.soundOn : ICONS.soundOff)),
      h('button', {
        type: 'button', class: 'btn-icon', 'aria-label': t('switchLang'), lang: lang() === 'de' ? 'en' : 'de', id: 'lang',
        onclick: () => {
          state.lang = lang() === 'de' ? 'en' : 'de';
          save();
          setLang(state.lang);
          rerender();
          document.getElementById('lang')?.focus();
        },
      }, t('switchLangShort'))));
}
