import { $$, reducedMotion } from './env';

/** Liga as classes de entrada (.is-in) quando o elemento entra na tela. */
let io: IntersectionObserver | null = null;

export function observeReveals(root: ParentNode = document) {
  const els = $$('[data-split],[data-reveal],[data-clip]', root).filter((el) => !el.classList.contains('is-in'));
  if (reducedMotion || !('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-in'));
    return;
  }
  io ??= new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io!.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.01 });
  els.forEach((el) => io!.observe(el));
}

/** Para o que está na primeira dobra: entra assim que a página aparece. */
export function revealAboveFold() {
  $$('[data-split],[data-reveal],[data-clip]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight && r.bottom > 0) el.classList.add('is-in');
  });
}
