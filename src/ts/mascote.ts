import { finePointer, reducedMotion } from './env';

/**
 * Mascote: a cabeça do mini Renan em pixel, que vira as formas dos cases (sempre de óculos e bigode).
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
type Forma = { cells: Cell[]; ex: number; ey: number; pal: string[] | null; olhos?: [number, number][] };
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
type Especial = 'coracao' | 'cifrao' | 'retrato' | 'play';
const HUMOR_ESPECIAL: Record<Especial, Humor> = { coracao: 'apaixonado', cifrao: 'grana', retrato: 'feliz', play: 'surpreso' };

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

const dist = (x: number, y: number, cx: number, cy: number) => Math.hypot(x - cx, y - cy);
function play(pal: string[]): Forma {
  const core: boolean[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x + 0.5, py = y + 0.5;
    core.push(px > 3 && px < 18 && Math.abs(py - C) < (18 - px) * 0.62);
  }
  return vestir(core, 8, 9, pal, true);
}


// ---------- cabeça do mini Renan (forma base fora dos cases). Óculos e bigode vêm do rosto, desenhado por cima.
/** A cabeça igualzinha à do mini Renan da abertura, em 2x. */
const CABECA = [
  '....cccccccccccc....',
  '....cccccccccccc....',
  '..ccrrrrrrrrrrrrcc..',
  '..ccrrrrrrrrrrrrcc..',
  '..cccccccccccccccc..',
  '..cccccccccccccccc..',
  'rrrrrrrrrrrrrrrrrrrr',
  'rrrrrrrrrrrrrrrrrrrr',
  '..ssssssssssssssss..',
  '..ssssssssssssssss..',
  'sskkkkkkkkkkkkkkkkss',
  'sskkkkkkkkkkkkkkkkss',
  'sskkwwkksssskkwwkkss',
  'sskkwwkksssskkwwkkss',
  '..sskkkkkkkkkkkkss..',
  '..sskkkkkkkkkkkkss..',
  '....sssskkkkssss....',
  '....sssskkkkssss....',
  '......ssssssss......',
  '......ssssssss......',
]
const COR_CABECA: Record<string, RGB> = { c: [240, 230, 208], r: [200, 48, 30], s: [248, 176, 112], k: [16, 12, 10], w: [252, 252, 252] };
const OLHOS_CABECA: [number, number][] = [[4, 12], [14, 12]];   // as lentes brancas (2x2) da cabeça
/** Sem paleta: cores reais. Com paleta: o boné e a pele pintam com as cores (e ele culpa o Negroni). */
function cabeca(pal: string[] | null): Forma {
  const core = Array<boolean>(N * N).fill(false), extra: Record<number, Cell> = {};
  const dir = rnd() * Math.PI * 2;
  CABECA.forEach((r, y) => [...r].forEach((ch, x) => {
    if (ch === '.') return;
    const i = y * N + x;
    if (!pal || ch === 'k' || ch === 'w') extra[i] = { t: 0, a: 1, c: COR_CABECA[ch] };
    else extra[i] = { t: ch === 'r' ? 0.9 : ch === 'c' ? 0.1 + tDiag(x, y, dir) * 0.3 : tDiag(x, y, dir) * 0.8 + 0.1, a: 1 };
  }));
  const f = vestir(core, C, 12, pal ?? RENAN, false, extra);
  f.olhos = OLHOS_CABECA;
  return f;
}
const PALETAS_LOUCAS = [...Object.values(PROJETOS).map((p) => p.pal), RENAN, ESPECIAIS.coracao, ESPECIAIS.cifrao];
const PIADAS_COR = [
  'Eita, esse Negroni tava mais forte do que eu pensei. 🍸',
  'Acho que o café de hoje não era só café.',
  'Calma, é só uma fase. Fase de cor.',
  'Mudei de paleta. O briefing mudou de novo.',
];

// ---------- formas dos cases (cada projeto vira um objeto do próprio case)
type CorFixa = Record<string, RGB>;
/** Desenha a partir de linhas: '#' corpo (gradiente), letras = cor fixa, '.' vazio. t por linha dá o claro/escuro. */
function icone(rows: string[], ox: number, oy: number, ex: number, ey: number, pal: string[], fixas: CorFixa = {}, tCorpo?: (x: number, y: number) => number): Forma {
  const core = Array<boolean>(N * N).fill(false), extra: Record<number, Cell> = {};
  const dir = rnd() * Math.PI * 2;
  rows.forEach((r, y) => [...r].forEach((ch, x) => {
    const gx = x + ox, gy = y + oy;
    if (gx < 0 || gx >= N || gy < 0 || gy >= N || ch === '.') return;
    const i = gy * N + gx;
    if (ch === '#') { core[i] = true; if (tCorpo) extra[i] = { t: tCorpo(gx, gy), a: 1 }; else extra[i] = { t: tDiag(gx, gy, dir), a: 1 }; }
    else if (ch === '-') extra[i] = { t: 0.08, a: 1 };          // parte clara da paleta
    else if (ch === '=') extra[i] = { t: 0.92, a: 1 };          // parte escura da paleta
    else if (ch === ':') extra[i] = { t: 0.1, a: 0.45 };        // vapor / brilho
    else if (fixas[ch]) extra[i] = { t: 0, a: 1, c: fixas[ch] };
  }));
  return vestir(core, ex, ey, pal, false, extra);
}
const CREME: RGB = [246, 241, 230], PRETO: RGB = [18, 18, 16];
function campo(dentro: (x: number, y: number) => number, ex: number, ey: number, pal: string[]): Forma {
  // dentro() devolve 0 (vazio), 1 (corpo) ou 2 (claro)
  const core = Array<boolean>(N * N).fill(false), extra: Record<number, Cell> = {};
  const dir = rnd() * Math.PI * 2;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const v = dentro(x + 0.5, y + 0.5), i = y * N + x;
    if (v === 1) core[i] = true;
    if (v === 2) extra[i] = { t: 0.05 + rnd() * 0.08, a: 1 };
    if (v === 3) extra[i] = { t: 0, a: 1, c: PRETO };
  }
  for (let i = 0; i < N * N; i++) if (core[i] && !(i in extra)) extra[i] = { t: tDiag(i % N, Math.floor(i / N), dir), a: 1 };
  return vestir(core, ex, ey, pal, true, extra);
}
const tenis = (pal: string[]) => icone([
  '.######.............',
  '########............',
  '#########.=.=.......',
  '##########=.=.=.....',
  '###########=.=.=###.',
  '####################',
  '####WWW#######WWW###',
  '######WWWWWWWW######',
  'WWWWWWWWWWWWWWWWWWWW',
  'KWKWKWKWKWKWKWKWKWKW',
], 0, 6, 5, 9, pal, { W: CREME, K: PRETO });
const celular = (pal: string[]) => icone([
  '...============.....',
  '..==============..##',
  '..==----------==.###',
  '..==----------==..#.',
  '..==----------==....',
  '..==----------==....',
  '..==----------==....',
  '..==----------==....',
  '..==----------==....',
  '..==----------==....',
  '..==----------==....',
  '..==----------==....',
  '..==----------==....',
  '..==----------==....',
  '..======-=======....',
  '...============.....',
], 1, 2, 10, 8, pal);
const xicara = (pal: string[]) => icone([
  '.....:...:...:......',
  '......:...:...:.....',
  '.....:...:...:......',
  '....................',
  '.##############.....',
  '.##############===..',
  '.##############..==.',
  '..############...==.',
  '..############..==..',
  '...##########===....',
  '....########........',
  '==================..',
  '.================...',
], 1, 4, 8, 10, pal);
const pomada = (pal: string[]) => icone([
  '...==============...',
  '..================..',
  '..================..',
  '...==============...',
  '..################..',
  '.##################.',
  '.##################.',
  '.##################.',
  '.#WWWWWWWWWWWWWWWW#.',
  '.#WWWKKKKWWKKKKWWW#.',
  '.#WWWWWWWWWWWWWWWW#.',
  '.##################.',
  '..################..',
], 0, 4, 10, 10, pal, { W: CREME, K: PRETO });
const garrafa = (pal: string[]) => icone([
  '........====........',
  '........====........',
  '........####........',
  '........####........',
  '........####........',
  '.......######.......',
  '.....##########.....',
  '....############....',
  '....############....',
  '....############....',
  '....############....',
  '....WWWWWWWWWWWW....',
  '....WRRRRRRRRRRW....',
  '....WWWWWWWWWWWW....',
  '....############....',
  '....############....',
  '.....##########.....',
], 0, 2, 10, 10, pal, { W: CREME, R: [214, 40, 32] });
const cachorro = (pal: string[]) => campo((x, y) => {
  if (dist(x, y, 10, 15) < 2.9 && y > 13) return dist(x, y, 10, 14.2) < 1.2 ? 3 : 2;   // focinho e nariz
  if (dist(x, y, 10, 10.5) < 6) return 1;
  if ((x - 3.6) ** 2 / 4 + (y - 10) ** 2 / 25 < 1 || (x - 16.4) ** 2 / 4 + (y - 10) ** 2 / 25 < 1) return 1;  // orelhas caídas
  return 0;
}, 10, 10, pal);
const sol = (pal: string[]) => campo((x, y) => {
  const d = dist(x, y, 10, 10);
  if (d < 5.6) return 1;
  const a = Math.atan2(y - 10, x - 10), k = Math.abs(Math.sin(a * 4));
  return d > 6.8 && d < 9.6 && k < 0.28 ? 2 : 0;                   // oito raios
}, 10, 10, pal);
const floco = (pal: string[]) => campo((x, y) => {
  const dx = x - 10, dy = y - 10, d = Math.hypot(dx, dy);
  if (d < 4.4) return 1;
  if (d > 9.5) return 0;
  const a = Math.atan2(dy, dx);
  for (let k = 0; k < 6; k++) {
    const ang = (k * Math.PI) / 3 + Math.PI / 6;
    const along = dx * Math.cos(ang) + dy * Math.sin(ang), across = Math.abs(-dx * Math.sin(ang) + dy * Math.cos(ang));
    if (along > 0 && across < 0.8) return 2;                       // braço
    if (along > 4.5 && along < 8 && Math.abs(across - (along - 4.5) * 0.9) < 0.6) return 2;   // galhinhos
  }
  return a > 99 ? 1 : 0;
}, 10, 10, pal);
const FORMAS_CASE: Record<string, (pal: string[], fundo: boolean) => Forma> = {
  'nubank': (p) => celular(p),
  'tercera-juventud': (p) => xicara(p),
  'verao-premiado': (p, fundo) => (fundo ? floco(['#ffffff', '#dff3ff', '#a9dcff', '#5ab4f0', '#2f7bff', '#1238b8']) : sol(p)),
  'vans-rpg': (p) => tenis(p),
  'keune': (p) => pomada(p),
  'adote-um-nivel-avancado': (p) => cachorro(p),
  'ia-3d': (p) => garrafa(p),
};

export function initMascote() {
  if (document.querySelector('.mascote')) return;
  const slug = location.pathname.split('/').filter(Boolean)[0] ?? '';
  const casa = PROJETOS[slug];
  const PAL_BASE = casa?.pal ?? RENAN;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'mascote';
  btn.setAttribute('aria-label', 'Mascote do portfólio: pegue ele e clique para jogar');
  btn.dataset.cursor = finePointer ? 'Me pega' : '';
  btn.dataset.pos = 'br';
  const cv = document.createElement('canvas');
  const M = N + 8, P = 4;   // sobra de 4 px em volta para os pixels se espalharem e o confete
  cv.width = M; cv.height = M;
  cv.setAttribute('aria-hidden', 'true');
  btn.appendChild(cv);
  const fala = document.createElement('span');
  fala.className = 'mascote-fala mono';
  fala.setAttribute('role', 'status');
  btn.appendChild(fala);
  document.body.appendChild(btn);
  let falaT = 0;
  function dizer(txt: string, ms = 2600) {
    fala.textContent = txt; fala.classList.add('is-on');
    clearTimeout(falaT); falaT = window.setTimeout(() => fala.classList.remove('is-on'), ms);
  }
  const ctx = cv.getContext('2d')!;

  // ---------- estado
  let fundoCase = false, livre = cabeca(null);
  let atual = casa ? FORMAS_CASE[slug](casa.pal, false) : livre, alvo = atual, troca = -1e9, atrasos: number[] = [], pulo = 0;
  let especial: Especial | null = null, projeto: string | null = null, naSobre = false;
  const agora = () => performance.now();
  function morfar(f: Forma) {
    alvo = f; troca = agora();
    atrasos = reducedMotion ? [] : Array.from({ length: N * N }, (_, i) => (Math.hypot((i % N) - C, Math.floor(i / N) - C) / 14) * 360 + rnd() * 240);
    pulo = 1;
  }
  function formaDoEstado(): Forma {
    if (especial === 'retrato') return retrato(projeto ? PROJETOS[projeto].pal : PAL_BASE);
    if (especial === 'play') return play(projeto ? PROJETOS[projeto].pal : PAL_BASE);
    if (especial === 'cifrao') return cifrao();
    if (especial === 'coracao' || (!projeto && naSobre)) return coracao();
    if (projeto) return FORMAS_CASE[projeto](PROJETOS[projeto].pal, false);
    if (casa) return FORMAS_CASE[slug](casa.pal, fundoCase);
    return livre;
  }
  const atualizar = () => morfar(formaDoEstado());

  // ---------- entrada
  let ultimoMov = agora(), piscaAte = 0, proxPisca = agora() + 2500, sobreEle = false, sustoAte = 0, olhaBaixoAte = 0, lastY = scrollY;
  let olharX = 1, proxOlhar = agora() + 3000, felizAte = 0;
  const acordar = () => { ultimoMov = agora(); };
  let mx = 0.5, my = 0.5;
  addEventListener('pointermove', (e) => {
    const r = cv.getBoundingClientRect();
    mx = (e.clientX - r.left) / r.width; my = (e.clientY - r.top) / r.height;
    acordar();
  }, { passive: true });
  addEventListener('touchstart', acordar, { passive: true });

  // (2) rolagem: rápido demais, ele se desmancha e se segura; parou, se recompõe; no fim da página, confete
  let vel = 0, lastT = agora(), espalha = 0, festaEm = -1e9;
  type Confete = { x: number; y: number; vx: number; vy: number; cor: string; vida: number };
  let confetes: Confete[] = [];
  function festa() {
    festaEm = agora(); felizAte = festaEm + 2600; pulo = 1.4;
    const pal = palAtual();
    confetes = Array.from({ length: 46 }, () => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = 0.25 + Math.random() * 0.45;
      return { x: P + C, y: P + 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v, cor: pal[Math.floor(Math.random() * pal.length)], vida: 1 };
    });
    dizer('chegou no fim! 🎉');
  }
  addEventListener('scroll', () => {
    const t = agora(), dy = scrollY - lastY;
    vel = Math.max(vel, Math.abs(dy) / Math.max(16, t - lastT));
    lastT = t;
    if (dy > 4) olhaBaixoAte = t + 650;
    lastY = scrollY; acordar();
    if (casa) {
      const prog = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
      const f = prog > 0.5;
      if (f !== fundoCase) { fundoCase = f; if (!especial && !projeto) atualizar(); }
    }
    const fim = innerHeight + scrollY >= document.documentElement.scrollHeight - 8;
    if (fim && t - festaEm > 9000 && !reducedMotion) festa();
  }, { passive: true });

  // (3) brincar de pegar: foge quando o mouse chega perto; só se rende depois de várias tentativas
  const POS = ['br', 'bl', 'ml', 'mr'];
  const PRECISA = finePointer ? 5 : 3;
  const FRASES = ['opa!', 'quase! 😜', 'tá lento, hein', 'nem vem 🙃', 'tá bom, tá bom…'];
  let tentativas = 0, pego = false, fugindo = false, espalhaFuga = 0, soltaT = 0, ultimaFuga = 0;
  function fugir() {
    fugindo = true; espalhaFuga = 1; sustoAte = agora() + 700; ultimaFuga = agora();
    setTimeout(() => {
      const atualPos = btn.dataset.pos;
      const opcoes = POS.filter((p) => p !== atualPos);
      btn.dataset.pos = opcoes[Math.floor(Math.random() * opcoes.length)];
      espalhaFuga = 0.999;                    // reaparece desmontado e se monta de novo
      setTimeout(() => { fugindo = false; }, 420);
    }, 240);
  }
  function tentar() {
    if (pego || fugindo || reducedMotion) return;
    tentativas++;
    if (tentativas < PRECISA) { fugir(); dizer(FRASES[Math.min(FRASES.length - 1, tentativas - 1)], 1100); return; }
    pego = true; felizAte = agora() + 2500; pulo = 1;
    btn.dataset.cursor = 'Jogar';
    dizer(finePointer ? 'ok, você venceu 👋 me clica pra jogar' : 'ok, venceu 👋 toca de novo pra jogar');
    clearTimeout(soltaT);
    // fica parado só um tempinho; depois volta a fugir
    soltaT = window.setTimeout(() => { pego = false; tentativas = 0; btn.dataset.cursor = finePointer ? 'Me pega' : ''; dizer('fui! 🏃', 1200); }, 12000);
  }
  if (reducedMotion) pego = true;
  // foge já quando o mouse se aproxima, não só quando encosta
  addEventListener('pointermove', (e) => {
    if (!finePointer || pego || fugindo || btn.classList.contains('is-away') || agora() - ultimaFuga < 650) return;
    const r = btn.getBoundingClientRect();
    const d = Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2));
    if (d < r.width * 0.85) tentar();
  }, { passive: true });
  btn.addEventListener('pointerenter', () => { sobreEle = true; acordar(); if (finePointer) tentar(); });
  btn.addEventListener('pointerleave', () => { sobreEle = false; });

  // (5) clique depois de pego: abre o joguinho "Abdução de vacas" pilotado por ele
  const palAtual = () => alvo.pal ?? (projeto ? PROJETOS[projeto].pal : PAL_BASE);
  btn.addEventListener('click', (e) => {
    e.stopPropagation(); acordar();
    if (!pego) { tentar(); return; }
    pulo = 1; felizAte = agora() + 900;
    import('./jogo').then((m) => m.abrirJogo(palAtual()));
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
    const esp = el.closest('video, iframe, [data-video]') ? 'play' : tipoDoLink(el.closest('a'));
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

  // troca de forma só quando ele dorme e acorda (fora dos cases, que têm a forma do projeto)
  let dormiu = false;
  function acordou() {
    if (casa) return;
    // acorda com outra cor (às vezes volta ao normal) e culpa o drink
    livre = Math.random() < 0.3 ? cabeca(null) : cabeca(PALETAS_LOUCAS[Math.floor(Math.random() * PALETAS_LOUCAS.length)]);
    if (!especial && !projeto && !naSobre) morfar(livre);
    dizer(livre.pal === RENAN ? 'bocejo… 🥱 voltei ao normal.' : PIADAS_COR[Math.floor(Math.random() * PIADAS_COR.length)], 3200);
  }

  function humor(t: number): Humor {
    if (t - ultimoMov > 14000) return 'dormindo';
    if (t < sustoAte || espalha > 0.25) return 'surpreso';
    if (t < felizAte) return 'feliz';
    if (t < piscaAte) return 'piscando';
    if (especial) return HUMOR_ESPECIAL[especial];
    if (naSobre && !projeto) return 'apaixonado';
    if (sobreEle) return 'feliz';
    if (t - ultimoMov > 8000) return 'sonolento';
    return 'normal';
  }

  // ---------- desenho
  let visivel = true, avisouCor = false;
  document.addEventListener('visibilitychange', () => { visivel = !document.hidden; if (visivel) requestAnimationFrame(desenha); });
  function desenha(t: number) {
    if (t - troca > 900 && alvo !== atual) atual = alvo;
    if (t > proxPisca) { piscaAte = t + 130; proxPisca = t + 2200 + Math.random() * 3800; }
    const forma = t - troca >= 420 ? alvo : atual;
    const h = humor(t);
    if (h === 'dormindo') dormiu = true;
    else if (dormiu) { dormiu = false; acordou(); }
    const parado = !reducedMotion && t - ultimoMov > 7000;
    if (parado && !avisouCor && !casa && h !== 'dormindo') { avisouCor = true; if (Math.random() < 0.5) dizer(PIADAS_COR[Math.floor(Math.random() * PIADAS_COR.length)], 3200); }
    if (!parado) avisouCor = false;
    const fase = Math.floor(t / 140) / 40;
    ctx.clearRect(0, 0, M, M);
    pulo *= 0.9;
    vel *= 0.86;
    const alvoEsp = reducedMotion ? 0 : Math.max(Math.min(1, Math.max(0, (vel - 1.4) / 2.6)), espalhaFuga);
    espalha += (alvoEsp - espalha) * (alvoEsp > espalha ? 0.35 : 0.12);
    if (espalhaFuga > 0 && espalhaFuga < 1) espalhaFuga = Math.max(0, espalhaFuga - 0.06);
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
      let qx = i % N, qy = Math.floor(i / N) + oy;
      if (espalha > 0.02) {
        const nx = Math.sin(i * 12.9898) * 43758.5453 % 1, ny = Math.sin(i * 78.233) * 12543.21 % 1;
        qx += Math.round(((qx - C) * 0.35 + nx * 4) * espalha);
        qy += Math.round(((qy - C) * 0.35 + ny * 4 - 2) * espalha);
      }
      ctx.fillRect(qx + P, qy + P, 1, 1);
    }
    ctx.globalAlpha = 1;
    // olhos
    const sp = OLHOS[h], ey = forma.ey + oy;
    const baixo = t < olhaBaixoAte;
    // segue o mouse; no celular (sem mouse) olha em volta sozinho
    if (!finePointer && t > proxOlhar) { olharX = [0, 1, 1, 2][Math.floor(Math.random() * 4)]; proxOlhar = t + 1800 + Math.random() * 3200; }
    const px = baixo ? 1 : finePointer ? (mx < 0.3 ? 0 : mx > 0.7 ? 2 : 1) : olharX;
    const py = baixo || (finePointer && my > 0.7) ? 1 : 0;
    const eyX = espalha > 0.3 ? Math.round(Math.sin(t / 40) * espalha) : 0;
    if (forma.olhos) {
      // a cabeça já tem óculos, bigode e cavanhaque: só mexe as pupilas nas lentes
      const fecha = h === 'piscando' || h === 'dormindo' || h === 'sonolento';
      for (const [x0, y0] of forma.olhos) {
        ctx.fillStyle = '#fcfcfc'; ctx.fillRect(x0 + P + eyX, y0 + oy + P, 2, 2);
        ctx.fillStyle = '#100c0a';
        if (fecha) ctx.fillRect(x0 + P + eyX, y0 + oy + P + (h === 'sonolento' ? 0 : 0), 2, h === 'sonolento' ? 1 : 2);
        else if (h === 'surpreso') { /* olho arregalado: lente toda branca */ }
        else ctx.fillRect(x0 + P + eyX + (px === 2 ? 1 : 0), y0 + oy + P + py, 1, 1);
      }
    } else {
    // rosto do Renan em qualquer forma: óculos (a expressão fica dentro das lentes) e bigode com cavanhaque
    const PRETO_O = '#100c0a', VIDRO = '#cfe3ea';
    const topo = ey + sp.dy - 1, base = ey + sp.dy + sp.rows.length;
    ctx.fillStyle = PRETO_O;
    ctx.fillRect(forma.ex - 4 + P + eyX, topo + P, 9, base - topo + 1);
    for (const x0 of [forma.ex - 3, forma.ex + 1]) {
      sp.rows.forEach((r, dy) => [...r].forEach((ch, dx) => {
        ctx.fillStyle = ch === 'W' ? '#ffffff' : ch === 'K' ? PRETO_O : VIDRO;
        ctx.fillRect(x0 + dx + P + eyX, ey + sp.dy + dy + P, 1, 1);
      }));
      if (h === 'normal') { ctx.fillStyle = PRETO_O; ctx.fillRect(x0 + px + P + eyX, ey + py + P, 1, 1); }
    }
    ctx.fillStyle = PRETO_O;
    const by = ey + 4 + P;
    ctx.fillRect(forma.ex - 2 + P, by, 5, 1);                 // bigode: em cima e as pontas caindo
    ctx.fillRect(forma.ex - 3 + P, by + 1, 3, 1); ctx.fillRect(forma.ex + 1 + P, by + 1, 3, 1);
    ctx.fillRect(forma.ex - 1 + P, by + 3, 3, 1);             // cavanhaque
    ctx.fillRect(forma.ex + P, by + 4, 1, 1);
    }
    if (h === 'dormindo') {
      const k = Math.floor(t / 600) % 3;
      ctx.fillStyle = 'rgba(160,160,150,.9)';
      ctx.fillRect(forma.ex + 6 + P, 5 - k + P, 1, 1);
      if (k > 0) ctx.fillRect(forma.ex + 7 + P, 4 - k + P, 1, 1);
    }
    if (confetes.length) {
      confetes = confetes.filter((q) => q.vida > 0);
      for (const q of confetes) {
        q.x += q.vx; q.y += q.vy; q.vy += 0.018; q.vida -= 0.012;
        ctx.globalAlpha = Math.min(1, q.vida * 2);
        ctx.fillStyle = q.cor;
        ctx.fillRect(Math.round(q.x), Math.round(q.y), 1, 1);
      }
      ctx.globalAlpha = 1;
    }
    if (visivel) requestAnimationFrame(desenha);
  }
  requestAnimationFrame(desenha);
  if (!finePointer) btn.classList.add('is-touch');
  // na home: a cabeça só aparece depois que o mini Renan do hero pula para cá
  const hero = document.querySelector('[data-hero-mascote]');
  if (hero) {
    btn.classList.add('is-away');
    document.addEventListener('renan:pulou', () => {
      btn.classList.remove('is-away');
      if (reducedMotion) return;
      btn.classList.remove('is-caindo'); void btn.offsetWidth; btn.classList.add('is-caindo');
      sustoAte = agora() + 700;
      setTimeout(() => { felizAte = agora() + 1800; dizer('Cheguei! Deixei o corpo lá em cima. 👋', 2600); }, 650);
    });
    document.addEventListener('renan:voltou', () => btn.classList.add('is-away'));
  }
}
