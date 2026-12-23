/**
 * Hero: mini Renan em pixel 8 bits (pequenininho, estilo NES), parado do lado do nome, dando joia e soltando frases.
 * Clique nele: explode em pixels e se monta de novo.
 */
import { reducedMotion } from './env';

const BASE = [
  '...cccccc...',
  '..crrrrrrc..',
  '..cccccccc..',
  '.rrrrrrrrrr.',
  '..ssssssss..',
  '.skkkkkkkks.',
  '.skwksskwks.',
  '..skkkkkks..',
  '...sskkss...',
  '....ssss....',
  '..wwwwwwww..',
  '.wwwwwwwwww.',
  'swwwwwwwwwws',
  '..bbbbbbbb..',
  '..bbb..bbb..',
  '.kkk....kkk.',
];
const JOIA = [
  '...cccccc...',
  '..crrrrrrc..',
  '..cccccccc..',
  '.rrrrrrrrrr.',
  '..ssssssss..',
  '.skkkkkkkks.',
  '.skwksskwks.',
  '..skkkkkks..',
  '...sskkss.s.',
  '....ssss.ss.',
  '..wwwwwwwws.',
  '.wwwwwwwwww.',
  'swwwwwwwwww.',
  '..bbbbbbbb..',
  '..bbb..bbb..',
  '.kkk....kkk.',
];
const COR: Record<string, string> = {
  c: '#f0e6d0', r: '#c8301e', s: '#f8b070', k: '#100c0a', w: '#fcfcfc', b: '#2848d8',
  L: '#9fe8ff', l: '#4fc3ff', P: '#f6efdc', T: '#b8ad95', R: '#a8322a', M: '#e8e0d0', G: '#ff6b5a', H: '#4fb8ff', v: '#bdbdbd', D: '#3a3a40', Y: '#f2c94c', Q: '#dfeef2', O: '#e8571c', o: '#f5a623', F: '#ffffff',
};

// ---------- poses do dia a dia: só trocam algumas linhas do boneco
type Acao = 'celular' | 'livro' | 'portatil' | 'cafe' | 'olhar' | 'bloco' | 'negroni' | 'selfie' | 'bone';
const DURA: Record<Acao, number> = { celular: 4800, livro: 5200, portatil: 5200, cafe: 3200, olhar: 2600, bloco: 5000, negroni: 3400, selfie: 3000, bone: 2600 };
const FALA_ACAO: Partial<Record<Acao, string[]>> = {
  celular: ['Só respondendo o cliente. É rapidinho. (Não é.)', 'Salvando referência número 4.382.'],
  livro: ['Lendo sobre tipografia. De novo. Por prazer.', 'Spoiler: o designer morre no final. De prazo.'],
  portatil: ['Só mais uma fase e eu volto pro layout.', 'Pausa estratégica. Criatividade também carrega.'],
  cafe: ['Terceiro café. E ainda nem é meio-dia.'],
  bloco: ['Rabiscando uma ideia antes que ela fuja.', 'Todo KV começa feio num guardanapo.'],
  negroni: ['Saúde! Esse aqui é o modelo da tatuagem. 🍸', 'Gin, Campari e vermute. A paleta perfeita.'],
  selfie: ['Cara de quem entregou no prazo. 📸', 'Essa vai pro Instagram. Talvez.'],
  bone: ['Boné no ângulo certo. Agora sim dá pra trabalhar.'],
};
export function pose(a: Acao, t: number): string[] {
  const r = BASE.slice();
  const f = Math.floor(t / 220) % 2;
  if (a === 'celular') {
    r[10] = f ? '..wwwLLwww..' : '..wwwllwww..';
    r[11] = '.wwwsLLswww.';
    r[12] = '.wwwwDDwwww.';
    r[6] = '.skkksskkks.';               // olhando para baixo, para a tela
  } else if (a === 'livro') {
    const vira = Math.floor(t / 300) % 6;  // de vez em quando vira a página
    r[9] = vira === 1 ? '....sssPPP..' : vira === 2 ? '....PPPs....' : '....ssss....';
    r[10] = '..RPPPPPPR..';
    r[11] = '.sRTTPPTTRs.';
    r[12] = '.wwRRRRRRww.';
    r[6] = '.skkksskkks.';
  } else if (a === 'portatil') {
    const pt = 3 + (Math.floor(t / 160) % 6);   // bolinha andando na telinha
    const tela = [...'GGDLLLLLLDHH']; tela[pt] = f ? 'w' : 'l';
    r[11] = tela.join('');
    r[12] = 'sGDDDDDDDDHs';
    r[6] = '.skkksskkks.';
  } else if (a === 'cafe') {
    r[7] = '..skkkkMMM..';
    r[8] = '...sssMMMs..';
    r[9] = '....ssss.s..';
    r[10] = '..wwwwwwwws.';
    r[12] = 'swwwwwwwwww.';
    const v = Math.floor(t / 350) % 2;
    r[4] = '..ssssssss' + (v ? '.v' : 'v.');
    r[3] = '.rrrrrrrrrr' + (v ? '.' : 'v');
  } else if (a === 'bloco') {
    r[10] = f ? '..wPPPPYww..' : '..wPPPYwww..';
    r[11] = f ? '.wsPTTPswww.' : '.wsPPTTswww.';
    r[6] = '.skkksskkks.';
  } else if (a === 'negroni') {
    r[5] = '.skkkkkkkks..o';
    r[6] = '.skwksskwks.QOQ';
    r[7] = '..skkkkkks..QOQ';
    r[8] = '...sskkss....Q';
    r[9] = '....ssss....ss';
    r[10] = '..wwwwwwwwwss';
    r[11] = '.wwwwwwwwww.';
    r[12] = 'swwwwwwwwww.';
  } else if (a === 'selfie') {
    const flash = Math.floor(t / 120) % 12 === 6;
    r[4] = '..ssssssss..' + (flash ? 'FFF' : '');
    r[5] = '.skkkkkkkks.' + (flash ? 'FFF' : 'DD');
    r[6] = '.skkwsskkws.' + (flash ? 'FFF' : 'DD');
    r[7] = '..skkkkkks..DD';
    r[8] = '...sskkss...ss';
    r[9] = '....ssss...s';
    r[10] = '..wwwwwwwws.';
    r[11] = '.wwwwwwwwww.';
    r[12] = 'swwwwwwwwww.';
  } else if (a === 'bone') {
    const m = Math.floor(t / 260) % 2;       // ajeita o boné de um lado pro outro
    if (m) { r[0] = '....cccccc..'; r[1] = '...crrrrrrc.'; r[2] = '...cccccccc.'; }
    r[3] = '.rrrrrrrrrss';
    r[4] = '..ssssssss.s';
    r[5] = '.skkkkkkkkss';
    r[7] = '..skkkkkks.s';
    r[8] = '...sskkss..s';
    r[9] = '....ssss...s';
    r[10] = '..wwwwwwwwws';
    r[12] = 'swwwwwwwwww.';
  } else {
    r[6] = Math.floor(t / 1300) % 2 ? '.skkwsskkws.' : '.swkksswkks.';
  }
  return r;
}
const SW = 12, SH = BASE.length;          // tamanho do boneco
const CW = 40, CH = 32;                    // área do canvas (sobra espaço para a explosão)
const OX = (CW - SW) >> 1, OY = CH - SH - 2;

const BOAS_VINDAS = [
  'E aí! Bem-vindo ao meu portfólio 👋',
  'Fica à vontade. Pode olhar tudo, só não mexe no kerning.',
];
const FRASES = [
  'Café antes do briefing. Cerveja depois da aprovação.',
  'Vou tatuar um Negroni. Sim, o drink. Não, não tô bêbado.',
  'Meu tipo sanguíneo é espresso.',
  'Não é bigode. É identidade visual.',
  'Isso embaixo do nariz? Bigode e cavanhaque. Em 8 bits é o que dá.',
  'Não é mancha de café, é bigode. Tá, às vezes é os dois.',
  'Brief bom é igual café: curto e forte.',
  'Escolho a fonte antes de escolher o almoço.',
  'Cerveja gelada resolve quase tudo. O resto, um bom layout.',
  'Já pedi pra subir o logo 2px. Duas vezes. Hoje.',
  'Se eu sumir, procura no Pinterest.',
  'Fica tranquilo, eu não sou um pop-up de cookies.',
  'Ctrl+Z na vida real ainda não saiu. Tô aceitando proposta.',
  'Moodboard tem mais foto de Negroni do que eu admito.',
  'Clica em mim. Juro que não acontece nada. Quase nada.',
];
const POS_BOOM = [
  'Tô bem, tô bem. Só me desmontei um pouquinho.',
  'Isso foi meu lado mais experimental.',
  'Pixel por pixel, igual layout bom.',
  'De novo? Você gosta de ver o circo pegar fogo, hein.',
  'Ok, essa foi a última. Mentira, pode clicar.',
];

type P = { hx: number; hy: number; x: number; y: number; vx: number; vy: number; cor: string };

export function initHeroRenan() {
  const alvo = document.querySelector<HTMLElement>('[data-hero-mascote]');
  if (!alvo) return;
  const h1: HTMLElement = alvo;
  const box = document.createElement('div');
  box.className = 'hero-renan';
  const cv = document.createElement('canvas');
  cv.width = CW; cv.height = CH;
  cv.setAttribute('role', 'button');
  cv.tabIndex = 0;
  cv.setAttribute('aria-label', 'Mini Renan em pixel. Clique para ele explodir');
  const fala = document.createElement('span');
  fala.className = 'hero-renan-fala';
  fala.setAttribute('aria-live', 'polite');
  box.append(fala, cv);
  h1.appendChild(box);
  const ctx = cv.getContext('2d')!;

  // ---------- posição: em pé do lado direito do RENAN (ou acima dele, se não couber)
  function posicionar() {
    const ws = Array.from(h1.querySelectorAll<HTMLElement>('.line-1 .w'));
    const n = ws[ws.length - 1];
    if (!n) return;
    const hr = h1.getBoundingClientRect(), r = n.getBoundingClientRect();
    const alturaBoneco = r.height * 0.62;
    const escala = alturaBoneco / SH;
    const w = CW * escala, h = CH * escala;
    box.style.width = `${w}px`; box.style.height = `${h}px`;
    let x = r.right - hr.left + escala * 2 - OX * escala;
    let y = r.bottom - hr.top - h + 2 * escala;
    if (x + (OX + SW + 2) * escala > hr.width) { x = hr.width - (OX + SW + 2) * escala; y = r.top - hr.top - h + 2 * escala; }
    box.style.transform = `translate(${x}px, ${y}px)`;
    // balão à direita da cabeça; se não couber na tela, vai para a esquerda
    const direita = hr.left + x + (OX + SW) * escala + 240;
    box.dataset.lado = direita > innerWidth - 8 ? 'esq' : 'dir';
  }

  // ---------- partículas (um por pixel do boneco)
  const parts: P[] = [];
  BASE.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch !== '.') parts.push({ hx: OX + x, hy: OY + y, x: OX + x, y: OY + y, vx: 0, vy: 0, cor: COR[ch] });
  }));
  let estado: 'parado' | 'boom' | 'volta' | 'sai' | 'fora' = 'parado', boomEm = 0, voltaEm = 0, booms = 0, saiEm = 0, doPulo = false;
  let joiaAte = 0, piscaAte = 0, proxPisca = 2500;
  let dormindo = false, ultimaAtividade = performance.now();
  let acao: Acao | null = null, acaoAte = 0, proxAcao = 12000 + Math.random() * 8000, ultimaAcao: Acao | null = null;
  const CHAO = OY + SH;

  function explodir(t: number) {
    if (estado !== 'parado') return;
    booms++;
    if (reducedMotion) { dizer(POS_BOOM[(booms - 1) % POS_BOOM.length]); return; }
    estado = 'boom'; boomEm = t;
    for (const p of parts) {
      const dx = p.hx - (OX + SW / 2), dy = p.hy - (OY + SH * 0.45);
      const a = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.9, v = 25 + Math.random() * 55;
      p.x = p.hx; p.y = p.hy; p.vx = Math.cos(a) * v; p.vy = Math.sin(a) * v - 35;
    }
    dizer('💥', 1200);
  }

  // ---------- fala com efeito de digitação
  let texto = '', textoEm = 0, textoAte = 0;
  function dizer(t: string, dura = 0) {
    texto = t; textoEm = performance.now();
    textoAte = textoEm + (dura || Math.max(3800, t.length * 85));
    fala.classList.add('is-on');
    if (reducedMotion) fala.textContent = t;
  }
  let fila: string[] = [];
  const proxima = () => {
    if (!fila.length) fila = FRASES.slice().sort(() => Math.random() - 0.5);
    return fila.pop()!;
  };
  let roteiro = 0, proxFala = 0;

  // ---------- desenho
  function desenhar(t: number) {
    ctx.clearRect(0, 0, CW, CH);
    if (estado === 'parado') {
      const joia = t < joiaAte;
      const pisca = t < piscaAte;
      let spr = joia ? JOIA : acao && t < acaoAte ? pose(acao, t) : BASE;
      if (dormindo) { spr = BASE.slice(); spr[6] = '.skkksskkks.'; spr[7] = '..skkkkkks..'; }
      // sombrinha no chão
      ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(OX + 2, CHAO, SW - 4, 1);
      spr.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        let c = ch;
        if (pisca && c === 'w' && y === 6) c = 'k';   // pisca: a lente fecha
        ctx.fillStyle = COR[c]; ctx.fillRect(OX + x, OY + y, 1, 1);
      }));
      if (dormindo) {
        // zzz subindo e sumindo
        for (let i = 0; i < 3; i++) {
          const k = ((t / 1800) + i / 3) % 1, tam = i === 2 ? 3 : 2;
          const zx = Math.round(OX + 11 + k * 8), zy = Math.round(OY + 4 - k * 18);
          ctx.globalAlpha = 1 - k; ctx.fillStyle = '#ffffff';
          const w = 4; void tam;                   // Z de pixel: barra, diagonal, barra
          ctx.fillRect(zx, zy, w, 1);
          ctx.fillRect(zx + 3, zy + 1, 1, 1);
          ctx.fillRect(zx + 2, zy + 2, 1, 1);
          ctx.fillRect(zx + 1, zy + 3, 1, 1);
          ctx.fillRect(zx, zy + 4, w, 1);
          ctx.globalAlpha = 1;
        }
      }
      return;
    }
    if (estado === 'fora') return;
    for (const p of parts) { ctx.fillStyle = p.cor; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
  }

  function atualizar(t: number, dt: number) {
    if (estado === 'boom') {
      for (const p of parts) {
        p.vy += 140 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.y > CHAO) { p.y = CHAO; p.vy *= -0.35; p.vx *= 0.7; }
        if (p.x < 0 || p.x > CW - 1) { p.vx *= -0.6; p.x = Math.max(0, Math.min(CW - 1, p.x)); }
      }
      if (t - boomEm > 1500) { estado = 'volta'; voltaEm = t; parts.forEach((p) => { p.vx = p.x; p.vy = p.y; }); }
    } else if (estado === 'sai') {
      // pula para fora do nome: os pixels sobem e somem; a cabeça cai lá no canto
      for (const p of parts) { p.vy += 90 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      if (t - saiEm > 650) { estado = 'fora'; document.dispatchEvent(new CustomEvent('renan:pulou')); }
    } else if (estado === 'fora') {
      // fora do hero: nada a fazer
    } else if (estado === 'volta') {
      const k = Math.min(1, (t - voltaEm) / 750), e = 1 - Math.pow(1 - k, 3);
      parts.forEach((p, i) => {
        const atraso = Math.min(1, Math.max(0, e * 1.3 - (i % 7) * 0.04));
        p.x = p.vx + (p.hx - p.vx) * atraso; p.y = p.vy + (p.hy - p.vy) * atraso;
      });
      if (k >= 1) { estado = 'parado'; joiaAte = t + 1400; dizer(doPulo ? 'Voltei! Senti falta das pernas.' : POS_BOOM[(booms - 1) % POS_BOOM.length]); doPulo = false; proxFala = t + 6500; }
    } else if (dormindo) {
      // cochilando: nada de falas nem poses até alguém mexer
    } else if (t - ultimaAtividade > 18000 && performance.now() - ultimaAtividade > 18000) {
      dormindo = true; acao = null; joiaAte = 0; fala.classList.remove('is-on'); textoAte = 0;
    } else {
      // intervalo bem variado entre uma pose e outra: às vezes logo, às vezes ele fica um tempão só parado
      if (acao && t > acaoAte) { acao = null; proxAcao = t + (Math.random() < 0.3 ? 6000 + Math.random() * 6000 : 14000 + Math.random() * 16000); }
      if (!acao && t > proxAcao && t > joiaAte) {
        const op = (Object.keys(DURA) as Acao[]).filter((a) => a !== ultimaAcao);
        acao = ultimaAcao = op[Math.floor(Math.random() * op.length)];
        acaoAte = t + DURA[acao] * (0.8 + Math.random() * 0.7);
        const fs = FALA_ACAO[acao];
        if (fs && Math.random() < 0.55) { dizer(fs[Math.floor(Math.random() * fs.length)]); proxFala = Math.max(proxFala, t + 5500); }
      }
      if (t > proxPisca) { piscaAte = t + 140; proxPisca = t + 2500 + Math.random() * 3000; }
      if (t > proxFala) {
        if (roteiro < BOAS_VINDAS.length) { dizer(BOAS_VINDAS[roteiro]); if (roteiro === 0) joiaAte = t + 2200; roteiro++; proxFala = t + 4600; }
        else { dizer(proxima()); if (!acao && Math.random() < 0.35) joiaAte = t + 1500; proxFala = t + 7000 + Math.random() * 7000; }
      }
    }
    // texto digitando / sumindo
    const agora = performance.now();
    if (!reducedMotion) fala.textContent = texto.slice(0, Math.ceil((agora - textoEm) / 32));
    if (agora > textoAte) fala.classList.remove('is-on');
  }

  let rodando = false, ultimo = 0;
  function quadro(t: number) {
    if (!rodando) return;
    const dt = Math.min(0.04, (t - ultimo) / 1000 || 0.016); ultimo = t;
    atualizar(t, dt); desenhar(t);
    requestAnimationFrame(quadro);
  }
  const ligar = () => { if (!rodando) { rodando = true; ultimo = performance.now(); requestAnimationFrame(quadro); } };

  const boom = () => explodir(performance.now());
  cv.addEventListener('click', boom);
  const ACORDOU = ['Hã? Eu? Dormindo? Imagina. Tava pensando no conceito.', 'Não tava dormindo. Tava renderizando.', 'Cinco minutinhos… ah, oi! Tudo certo por aqui.'];
  const mexeu = () => {
    ultimaAtividade = performance.now();
    if (dormindo) { dormindo = false; dizer(ACORDOU[Math.floor(Math.random() * ACORDOU.length)]); proxFala = performance.now() + 6000; proxAcao = performance.now() + 5000; }
  };
  ['pointermove', 'pointerdown', 'scroll', 'keydown', 'touchstart'].forEach((ev) => addEventListener(ev, mexeu, { passive: true }));
  cv.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); boom(); } });

  const comecar = () => {
    posicionar();
    box.classList.add('is-on');
    proxFala = performance.now() + 700;
    if (scrollY > 140) { estado = 'fora'; document.dispatchEvent(new CustomEvent('renan:pulou')); }
    if (reducedMotion) { if (estado !== 'fora') { desenhar(0); dizer(BOAS_VINDAS[0], 1e9); } cv.addEventListener('click', () => dizer(proxima(), 1e9)); return; }
    ligar();
    new IntersectionObserver(([en]) => { if (en.isIntersecting) ligar(); else rodando = false; }).observe(h1);
  };
  const esperar = () => {
    if (document.documentElement.classList.contains('is-ready')) setTimeout(comecar, 1400);
    else setTimeout(esperar, 200);
  };
  esperar();

  // rolou para baixo: pula do nome e vira só a cabeça no canto. Voltou ao topo: o corpo se monta de novo
  addEventListener('scroll', () => {
    if (!box.classList.contains('is-on')) return;
    const t = performance.now();
    if (scrollY > 140 && (estado === 'parado' || estado === 'volta')) {
      fala.classList.remove('is-on'); textoAte = 0;
      if (reducedMotion) { estado = 'fora'; ctx.clearRect(0, 0, CW, CH); document.dispatchEvent(new CustomEvent('renan:pulou')); return; }
      estado = 'sai'; saiEm = t;
      for (const p of parts) { p.x = p.hx; p.y = p.hy; p.vx = (Math.random() - 0.5) * 30; p.vy = -110 - Math.random() * 70; }
      ligar();
    } else if (scrollY < 80 && (estado === 'fora' || estado === 'sai')) {
      document.dispatchEvent(new CustomEvent('renan:voltou'));
      if (reducedMotion) { estado = 'parado'; desenhar(0); return; }
      estado = 'volta'; voltaEm = t; doPulo = true;
      for (const p of parts) { p.vx = p.hx + (Math.random() - 0.5) * 24; p.vy = -8 - Math.random() * 10; }
      ligar();
    }
  }, { passive: true });
  let rt = 0;
  addEventListener('resize', () => { clearTimeout(rt); rt = window.setTimeout(posicionar, 150); });
}
