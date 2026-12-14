import { $$, clamp, reducedMotion } from './env';
import { onScroll } from './scroll';
import { onTick } from './ticker';

/** Parallax leve: data-parallax="0.15" desloca o elemento em relação ao centro da tela. */
export function initParallax() {
  if (reducedMotion) return;
  const items = $$('[data-parallax]').map((el) => ({ el, speed: Number(el.dataset.parallax) || 0.1 }));
  if (!items.length) return;
  const update = () => {
    const vh = innerHeight;
    items.forEach(({ el, speed }) => {
      const host = el.parentElement ?? el;
      const r = host.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const progress = (r.top + r.height / 2 - vh / 2) / vh;
      el.style.transform = `translate3d(0,${(progress * speed * -100).toFixed(2)}%,0)`;
    });
  };
  onScroll(update);
  window.addEventListener('resize', update);
}

/** Faixa infinita que acelera e inverte com a velocidade da rolagem. */
export function initMarquees() {
  const tracks = $$('.marquee-track');
  if (!tracks.length) return;
  let boost = 0;
  let dir = 1;
  onScroll((_, v) => {
    if (Math.abs(v) > 0.1) dir = v > 0 ? 1 : -1;
    boost = clamp(Math.abs(v) * 0.6, 0, 18);
  });
  const state = tracks.map((track) => {
    const unit = track.firstElementChild as HTMLElement;
    // duplica para preencher a largura
    const copies = Math.max(2, Math.ceil((innerWidth * 2) / Math.max(1, unit.offsetWidth)));
    for (let i = 1; i < copies; i++) {
      const c = unit.cloneNode(true) as HTMLElement;
      c.setAttribute('aria-hidden', 'true');
      track.append(c);
    }
    return { track, unit, x: 0, speed: Number(track.dataset.speed ?? 0.6) * (track.dataset.reverse ? -1 : 1) };
  });
  if (reducedMotion) return;
  onTick((_, dt) => {
    boost *= 0.92;
    state.forEach((s) => {
      const w = s.unit.offsetWidth;
      if (!w) return;
      s.x -= (s.speed + boost * Math.sign(s.speed)) * dir * (dt / 16);
      if (s.x <= -w) s.x += w;
      if (s.x > 0) s.x -= w;
      s.track.style.transform = `translate3d(${s.x}px,0,0)`;
    });
  });
}

/** Palavras que acendem conforme a rolagem (data-scrub). */
export function initScrubText() {
  const blocks = $$('[data-scrub]');
  if (!blocks.length) return;
  const sets = blocks.map((el) => {
    const words: HTMLElement[] = [];
    const walk = (node: Node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          (child.textContent ?? '').split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const s = document.createElement('span');
            s.className = 'sw';
            s.textContent = part;
            words.push(s);
            frag.append(s);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE) walk(child);
      });
    };
    walk(el);
    return { el, words };
  });
  if (reducedMotion) { sets.forEach((s) => s.words.forEach((w) => w.classList.add('on'))); return; }
  onScroll(() => {
    const vh = innerHeight;
    sets.forEach(({ el, words }) => {
      const r = el.getBoundingClientRect();
      const p = clamp((vh * 0.85 - r.top) / (r.height + vh * 0.35), 0, 1);
      const n = Math.round(p * words.length);
      words.forEach((w, i) => w.classList.toggle('on', i < n));
    });
  });
}

/** Números que contam até o valor quando aparecem. */
export function initCounters() {
  const els = $$('[data-count]');
  if (!els.length) return;
  const fmt = new Intl.NumberFormat('pt-BR');
  const run = (el: HTMLElement) => {
    const target = Number(el.dataset.count);
    if (reducedMotion) { el.textContent = fmt.format(target); return; }
    const start = performance.now();
    const dur = 1600;
    const step = (t: number) => {
      const k = Math.min(1, (t - start) / dur);
      const e = 1 - Math.pow(1 - k, 4);
      el.textContent = fmt.format(Math.round(target * e));
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { run(e.target as HTMLElement); io.unobserve(e.target); }
  }), { threshold: 0.6 });
  els.forEach((el) => io.observe(el));
}
