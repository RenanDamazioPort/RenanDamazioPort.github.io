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

function play(pal: string[]): Forma {
  const core: boolean[] = [];
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const px = x + 0.5, py = y + 0.5;
    core.push(px > 3 && px < 18 && Math.abs(py - C) < (18 - px) * 0.62);
  }
  return vestir(core, 8, 9, pal, true);
}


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
  btn.setAttribute('aria-label', 'Mascote do portfólio: clique para ver a paleta de cores dele');
  btn.dataset.cursor = finePointer ? 'Me pega' : 'Ver paleta';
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
  let fundoCase = false, livre = formaLivre(null);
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

  // (3) brincar de pegar: foge duas vezes, na terceira se deixa pegar
  const POS = ['br', 'bl', 'ml', 'mr'];
  let tentativas = 0, pego = !finePointer, fugindo = false, espalhaFuga = 0, soltaT = 0;
  function fugir() {
    fugindo = true; espalhaFuga = 1; sustoAte = agora() + 700;
    setTimeout(() => {
      const atualPos = btn.dataset.pos;
      const opcoes = POS.filter((p) => p !== atualPos);
      btn.dataset.pos = opcoes[Math.floor(Math.random() * opcoes.length)];
      espalhaFuga = 0.999;                    // reaparece desmontado e se monta de novo
      setTimeout(() => { fugindo = false; }, 500);
    }, 320);
  }
  btn.addEventListener('pointerenter', () => {
    sobreEle = true; acordar();
    if (pego || fugindo || reducedMotion) return;
    tentativas++;
    if (tentativas < 3) { fugir(); dizer(tentativas === 1 ? 'opa!' : 'quase! 😜', 1200); return; }
    pego = true; felizAte = agora() + 2500; pulo = 1;
    btn.dataset.cursor = 'Ver paleta';
    dizer('ok, você venceu 👋 me clica');
    clearTimeout(soltaT);
    soltaT = window.setTimeout(() => { pego = false; tentativas = 0; btn.dataset.cursor = 'Me pega'; }, 30000);
  });
  btn.addEventListener('pointerleave', () => { sobreEle = false; });

  // (5) clique: mostra a paleta de agora com os HEX, e copia a cor clicada
  const painel = document.createElement('div');
  painel.className = 'mascote-paleta';
  painel.hidden = true;
  document.body.appendChild(painel);
  let painelT = 0;
  function palAtual() { return alvo.pal ?? (projeto ? PROJETOS[projeto].pal : PAL_BASE); }
  function fecharPainel() { painel.classList.remove('is-on'); setTimeout(() => { painel.hidden = true; }, 300); }
  function abrirPainel() {
    const pal = palAtual();
    painel.innerHTML = '<p class="mono">Paleta de agora · clique para copiar</p><div></div>';
    const linha = painel.querySelector('div')!;
    pal.forEach((cor) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mono';
      b.style.setProperty('--c', cor);
      b.innerHTML = `<i></i><span>${cor.toUpperCase()}</span>`;
      b.addEventListener('click', async (e) => {
        e.stopPropagation();
        try { await navigator.clipboard.writeText(cor.toUpperCase()); } catch { /* sem permissão: só mostra */ }
        b.querySelector('span')!.textContent = 'copiado!';
        setTimeout(() => { b.querySelector('span')!.textContent = cor.toUpperCase(); }, 1200);
        felizAte = agora() + 900;
      });
      linha.appendChild(b);
    });
    const r = btn.getBoundingClientRect();
    painel.hidden = false;
    const w = painel.offsetWidth, h = painel.offsetHeight;
    painel.style.left = `${Math.min(innerWidth - w - 12, Math.max(12, r.left + r.width / 2 - w / 2))}px`;
    painel.style.top = `${r.top > h + 24 ? r.top - h - 10 : r.bottom + 10}px`;
    requestAnimationFrame(() => painel.classList.add('is-on'));
    clearTimeout(painelT); painelT = window.setTimeout(fecharPainel, 12000);
  }
  btn.addEventListener('click', (e) => {
    e.stopPropagation(); acordar();
    if (!pego) return;
    pulo = 1; felizAte = agora() + 900;
    if (painel.hidden) abrirPainel(); else fecharPainel();
  });
  document.addEventListener('click', (e) => { if (!painel.hidden && !painel.contains(e.target as Node)) fecharPainel(); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && !painel.hidden) fecharPainel(); });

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
    livre = Math.random() < 0.55 ? CRIATURAS[Math.floor(Math.random() * CRIATURAS.length)](null) : formaLivre(null);
    if (!especial && !projeto && !naSobre) morfar(livre);
    dizer('bocejo… 🥱', 1600);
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
  let visivel = true;
  document.addEventListener('visibilitychange', () => { visivel = !document.hidden; if (visivel) requestAnimationFrame(desenha); });
  function desenha(t: number) {
    if (t - troca > 900 && alvo !== atual) atual = alvo;
    if (t > proxPisca) { piscaAte = t + 130; proxPisca = t + 2200 + Math.random() * 3800; }
    const forma = t - troca >= 420 ? alvo : atual;
    const h = humor(t);
    if (h === 'dormindo') dormiu = true;
    else if (dormiu) { dormiu = false; acordou(); }
    const parado = !reducedMotion && t - ultimoMov > 7000;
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
    for (const x0 of [forma.ex - 3, forma.ex + 1]) {
      sp.rows.forEach((r, dy) => [...r].forEach((ch, dx) => {
        if (ch === '.') return;
        ctx.fillStyle = ch === 'W' ? '#ffffff' : '#0a0a09';
        ctx.fillRect(x0 + dx + P + eyX, ey + sp.dy + dy + P, 1, 1);
      }));
      if (h === 'normal') { ctx.fillStyle = '#0a0a09'; ctx.fillRect(x0 + px + P, ey + py + P, 1, 1); }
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
  const hero = document.querySelector('[data-hero-mascote]');
  if (hero) new IntersectionObserver(([en]) => btn.classList.toggle('is-away', en.isIntersecting), { threshold: 0.2 }).observe(hero);
}

// =====================================================================================
// HERO: o mascote brinca com as letras do nome, entra numa letra, sai por outra,
// vira um mini Renan em pixel e dá tchau.
// =====================================================================================
const G = 24, OFF = 2; // grade do hero (24 px) com as formas de 20 px centralizadas

/** Mini Renan: boné BawClothing, óculos quadrados pretos, bigode, cavanhaque, camisa branca. */
const MINI = [
  '......cccccccc......',
  '....cccccccccccc....',
  '...cccrrrrrrrrccc...',
  '...cccccccccccccc...',
  '..RRRRRRRRRRRRRRRR..',
  '...skssssssssssks...',
  '..sskkkkksskkkkkss..',
  '..sskgPgkkkkgPgkss..',
  '..sskgggksskgggkss..',
  '..sskkkkkSSkkkkkss..',
  '...sssmmmmmmmmsss...',
  '...ssmmmssssmmmss...',
  '....sssssLLsssss....',
  '....ssssmmmmssss....',
  '.....ssssmmssss.....',
  '......ssssssss......',
  '...wwwwwWWwwwwww....',
  '..wwwwwwWWwwwwwww...',
  '.wwwwwwwwwwwwwwwwww.',
  '.wwwwwwwwwwwwwwwwww.',
];
const MINI_COR: Record<string, string> = {
  c: '#efe6d2', r: '#d93b33', R: '#e0453a', s: '#f2b48a', S: '#d9926a', k: '#0d0d0c', g: '#eef4f8', P: '#0d0d0c',
  m: '#2a1b12', L: '#c9705a', w: '#f4f2ec', W: '#cfcac0',
};
function pintarMini(ctx: CanvasRenderingContext2D, t: number, acenando: boolean, piscando: boolean, oy: number) {
  MINI.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    let cor = MINI_COR[ch];
    if (ch === 'P' && piscando) cor = MINI_COR.g;
    ctx.fillStyle = cor;
    ctx.fillRect(x + OFF, y + OFF + oy, 1, 1);
  }));
  // braço acenando: mão sobe e balança de um lado para o outro
  const lado = acenando ? (Math.floor(t / 220) % 2) : 0;
  ctx.fillStyle = MINI_COR.w;
  for (let y = 15; y <= 19; y++) ctx.fillRect(19 + OFF, y + OFF + oy, 1, 1);
  ctx.fillRect(20 + OFF, 13 + OFF + oy, 1, 2);
  ctx.fillStyle = MINI_COR.s;
  const hx = 20 + lado, hy = 10;
  ctx.fillRect(hx + OFF, hy + OFF + oy, 2, 3);
  ctx.fillRect(hx + OFF + (lado ? -1 : 2), hy + OFF + oy - 1, 1, 1);  // polegar
}

export function initHeroMascote() {
  const alvo = document.querySelector<HTMLElement>('[data-hero-mascote]');
  if (!alvo) return;
  const h1: HTMLElement = alvo;
  const cv = document.createElement('canvas');
  cv.width = G; cv.height = G;
  cv.className = 'hero-mascote';
  cv.setAttribute('aria-hidden', 'true');
  h1.appendChild(cv);
  const ctx = cv.getContext('2d')!;
  const letras = () => Array.from(h1.querySelectorAll<HTMLElement>('.w'));

  type Passo = { ate: number; x: number; y: number; atras?: number[]; some?: boolean; pula?: number; olha?: number };
  let roteiro: Passo[] = [];
  let inicio = 0, rodando = false;
  let forma = formaLivre(RENAN, 909), formaAntes = forma, trocaEm = -1e9, atrasos: number[] = [];
  let mini = false, miniEm = 0;

  function morfarPara(f: Forma | 'mini', t: number) {
    formaAntes = forma; trocaEm = t;
    atrasos = Array.from({ length: N * N }, (_, i) => (Math.hypot((i % N) - C, Math.floor(i / N) - C) / 14) * 420 + rnd() * 260);
    if (f === 'mini') { mini = true; miniEm = t; } else { mini = false; forma = f; }
  }

  /** Monta o caminho com as posições reais das letras (muda com o tamanho da tela). */
  function montar() {
    const hr = h1.getBoundingClientRect();
    const L = letras().map((el) => { const r = el.getBoundingClientRect(); return { x: r.left - hr.left, y: r.top - hr.top, w: r.width, h: r.height }; });
    if (L.length < 12) return false;
    const S = cv.offsetWidth;
    const cx = (i: number) => L[i].x + L[i].w / 2 - S / 2;
    const cy = (i: number) => L[i].y + L[i].h / 2 - S / 2;
    const line2y = cy(6), line1y = cy(2);
    const startX = Math.max(0, L[5].x - S * 1.25);
    const fimX = Math.min(hr.width - S, L[4].x + L[4].w + S * 0.35);
    const topoN = L[4].y - S * 0.55;
    roteiro = [
      { ate: 0, x: startX, y: line2y },
      { ate: 1600, x: startX, y: line2y, olha: 1 },                       // nasce e olha em volta
      { ate: 2300, x: cx(5), y: line2y, pula: 1 },                         // passa na frente do D
      { ate: 3000, x: cx(6), y: line2y, pula: 1, atras: [6] },             // atrás do A
      { ate: 3700, x: cx(7), y: line2y, pula: 1 },                         // na frente do M
      { ate: 4400, x: cx(8), y: line2y, pula: 1, atras: [8] },             // atrás do A
      { ate: 5300, x: cx(9), y: line2y, atras: [9] },                      // entra no Z...
      { ate: 5700, x: cx(9), y: line2y, atras: [9], some: true },
      { ate: 5701, x: cx(4), y: line1y, atras: [4], some: true },          // ...e sai pelo N de cima
      { ate: 6300, x: cx(4), y: line1y, atras: [4] },
      { ate: 7100, x: cx(4), y: topoN, atras: [4] },                       // sobe por trás do N
      { ate: 8100, x: fimX, y: line1y, pula: 1.4 },                        // pula para o espaço vazio
      { ate: 99999, x: fimX, y: line1y },
    ];
    return true;
  }

  function estado(dt: number) {
    let i = 1;
    while (i < roteiro.length - 1 && dt > roteiro[i].ate) i++;
    const a = roteiro[i - 1], b = roteiro[i];
    const k = Math.min(1, Math.max(0, (dt - a.ate) / Math.max(1, b.ate - a.ate)));
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    let y = a.y + (b.y - a.y) * e;
    if (b.pula) y -= Math.sin(k * Math.PI) * cv.offsetWidth * 0.35 * b.pula;
    return { x: a.x + (b.x - a.x) * e, y, atras: b.atras ?? [], some: !!b.some, olha: b.olha ?? 0, i };
  }

  let ultimoAtras = '';
  function aplicarAtras(lista: number[]) {
    const key = lista.join(',');
    if (key === ultimoAtras) return;
    ultimoAtras = key;
    letras().forEach((el, i) => el.classList.toggle('is-atras', lista.includes(i)));
  }

  let fase = 0, piscaAte = 0, proxPisca = 0;
  function quadro(t: number) {
    const dt = t - inicio;
    const st = estado(dt);
    cv.style.transform = `translate(${st.x.toFixed(1)}px, ${st.y.toFixed(1)}px)`;
    cv.style.opacity = st.some ? '0' : '1';
    aplicarAtras(st.atras);
    // muda de forma quando sai pelo outro lado e vira o mini Renan no fim
    if (fase === 0 && st.i >= 9) { fase = 1; morfarPara(CRIATURAS[1](RENAN), t); }
    if (fase === 1 && dt > 8300) { fase = 2; morfarPara('mini', t); }
    if (t > proxPisca) { piscaAte = t + 130; proxPisca = t + 2400 + Math.random() * 3000; }

    ctx.clearRect(0, 0, G, G);
    const respira = Math.round(Math.sin(t / 650) * 0.4);
    const transicao = t - trocaEm < 1000;
    if (mini && !transicao) {
      const acena = (t - miniEm) % 6000 < 2600;
      pintarMini(ctx, t, acena, t < piscaAte, respira);
    } else {
      // pixels da forma anterior vão sendo trocados pelos da nova, do centro para fora
      for (let i = 0; i < N * N; i++) {
        const novo = t - trocaEm >= (atrasos[i] ?? 0);
        const x = i % N, y = Math.floor(i / N);
        if (mini && novo) {
          const ch = MINI[y]?.[x];
          if (ch && ch !== '.') { ctx.globalAlpha = 1; ctx.fillStyle = MINI_COR[ch]; ctx.fillRect(x + OFF, y + OFF + respira, 1, 1); }
          continue;
        }
        const f = novo ? forma : formaAntes;
        const c = f.cells[i];
        if (!c) continue;
        ctx.globalAlpha = c.a;
        ctx.fillStyle = `rgb(${c.c ?? grad(f.pal ?? RENAN, c.t)})`;
        ctx.fillRect(x + OFF, y + OFF + respira, 1, 1);
      }
      ctx.globalAlpha = 1;
      if (!mini) {
        const f = t - trocaEm > 450 ? forma : formaAntes;
        const olho = t < piscaAte ? OLHOS.piscando : OLHOS.normal;
        // olha em volta no começo; depois olha para onde está indo
        const px = st.olha ? (Math.floor(dt / 450) % 2 ? 0 : 2) : 2;
        for (const x0 of [f.ex - 3, f.ex + 1]) {
          olho.rows.forEach((r, dy) => [...r].forEach((ch, dx) => {
            if (ch === '.') return;
            ctx.fillStyle = ch === 'W' ? '#ffffff' : '#0a0a09';
            ctx.fillRect(x0 + dx + OFF, f.ey + olho.dy + dy + OFF + respira, 1, 1);
          }));
          if (olho === OLHOS.normal) { ctx.fillStyle = '#0a0a09'; ctx.fillRect(x0 + px + OFF, f.ey + OFF + respira, 1, 1); }
        }
      }
    }
    if (rodando) requestAnimationFrame(quadro);
  }

  function comecar() {
    if (!montar()) return;
    forma = formaLivre(RENAN, 909); formaAntes = forma; mini = false; fase = 0; trocaEm = -1e9;
    if (reducedMotion) {
      // sem animação: o mini Renan já aparece no lugar final
      const fim = roteiro[roteiro.length - 1];
      cv.style.transform = `translate(${fim.x}px, ${fim.y}px)`;
      cv.style.opacity = '1';
      pintarMini(ctx, 0, false, false, 0);
      return;
    }
    inicio = performance.now();
    cv.classList.add('is-on');
    if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
  }

  // começa depois que o nome terminou de entrar
  const esperar = () => {
    if (document.documentElement.classList.contains('is-ready')) setTimeout(comecar, 1500);
    else setTimeout(esperar, 200);
  };
  esperar();
  // clique no mini Renan: repete o passeio
  cv.addEventListener('click', comecar);
  // pausa quando o hero sai da tela
  new IntersectionObserver(([en]) => {
    if (en.isIntersecting && !rodando && inicio) { rodando = true; requestAnimationFrame(quadro); }
    else if (!en.isIntersecting) rodando = false;
  }).observe(h1);
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(() => { if (inicio) { montar(); } }, 200); });
}
