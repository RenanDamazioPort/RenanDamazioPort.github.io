import { initCursor, initMagnetic } from './cursor';
import { initCounters, initMarquees, initParallax, initScrubText } from './effects';
import { initMenu } from './menu';
import { initNav } from './nav';
import { observeReveals, revealAboveFold } from './reveal';
import { initScroll } from './scroll';
import { splitText } from './split';
import { initLinkTransitions, playEnter, runPreloader } from './transitions';
import { initHome } from './pages/home';
import { initCase } from './pages/case';
import { initMascote } from './mascote';
import { initHeroRenan } from './heroRenan';
import { initCartas } from './cartas';

/** Ponto de entrada único do site (carregado com defer em todas as páginas). */
async function boot() {
  const page = document.body.dataset.page ?? 'case';
  splitText();
  initScroll();
  initNav();
  initMenu();
  initCursor();
  initMagnetic();
  initMarquees();
  initParallax();
  initScrubText();
  initCounters();
  initLinkTransitions();
  initMascote();
  initHeroRenan();
  initCartas();
  if (page === 'home') initHome();
  else initCase();

  await Promise.all([runPreloader(), playEnter()]);
  document.documentElement.classList.add('is-ready');
  revealAboveFold();
  observeReveals();
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
else boot();
