/**
 * Joguinho "Abdução de vacas" (versão nova do jogo antigo do site).
 * O mascote pilota o disco voador: segura para ligar o raio e puxar as vacas,
 * desvia dos tiros dos fazendeiros e não deixa o raio superaquecer.
 * Ranking global no mesmo endpoint do jogo antigo (com cache local se falhar).
 */
const W = 180, H = 320, CHAO = 292;
const RANK_URL = 'https://ncmvcrvyexocadvjpyyx.supabase.co/functions/v1/game-leaderboard';
const K_NOME = 'rd_cow_name', K_REC = 'rd_cow_best', K_SOM = 'rd_cow_sound';

type Vaca = { x: number; y: number; vx: number; vy: number; ang: number; puxada: boolean; dourada: boolean; tonta: number; anda: number };
type Fazendeiro = { x: number; alvoX: number; vida: number; tiro: number; lado: number };
type Tiro = { x: number; y: number; vx: number; vy: number };
type Part = { x: number; y: number; vx: number; vy: number; vida: number; cor: string };

const VACA = [
  '..w........w..',
  '..wwwwwwwwwwpp',
  'wwkkwwwwkkwwpk',
  'wwkkwwwwwkwwpp',
  'wwwwwkkwwwwww.',
  'wwwwkkkwwwww..',
  '.wwwwwwwwwww..',
  '.k.k....k.k...',
  '.k.k....k.k...',
];
const FAZ = [
  '..hhhh..',
  '.hhhhhh.',
  '..ssss..',
  '..ssss..',
  '.bbbbbb.',
  'bbbbbbbb',
  '.bbbbbb.',
  '.bb..bb.',
  '.bb..bb.',
  '.kk..kk.',
];

function esc(s: string) { return s.replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]!)); }
const nomeOk = (n: string) => (n || 'PLAYER 01').trim().toUpperCase().replace(/[^A-Z0-9 _-]/g, '').slice(0, 18) || 'PLAYER 01';

let aberto = false;

export function abrirJogo(pal: string[]) {
  if (aberto) return;
  aberto = true;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- DOM
  const ov = document.createElement('div');
  ov.className = 'jogo';
  ov.setAttribute('role', 'dialog');
  ov.setAttribute('aria-modal', 'true');
  ov.setAttribute('aria-label', 'Joguinho Abdução de vacas');
  ov.innerHTML = `
    <div class="jogo-caixa">
      <div class="jogo-hud mono">
        <span class="jogo-pts">000000</span>
        <span class="jogo-niv">NÍVEL 1</span>
        <span class="jogo-vidas" aria-label="vidas"></span>
        <button type="button" class="jogo-som" aria-label="Som"></button>
        <button type="button" class="jogo-x" aria-label="Fechar o jogo">✕</button>
      </div>
      <div class="jogo-tela">
        <canvas width="${W}" height="${H}"></canvas>
        <div class="jogo-energia" aria-hidden="true"><i></i></div>
        <div class="jogo-msg"></div>
      </div>
    </div>`;
  document.body.appendChild(ov);
  document.documentElement.classList.add('jogo-aberto');
  const cv = ov.querySelector('canvas')!, ctx = cv.getContext('2d')!;
  const elPts = ov.querySelector<HTMLElement>('.jogo-pts')!, elNiv = ov.querySelector<HTMLElement>('.jogo-niv')!;
  const elVidas = ov.querySelector<HTMLElement>('.jogo-vidas')!, elEn = ov.querySelector<HTMLElement>('.jogo-energia i')!;
  const msg = ov.querySelector<HTMLElement>('.jogo-msg')!, btSom = ov.querySelector<HTMLButtonElement>('.jogo-som')!;
  requestAnimationFrame(() => ov.classList.add('is-on'));

  // ---------- som (bipes simples, sem arquivos)
  let somOn = localStorage.getItem(K_SOM) !== '0';
  let ac: AudioContext | null = null, zumbido: OscillatorNode | null = null, zg: GainNode | null = null;
  const pintaSom = () => { btSom.textContent = somOn ? '♪' : '×♪'; btSom.setAttribute('aria-pressed', String(somOn)); };
  pintaSom();
  btSom.onclick = () => { somOn = !somOn; localStorage.setItem(K_SOM, somOn ? '1' : '0'); pintaSom(); if (!somOn) pararZumbido(); };
  function audio() {
    if (!somOn) return null;
    if (!ac) { try { ac = new AudioContext(); } catch { return null; } }
    return ac;
  }
  function bip(f1: number, f2: number, dur: number, tipo: OscillatorType = 'square', vol = 0.05) {
    const a = audio(); if (!a) return;
    const o = a.createOscillator(), g = a.createGain();
    o.type = tipo; o.frequency.setValueAtTime(f1, a.currentTime); o.frequency.exponentialRampToValueAtTime(f2, a.currentTime + dur);
    g.gain.setValueAtTime(vol, a.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, a.currentTime + dur);
    o.connect(g).connect(a.destination); o.start(); o.stop(a.currentTime + dur);
  }
  function ligarZumbido() {
    const a = audio(); if (!a || zumbido) return;
    zumbido = a.createOscillator(); zg = a.createGain();
    zumbido.type = 'sawtooth'; zumbido.frequency.value = 92; zg.gain.value = 0.012;
    zumbido.connect(zg).connect(a.destination); zumbido.start();
  }
  function pararZumbido() { try { zumbido?.stop(); } catch { /* já parado */ } zumbido = null; zg = null; }

  // ---------- estado
  let pts = 0, vidas = 3, nivel = 1, energia = 1, quente = false, combo = 0, ultimaCaptura = -9;
  let tempo = 0, invul = 0, rodando = false, raf = 0, ultimo = 0, fala = '', falaAte = 0;
  let nave = { x: W / 2, alvo: W / 2, y: 64 };
  let vacas: Vaca[] = [], faz: Fazendeiro[] = [], tiros: Tiro[] = [], parts: Part[] = [];
  let relogioVaca = 0, relogioFaz = 5;
  const estrelas = Array.from({ length: 46 }, () => ({ x: Math.random() * W, y: Math.random() * 230, f: Math.random() * 6 }));
  const teclas = new Set<string>();
  let segurando = false;

  function novaVaca(inicio = false) {
    const lado = Math.random() < 0.5 ? -1 : 1;
    vacas.push({
      x: inicio ? 20 + Math.random() * (W - 40) : lado < 0 ? -16 : W + 16, y: CHAO - 9,
      vx: (inicio ? (Math.random() < 0.5 ? -1 : 1) : -lado) * (8 + Math.random() * 6 + nivel * 1.5), vy: 0, ang: 0,
      puxada: false, dourada: Math.random() < 0.07, tonta: 0, anda: Math.random() * 6,
    });
  }
  function resetar() {
    pts = 0; vidas = 3; nivel = 1; energia = 1; quente = false; combo = 0; tempo = 0; invul = 0;
    vacas = []; faz = []; tiros = []; parts = []; relogioVaca = 0; relogioFaz = 6;
    for (let i = 0; i < 4; i++) novaVaca(true);
    dizer('me leva até a vaca!', 2.6);
    hud();
  }
  function dizer(t: string, s = 1.6) { fala = t; falaAte = tempo + s; }
  function hud() {
    elPts.textContent = String(pts).padStart(6, '0');
    elNiv.textContent = `NÍVEL ${nivel}`;
    elVidas.textContent = '♥'.repeat(Math.max(0, vidas)) + '♡'.repeat(Math.max(0, 3 - vidas));
  }
  function estouro(x: number, y: number, cor: string, n = 12) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 20 + Math.random() * 50;
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, vida: 0.6 + Math.random() * 0.5, cor });
    }
  }
  const raioLigado = () => !quente && energia > 0 && (segurando || teclas.has(' ') || teclas.has('ArrowUp') || teclas.has('w'));
  const larguraRaio = (y: number) => 5 + ((y - (nave.y + 8)) / (CHAO - nave.y)) * 15;

  // ---------- lógica
  function atualizar(dt: number) {
    tempo += dt;
    if (teclas.has('ArrowLeft') || teclas.has('a')) nave.alvo -= 120 * dt;
    if (teclas.has('ArrowRight') || teclas.has('d')) nave.alvo += 120 * dt;
    nave.alvo = Math.max(16, Math.min(W - 16, nave.alvo));
    nave.x += (nave.alvo - nave.x) * Math.min(1, dt * 9);
    const raio = raioLigado();
    if (raio) { energia = Math.max(0, energia - dt * 0.2); ligarZumbido(); if (zg) zg.gain.value = 0.012; }
    else { energia = Math.min(1, energia + dt * (quente ? 0.22 : 0.3)); pararZumbido(); }
    if (energia <= 0 && !quente) { quente = true; dizer('superaqueceu! 🔥', 1.4); bip(300, 80, 0.4, 'sawtooth'); }
    if (quente && energia > 0.35) quente = false;
    elEn.style.transform = `scaleX(${energia.toFixed(3)})`;
    elEn.parentElement!.classList.toggle('is-quente', quente);
    if (invul > 0) invul -= dt;

    nivel = 1 + Math.floor(pts / 700);
    relogioVaca -= dt;
    if (relogioVaca <= 0 && vacas.length < Math.min(8, 4 + Math.floor(nivel / 2))) { novaVaca(); relogioVaca = 0.6 + Math.random() * 1.2; }

    for (const v of vacas) {
      const dentro = raio && Math.abs(v.x - nave.x) < larguraRaio(v.y) && v.y > nave.y;
      if (dentro) {
        v.puxada = true; v.vy = Math.max(v.vy - 220 * dt, -72 - nivel * 3);
        v.x += (nave.x - v.x) * Math.min(1, dt * 2.2);
        v.ang += dt * 3;
      } else if (v.puxada || v.y < CHAO - 9) {
        v.vy += 260 * dt;                              // cai
        v.ang *= 0.95;
      } else {
        v.anda += dt * 8;
        if (v.tonta > 0) v.tonta -= dt; else v.x += v.vx * dt;
        if (Math.random() < dt * 0.25) v.vx *= -1;
      }
      v.y += v.vy * dt;
      if (v.y >= CHAO - 9) {
        if (v.vy > 140) { v.tonta = 1.6; estouro(v.x, CHAO - 6, '#f4f2ec', 6); bip(200, 90, 0.15, 'triangle'); }
        v.y = CHAO - 9; v.vy = 0; v.puxada = false; v.ang = 0;
      }
      if (v.y < nave.y + 10) {                         // capturada!
        v.x = -999;
        combo = tempo - ultimaCaptura < 3 ? combo + 1 : 1; ultimaCaptura = tempo;
        const ganho = (v.dourada ? 500 : 100) * combo;
        pts += ganho; hud();
        if (v.dourada) { energia = 1; quente = false; dizer('VACA DE OURO! ✨', 1.6); }
        else if (combo > 1) dizer(`MUUU x${combo}!`, 1.2);
        estouro(nave.x, nave.y + 8, v.dourada ? '#ffd21f' : pal[1] ?? '#d7ff3f', 16);
        bip(440, 1320, 0.18); if (combo > 1) setTimeout(() => bip(660, 1760, 0.12), 90);
      }
    }
    vacas = vacas.filter((v) => v.x > -40 && v.x < W + 40);

    // fazendeiros: entram pelas laterais, miram e atiram no disco
    relogioFaz -= dt;
    if (relogioFaz <= 0) {
      const lado = Math.random() < 0.5 ? -1 : 1;
      faz.push({ x: lado < 0 ? -8 : W + 8, alvoX: lado < 0 ? 14 + Math.random() * 30 : W - 14 - Math.random() * 30, vida: 4 + Math.random() * 2, tiro: 1.2, lado });
      relogioFaz = Math.max(1.6, 5.2 - nivel * 0.45) * (0.7 + Math.random() * 0.6);
      if (faz.length === 1 && nivel === 1 && tempo < 15) dizer('cuidado, fazendeiro!', 1.6);
    }
    for (const f of faz) {
      f.x += (f.alvoX - f.x) * Math.min(1, dt * 2);
      f.vida -= dt; f.tiro -= dt;
      if (f.tiro <= 0 && f.vida > 0.4) {
        const dx = nave.x - f.x, dy = nave.y - (CHAO - 14), n = Math.hypot(dx, dy), v = 70 + nivel * 8;
        tiros.push({ x: f.x, y: CHAO - 14, vx: (dx / n) * v, vy: (dy / n) * v });
        f.tiro = Math.max(0.7, 1.6 - nivel * 0.1) + Math.random() * 0.5;
        bip(900, 500, 0.06, 'square', 0.025);
      }
    }
    faz = faz.filter((f) => f.vida > 0);
    for (let i = tiros.length - 1; i >= 0; i--) {
      const t = tiros[i];
      t.x += t.vx * dt; t.y += t.vy * dt;
      if (t.x < -6 || t.x > W + 6 || t.y < -6) { tiros.splice(i, 1); continue; }
      if (invul <= 0 && Math.abs(t.x - nave.x) < 14 && Math.abs(t.y - nave.y) < 7) {
        tiros.splice(i, 1); vidas--; invul = 1.3; hud();
        estouro(nave.x, nave.y, '#ff5a4d', 20); bip(220, 60, 0.35, 'sawtooth', 0.06);
        dizer(vidas > 0 ? 'ai! 😵' : 'fui abatido…', 1.2);
        if (vidas <= 0) { fim(); return; }
      }
    }
    for (const p of parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 90 * dt; p.vida -= dt; }
    parts = parts.filter((p) => p.vida > 0);
  }

  // ---------- desenho (resolução baixa, ampliada sem suavizar)
  function sprite(rows: string[], x: number, y: number, cores: Record<string, string>, ang = 0) {
    const w = rows[0].length, h = rows.length;
    ctx.save(); ctx.translate(Math.round(x), Math.round(y)); if (ang) ctx.rotate(ang);
    rows.forEach((r, j) => [...r].forEach((ch, i) => {
      if (ch === '.') return;
      ctx.fillStyle = cores[ch]; ctx.fillRect(i - (w >> 1), j - (h >> 1), 1, 1);
    }));
    ctx.restore();
  }
  function desenhar() {
    // céu
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#15123a'); g.addColorStop(1, '#2d2a63');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (const e of estrelas) {
      const b = Math.sin(tempo * 2 + e.f) > 0.6;
      ctx.fillStyle = b ? '#ffffff' : '#8f8cc9';
      ctx.fillRect(Math.round(e.x), Math.round(e.y), 1, 1);
      if (b && e.f > 5) { ctx.fillRect(e.x - 1, e.y, 3, 1); ctx.fillRect(e.x, e.y - 1, 1, 3); }
    }
    // lua
    ctx.fillStyle = '#5c5b80'; ctx.beginPath(); ctx.arc(34, 150, 22, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4b4a6e';
    for (const [x, y, r] of [[28, 144, 5], [42, 158, 4], [36, 164, 2.5], [44, 140, 3]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); }
    // morros
    ctx.fillStyle = '#3b3876';
    for (let x = 0; x < W; x++) { const y = 262 + Math.round(Math.sin(x / 13) * 4 + Math.sin(x / 5) * 1.5); ctx.fillRect(x, y, 1, H - y); }
    ctx.fillStyle = '#6a63b3'; ctx.fillRect(0, CHAO - 2, W, H - CHAO + 2);
    ctx.fillStyle = '#7c75c6'; for (let x = 0; x < W; x += 7) ctx.fillRect(x + ((x / 7) % 2) * 3, CHAO + 4, 2, 1);
    // raio
    const raio = raioLigado();
    if (raio) {
      const top = nave.y + 8;
      ctx.globalAlpha = 0.32 + Math.sin(tempo * 30) * 0.04;
      ctx.fillStyle = pal[2] ?? '#3b7bff';
      ctx.beginPath(); ctx.moveTo(nave.x - 5, top); ctx.lineTo(nave.x + 5, top); ctx.lineTo(nave.x + 20, CHAO); ctx.lineTo(nave.x - 20, CHAO); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 0.5; ctx.beginPath(); ctx.ellipse(nave.x, CHAO, 20, 3, 0, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    }
    // vacas
    for (const v of vacas) {
      const cores = v.dourada ? { w: '#ffd21f', k: '#b07a10', p: '#ffb3a7' } : { w: '#f4f2ec', k: '#16161a', p: '#ffb3a7' };
      const flip = v.vx > 0 ? 1 : -1;
      ctx.save(); ctx.translate(Math.round(v.x), Math.round(v.y)); ctx.scale(flip, 1);
      if (v.puxada) ctx.globalAlpha = 0.85;
      sprite(VACA, 0, 0 + (v.puxada ? 0 : Math.round(Math.abs(Math.sin(v.anda)) * -0.6)), cores, v.ang);
      ctx.restore(); ctx.globalAlpha = 1;
      if (v.tonta > 0) { ctx.fillStyle = '#ffe14d'; const a = tempo * 6; ctx.fillRect(Math.round(v.x + Math.cos(a) * 6), Math.round(v.y - 8 + Math.sin(a) * 2), 1, 1); ctx.fillRect(Math.round(v.x - Math.cos(a) * 6), Math.round(v.y - 8 - Math.sin(a) * 2), 1, 1); }
      if (!v.puxada && v.y >= CHAO - 10) { ctx.fillStyle = 'rgba(20,18,50,.35)'; ctx.fillRect(Math.round(v.x - 6), CHAO - 3, 12, 1); }
    }
    // fazendeiros
    for (const f of faz) sprite(FAZ, f.x, CHAO - 7, { h: '#c9a15a', s: '#f2b48a', b: '#3a6fd1', k: '#2a1b12' });
    ctx.fillStyle = '#ff8a3d'; for (const t of tiros) ctx.fillRect(Math.round(t.x) - 1, Math.round(t.y) - 1, 2, 2);
    // disco voador com o mascote no comando
    if (!(invul > 0 && Math.floor(tempo * 12) % 2)) {
      const x = Math.round(nave.x), y = Math.round(nave.y + Math.sin(tempo * 3) * 1.5);
      ctx.fillStyle = 'rgba(190,230,255,.35)'; ctx.beginPath(); ctx.arc(x, y - 3, 8, Math.PI, 0); ctx.fill();
      // mascote: bolinha com a paleta e olhos
      for (let j = -5; j <= 2; j++) for (let i = -5; i <= 5; i++) {
        if (i * i + (j + 1) * (j + 1) > 22) continue;
        const t = (i + 5) / 10 * 0.6 + (j + 5) / 7 * 0.4;
        ctx.fillStyle = pal[Math.min(pal.length - 1, Math.floor(t * pal.length))]; ctx.fillRect(x + i, y - 4 + j, 1, 1);
      }
      ctx.fillStyle = '#fff'; ctx.fillRect(x - 3, y - 6, 2, 2); ctx.fillRect(x + 1, y - 6, 2, 2);
      ctx.fillStyle = '#0a0a09'; const olho = nave.alvo > nave.x + 2 ? 1 : 0; ctx.fillRect(x - 3 + olho, y - 6 + (raio ? 1 : 0), 1, 1); ctx.fillRect(x + 1 + olho, y - 6 + (raio ? 1 : 0), 1, 1);
      // casco
      ctx.fillStyle = '#6b3fd6'; ctx.fillRect(x - 15, y, 30, 4);
      ctx.fillStyle = '#8f6af0'; ctx.fillRect(x - 13, y - 1, 26, 1);
      ctx.fillStyle = '#4a2a9e'; ctx.fillRect(x - 11, y + 4, 22, 2);
      ctx.fillStyle = '#d7ff3f'; ctx.fillRect(x - 16, y + 3, 32, 1);
      for (let k = -2; k <= 2; k++) { ctx.fillStyle = Math.floor(tempo * 6 + k) % 2 ? '#fff6a0' : '#ffb000'; ctx.fillRect(x + k * 6 - 1, y + 1, 2, 2); }
    }
    for (const p of parts) { ctx.globalAlpha = Math.min(1, p.vida * 2); ctx.fillStyle = p.cor; ctx.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
    ctx.globalAlpha = 1;
    // balão de fala
    if (tempo < falaAte && fala) {
      msg.textContent = fala; msg.style.left = `${(nave.x / W) * 100}%`; msg.style.top = `${((nave.y - 30) / H) * 100}%`; msg.classList.add('is-on');
    } else msg.classList.remove('is-on');
  }

  function loop(t: number) {
    if (!rodando) return;
    const dt = Math.min(0.035, (t - ultimo) / 1000 || 0.016); ultimo = t;
    atualizar(dt); desenhar();
    raf = requestAnimationFrame(loop);
  }

  // ---------- telas
  const tela = ov.querySelector<HTMLElement>('.jogo-tela')!;
  let painel: HTMLElement | null = null;
  function mostrar(html: string) {
    painel?.remove();
    painel = document.createElement('div');
    painel.className = 'jogo-painel';
    painel.innerHTML = html;
    tela.appendChild(painel);
    return painel;
  }
  function inicio() {
    rodando = false; resetar(); desenhar(); msg.classList.remove('is-on');
    const rec = Number(localStorage.getItem(K_REC) ?? 0);
    const p = mostrar(`
      <p class="mono jogo-tag">Easter egg · mascote</p>
      <h2>Abdução<br>de vacas</h2>
      <ul class="mono">
        <li><b>Mouse ou dedo</b> move o disco</li>
        <li><b>Segure</b> (ou espaço) para ligar o raio</li>
        <li>Vaca de ouro vale 500 e recarrega o raio</li>
        <li>Desvie dos tiros dos fazendeiros</li>
      </ul>
      <button type="button" class="jogo-bt mono">Jogar</button>
      ${rec ? `<p class="mono jogo-rec">seu recorde: ${String(rec).padStart(6, '0')}</p>` : ''}`);
    const b = p.querySelector<HTMLButtonElement>('.jogo-bt')!;
    b.focus();
    b.onclick = (e) => { e.stopPropagation(); comecar(); };
  }
  function comecar() {
    painel?.remove(); painel = null;
    resetar(); rodando = true; ultimo = performance.now();
    if (reduz) dizer('modo calmo: sem tremer a tela', 2);
    raf = requestAnimationFrame(loop);
  }
  async function fim() {
    rodando = false; cancelAnimationFrame(raf); pararZumbido(); desenhar();
    const rec = Math.max(pts, Number(localStorage.getItem(K_REC) ?? 0));
    localStorage.setItem(K_REC, String(rec));
    const nome = localStorage.getItem(K_NOME) ?? '';
    const p = mostrar(`
      <p class="mono jogo-tag">Fim de jogo</p>
      <p class="jogo-placar">${String(pts).padStart(6, '0')}</p>
      <p class="mono jogo-rec">nível ${nivel} · recorde ${String(rec).padStart(6, '0')}</p>
      <form class="jogo-nome"><input class="mono" maxlength="18" placeholder="SEU NOME" value="${esc(nome)}" aria-label="Seu nome no ranking"><button class="jogo-bt mono" type="submit">Salvar</button></form>
      <div class="jogo-rank mono" aria-live="polite">carregando ranking…</div>
      <div class="jogo-acoes"><button type="button" class="jogo-bt jogo-bt-2 mono" data-a="de-novo">Jogar de novo</button><a class="jogo-bt mono" href="/#contato" data-a="contato">Bora conversar →</a></div>`);
    const rank = p.querySelector<HTMLElement>('.jogo-rank')!;
    const pintaRank = (lista: { name: string; score: number }[], eu?: string) => {
      rank.innerHTML = lista.length
        ? lista.slice(0, 8).map((x, i) => `<div class="${x.name === eu ? 'eu' : ''}"><span>#${String(i + 1).padStart(2, '0')}</span><span>${esc(x.name)}</span><span>${String(x.score).padStart(6, '0')}</span></div>`).join('')
        : 'ranking indisponível agora';
    };
    const ler = (d: unknown) => (Array.isArray(d) ? d : []).map((x: { player_name?: string; score?: number }) => ({ name: nomeOk(x.player_name ?? ''), score: Number(x.score) || 0 }));
    fetch(RANK_URL).then((r) => r.json()).then((d) => pintaRank(ler(d))).catch(() => pintaRank([]));
    p.querySelector<HTMLFormElement>('.jogo-nome')!.onsubmit = async (e) => {
      e.preventDefault();
      const n = nomeOk(p.querySelector<HTMLInputElement>('.jogo-nome input')!.value);
      localStorage.setItem(K_NOME, n);
      rank.textContent = 'salvando…';
      try {
        const r = await fetch(RANK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: n, score: Math.floor(pts / 100) * 100 }) });
        pintaRank(ler(await r.json()), n);
      } catch { pintaRank([]); }
    };
    p.querySelector<HTMLButtonElement>('[data-a="de-novo"]')!.onclick = (e) => { e.stopPropagation(); comecar(); };
    p.querySelector<HTMLAnchorElement>('[data-a="contato"]')!.onclick = () => fechar();
    p.querySelector<HTMLButtonElement>('[data-a="de-novo"]')!.focus();
  }

  // ---------- controles
  const posX = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * W; };
  cv.addEventListener('pointermove', (e) => { nave.alvo = posX(e); });
  cv.addEventListener('pointerdown', (e) => { nave.alvo = posX(e); segurando = true; cv.setPointerCapture(e.pointerId); audio()?.resume(); });
  const solta = () => { segurando = false; };
  cv.addEventListener('pointerup', solta); cv.addEventListener('pointercancel', solta);
  const kd = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { fechar(); return; }
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.key) && rodando) e.preventDefault();
    teclas.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  };
  const ku = (e: KeyboardEvent) => teclas.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  addEventListener('keydown', kd); addEventListener('keyup', ku);
  const trava = (e: Event) => e.preventDefault();
  ov.addEventListener('wheel', trava, { passive: false });
  ov.addEventListener('touchmove', trava, { passive: false });
  ov.addEventListener('click', (e) => { if (e.target === ov) fechar(); });
  ov.querySelector<HTMLButtonElement>('.jogo-x')!.onclick = () => fechar();

  function fechar() {
    rodando = false; cancelAnimationFrame(raf); pararZumbido();
    removeEventListener('keydown', kd); removeEventListener('keyup', ku);
    ov.classList.remove('is-on');
    document.documentElement.classList.remove('jogo-aberto');
    setTimeout(() => { ov.remove(); aberto = false; }, 300);
  }
  inicio();
}
