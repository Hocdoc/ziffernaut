import '@fontsource/andika/latin-400.css';
import '@fontsource/andika/latin-700.css';
import '@fontsource/grandstander/latin-800.css';
import './styles.css';
import { meteorGame } from './games/meteor';
import { pairsGame } from './games/pairs';
import { sprintGame } from './games/sprint';
import { trainingGame } from './games/training';
import { detectLang, lang, setLang, t } from './i18n';
import { onRerender, type View } from './nav';
import { state, type GameId } from './store';
import { IMPORT_ROUTE, parseImportRoute } from './transfer';
import { DEFS } from './ui/art';
import { svg } from './ui/dom';
import { hangarView } from './views/hangar';
import { drawHeader } from './views/header';
import { homeView } from './views/home';
import { imprintView } from './views/imprint';
import { parentsView } from './views/parents';
import { scoresView } from './views/scores';
import { offerImport } from './views/transfer';

const games: Record<GameId, View> = { meteor: meteorGame, sprint: sprintGame, pairs: pairsGame, training: trainingGame };
const pages: Record<string, View> = { hangar: hangarView, scores: scoresView, parents: parentsView, imprint: imprintView };

const main = document.querySelector('main')!;
let cleanup: (() => void) | void;

function render(moveFocus: boolean): void {
  cleanup?.();
  const route = location.hash.replace(/^#\/?/, '');
  const game = route.startsWith('play/') ? (route.slice(5) as GameId) : null;
  const isGame = game !== null && Object.hasOwn(games, game);
  const page = Object.hasOwn(pages, route) ? pages[route] : undefined;

  document.documentElement.lang = lang();
  document.title = isGame ? `${t(game)} – Ziffernaut` : page ? `${t(route as 'hangar')} – Ziffernaut` : `Ziffernaut – ${t('tagline')}`;
  document.querySelector('.skip')!.textContent = t('skip');
  document.body.classList.toggle('playing', isGame);
  drawHeader();
  main.replaceChildren();
  cleanup = (isGame ? games[game] : page ?? homeView)(main);
  scrollTo(0, 0);
  if (moveFocus) (main.querySelector<HTMLElement>('h1') ?? main).focus();
}

/** Shows the current address. An import link is taken out of the address first, so it works only once. */
function open(moveFocus: boolean): void {
  const route = location.hash.replace(/^#\/?/, '');
  const incoming = route.startsWith(IMPORT_ROUTE);
  if (incoming) history.replaceState(null, '', '#/');
  render(moveFocus);
  const next = incoming ? parseImportRoute(route) : null;
  if (next) offerImport(next);
}

setLang(state.lang ?? detectLang(navigator.languages));
document.body.prepend(svg(DEFS));
document.querySelector('.skip')!.addEventListener('click', (e) => { e.preventDefault(); main.focus(); });
onRerender(() => render(true));
addEventListener('hashchange', () => open(true));
open(false);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Files of the very first visit load before the worker is active, so hand it the list.
  navigator.serviceWorker.register('./sw.js')
    .then(() => Promise.all([navigator.serviceWorker.ready, document.fonts.ready]))
    .then(([registration]) => registration.active?.postMessage(
      [location.href.split('#')[0], ...performance.getEntriesByType('resource').map((r) => r.name)]))
    .catch(() => { /* offline play is a bonus */ });
}
