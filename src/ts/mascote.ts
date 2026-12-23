import { finePointer, reducedMotion } from './env';

/**
 * Mascote paleta: um bichinho de pixels que é uma paleta de cores viva.
 * - muda de forma sozinho (os pixels se remontam do centro para fora);
 * - cada projeto tem forma e paleta próprias (hover no card ou dentro do case);
 * - Sobre mim: vira coração; WhatsApp, LinkedIn e e-mail: cifrão; Instagram: retrato;
 * - olhos com expressão (segue o mouse, feliz, susto, apaixonado, sonolento, dormindo);
 * - parado: as cores andam num degradê serrilhado e ele cochila.
 *
 * REGRA: todo projeto ou página nova ganha uma entrada em PROJETOS (paleta + seed da forma).
 */

type RGB = [number, number, number];
type Cell = { t: number; a: number; c?: RGB } | null;
type Forma = { cells: Cell[]; ex: number; ey: number; pal: string[] | null };
type Humor = 'normal' | 'feliz' | 'grana' | 'surpreso' | 'apaixonado' | 'piscando' | 'dormindo' | 'sonolento';

const N = 20, C = 10;

const RENAN = ['#f7ff9e', '#d7ff3f', '#8ee86a', '#33c9a6', '#2a7de1', '#5b3fd6'];
/** Projetos: slug da URL -> paleta (do KV, da mais clara para a mais escura) e seed da forma. */
const PROJETOS: Record<string, { pal: string[]; seed: number }> = {
  'nubank':                  { pal: ['#f1dcff', '#d3a6ff', '#ae63ff', '#820ad1', '#5a0796', '#2b0548'], seed: 101 },
  'tercera-juventud':        { pal: ['#ffe9a3', '#ffc233', '#fb8500', '#5ec8e5', '#219ebc', '#023e8a'], seed: 202 },
  'verao-premiado':          { pal: ['#fff3a0', '#ffd21f', '#ff9a1f', '#ff5a36', '#2f7bff', '#1238b8'], seed: 303 },
  'vans-rpg':                { pal: ['#ffffff', '#ffb3b3', '#ff4d4d', '#e01b24', '#8a0f14', '#151515'], seed: 404 },
  'keune':                   { pal: ['#f3ead8', '#e2cfa6', '#c19a5b', '#7d5a34', '#3b2a1c', '#141110'], seed: 505 },
  'adote-um-nivel-avancado': { pal: ['#fff27a', '#ffd21f', '#7fe3ff', '#2f9bff', '#6a3dff', '#2b1170'], seed: 606 },
  'ia-3d':                   { pal: ['#f2efe6', '#b9d6ff', '#5a8dff', '#ff5a36', '#b0201a', '#2a0a08'], seed: 707 },
};
const ESPECIAIS = {
  coracao: ['#ffd1e0', '#ff8fb8', '#ff4f8b', '#ff2a4d', '#c4122f', '#7a0a1e'],
  cifrao: ['#f4ffb0', '#c8f560', '#5ed66e', '#1fae5b', '#0f7a45', '#0a4a2c'],
};
type Especial = 'coracao' | 'cifrao' | 'retrato';
const HUMOR_ESPECIAL: Record<Especial, Humor> = { coracao: 'apaixonado', cifrao: 'grana', retrato: 'feliz' };

// olhos: 3 px de largura cada; W branco, K preto; dy = deslocamento em relação à linha dos olhos
const OLHOS: Record<Humor, { dy: number; rows: string[] }> = {
  normal: { dy: 0, rows: ['WWW', 'WWW'] },
  feliz: { dy: 0, rows: ['.K.', 'K.K'] },
  grana: { dy: 0, rows: ['.W.', 'W.W'] },
  surpreso: { dy: -1, rows: ['WWW', 'WKW', 'WWW'] },
  apaixonado: { dy: -1, rows: ['W.W', 'WWW', '.W.'] },
  piscando: { dy: 1, rows: ['KKK'] },
  dormindo: { dy: 1, rows: ['KKK'] },
  sonolento: { dy: 0, rows: ['KKK', 'WWW'] },
};

// ---------- utilitários
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
let rnd = rng(Date.now() % 100000);
const hex = (c: string): RGB => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, t: number): RGB => a.map((v, i) => Math.round(v + (b[i] - v) * t)) as RGB;
function grad(stops: string[], t: number): RGB {
  t = Math.max(0, Math.min(0.999, t)) * (stops.length - 1);
  const i = Math.floor(t);
  return mix(hex(stops[i]), hex(stops[i + 1]), t - i);
}
const tDiag = (x: number, y: number, dir: number) => ((x - C) * Math.cos(dir) + (y - C) * Math.sin(dir)) / 15 + 0.5 + (rnd() - 0.5) * 0.1;

function vestir(core: boolean[], ex: number, ey: number, pal: string[] | null, borda: boolean, extra: Record<number, Cell> = {}): Forma {
  const dir = rnd() * Math.PI * 2, cells: Cell[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = y * N + x;
    if (i in extra) { cells[i] = extra[i]; continue; }
    if (core[i]) { cells[i] = { t: tDiag(x, y, dir), a: 1 }; continue; }
    const viz = borda && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([ox, oy]) => x + ox >= 0 && x + ox < N && core[(y + oy) * N + x + ox]);
    cells[i] = viz && rnd() < 0.45 ? { t: tDiag(x, y, dir), a: 0.3 + rnd() * 0.25 } : null;
  }
  return { cells, ex, ey, pal };
}

/** Forma livre: manchas + tufos + borda de pixels pálidos. Com seed, a forma é sempre a mesma. */
function formaLivre(pal: string[] | null = null, seed?: number): Forma {
  const prev = rnd;
  if (seed !== undefined) rnd = rng(seed);
  const blobs: { x: number; y: number; r: number }[] = [], spikes: { a: number; len: number; w: number }[] = [], core: boolean[] = [];
  const nb = 3 + Math.floor(rnd() * 3);
  for (let k = 0; k < nb; k++) blobs.push({ x: C + (rnd() - 0.5) * 8, y: C + (rnd() - 0.5) * 7, r: 2.8 + rnd() * 2.8 });
  const ns = 1 + Math.floor(rnd() * 4);
  for (let k = 0; k < ns; k++) spikes.push({ a: -Math.PI / 2 + (rnd() - 0.5) * Math.PI * 1.6, len: 7 + rnd() * 3.5, w: 0.7 + rnd() * 0.6 });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let f = 0;
    for (const b of blobs) f += Math.exp(-((x + 0.5 - b.x) ** 2 + (y + 0.5 - b.y) ** 2) / (b.r * b.r));
    for (const s of spikes) {
      const px = x + 0.5 - C, py = y + 0.5 - C;
      const along = px * Math.cos(s.a) + py * Math.sin(s.a);
      const across = Math.abs(-px * Math.sin(s.a) + py * Math.cos(s.a));
      if (along > 0 && along < s.len && across < s.w * (1 - (along / s.len) * 0.5)) f += 1;
    }
    core.push(f > 0.62);
  }
  const ey = 9 + Math.floor(rnd() * 2), ex = C + Math.round((rnd() - 0.5) * 2);
  for (let x = ex - 4; x <= ex + 4; x++) for (let y = ey - 2; y <= ey + 2; y++) core[y * N + x] = true;
  const f = vestir(core, ex, ey, pal, true);
  rnd = prev;
  return f;
}
function mapa(rows: string[], ox: number, oy: number) {
  const core = Array<boolean>(N * N).fill(false);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch === '#') core[(y + oy) * N + x + ox] = true; }));
  return core;
}
function coracao(): Forma {
  const core: boolean[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const u = (x + 0.5 - C) / 8.6, v = (C - (y + 0.5)) / 8.6 + 0.18;
    core.push((u * u + v * v - 1) ** 3 - u * u * v * v * v <= 0);
  }
  return vestir(core, C, 8, ESPECIAIS.coracao, true);
}
function cifrao(): Forma {
  const core = mapa([
    '......##......', '......##......', '...########...', '.###########..', '####..##..###.', '####..##......',
    '.#####.##.....', '..############', '.############.', '############..', '.....##.#####.', '......##..####',
    '.###..##..####', '..###########.', '...#########..', '......##......', '......##......',
  ], 3, 1);
  return vestir(core, C, 8, ESPECIAIS.cifrao, false);
}
function retrato(pal: string[]): Forma {
  const core = Array<boolean>(N * N).fill(false), extra: Record<number, Cell> = {};
  const dir = rnd() * Math.PI * 2;
  for (let y = 2; y < N; y++) for (let x = 1; x < N - 1; x++) {
    const i = y * N + x;
    if (x < 3 || x > N - 4 || y < 4 || y > N - 3) { core[i] = true; continue; }
    const head = Math.hypot(x + 0.5 - C, y + 0.5 - 9.5) < 4.4;
    const ombro = y >= 14 && Math.abs(x + 0.5 - C) < 6 + (y - 14) * 0.6;
    extra[i] = head || ombro ? { t: tDiag(x, y, dir) * 0.6 + 0.4, a: 1 } : { t: 0, a: 1, c: [246, 241, 230] };
  }
  for (const [x, y] of [[C - 1, 0], [C, 0], [C - 1, 1], [C, 1], [C - 2, 2], [C + 1, 2]]) extra[y * N + x] = { t: 0.95, a: 0.75 };
  return vestir(core, C, 9, pal, false, extra);
}

/** Criaturas originais (chama, broto, gota, raio, nuvem, casco): blocadas, estilo minimalista. */
function criatura(dentro: (x: number, y: number) => boolean, ex: number, ey: number, pal: string[] | null): Forma {
  const core: boolean[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) core.push(dentro(x + 0.5, y + 0.5));
  for (let x = ex - 4; x <= ex + 4; x++) for (let y = ey - 2; y <= ey + 2; y++) core[y * N + x] = true;
  return vestir(core, ex, ey, pal, true);
}
const dist = (x: number, y: number, cx: number, cy: number) => Math.hypot(x - cx, y - cy);
const CRIATURAS: ((pal: string[] | null) => Forma)[] = [
  // chama: corpo redondo e três línguas de fogo para cima
  (p) => criatura((x, y) => dist(x, y, 10, 13) < 5.6
    || (y < 13 && y > 2 && Math.abs(x - 10) < (y - 2) * 0.42)
    || (y < 12 && y > 5 && Math.abs(x - 5.5) < (y - 5) * 0.3)
    || (y < 12 && y > 4 && Math.abs(x - 14.5) < (y - 4) * 0.3), 10, 13, p),
  // broto: bolota com duas folhas e um caule
  (p) => criatura((x, y) => dist(x, y, 10, 13.5) < 5.4
    || (Math.abs(x - 10) < 0.6 && y > 5 && y < 9)
    || ((x - 7) ** 2 / 9 + (y - 5.5) ** 2 / 2.6 < 1) || ((x - 13) ** 2 / 9 + (y - 4.5) ** 2 / 2.6 < 1), 10, 13, p),
  // gota d'água
  (p) => criatura((x, y) => dist(x, y, 10, 12.5) < 5.6 || (y < 12.5 && y > 2 && Math.abs(x - 10) < (y - 2) * 0.55), 10, 13, p),
  // raio
  (p) => criatura((x, y) => {
    const r = Math.floor(y), c = Math.floor(x);
    return (r >= 1 && r <= 9 && c >= 9 - Math.floor(r / 3) && c <= 14 - Math.floor(r / 3))
      || (r >= 8 && r <= 11 && c >= 4 && c <= 15)
      || (r >= 11 && r <= 18 && c >= 6 + Math.floor((r - 11) / 3) && c <= 10 + Math.floor((r - 11) / 2));
  }, 10, 10, p),
  // nuvem
  (p) => criatura((x, y) => (dist(x, y, 6, 11) < 3.6 || dist(x, y, 10.5, 8.5) < 4.6 || dist(x, y, 14.5, 11) < 3.6
    || (y > 10 && y < 14.5 && x > 3 && x < 17.5)), 10, 11, p),
  // casco: cúpula, patinhas e cabeça
  (p) => criatura((x, y) => (y < 12.5 && (x - 9.5) ** 2 / 49 + (y - 12.5) ** 2 / 36 < 1)
    || (y >= 12.5 && y < 14 && x > 2.5 && x < 16.5)
    || (y >= 14 && y < 16 && (Math.abs(x - 5) < 1.2 || Math.abs(x - 14) < 1.2))
    || dist(x, y, 17.5, 11.5) < 1.9, 9, 10, p),
];

export function initMascote() {
  if (document.querySelector('.mascote')) return;
  const slug = location.pathname.split('/').filter(Boolean)[0] ?? '';
  const casa = PROJETOS[slug];
  const PAL_BASE = casa?.pal ?? RENAN;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mascote';
  btn.setAttribute('aria-label', 'Mascote do portfólio: clique para ele mudar de forma');
  btn.dataset.cursor = 'Me clica';
  const cv = document.createElement('canvas');
  cv.width = N; cv.height = N;
  cv.setAttribute('aria-hidden', 'true');
  btn.appendChild(cv);
  document.body.appendChild(btn);
  const ctx = cv.getContext('2d')!;

  // ---------- estado
  let atual = formaLivre(null, casa?.seed), alvo = atual, troca = -1e9, atrasos: number[] = [], pulo = 0;
  let especial: Especial | null = null, projeto: string | null = null, naSobre = false;
  const agora = () => performance.now();
  function morfar(f: Forma) {
    alvo = f; troca = agora();
    atrasos = reducedMotion ? [] : Array.from({ length: N * N }, (_, i) => (Math.hypot((i % N) - C, Math.floor(i / N) - C) / 14) * 360 + rnd() * 240);
    pulo = 1;
  }
  function formaDoEstado(): Forma {
    if (especial === 'retrato') return retrato(projeto ? PROJETOS[projeto].pal : PAL_BASE);
    if (especial === 'cifrao') return cifrao();
    if (especial === 'coracao' || (!projeto && naSobre)) return coracao();
    if (projeto) return formaLivre(PROJETOS[projeto].pal, PROJETOS[projeto].seed);
    return formaLivre(null);
  }
  const atualizar = () => morfar(formaDoEstado());

  // ---------- entrada
  let mx = 0.5, my = 0.5, ultimoMov = agora(), piscaAte = 0, proxPisca = agora() + 2500, sobreEle = false, sustoAte = 0, olhaBaixoAte = 0, lastY = scrollY;
  const acordar = () => { ultimoMov = agora(); };
  addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height;
    acordar();
  }, { passive: true });
  addEventListener('scroll', () => {
    if (scrollY > lastY + 4) olhaBaixoAte = agora() + 650;
    lastY = scrollY; acordar();
  }, { passive: true });
  addEventListener('touchstart', acordar, { passive: true });
  btn.addEventListener('pointerenter', () => { sobreEle = true; });
  btn.addEventListener('pointerleave', () => { sobreEle = false; });
  btn.addEventListener('click', () => {
    sustoAte = agora() + 450; acordar();
    setTimeout(() => { if (!especial) morfar(projeto ? formaLivre(PROJETOS[projeto].pal) : naSobre ? coracao() : formaLivre(null)); }, 380);
  });

  // links e cards que transformam
  const tipoDoLink = (a: HTMLAnchorElement | null): Especial | null => {
    const h = a?.getAttribute('href') ?? '';
    if (/wa\.me|whatsapp|linkedin|^mailto:/i.test(h)) return 'cifrao';
    if (/instagram/i.test(h)) return 'retrato';
    return null;
  };
  const projetoDoCard = (card: Element | null): string | null => {
    if (!card) return null;
    const h = card.getAttribute('href') ?? '';
    const s = h.split('/').filter(Boolean)[0] ?? (/adote/i.test(card.getAttribute('aria-label') ?? '') ? 'adote-um-nivel-avancado' : '');
    return PROJETOS[s] ? s : null;
  };
  document.addEventListener('pointerover', (e) => {
    const el = e.target as Element;
    const esp = tipoDoLink(el.closest('a'));
    const proj = projetoDoCard(el.closest('.work-card, .work-index a'));
    if (esp !== especial || (!esp && proj !== projeto)) {
      especial = esp; projeto = esp ? projeto : proj;
      atualizar();
    }
  });
  document.addEventListener('focusin', (e) => {
    const esp = tipoDoLink((e.target as Element).closest('a'));
    if (esp && esp !== especial) { especial = esp; atualizar(); }
  });

  // Sobre mim em tela: fica feliz e vira coração
  const sobre = document.getElementById('sobre');
  if (sobre) {
    new IntersectionObserver(([en]) => {
      const v = en.isIntersecting;
      if (v !== naSobre) { naSobre = v; if (!especial && !projeto) atualizar(); }
    }, { threshold: 0.35 }).observe(sobre);
  }

  // troca de forma sozinho
  if (!reducedMotion) setInterval(() => {
    if (especial || projeto || naSobre || document.hidden || agora() - ultimoMov > 7000) return;
    const pal = casa ? casa.pal : null;
    morfar(Math.random() < 0.55 ? CRIATURAS[Math.floor(Math.random() * CRIATURAS.length)](pal) : formaLivre(pal));
  }, 4200);

  function humor(t: number): Humor {
    if (t - ultimoMov > 14000) return 'dormindo';
    if (t < sustoAte) return 'surpreso';
    if (t < piscaAte) return 'piscando';
    if (especial) return HUMOR_ESPECIAL[especial];
    if (naSobre && !projeto) return 'apaixonado';
    if (sobreEle) return 'feliz';
    if (t - ultimoMov > 8000) return 'sonolento';
    return 'normal';
  }

  // ---------- desenho
  let visivel = true;
  document.addEventListener('visibilitychange', () => { visivel = !document.hidden; if (visivel) requestAnimationFrame(desenha); });
  function desenha(t: number) {
    if (t - troca > 900 && alvo !== atual) atual = alvo;
    if (t > proxPisca) { piscaAte = t + 130; proxPisca = t + 2200 + Math.random() * 3800; }
    const forma = t - troca >= 420 ? alvo : atual;
    const h = humor(t);
    const parado = !reducedMotion && t - ultimoMov > 7000;
    const fase = Math.floor(t / 140) / 40;
    ctx.clearRect(0, 0, N, N);
    pulo *= 0.9;
    const oy = reducedMotion ? 0 : Math.round(Math.sin(t / 700) * (h === 'dormindo' ? 0.5 : 0.25) - pulo * 1.2);
    for (let i = 0; i < N * N; i++) {
      const novo = t - troca >= (atrasos[i] ?? 0);
      const c = (novo ? alvo : atual).cells[i];
      if (!c) continue;
      const pal = (novo ? alvo : atual).pal ?? (projeto ? PROJETOS[projeto].pal : PAL_BASE);
      let tt = c.t;
      if (parado && !c.c) {
        const x = i % N, y = Math.floor(i / N);
        const q = Math.floor((((x + y) / (N * 2) + fase) % 1) * 8) / 8;   // faixas diagonais em degraus
        tt = Math.abs(((q + c.t * 0.25) % 1) * 2 - 1);
      }
      const col = c.c ?? grad(pal, tt);
      ctx.globalAlpha = c.a;
      ctx.fillStyle = `rgb(${col})`;
      ctx.fillRect(i % N, Math.floor(i / N) + oy, 1, 1);
    }
    ctx.globalAlpha = 1;
    // olhos
    const sp = OLHOS[h], ey = forma.ey + oy;
    const baixo = t < olhaBaixoAte;
    const px = baixo ? 1 : mx < 0.3 ? 0 : mx > 0.7 ? 2 : 1;
    const py = baixo || my > 0.7 ? 1 : 0;
    for (const x0 of [forma.ex - 3, forma.ex + 1]) {
      sp.rows.forEach((r, dy) => [...r].forEach((ch, dx) => {
        if (ch === '.') return;
        ctx.fillStyle = ch === 'W' ? '#ffffff' : '#0a0a09';
        ctx.fillRect(x0 + dx, ey + sp.dy + dy, 1, 1);
      }));
      if (h === 'normal') { ctx.fillStyle = '#0a0a09'; ctx.fillRect(x0 + px, ey + py, 1, 1); }
    }
    if (h === 'dormindo') {
      const k = Math.floor(t / 600) % 3;
      ctx.fillStyle = 'rgba(160,160,150,.9)';
      ctx.fillRect(forma.ex + 6, 5 - k, 1, 1);
      if (k > 0) ctx.fillRect(forma.ex + 7, 4 - k, 1, 1);
    }
    if (visivel) requestAnimationFrame(desenha);
  }
  requestAnimationFrame(desenha);
  if (!finePointer) btn.classList.add('is-touch');
}
