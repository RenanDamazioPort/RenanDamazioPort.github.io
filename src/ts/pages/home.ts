import { $, $$, finePointer, reducedMotion } from '../env';

/** Avatar 3D: só baixa o three.js e o modelo quando a seção chega perto da tela. */
function lazyAvatar() {
  const host = $('[data-avatar]');
  if (!host) return;
  const io = new IntersectionObserver((entries) => {
    if (!entries[0].isIntersecting) return;
    io.disconnect();
    import('../avatar')
      .then(({ mountAvatar }) => mountAvatar(host))
      .catch((err) => { console.warn('Avatar 3D indisponível', err); });
  }, { rootMargin: '600px 0px' });
  io.observe(host);
}

/** Home: card "em construção", inclinação da imagem no hover e índice com prévia. */
export function initHome() {
  lazyAvatar();
  $$('.work-card.is-coming').forEach((card) => {
    let timer = 0;
    card.addEventListener('click', (e) => {
      e.preventDefault();
      card.classList.remove('is-pinged');
      void card.offsetWidth;
      card.classList.add('is-pinged');
      clearTimeout(timer);
      timer = window.setTimeout(() => card.classList.remove('is-pinged'), 1400);
    });
  });

  if (!finePointer || reducedMotion) return;

  // A imagem do card desliza levemente na direção oposta ao mouse
  $$('.work-card .work-media').forEach((media) => {
    const img = media.querySelector<HTMLElement>('img');
    if (!img) return;
    media.addEventListener('pointermove', (e) => {
      const r = media.getBoundingClientRect();
      const dx = (e.clientX - r.left) / r.width - 0.5;
      const dy = (e.clientY - r.top) / r.height - 0.5;
      img.style.setProperty('--mx', `${(dx * -16).toFixed(1)}px`);
      img.style.setProperty('--my', `${(dy * -16).toFixed(1)}px`);
    });
    media.addEventListener('pointerleave', () => {
      img.style.removeProperty('--mx');
      img.style.removeProperty('--my');
    });
  });

  // Índice de projetos: a capa acompanha o mouse
  const index = $('.work-index');
  const preview = $('.index-preview');
  if (!index || !preview) return;
  const img = preview.querySelector('img');
  if (!img) return;
  $$<HTMLAnchorElement>('a[data-img]', index).forEach((row) => {
    row.addEventListener('pointerenter', () => {
      img.src = row.dataset.img ?? '';
      preview.classList.add('is-on');
    });
  });
  index.addEventListener('pointerleave', () => preview.classList.remove('is-on'));
  index.addEventListener('pointermove', (e) => {
    preview.style.transform = `translate3d(${e.clientX}px,${e.clientY}px,0)`;
  });
}
