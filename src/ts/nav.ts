import { $, $$ } from './env';
import { onScroll, scrollTo } from './scroll';

/** Relógio de São Paulo, menu que some ao descer e barra de progresso. */
export function initNav() {
  const nav = $('.site-nav');
  const clocks = $$<HTMLTimeElement>('[data-clock]');
  if (clocks.length) {
    const fmt = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
    const tick = () => clocks.forEach((c) => { c.textContent = `SP ${fmt.format(new Date())}`; });
    tick();
    setInterval(tick, 15000);
  }

  // Menu escuro sobre seções claras (data-nav="light")
  const light = $$('[data-nav="light"]');
  const updateTheme = () => {
    if (!nav) return;
    const y = nav.offsetHeight / 2;
    nav.classList.toggle('on-light', light.some((s) => {
      const r = s.getBoundingClientRect();
      return r.top <= y && r.bottom >= y;
    }));
  };

  const bar = $('.progress-bar');
  let lastY = 0;
  onScroll((y) => {
    if (nav) {
      const down = y > lastY && y > 240;
      const hide = down && !document.documentElement.classList.contains('menu-open');
      nav.classList.toggle('is-hidden', hide);
      document.documentElement.classList.toggle('nav-hidden', hide);
    }
    lastY = y;
    updateTheme();
    if (bar) {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.setProperty('--p', String(max > 0 ? y / max : 0));
    }
  });

  // âncoras internas com rolagem suave
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href')!;
    if (id === '#') return;
    const target = id === '#top' ? 0 : document.querySelector<HTMLElement>(id);
    if (target === null) return;
    e.preventDefault();
    scrollTo(target);
    history.replaceState(null, '', id === '#top' ? location.pathname : id);
  });
}
