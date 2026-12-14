import { $$ } from '../env';
import { lockScroll } from '../scroll';
import { splitText } from '../split';

/**
 * Cases: entrada das imagens e dos títulos, e lightbox para ampliar qualquer peça.
 * O conteúdo de cada case continua no HTML; aqui só entra o comportamento.
 */
export function initCase() {
  const main = document.querySelector('main');
  if (!main) return;

  // Título do case entra palavra por palavra (menos no Vans, que tem efeito próprio)
  const h1 = main.querySelector<HTMLElement>('h1');
  if (h1 && document.body.classList.contains('case-pad') && !h1.hasAttribute('data-split')) h1.setAttribute('data-split', '');

  // Só anima o que está abaixo da primeira dobra, para não piscar o topo
  const fold = innerHeight * 0.9;
  $$('h2', main).forEach((h) => {
    if (!h.hasAttribute('data-split') && !h.closest('.case-next') && h.getBoundingClientRect().top > fold) {
      h.setAttribute('data-split', '');
    }
  });
  $$('figure, .stack > img, .video, .film-player', main).forEach((el, i) => {
    if (el.closest('[data-reveal],[data-clip],.idea-ambient,.case-next')) return;
    if (el.getBoundingClientRect().top > fold) {
      el.setAttribute('data-reveal', '');
      el.style.setProperty('--d', `${(i % 3) * 0.08}s`);
    }
  });
  splitText(main);
  initLightbox(main);
  initYouTube(main);
}

/** Vídeo do YouTube só carrega quando a pessoa clica (economiza ~1 MB por página). */
function initYouTube(scope: ParentNode) {
  $$('[data-yt]', scope).forEach((box) => {
    const btn = box.querySelector('button');
    btn?.addEventListener('click', () => {
      const id = box.dataset.yt ?? '';
      const frame = document.createElement('iframe');
      frame.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0`;
      frame.title = box.dataset.title ?? 'Vídeo';
      frame.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      frame.allowFullscreen = true;
      frame.referrerPolicy = 'strict-origin-when-cross-origin';
      box.replaceChildren(frame);
    }, { once: true });
  });
}

function initLightbox(scope: HTMLElement) {
  const imgs = $$<HTMLImageElement>('img', scope).filter(
    (img) => !img.closest('a,button,.case-next,.idea-ambient,[data-no-zoom]'),
  );
  if (!imgs.length) return;

  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'Imagem ampliada');
  box.hidden = true;
  box.innerHTML = '<button type="button" class="lb-close mono">Fechar ×</button><img alt=""><p class="lb-cap mono"></p>';
  document.body.append(box);
  const big = box.querySelector('img')!;
  const cap = box.querySelector<HTMLElement>('.lb-cap')!;
  const closeBtn = box.querySelector<HTMLButtonElement>('.lb-close')!;
  let back: HTMLElement | null = null;

  const open = (img: HTMLImageElement) => {
    back = img;
    big.src = img.currentSrc || img.src;
    big.alt = img.alt;
    cap.textContent = img.closest('figure')?.querySelector('figcaption')?.textContent ?? img.alt ?? '';
    box.hidden = false;
    requestAnimationFrame(() => box.classList.add('is-open'));
    lockScroll(true);
    closeBtn.focus();
  };
  const close = () => {
    box.classList.remove('is-open');
    lockScroll(false);
    window.setTimeout(() => {
      box.hidden = true;
      big.src = '';
    }, 350);
    back?.focus();
  };

  imgs.forEach((img) => {
    img.classList.add('zoomable');
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', `Ampliar: ${img.alt || 'imagem do case'}`);
    img.addEventListener('click', () => open(img));
    img.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        open(img);
      }
    });
  });
  box.addEventListener('click', (e) => {
    if (e.target === box || e.target === closeBtn) close();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !box.hidden) close();
  });
}
