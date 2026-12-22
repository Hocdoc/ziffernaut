import { t } from '../i18n';
import type { View } from '../nav';
import { h } from '../ui/dom';

/** Media owner as required by section 25 of the Austrian Media Act. Change this in a fork. */
const OWNER = { name: 'Bernhard Berger', place: '6176\u00a0Völs' };
const GITHUB_PRIVACY = 'https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement';

export const imprintView: View = (root) => {
  root.append(h('div', { class: 'sub imprint' },
    h('h1', { tabindex: -1 }, t('imprint')),
    h('h2', null, t('imprintHeading')),
    h('p', null, t('imprintLaw')),
    h('p', null, `${t('imprintOwner')} `, h('strong', null, OWNER.name), `, ${OWNER.place}, ${t('imprintCountry')}`),
    h('p', null, t('imprintAbout')),
    h('h2', null, t('privacy')),
    h('p', null, t('privacyGame')),
    h('p', null, t('privacyHost'), ' ', h('a', { href: GITHUB_PRIVACY }, t('privacyHostLink'))),
    h('p', null, t('privacyNone')),
    h('p', null, h('a', { href: './font-licenses.txt' }, t('fontLicenses')))));
};
