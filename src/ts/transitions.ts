import { $, reducedMotion, storage } from './env';

/**
 * Cortina verde entre páginas internas + preloader na primeira visita da sessão.
 * Na volta pelo histórico (bfcache) a cortina é removida na hora.
 */
const KEY_T = 'rd-t';
const KEY_V = 'rd-v';

function curtain(): HTMLElement {
  let c = $('.curtain');
  if (!c) {
    c = document.createElement('div');
    c.className = 'curtain';
    c.setAttribute('aria-hidden', 'true');
    c.innerHTML = '<span></span>';
    document.body.append(c);
  }
  return c;
}

export function playEnter(): Promise<void> {
  const root = document.documentElement;
  const c = curtain();
  const arriving = root.classList.contains('is-arriving');
  storage(KEY_T, '');
  if (!arriving) return Promise.resolve();
  c.classList.add('is-cover');
  root.classList.remove('is-arriving');
  return new Promise((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      c.classList.remove('is-cover');
      c.classList.add('is-out');
      setTimeout(() => { c.classList.remove('is-out'); resolve(); }, 820);
    }));
  });
}

export function initLinkTransitions() {
  if (reducedMotion) return;
  document.addEventListener('click', (e) => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!a || a.target === '_blank' || a.hasAttribute('download') || a.dataset.noTransition !== undefined) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;
    if (url.pathname === location.pathname && url.hash) return;
    e.preventDefault();
    const c = curtain();
    const label = c.querySelector('span');
    if (label) label.textContent = a.dataset.title ?? '';
    c.classList.remove('is-out', 'is-cover');
    void c.offsetWidth;
    c.classList.add('is-in');
    storage(KEY_T, '1');
    setTimeout(() => { location.href = url.href; }, 720);
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) curtain().classList.remove('is-in', 'is-cover');
  });
}

/** Contador 0 → 100 enquanto a página carrega (só na primeira visita da sessão). */
export function runPreloader(): Promise<void> {
  const root = document.documentElement;
  const pl = $('.preloader');
  storage(KEY_V, '1');
  if (!pl || !root.classList.contains('first-visit') || reducedMotion) {
    root.classList.remove('first-visit');
    pl?.remove();
    return Promise.resolve();
  }
  const count = pl.querySelector<HTMLElement>('.pl-count')!;
  const bar = pl.querySelector<HTMLElement>('.pl-bar')!;
  const start = performance.now();
  let loaded = document.readyState === 'complete';
  window.addEventListener('load', () => { loaded = true; }, { once: true });
  return new Promise((resolve) => {
    const step = (t: number) => {
      const elapsed = t - start;
      // anda até 85% sozinho; o resto só depois do load (máx. 2,4 s)
      const cap = loaded || elapsed > 2400 ? 1 : 0.85;
      const k = Math.min(cap, elapsed / (loaded ? 1100 : 1600));
      const v = Math.round((1 - Math.pow(1 - k, 3)) * 100);
      count.textContent = String(v).padStart(3, '0');
      bar.style.transform = `scaleX(${v / 100})`;
      if (v >= 100) {
        pl.classList.add('is-done');
        root.classList.remove('first-visit-hold');
        setTimeout(() => { pl.remove(); root.classList.remove('first-visit'); }, 1000);
        setTimeout(resolve, 350);
        return;
      }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}
