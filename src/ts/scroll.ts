import Lenis from 'lenis';
import { finePointer, reducedMotion } from './env';
import { onTick } from './ticker';

/** Rolagem suave só em desktop com mouse; no toque fica a rolagem nativa. */
export let lenis: Lenis | null = null;

type ScrollFn = (y: number, velocity: number) => void;
const listeners = new Set<ScrollFn>();
let lastY = window.scrollY;

export function onScroll(fn: ScrollFn) {
  listeners.add(fn);
  fn(window.scrollY, 0);
}

function emit(y: number, v: number) {
  listeners.forEach((fn) => fn(y, v));
}

export function initScroll() {
  if (finePointer && !reducedMotion) {
    lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, anchors: { offset: -80 } });
    lenis.on('scroll', (l: Lenis) => emit(l.scroll, l.velocity));
    onTick((t) => lenis!.raf(t));
  } else {
    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      emit(y, y - lastY);
      lastY = y;
    }, { passive: true });
  }
}

export function scrollTo(target: number | string | HTMLElement) {
  if (lenis) lenis.scrollTo(target as never, { duration: 1.4 });
  else if (typeof target === 'number') window.scrollTo({ top: target, behavior: reducedMotion ? 'auto' : 'smooth' });
  else {
    const el = typeof target === 'string' ? document.querySelector(target) : target;
    el?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }
}

export function lockScroll(lock: boolean) {
  if (lenis) lock ? lenis.stop() : lenis.start();
  document.documentElement.style.overflow = lock ? 'hidden' : '';
}
