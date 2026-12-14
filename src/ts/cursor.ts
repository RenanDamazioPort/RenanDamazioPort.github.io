import { $$, finePointer, lerp, reducedMotion } from './env';
import { onTick } from './ticker';

/** Cursor com ponto e etiqueta ("VER CASE") sobre os projetos. */
export function initCursor() {
  if (!finePointer) return;
  const root = document.createElement('div');
  root.className = 'cursor is-hidden';
  root.setAttribute('aria-hidden', 'true');
  root.innerHTML = '<div class="cursor-dot"></div><div class="cursor-label"></div>';
  document.body.append(root);
  document.documentElement.classList.add('has-cursor');
  const label = root.querySelector<HTMLElement>('.cursor-label')!;

  let x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
  window.addEventListener('pointermove', (e) => {
    x = e.clientX; y = e.clientY;
    root.classList.remove('is-hidden');
  }, { passive: true });
  document.addEventListener('pointerleave', () => root.classList.add('is-hidden'));

  onTick(() => {
    const k = reducedMotion ? 1 : 0.22;
    cx = lerp(cx, x, k); cy = lerp(cy, y, k);
    root.style.transform = `translate3d(${cx}px,${cy}px,0)`;
  });

  document.addEventListener('pointerover', (e) => {
    const t = e.target as Element;
    const withLabel = t.closest<HTMLElement>('[data-cursor]');
    if (withLabel) {
      label.textContent = withLabel.dataset.cursor ?? '';
      root.classList.add('is-label');
      root.classList.remove('is-link');
      return;
    }
    root.classList.remove('is-label');
    root.classList.toggle('is-link', !!t.closest('a,button,[role="button"]'));
  });
}

/** Botões e links que "puxam" o cursor. */
export function initMagnetic() {
  if (!finePointer || reducedMotion) return;
  $$('.magnetic').forEach((el) => {
    const strength = Number(el.dataset.strength ?? 0.3);
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      el.style.transform = `translate(${dx * strength}px,${dy * strength}px)`;
    });
    el.addEventListener('pointerleave', () => { el.style.transform = ''; });
  });
}
