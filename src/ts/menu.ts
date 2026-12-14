import { $, $$ } from './env';
import { lockScroll } from './scroll';

/** Menu em tela cheia para celular. */
export function initMenu() {
  const btn = $<HTMLButtonElement>('.sn-menu');
  const panel = $('#menu-panel');
  if (!btn || !panel) return;
  const root = document.documentElement;

  const set = (open: boolean) => {
    root.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    btn.querySelector('span')!.textContent = open ? 'Fechar' : 'Menu';
    panel.hidden = false;
    lockScroll(open);
    if (open) $$<HTMLAnchorElement>('a', panel)[0]?.focus();
    else window.setTimeout(() => { if (!root.classList.contains('menu-open')) panel.hidden = true; }, 700);
  };

  btn.addEventListener('click', () => set(!root.classList.contains('menu-open')));
  panel.addEventListener('click', (e) => {
    if ((e.target as Element).closest('a')) set(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { set(false); btn.focus(); }
  });
}
