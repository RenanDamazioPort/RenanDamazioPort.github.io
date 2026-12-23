import { finePointer, reducedMotion } from './env';

/**
 * Cartas de personagem (case Vans RPG): inclinam com o mouse, têm um brilho de foil vermelho,
 * viram no clique (frente = ficha, verso = ilustração) e abrem em destaque para girar à vontade.
 * Marcação: .cartas > .carta[data-frente][data-verso][data-nome]
 */
export function initCartas() {
  const cartas = Array.from(document.querySelectorAll<HTMLElement>('.carta[data-frente]'));
  if (!cartas.length) return;

  for (const c of cartas) {
    const nome = c.dataset.nome ?? 'Personagem';
    c.innerHTML = `
      <button type="button" class="carta-corpo" aria-label="Carta de ${nome}. Clique para virar" aria-pressed="false">
        <span class="carta-in">
          <span class="carta-face carta-frente"><img src="${c.dataset.frente}" alt="Ficha de ${nome}: história, atributos e habilidades" loading="lazy" decoding="async"><i class="carta-foil"></i><i class="carta-glare"></i></span>
          <span class="carta-face carta-verso"><img src="${c.dataset.verso}" alt="Ilustração de ${nome}" loading="lazy" decoding="async"><i class="carta-foil"></i><i class="carta-glare"></i></span>
        </span>
      </button>
      <span class="carta-acoes mono"><span>${nome}</span><button type="button" class="carta-zoom">Ver em destaque ↗</button></span>`;
    const corpo = c.querySelector<HTMLButtonElement>('.carta-corpo')!;
    const inner = c.querySelector<HTMLElement>('.carta-in')!;
    let virada = false;
    const aplicar = (rx = 0, ry = 0) => { inner.style.transform = `rotateX(${rx}deg) rotateY(${ry + (virada ? 180 : 0)}deg)`; };
    corpo.addEventListener('click', () => {
      virada = !virada;
      corpo.setAttribute('aria-pressed', String(virada));
      corpo.setAttribute('aria-label', `Carta de ${nome}, ${virada ? 'mostrando a ilustração' : 'mostrando a ficha'}. Clique para virar`);
      aplicar();
    });
    if (finePointer && !reducedMotion) {
      corpo.addEventListener('pointermove', (e) => {
        const r = corpo.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        c.style.setProperty('--mx', `${x * 100}%`); c.style.setProperty('--my', `${y * 100}%`);
        c.classList.add('is-ativa');
        aplicar((0.5 - y) * 16, (x - 0.5) * 20);
      });
      corpo.addEventListener('pointerleave', () => { c.classList.remove('is-ativa'); aplicar(); });
    }
    c.querySelector<HTMLButtonElement>('.carta-zoom')!.addEventListener('click', () => destaque(c, virada));
  }
}

/** Carta em destaque: grande no centro, gira arrastando (ou com as setas). */
function destaque(origem: HTMLElement, virada: boolean) {
  const nome = origem.dataset.nome ?? 'Personagem';
  const ov = document.createElement('div');
  ov.className = 'carta-destaque';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', `Carta de ${nome} em destaque`);
  ov.innerHTML = `
    <div class="carta carta-grande is-ativa">
      <span class="carta-in">
        <span class="carta-face carta-frente"><img src="${origem.dataset.frente}" alt="Ficha de ${nome}"><i class="carta-foil"></i><i class="carta-glare"></i></span>
        <span class="carta-face carta-verso"><img src="${origem.dataset.verso}" alt="Ilustração de ${nome}"><i class="carta-foil"></i><i class="carta-glare"></i></span>
      </span>
    </div>
    <p class="mono carta-dica">${finePointer ? 'Arraste para girar' : 'Arraste para girar'} · Esc para fechar</p>
    <button type="button" class="carta-fechar mono" aria-label="Fechar">✕</button>`;
  document.body.appendChild(ov);
  document.documentElement.classList.add('carta-aberta');
  const carta = ov.querySelector<HTMLElement>('.carta')!, inner = ov.querySelector<HTMLElement>('.carta-in')!;
  let ry = virada ? 180 : 0, rx = 0, vel = 0, arrastando = false, ux = 0, uy = 0, raf = 0;
  const pinta = () => {
    inner.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
    const k = (((ry % 360) + 360) % 360) / 360;
    carta.style.setProperty('--mx', `${k * 100}%`); carta.style.setProperty('--my', `${50 - rx * 2}%`);
  };
  const solto = () => {
    if (arrastando || reducedMotion) return;
    if (Math.abs(vel) > 0.05) { ry += vel; vel *= 0.94; }
    else { const alvo = Math.round(ry / 180) * 180; ry += (alvo - ry) * 0.12; vel = 0; }   // assenta numa das faces
    rx *= 0.9;
    pinta();
    raf = requestAnimationFrame(solto);
  };
  ov.addEventListener('pointerdown', (e) => {
    if ((e.target as Element).closest('.carta-fechar')) return;
    arrastando = true; ux = e.clientX; uy = e.clientY; vel = 0; cancelAnimationFrame(raf);
    ov.setPointerCapture(e.pointerId);
  });
  ov.addEventListener('pointermove', (e) => {
    if (!arrastando) return;
    const dx = e.clientX - ux, dy = e.clientY - uy; ux = e.clientX; uy = e.clientY;
    vel = dx * 0.5; ry += vel; rx = Math.max(-35, Math.min(35, rx - dy * 0.4));
    pinta();
  });
  const fimArrasto = () => { if (!arrastando) return; arrastando = false; raf = requestAnimationFrame(solto); };
  ov.addEventListener('pointerup', fimArrasto); ov.addEventListener('pointercancel', fimArrasto);
  const fechar = () => {
    cancelAnimationFrame(raf); removeEventListener('keydown', tecla);
    ov.classList.remove('is-on'); document.documentElement.classList.remove('carta-aberta');
    setTimeout(() => ov.remove(), 300);
    origem.querySelector<HTMLButtonElement>('.carta-zoom')?.focus();
  };
  const tecla = (e: KeyboardEvent) => {
    if (e.key === 'Escape') fechar();
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { ry += e.key === 'ArrowLeft' ? -180 : 180; pinta(); }
  };
  addEventListener('keydown', tecla);
  const btFechar = ov.querySelector<HTMLButtonElement>('.carta-fechar')!;
  btFechar.addEventListener('click', fechar);
  pinta();
  requestAnimationFrame(() => { ov.classList.add('is-on'); btFechar.focus(); });
}
