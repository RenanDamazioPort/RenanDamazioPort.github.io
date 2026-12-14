import { onScroll } from './scroll';

/**
 * Recorta a textura CRT (crt.css) em cima de vídeos, artes e imagens dos cases.
 * A textura continua no fundo; o trabalho aparece limpo.
 */
const SELECTOR = 'video,iframe[src*="youtube"],iframe[src*="youtu.be"],iframe[src*="vimeo.com"],[data-clean],img';

export function initCrtCutouts() {
  const root = document.documentElement;
  let pending = false;
  let last = '';
  let items: Element[] = [];

  const discover = () => { items = Array.from(document.querySelectorAll(SELECTOR)); schedule(); };
  const schedule = () => { if (!pending) { pending = true; requestAnimationFrame(update); } };

  function update() {
    pending = false;
    const w = root.clientWidth, h = innerHeight;
    const holes: string[] = [];
    // cortina, preloader ou lightbox na frente: a textura fica inteira
    const covered = root.classList.contains('is-arriving')
      || root.classList.contains('first-visit')
      || !!document.querySelector('.curtain.is-in,.curtain.is-cover,.curtain.is-out,.lightbox.is-open');
    if (!covered) for (const el of items) {
      if (!el.getClientRects().length) continue;
      const box = el.getBoundingClientRect();
      if (box.bottom <= 0 || box.top >= h || box.right <= 0 || box.left >= w) continue;
      const isImg = el.tagName === 'IMG';
      if (isImg) {
        const img = el as HTMLImageElement;
        if (box.width < 80 || box.height < 80 || !img.complete || !img.naturalWidth) continue;
        if (img.closest('[data-clean],[data-keep-texture]')) continue; // o contêiner já recorta / fica com textura
      }
      if (getComputedStyle(el).visibility === 'hidden') continue;
      const left = Math.max(0, box.left), top = Math.max(0, box.top);
      const right = Math.min(w, box.right), bottom = Math.min(h, box.bottom);
      // só recorta onde a arte está por cima (não atrás de modal, menu ou cortina)
      const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2);
      const scope = isImg ? el.parentElement : el;
      if (!hit || !(hit === el || scope?.contains(hit))) continue;
      holes.push(`<rect x="${left.toFixed(1)}" y="${top.toFixed(1)}" width="${(right - left).toFixed(1)}" height="${(bottom - top).toFixed(1)}"/>`);
    }
    const key = `${w},${h}${holes.join('')}`;
    if (key === last) return;
    last = key;
    if (!holes.length) { root.style.removeProperty('--crt-video-mask'); return; }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="white"/><g fill="black">${holes.join('')}</g></mask></defs><rect width="${w}" height="${h}" fill="white" mask="url(#m)"/></svg>`;
    root.style.setProperty('--crt-video-mask', `url("data:image/svg+xml,${encodeURIComponent(svg)}")`);
  }

  onScroll(schedule);
  addEventListener('resize', schedule, { passive: true });
  document.addEventListener('transitionend', schedule, true);
  document.addEventListener('fullscreenchange', schedule);
  document.addEventListener('load', schedule, true);
  new MutationObserver((records) => {
    if (records.some((r) => r.type === 'childList')) discover(); else schedule();
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'hidden', 'src'] });
  discover();
}
