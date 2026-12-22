import { sfx } from '../audio';
import { t } from '../i18n';
import { ITEMS, buy, equip, type Item } from '../rewards';
import { state } from '../store';
import type { View } from '../nav';
import { buddy, rocket, star } from '../ui/art';
import { h, svg } from '../ui/dom';
import { drawHeader } from './header';

export const hangarView: View = (root) => {
  const purse = h('p', { class: 'purse' });
  const shelves = h('div');

  function shelf(type: Item['type']): HTMLElement {
    return h('ul', { class: `shelf shelf-${type}` }, ITEMS.filter((i) => i.type === type).map((item) => {
      const owned = state.owned.includes(item.id);
      const active = state.skin === item.id || state.buddy === item.id;
      const missing = item.price - state.stars;
      const label = active ? (type === 'buddy' ? t('leave') : t('inUse'))
        : owned ? t('use') : null;
      const price = missing > 0 ? t('missingShort', { n: missing }) : t('buyShort', { n: item.price });
      const spoken = missing > 0 ? t('missing', { n: missing }) : t('buy', { n: item.price });
      const name = h('h3', { id: `item-${item.id}` }, t(item.label));
      return h('li', { class: active ? 'active' : owned ? 'owned' : missing > 0 ? 'locked' : '' },
        svg(type === 'skin' ? rocket(item.id, state.grade, active) : buddy(item.id)), name,
        h('button', {
          type: 'button', class: 'btn btn-small', 'data-item': item.id, 'aria-describedby': `item-${item.id}`,
          'aria-label': label ?? spoken,
          disabled: (!owned && missing > 0) || (active && type === 'skin'),
          onclick: () => {
            if (owned) { equip(item); sfx.tap(); } else if (buy(item)) sfx.buy();
            draw();
            drawHeader();
            const again = shelves.querySelector<HTMLButtonElement>(`[data-item="${item.id}"]`);
            (again?.disabled ? again.closest('ul')?.querySelector<HTMLButtonElement>('button:enabled') : again)?.focus();
          },
        }, label ?? [price, svg(star())]));
    }));
  }
  function draw() {
    purse.replaceChildren(svg(star()), t('starsCount', { n: state.stars }));
    shelves.replaceChildren(h('h2', null, t('rockets')), shelf('skin'), h('h2', null, t('buddies')), shelf('buddy'));
  }

  root.append(h('div', { class: 'sub' }, h('h1', { tabindex: -1 }, t('hangar')), h('p', { class: 'intro' }, t('hangarIntro')), purse, shelves));
  draw();
};
