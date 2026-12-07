/* Presentation layer: existing case markup, URLs and media remain the source of truth. */
(() => {
  'use strict';
  const $ = (s, root = document) => root.querySelector(s);
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const home = !!$('#work');
  document.body.classList.add('desktop-theme', home ? 'desktop-home' : 'desktop-detail');
  const wallpaper=document.createElement('div');wallpaper.className='desktop-wallpaper';wallpaper.setAttribute('aria-hidden','true');wallpaper.innerHTML='<canvas class="desktop-wallpaper-canvas"></canvas><div class="apple-vignette"></div><svg width="0" height="0" style="position:absolute;pointer-events:none" aria-hidden="true"><defs><filter id="apple-liquid-glass" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.018" numOctaves="2" seed="7" result="noise"/><feGaussianBlur in="noise" stdDeviation="2.2" result="softNoise"/><feDisplacementMap in="SourceGraphic" in2="softNoise" scale="14" xChannelSelector="R" yChannelSelector="G"/></filter></defs></svg>';document.body.prepend(wallpaper);
  const WALLPAPER_THEMES = {
    ice: {
      label: 'Gelo Moderno',
      swatch: 'linear-gradient(135deg,#f8fafc 45%,#dbe6f2 100%)',
      dark: false,
      bg: ['#f3f6fa', '#ebf0f6', '#f7f9fc'],
      orb: ['rgba(255,255,255,0.92)', 'rgba(186,206,230,0.28)'],
      ripple: '148,163,184',
      blobs: [
        { bx: 0.18, by: 0.18, r: 0.56, c1: 'rgba(219,232,248,0.78)', c2: 'rgba(241,245,249,0.28)', sx: 0.00028, sy: 0.00020, px: 0.3, py: 1.1, pull: 0.16 },
        { bx: 0.82, by: 0.22, r: 0.52, c1: 'rgba(203,218,236,0.68)', c2: 'rgba(226,232,240,0.24)', sx: 0.00024, sy: 0.00030, px: 2.0, py: 0.5, pull: 0.14 },
        { bx: 0.48, by: 0.84, r: 0.58, c1: 'rgba(255,255,255,0.88)', c2: 'rgba(226,236,248,0.30)', sx: 0.00020, sy: 0.00026, px: 3.7, py: 2.3, pull: 0.15 },
        { bx: 0.74, by: 0.76, r: 0.46, c1: 'rgba(196,214,234,0.52)', c2: 'rgba(241,245,249,0.20)', sx: 0.00032, sy: 0.00018, px: 1.4, py: 3.4, pull: 0.13 }
      ]
    },
    clouds: {
      label: 'Nuvens Halftone',
      swatch: 'radial-gradient(circle at 35% 35%,#ffffff 38%,#1469cc 42%)',
      dark: true,
      mode: 'clouds'
    },
    braun: {
      label: 'Grid Braun',
      swatch: 'linear-gradient(135deg,#f2f1ed 56%,#ea4c1d 56%)',
      dark: false,
      mode: 'grid'
    },
    obsidian: {
      label: 'Obsidian Pro',
      swatch: 'linear-gradient(135deg,#0f172a,#2563eb)',
      dark: true,
      bg: ['#090b12', '#0d1324', '#11182c'],
      orb: ['rgba(56,189,248,0.42)', 'rgba(99,102,241,0.22)'],
      ripple: '56,189,248',
      blobs: [
        { bx: 0.18, by: 0.22, r: 0.56, c1: 'rgba(37,99,235,0.62)', c2: 'rgba(37,99,235,0.18)', sx: 0.00031, sy: 0.00023, px: 0.2, py: 1.1, pull: 0.20 },
        { bx: 0.82, by: 0.24, r: 0.52, c1: 'rgba(79,70,229,0.56)', c2: 'rgba(99,102,241,0.16)', sx: 0.00027, sy: 0.00034, px: 2.1, py: 0.4, pull: 0.16 },
        { bx: 0.48, by: 0.86, r: 0.54, c1: 'rgba(14,165,233,0.48)', c2: 'rgba(56,189,248,0.14)', sx: 0.00022, sy: 0.00029, px: 4.0, py: 2.6, pull: 0.18 },
        { bx: 0.74, by: 0.78, r: 0.44, c1: 'rgba(139,92,246,0.40)', c2: 'rgba(139,92,246,0.10)', sx: 0.00035, sy: 0.00021, px: 1.5, py: 3.8, pull: 0.15 }
      ]
    },
    mono: {
      label: 'Studio Mono',
      swatch: 'linear-gradient(135deg,#f4f3ef,#cbd5e1)',
      dark: false,
      bg: ['#f5f4f0', '#ecebe6', '#e6e8ec'],
      orb: ['rgba(148,163,184,0.40)', 'rgba(203,213,225,0.22)'],
      ripple: '100,116,139',
      blobs: [
        { bx: 0.20, by: 0.20, r: 0.54, c1: 'rgba(203,213,225,0.68)', c2: 'rgba(226,232,240,0.24)', sx: 0.00029, sy: 0.00021, px: 0.4, py: 1.0, pull: 0.18 },
        { bx: 0.80, by: 0.24, r: 0.50, c1: 'rgba(214,211,209,0.65)', c2: 'rgba(231,229,228,0.22)', sx: 0.00025, sy: 0.00031, px: 2.0, py: 0.6, pull: 0.15 },
        { bx: 0.45, by: 0.84, r: 0.56, c1: 'rgba(186,198,214,0.58)', c2: 'rgba(219,227,237,0.20)', sx: 0.00021, sy: 0.00027, px: 3.8, py: 2.4, pull: 0.16 },
        { bx: 0.72, by: 0.76, r: 0.44, c1: 'rgba(229,224,216,0.60)', c2: 'rgba(245,243,239,0.20)', sx: 0.00033, sy: 0.00019, px: 1.2, py: 3.5, pull: 0.14 }
      ]
    },
    emerald: {
      label: 'Sonoma Verde',
      swatch: 'linear-gradient(135deg,#064e3b,#10b981)',
      dark: true,
      bg: ['#061210', '#0a1f1b', '#0d2626'],
      orb: ['rgba(52,211,153,0.38)', 'rgba(45,212,191,0.18)'],
      ripple: '52,211,153',
      blobs: [
        { bx: 0.18, by: 0.20, r: 0.56, c1: 'rgba(16,185,129,0.52)', c2: 'rgba(16,185,129,0.14)', sx: 0.00031, sy: 0.00023, px: 0.2, py: 1.1, pull: 0.20 },
        { bx: 0.82, by: 0.22, r: 0.50, c1: 'rgba(20,184,166,0.50)', c2: 'rgba(45,212,191,0.14)', sx: 0.00027, sy: 0.00034, px: 2.1, py: 0.4, pull: 0.16 },
        { bx: 0.48, by: 0.84, r: 0.54, c1: 'rgba(14,116,144,0.54)', c2: 'rgba(6,182,212,0.16)', sx: 0.00022, sy: 0.00029, px: 4.0, py: 2.6, pull: 0.18 },
        { bx: 0.72, by: 0.78, r: 0.44, c1: 'rgba(110,231,183,0.34)', c2: 'rgba(110,231,183,0.08)', sx: 0.00035, sy: 0.00021, px: 1.5, py: 3.8, pull: 0.15 }
      ]
    },
    sunset: {
      label: 'Warm Amber',
      swatch: 'linear-gradient(135deg,#7c2d12,#f59e0b)',
      dark: true,
      bg: ['#160d0b', '#221412', '#1c1520'],
      orb: ['rgba(251,146,60,0.42)', 'rgba(244,63,94,0.20)'],
      ripple: '251,146,60',
      blobs: [
        { bx: 0.18, by: 0.22, r: 0.56, c1: 'rgba(234,88,12,0.56)', c2: 'rgba(251,146,60,0.16)', sx: 0.00031, sy: 0.00023, px: 0.2, py: 1.1, pull: 0.20 },
        { bx: 0.82, by: 0.20, r: 0.52, c1: 'rgba(225,29,72,0.50)', c2: 'rgba(244,63,94,0.16)', sx: 0.00027, sy: 0.00034, px: 2.1, py: 0.4, pull: 0.16 },
        { bx: 0.46, by: 0.84, r: 0.54, c1: 'rgba(217,119,6,0.48)', c2: 'rgba(245,158,11,0.14)', sx: 0.00022, sy: 0.00029, px: 4.0, py: 2.6, pull: 0.18 },
        { bx: 0.74, by: 0.78, r: 0.44, c1: 'rgba(147,51,234,0.40)', c2: 'rgba(168,85,247,0.10)', sx: 0.00035, sy: 0.00021, px: 1.5, py: 3.8, pull: 0.15 }
      ]
    },
    iridescent: {
      label: 'Pastel Light',
      swatch: 'linear-gradient(135deg,#93c5fd,#f9a8d4)',
      dark: false,
      bg: ['#eef4ff', '#f2f3fb', '#f7f0fa'],
      orb: ['rgba(130,196,255,0.52)', 'rgba(244,168,224,0.24)'],
      ripple: '124,184,255',
      blobs: [
        { bx: 0.16, by: 0.18, r: 0.52, c1: 'rgba(116,184,255,0.72)', c2: 'rgba(168,208,255,0.28)', sx: 0.00031, sy: 0.00023, px: 0.2, py: 1.1, pull: 0.18 },
        { bx: 0.84, by: 0.20, r: 0.50, c1: 'rgba(249,168,212,0.70)', c2: 'rgba(251,207,232,0.26)', sx: 0.00027, sy: 0.00034, px: 2.1, py: 0.4, pull: 0.14 },
        { bx: 0.46, by: 0.84, r: 0.54, c1: 'rgba(165,180,252,0.72)', c2: 'rgba(196,181,253,0.28)', sx: 0.00022, sy: 0.00029, px: 4.0, py: 2.6, pull: 0.16 },
        { bx: 0.72, by: 0.78, r: 0.44, c1: 'rgba(153,246,228,0.62)', c2: 'rgba(190,242,229,0.22)', sx: 0.00035, sy: 0.00021, px: 1.5, py: 3.8, pull: 0.15 }
      ]
    }
  };
  let activeThemeKey = 'ice';
  try {
    const savedTheme = localStorage.getItem('renan-wallpaper-theme-v2');
    if (savedTheme && WALLPAPER_THEMES[savedTheme]) activeThemeKey = savedTheme;
  } catch {}
  function applyWallpaperTheme(key) {
    if (!WALLPAPER_THEMES[key]) return;
    activeThemeKey = key;
    document.body.classList.toggle('desktop-wallpaper-dark', !!WALLPAPER_THEMES[key].dark);
    try { localStorage.setItem('renan-wallpaper-theme-v2', key); } catch {}
    $$('.wp-swatch').forEach(btn => {
      const on = btn.dataset.wpTheme === key;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
  }
  document.body.classList.toggle('desktop-wallpaper-dark', !!WALLPAPER_THEMES[activeThemeKey].dark);
  (() => {
    const canvas = wallpaper.querySelector('.desktop-wallpaper-canvas');
    const ctx = canvas && canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0;
    const pointer = { x: 0.5, y: 0.45, tx: 0.5, ty: 0.45, vx: 0, vy: 0 };
    const ripples = [];
    function resize() {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    function drawGrid(t) {
      const dx = pointer.tx - pointer.x, dy = pointer.ty - pointer.y;
      pointer.vx = pointer.vx * 0.76 + dx * 0.11;
      pointer.vy = pointer.vy * 0.76 + dy * 0.11;
      pointer.x += pointer.vx; pointer.y += pointer.vy;

      const bg = ctx.createRadialGradient(w * 0.5, h * 0.45, 0, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
      bg.addColorStop(0, '#f8f7f3');
      bg.addColorStop(1, '#eae8e1');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const step = 34;
      const px = pointer.x * w, py = pointer.y * h;
      const radius = 185;
      const cols = Math.ceil(w / step) + 1;
      const rows = Math.ceil(h / step) + 1;
      const offsetX = (w - (cols - 1) * step) * 0.5;
      const offsetY = (h - (rows - 1) * step) * 0.5;

      // Clean expired ripples
      for (let i = ripples.length - 1; i >= 0; i--) {
        if ((t - ripples[i].start) / 1000 >= 1) ripples.splice(i, 1);
      }

      ctx.lineCap = 'round';
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const gx = offsetX + c * step;
          const gy = offsetY + r * step;
          const vx = gx - px, vy = gy - py;
          const dist = Math.hypot(vx, vy);

          let shiftX = 0, shiftY = 0, force = 0;
          if (dist < radius && dist > 0.001) {
            const k = 1 - dist / radius;
            force = k * k;
            const push = force * 11;
            shiftX = (vx / dist) * push;
            shiftY = (vy / dist) * push;
          }

          let wave = 0;
          for (const rp of ripples) {
            const age = (t - rp.start) / 1000;
            const rr = age * Math.max(w, h) * 0.48;
            const d = Math.abs(Math.hypot(gx - rp.x, gy - rp.y) - rr);
            if (d < 44) {
              wave = Math.max(wave, (1 - d / 44) * (1 - age));
            }
          }

          const energy = Math.min(1, force + wave * 0.9);
          const x = gx + shiftX;
          const y = gy + shiftY;
          const half = 2.4 + energy * 2.4;
          const angle = dist < radius ? Math.atan2(vy, vx) * energy * 0.65 : 0;

          ctx.save();
          ctx.translate(x, y);
          if (angle) ctx.rotate(angle);
          if (energy > 0.08) {
            const rCol = Math.round(24 + (234 - 24) * energy);
            const gCol = Math.round(24 + (76 - 24) * energy);
            const bCol = Math.round(27 + (29 - 27) * energy);
            ctx.strokeStyle = `rgba(${rCol},${gCol},${bCol},${(0.2 + energy * 0.72).toFixed(2)})`;
            ctx.lineWidth = 1.1 + energy * 0.75;
          } else {
            ctx.strokeStyle = 'rgba(24,24,27,0.17)';
            ctx.lineWidth = 1;
          }
          ctx.beginPath();
          ctx.moveTo(-half, 0); ctx.lineTo(half, 0);
          ctx.moveTo(0, -half); ctx.lineTo(0, half);
          ctx.stroke();
          ctx.restore();
        }
      }
    }
    // Smooth 2D value noise + fBM for organic drifting halftone clouds
    function hash2(ix, iy) {
      const n = Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453123;
      return n - Math.floor(n);
    }
    function noise2(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = x - ix, fy = y - iy;
      const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      const a = hash2(ix, iy), b = hash2(ix + 1, iy);
      const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    }
    function fbm(x, y) {
      return noise2(x, y) * 0.56 + noise2(x * 2.07 + 11.3, y * 2.07 + 5.7) * 0.30 + noise2(x * 4.13 + 23.1, y * 4.13 + 17.9) * 0.14;
    }
    function drawClouds(t) {
      const dx = pointer.tx - pointer.x, dy = pointer.ty - pointer.y;
      pointer.vx = pointer.vx * 0.78 + dx * 0.08;
      pointer.vy = pointer.vy * 0.78 + dy * 0.08;
      pointer.x += pointer.vx; pointer.y += pointer.vy;

      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, '#0a53b4');
      sky.addColorStop(0.55, '#156fd1');
      sky.addColorStop(1, '#2a8ae4');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      const step = 15;
      const maxR = step * 0.46;
      const cols = Math.ceil(w / step) + 1;
      const rows = Math.ceil(h / step) + 1;
      const ox = (w - (cols - 1) * step) * 0.5;
      const oy = (h - (rows - 1) * step) * 0.5;
      const drift = t * 0.00014;

      for (let r = 0; r < rows; r++) {
        const y = oy + r * step;
        const ny = y * 0.0042;
        for (let c = 0; c < cols; c++) {
          const x = ox + c * step;
          const nx = x * 0.0034 + drift;
          // Shape cloud bands with diagonal flow
          const v = fbm(nx, ny + nx * 0.18);
          const density = (v - 0.44) / 0.34;
          if (density <= 0.03) continue;
          const clamped = Math.min(1, density);
          const rad = clamped * maxR;
          // Subtle cool shadow on lower/thinner edges, crisp white on cloud crests
          const shade = fbm(nx + 0.08, ny - 0.12);
          const light = Math.min(1, Math.max(0, clamped * 0.85 + (shade - 0.45) * 0.6));
          const cr = Math.round(186 + (255 - 186) * light);
          const cg = Math.round(212 + (255 - 212) * light);
          const cb = Math.round(244 + (255 - 244) * light);
          ctx.fillStyle = `rgba(${cr},${cg},${cb},${(0.32 + clamped * 0.68).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    function draw(t) {
      const theme = WALLPAPER_THEMES[activeThemeKey] || WALLPAPER_THEMES.clouds;
      if (theme.mode === 'clouds') { drawClouds(t); return; }
      if (theme.mode === 'grid') { drawGrid(t); return; }
      const dx = pointer.tx - pointer.x, dy = pointer.ty - pointer.y;
      pointer.vx = pointer.vx * 0.78 + dx * 0.09;
      pointer.vy = pointer.vy * 0.78 + dy * 0.09;
      pointer.x += pointer.vx; pointer.y += pointer.vy;

      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, theme.bg[0]);
      bg.addColorStop(0.5, theme.bg[1]);
      bg.addColorStop(1, theme.bg[2]);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const dim = Math.max(w, h);
      for (const b of theme.blobs) {
        const ox = Math.sin(t * b.sx + b.px) * 0.09;
        const oy = Math.cos(t * b.sy + b.py) * 0.09;
        const cx = (b.bx + ox) * w;
        const cy = (b.by + oy) * h;
        const rad = b.r * dim;
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
        g.addColorStop(0, b.c1);
        g.addColorStop(0.5, b.c2);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    function loop(t) {
      if (!document.hidden) draw(t);
      raf = requestAnimationFrame(loop);
    }
    resize();
    window.addEventListener('resize', resize);
    if (!reduced) {
      window.addEventListener('pointermove', (e) => {
        if (!w || !h) return;
        pointer.tx = e.clientX / w;
        pointer.ty = e.clientY / h;
      }, { passive: true });
      window.addEventListener('pointerdown', (e) => {
        ripples.push({ x: e.clientX, y: e.clientY, start: performance.now() });
        if (ripples.length > 5) ripples.shift();
      }, { passive: true });
      raf = requestAnimationFrame(loop);
    } else {
      draw(0);
    }
    window.__redrawDesktopWallpaper = () => draw(performance.now());
  })();
  const A = '/assets/desktop/';
  const img = (file, cls = '') => `<img class="${cls}" src="${A}${file}" alt="" draggable="false">`;
  const folder = `<span class="glass-folder" aria-hidden="true">${img('e3f14.svg', 'folder-rear')}${img('8044c.svg', 'folder-document')}${img('61e32.svg', 'folder-front')}</span>`;
  const dockItem = (label, file, cls, action, href) => {
    const inner = `<span class="tool-stage ${cls}">${img(file, 'tool-art')}${cls !== 'figma' ? img('c9a0c.svg', 'tool-shine') : ''}</span><span class="tool-tip">${label}</span>`;
    return href ? `<a class="tool" aria-label="${label}" href="${href}" target="_blank" rel="noopener noreferrer">${inner}</a>` : `<button class="tool" aria-label="${label}" data-desktop-action="${action}">${inner}</button>`;
  };
  const dock = `<nav class="tools-dock" aria-label="Ferramentas de criação e atalhos">${[
    dockItem('Photoshop', '3a7ee.svg', 'adobe', 'photoshop'),
    dockItem('Illustrator', 'a0924.svg', 'adobe', 'illustrator'),
    dockItem('Notas · Sobre mim', 'cd7de.svg', 'dock-wide', 'notes'),
    dockItem('Claude', '36f24.svg', 'claude', 'claude'),
    dockItem('Fotos', 'windows-photos.svg', 'photos', 'photos'),
    dockItem('Instagram', '9bff4.svg', 'dock-wide', '', 'https://www.instagram.com/nan.damazio/'),
    dockItem('Contato', '4adf4.svg', 'dock-wide', 'contact'),
    dockItem('Jogos', '9074c.svg', 'game', 'games'),
    dockItem('Figma', 'figma-correct.svg', 'figma', 'figma')
  ].join('')}</nav>`;
  const swatches = Object.entries(WALLPAPER_THEMES).map(([k, t]) =>
    `<button type="button" class="wp-swatch${k === activeThemeKey ? ' is-active' : ''}" data-wp-theme="${k}" aria-label="Fundo: ${t.label}" aria-pressed="${k === activeThemeKey}" title="${t.label}" style="--sw:${t.swatch}"></button>`
  ).join('');
  const menu = `<div class="desktop-menu"><a href="/" class="menu-finder">Renan Damazio</a><button data-desktop-action="projects">Projetos</button><button data-desktop-action="about">Sobre mim</button><button data-desktop-action="photos">Fotos</button><span class="menu-name">Direção de arte · Portfólio</span><div class="wp-picker" role="group" aria-label="Cores do fundo">${swatches}</div><time id="desktop-clock"></time></div>`;
  const nav = `<nav class="explorer-nav" aria-label="Navegação do portfólio"><a href="/#work" data-desktop-action="projects">${img('nav-folder.svg','nav-icon')} Projetos</a><a href="/sobre/" data-desktop-action="about">${img('nav-profile.svg','nav-icon')} Sobre mim</a><button data-desktop-action="photos">${img('windows-photos.svg','nav-icon')} Fotos</button><a href="/#contact" data-desktop-action="contact">${img('4adf4.svg','nav-icon')} Contato</a><button data-desktop-action="social">${img('nav-network.svg','nav-icon')} Redes</button></nav>`;
  document.body.insertAdjacentHTML('afterbegin', menu);
  document.body.insertAdjacentHTML('beforeend', dock);
  $('.desktop-menu').addEventListener('click', (e) => {
    const sw = e.target.closest('.wp-swatch');
    if (!sw) return;
    applyWallpaperTheme(sw.dataset.wpTheme);
    window.__redrawDesktopWallpaper?.();
  });
  function clock() { const el = $('#desktop-clock'); el.textContent = new Date().toLocaleTimeString('pt-BR', {hour:'2-digit',minute:'2-digit'}); el.dateTime = new Date().toISOString(); }
  clock(); setInterval(clock, 30000);

  const toolMessages={
    photoshop:['Adobe Photoshop','Minha ferramenta favorita. O que eu mais uso nela é o Ctrl+Z.'],
    illustrator:['Adobe Illustrator','Entre amor e ódio a gente vai levando.'],
    claude:['Claude · IA na Criação','A IA entra como produção, nunca como atalho da ideia. Uso Gemini, ChatGPT, Claude, Freepik e Firefly no fluxo criativo.'],
    figma:['Figma','Minha nova paixão. Aqui organizo minhas ideias, meus projetos e, às vezes, até minha vida. Só falta o Auto Layout organizar meus boletos.']
  };
  let toolWindowOrder=130;
  function toolDialog(tool){
    const previous=$(`.tool-dialog-${tool}`); if(previous){previous.style.zIndex=++toolWindowOrder;$('button',previous).focus();return;}
    const [title,message]=toolMessages[tool];
    const dialog=document.createElement('dialog');dialog.className=`tool-dialog tool-dialog-${tool}`;
    dialog.setAttribute('aria-labelledby',`tool-dialog-title-${tool}`);dialog.setAttribute('aria-describedby',`tool-dialog-message-${tool}`);
    const heading=document.createElement('h2');heading.id=`tool-dialog-title-${tool}`;heading.textContent=title;
    const body=document.createElement('div');body.className='tool-dialog-body';
    const icon=document.createElement('img');icon.src=A+({photoshop:'3a7ee.svg',illustrator:'a0924.svg',claude:'36f24.svg',figma:'figma-correct.svg'})[tool];icon.alt='';icon.className='tool-dialog-icon';
    const copy=document.createElement('p');copy.id=`tool-dialog-message-${tool}`;copy.textContent=message;
    const ok=document.createElement('button');ok.textContent='OK';ok.onclick=()=>dialog.close();
    body.append(icon,copy,ok);dialog.append(heading,body);document.body.append(dialog);
    dialog.style.zIndex=++toolWindowOrder;dialog.addEventListener('pointerdown',()=>dialog.style.zIndex=++toolWindowOrder);
    let windowDrag=null;
    heading.addEventListener('pointerdown',e=>{
      if(e.button!==0||!e.isPrimary)return;
      e.preventDefault();
      const rect=dialog.getBoundingClientRect();
      windowDrag={id:e.pointerId,x:e.clientX,y:e.clientY,left:rect.left,top:rect.top};
      heading.setPointerCapture(e.pointerId);dialog.classList.add('is-dragging');
    });
    heading.addEventListener('pointermove',e=>{
      if(!windowDrag||e.pointerId!==windowDrag.id)return;
      e.preventDefault();
      dialog.style.left=Math.max(8,Math.min(Math.max(8,innerWidth-dialog.offsetWidth-8),windowDrag.left+e.clientX-windowDrag.x))+'px';
      dialog.style.top=Math.max(8,Math.min(Math.max(8,innerHeight-dialog.offsetHeight-8),windowDrag.top+e.clientY-windowDrag.y))+'px';
    });
    const stopWindowDrag=e=>{
      if(!windowDrag||e.pointerId!==windowDrag.id)return;
      windowDrag=null;dialog.classList.remove('is-dragging');
      if(heading.hasPointerCapture(e.pointerId))heading.releasePointerCapture(e.pointerId);
    };
    heading.addEventListener('pointerup',stopWindowDrag);heading.addEventListener('pointercancel',stopWindowDrag);
    dialog.onclose=()=>dialog.remove();dialog.addEventListener('keydown',e=>{if(e.key==='Escape'){e.stopPropagation();dialog.close();}});dialog.show();
  }
  const closeMedia = root => $$('video', root).forEach(v => v.pause());
  function imageViewer(src, alt) {
    const dialog = document.createElement('dialog'); dialog.className = 'desktop-lightbox';
    const close = document.createElement('button'); close.textContent = 'Fechar ×'; close.className = 'lightbox-close';
    const image = document.createElement('img'); image.src = src; image.alt = alt;
    dialog.append(close, image); document.body.append(dialog);
    close.onclick = () => dialog.close(); dialog.onclick = e => { if(e.target === dialog) dialog.close(); };
    dialog.onclose = () => dialog.remove(); dialog.showModal();
  }
  function decorateMedia(root) {
    $$('video', root).forEach(v => { v.controls = true; v.removeAttribute('autoplay'); v.pause(); });
    $$('img', root).forEach(im => {
      if(im.dataset.desktopZoom || im.closest('a,button,.desktop-lightbox,.keune-case')) return;
      im.dataset.desktopZoom = 'true'; im.tabIndex = 0; im.setAttribute('role','button');
      im.setAttribute('aria-label', `Ampliar: ${im.alt || 'peça do projeto'}`);
      im.addEventListener('click', () => imageViewer(im.currentSrc || im.src, im.alt));
      im.addEventListener('keydown', e => { if(e.key === 'Enter' || e.key === ' ') { e.preventDefault(); im.click(); } });
    });
  }

  if(home) {
    const main = $('main'); main.classList.add('desktop-original');
    const projects = $('.projects');
    const summer = $('button[data-id="verao"]', projects);
    const winter = summer.cloneNode(true); winter.dataset.desktopWinter = 'true'; winter.setAttribute('aria-label','Inverno Premiado — ver case');
    $('.visual img', winter).src = '/assets/verao-premiado/case/inverno-kv.jpg'; $('.visual img',winter).alt = 'Inverno Premiado';
    $('.project-title', winter).textContent = 'Inverno Premiado';
    $('.project-desc', winter).textContent = 'A reformulação não parou no verão: também redesenhei o Inverno Premiado.';
    const fortnite = $('[data-id="fortnite"]', projects);
    $('.visual img', fortnite).src = A + 'kv-principal-horizontal.png';
    const ordered = [$('.project[href="/nubank/"]', projects), summer, $('[data-id="keune"]', projects), $('.project[href="/vans-rpg/"]', projects), winter, fortnite, $('[data-id="tercera-juventud"]', projects)].filter(Boolean);
    ordered.forEach(p => { $('.visual img', p).loading = 'eager'; projects.append(p); });
    $$('.project-title', projects).forEach(t => t.insertAdjacentHTML('beforeend','<span class="file-extension">.jpg</span>'));
    const explorer = document.createElement('section'); explorer.id = 'desktop-explorer'; explorer.className = 'desktop-explorer'; explorer.hidden = true;
    explorer.setAttribute('aria-label','Explorador do portfólio');
    explorer.innerHTML = `<div class="explorer-toolbar"><div class="explorer-path"><button class="path-back" data-desktop-action="home" aria-label="Voltar para a área de trabalho">‹</button><button data-desktop-action="projects" aria-label="Abrir projetos">↑</button><span class="computer-name">Este Computador</span><span class="path-divider">›</span><button data-desktop-action="projects">Portfólio</button><span>›</span><strong id="desktop-path">Projetos</strong></div><label class="explorer-search"><span aria-hidden="true">⌕</span><input type="search" id="project-search" placeholder="Pesquisar em Projetos" aria-label="Pesquisar projetos"></label><button class="window-close" data-desktop-action="home" aria-label="Fechar janela">×</button></div><div class="explorer-layout"><aside class="explorer-sidebar">${nav}</aside><div class="explorer-scroll" id="desktop-content"><section data-desktop-panel="projects"><h1 class="explorer-title" tabindex="-1">Projetos</h1><p class="explorer-subtitle">Campanhas, identidades e projetos criativos · arquivos visuais</p><div id="files-slot"></div><p id="no-results" hidden>Nenhum projeto encontrado.</p></section><section data-desktop-panel="about" hidden><h1 class="explorer-title">Sobre mim</h1><div id="about-full"></div></section><section data-desktop-panel="contact" hidden></section><section data-desktop-panel="social" hidden><h1 class="explorer-title">Redes</h1><div class="desktop-social"></div></section><section data-desktop-panel="photos" hidden><h1 class="explorer-title">Fotos</h1><div class="desktop-gallery"></div></section><section data-desktop-panel="notes" hidden></section><section data-desktop-panel="tools" hidden><h1 class="explorer-title">Ferramentas</h1><div id="tools-copy"></div></section></div></div>`;
    main.after(explorer); $('#files-slot',explorer).append(projects);
    const galleryBar=document.createElement('div');galleryBar.className='photos-titlebar';
    galleryBar.innerHTML='<span class="photos-window-controls"><button data-desktop-action="home" aria-label="Fechar Fotos"></button><i aria-hidden="true"></i><i aria-hidden="true"></i></span><strong>Fotos — Renan Damazio</strong>';
    explorer.prepend(galleryBar);
    const photosPanel=$('[data-desktop-panel="photos"]',explorer);
    $('.explorer-title',photosPanel).remove();
    photosPanel.insertAdjacentHTML('afterbegin',`<div class="photos-info">${img('windows-photos.svg')}<div><h1 class="explorer-title" tabindex="-1">Fotos</h1><p>Um pouco além do trabalho</p></div></div><p class="photos-preview-label">⌄ Prévia:</p>`);
    const photoFolder = document.createElement('button'); photoFolder.className='photos-folder'; photoFolder.dataset.desktopAction='photos';
    photoFolder.innerHTML=`<span class="folder-preview">${folder}</span><span><strong>Fotos</strong><small>7 fotos pessoais</small></span>`;
    $('#files-slot').before(photoFolder);
    const stage=document.createElement('section'); stage.className='desktop-stage'; stage.setAttribute('aria-label','Área de trabalho · projetos selecionados');
    stage.innerHTML='<div class="desktop-files"></div><div class="desktop-hint">Arraste para organizar · Clique para abrir ↗</div>';
    ordered.forEach((project,i)=>{
      const shortcut=document.createElement(project.tagName==='A'?'a':'button'); shortcut.className='desktop-file'; shortcut.style.setProperty('--file-index',i);
      shortcut.draggable=false;
      shortcut.addEventListener('dragstart',e=>e.preventDefault());
      const title=$('.project-title',project).textContent.replace('.jpg','');
      shortcut.setAttribute('aria-label',`Abrir projeto: ${title}`);
      if(project.tagName==='A')shortcut.href=project.getAttribute('href'); else shortcut.addEventListener('click',()=>{project.click();opener=shortcut;});
      const preview=document.createElement('img'); preview.src=$('.visual img',project).src; preview.alt=''; preview.draggable=false;
      const label=document.createElement('span'); label.textContent=title+'.jpg'; shortcut.append(preview,label); $('.desktop-files',stage).append(shortcut);
    });
    explorer.before(stage);
    const positionKey='renan-portfolio-desktop-positions-v1';
    let savedPositions={};try{savedPositions=JSON.parse(localStorage.getItem(positionKey)||'{}')||{};}catch{}
    const shortcuts=$$('.desktop-file',stage);
    function placeShortcut(el,position){
      const area=$('.desktop-files',stage);
      const x=Math.max(0,Math.min(1,Number(position.x)||0)),y=Math.max(0,Math.min(1,Number(position.y)||0));
      el.style.left=x*Math.max(0,area.clientWidth-el.offsetWidth)+'px';el.style.top=y*Math.max(0,area.clientHeight-el.offsetHeight)+'px';
    }
    shortcuts.forEach((el,i)=>{
      const key=ordered[i].getAttribute('href')||ordered[i].dataset.desktopWinter&&'inverno'||ordered[i].dataset.id;
      if(savedPositions[key])placeShortcut(el,savedPositions[key]);
      let drag=null,suppressClick=false;
      el.addEventListener('pointerdown',e=>{
        if(e.button!==0||!e.isPrimary)return;
        e.preventDefault();suppressClick=false;el.focus({preventScroll:true});
        const box=el.getBoundingClientRect();
        drag={id:e.pointerId,x:e.clientX,y:e.clientY,left:el.offsetLeft,top:el.offsetTop,width:box.width,height:box.height,moved:false};
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener('pointermove',e=>{
        if(!drag||e.pointerId!==drag.id)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.moved&&Math.hypot(dx,dy)<6)return;
        if(!drag.moved){drag.moved=true;el.setPointerCapture(e.pointerId);el.classList.add('is-dragging');}
        e.preventDefault();suppressClick=true;
        const area=$('.desktop-files',stage);
        el.style.left=Math.max(0,Math.min(area.clientWidth-drag.width,drag.left+dx))+'px';
        el.style.top=Math.max(0,Math.min(area.clientHeight-drag.height,drag.top+dy))+'px';
      });
      const finishDrag=e=>{
        if(!drag||e.pointerId!==drag.id)return;
        if(drag.moved){const area=$('.desktop-files',stage);savedPositions[key]={x:el.offsetLeft/Math.max(1,area.clientWidth-el.offsetWidth),y:el.offsetTop/Math.max(1,area.clientHeight-el.offsetHeight)};try{localStorage.setItem(positionKey,JSON.stringify(savedPositions));}catch{} }
        el.classList.remove('is-dragging');if(el.hasPointerCapture(e.pointerId))el.releasePointerCapture(e.pointerId);drag=null;
        if(e.type==='pointercancel')suppressClick=false;
      };
      el.addEventListener('pointerup',finishDrag);el.addEventListener('pointercancel',finishDrag);
      el.addEventListener('click',e=>{if(suppressClick){e.preventDefault();e.stopImmediatePropagation();suppressClick=false;}},true);
    });
    new ResizeObserver(()=>{shortcuts.forEach((el,i)=>{const key=ordered[i].getAttribute('href')||ordered[i].dataset.desktopWinter&&'inverno'||ordered[i].dataset.id;if(savedPositions[key])placeShortcut(el,savedPositions[key]);});}).observe($('.desktop-files',stage));
    const contact = $('#contact'); $('[data-desktop-panel="contact"]').append(contact);
    $('[data-desktop-panel="notes"]').append($('#faco'));
    const notesIntro=document.createElement('div');notesIntro.id='notes-about';
    const notesTitle=document.createElement('h1');notesTitle.className='explorer-title';notesTitle.tabIndex=-1;notesTitle.textContent='Sobre mim';
    $('[data-desktop-panel="notes"]').prepend(notesTitle,notesIntro);
    const teaser = $('#about'); $('#about-full').append(teaser);
    $$('.contact-links a',contact).forEach(a => $('.desktop-social').append(a.cloneNode(true)));
    const photos = [
      ['01-nara-e-renan.jpg','Nara e Renan'], ['02-tobias.jpg','Tobias'],
      ['03-jiu-jitsu.png','Jiu-jítsu'], ['04-bons-encontros.png','Bons encontros'],
      ['05-nara-e-tobias.png','Nara e Tobias'], ['06-renan-e-tobias.jpg','Renan e Tobias'],
      ['07-amigos.png','Amigos']
    ];
    photos.forEach(([file,label]) => {
      const b=document.createElement('button'); b.className='gallery-item'; b.setAttribute('aria-label',`Ampliar foto: ${label}`);
      const im=document.createElement('img'); im.src='/assets/photos/'+file; im.alt=label; im.decoding='async';
      const caption=document.createElement('span'); caption.textContent=label; b.append(im,caption);
      b.onclick=()=>imageViewer('/assets/photos/'+file,label); $('.desktop-gallery').append(b);
    });
    // Pre-fetch Sobre mim in idle time so opening it renders instantly without placeholder flash
    if('requestIdleCallback' in window) requestIdleCallback(()=>loadAbout(),{timeout:1800}); else setTimeout(()=>loadAbout(),800);
    let current = 'projects', opener = null, aboutPromise;
    const panels = $$('[data-desktop-panel]');
    const labels = {projects:'Projetos',about:'Sobre mim',contact:'Contato',social:'Redes',photos:'Fotos',notes:'Notas',tools:'Ferramentas'};
    function loadAbout() {
      if(aboutPromise) return aboutPromise;
      aboutPromise = fetch('/sobre/').then(r => { if(!r.ok) throw Error('Sobre indisponível'); return r.text(); }).then(text => {
        const doc = new DOMParser().parseFromString(text,'text/html');
        const intro = $('.intro',doc), details = $('.details',doc);
        if(!intro || !details) throw Error('Conteúdo indisponível');
        $('#about-full').replaceChildren(intro,details);
        const portrait = $('#portrait'); portrait.src = '/assets/desktop/renan-original.jpg'; portrait.loading = 'eager';
        $('#tools-copy').replaceChildren($('.tools',details).cloneNode(true));
      }).catch(() => { aboutPromise = null; });
      return aboutPromise;
    }
    function show(view, focus = true) {
      current = view; opener = document.activeElement;
      explorer.hidden = false; stage.hidden = true;
      panels.forEach(p => p.hidden = p.dataset.desktopPanel !== view);
      explorer.classList.toggle('notes-window',view==='notes');
      explorer.classList.toggle('about-glass',view==='about'||view==='notes');
      explorer.classList.toggle('photos-window',view==='photos');
      if(view==='notes')$('#notes-about').append($('#about-full'));
      else if(view==='about')$('[data-desktop-panel="about"]').append($('#about-full'));
      $('#desktop-path').textContent = labels[view];
      $$('.explorer-nav [data-desktop-action]').forEach(a => a.setAttribute('aria-current',a.dataset.desktopAction === view ? 'page' : 'false'));
      $('.explorer-search').hidden = view !== 'projects'; $('#desktop-content').scrollTop = 0;
      if(view === 'about' || view === 'tools' || view === 'notes') loadAbout().then(()=>{if(current===view)$('#desktop-content').scrollTop=0;});
      if(focus) ($('.explorer-title', $(`[data-desktop-panel="${view}"]`)) || $('#desktop-content')).focus({preventScroll:true});
    }
    function desktop() { explorer.hidden = true; stage.hidden = false; closeMedia(explorer); shortcuts[0]?.focus({preventScroll:true}); }
    document.addEventListener('click', e => {
      const action = e.target.closest('[data-desktop-action]'); if(!action) return;
      action.blur?.();
      const v = action.dataset.desktopAction;
      if(toolMessages[v]){e.preventDefault();toolDialog(v);return;}
      if(v === 'games') { e.preventDefault(); document.dispatchEvent(new CustomEvent('portfolio:open-game')); return; }
      e.preventDefault(); if($('#modal.open')) $('#close').click(); if(v === 'home') { desktop(); history.replaceState(null,'',location.pathname); } else { show(v); history.replaceState(null,'',v==='projects'?'#work':v==='contact'?'#contact':'#'+v); }
    });
    $('#project-search').addEventListener('input', e => { const q = e.target.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(); let n=0; ordered.forEach(p => { p.hidden = !p.textContent.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(q); if(!p.hidden) n++; }); $('#no-results').hidden = n>0; });
    const modal = $('#modal'); modal.setAttribute('role','dialog'); modal.setAttribute('aria-modal','true'); modal.setAttribute('aria-label','Projeto aberto'); modal.tabIndex = -1;
    const modalTop = $('.modal-top', modal);
    if (modalTop && !$('.traffic-lights', modalTop)) {
      const lights = document.createElement('span');
      lights.className = 'traffic-lights';
      lights.innerHTML = '<button type="button" class="tl-btn" aria-label="Fechar janela"></button><i aria-hidden="true"></i><i aria-hidden="true"></i>';
      $('.tl-btn', lights).addEventListener('click', () => $('#close').click());
      modalTop.prepend(lights);
    }
    let winterRequested = false;
    let stopWinterLock = null;
    summer.addEventListener('click', () => { winterRequested=false; });
    winter.addEventListener('click', () => { winterRequested=true; });
    function scrollToWinterStart() {
      const inv = $('.vp-inverno', modal);
      if (!inv) return;
      const topBarH = ($('.modal-top', modal)?.offsetHeight || 60) + 12;
      const invTop = inv.getBoundingClientRect().top - modal.getBoundingClientRect().top + modal.scrollTop - topBarH;
      modal.scrollTo({ top: Math.max(0, invTop), behavior: 'instant' });
    }
    new MutationObserver(() => {
      if(modal.classList.contains('open')) {
        document.body.classList.add('has-modal-open');
        if(!explorer.hidden) explorer.hidden = true;
        decorateMedia(modal); explorer.inert=true; stage.inert=true; modal.focus({preventScroll:true});
        stopWinterLock?.(); stopWinterLock = null;
        if(winterRequested){
          winterRequested=false;
          let locked = true;
          const cancel = () => { locked = false; stopWinterLock?.(); stopWinterLock = null; };
          const ro = new ResizeObserver(() => { if (locked) scrollToWinterStart(); });
          ro.observe($('#modalContent'));
          modal.addEventListener('wheel', cancel, { passive: true, once: true });
          modal.addEventListener('touchstart', cancel, { passive: true, once: true });
          modal.addEventListener('pointerdown', cancel, { passive: true, once: true });
          const timer = setTimeout(cancel, 1600);
          stopWinterLock = () => { locked = false; ro.disconnect(); clearTimeout(timer); };
          requestAnimationFrame(() => { if (locked) scrollToWinterStart(); });
        } else {
          modal.scrollTop = 0;
          requestAnimationFrame(() => { modal.scrollTop = 0; });
        }
      } else {
        stopWinterLock?.(); stopWinterLock = null;
        modal.scrollTop = 0;
        document.body.classList.remove('has-modal-open');
        closeMedia(modal); $$('iframe',modal).forEach(f=>{ const s=f.src; f.src=s; }); explorer.inert=false; stage.inert=false; opener?.focus?.();
      }
    }).observe(modal,{attributes:true,attributeFilter:['class']});
    projects.addEventListener('click', e => { const p=e.target.closest('.project'); if(p) opener=p; });
    fortnite.addEventListener('click', () => {
      $('#modalNum').textContent='PROJETO / FORTNITE';
      $('#modalContent').innerHTML = `<h2>${$('.project-title',fortnite).textContent.replace('.jpg','')}</h2><div class="modal-meta">FORTNITE / CONCEITO AUTORAL · 2026</div><p class="case-description"></p><img class="standalone-kv" src="${A}kv-principal-horizontal.png" alt="Adote um nível avançado — KV principal"><p>Projeto em construção.</p>`;
      $('.case-description',modal).textContent=$('.project-desc',fortnite).textContent; modal.classList.add('open');
    });
    const tjBtn = $('[data-id="tercera-juventud"]', projects);
    if (tjBtn) {
      tjBtn.addEventListener('click', () => {
        $('#modalNum').textContent = 'PROJETO · BLUEHOOK';
        $('#modalContent').innerHTML = `
          <h2>Tercera Juventud</h2>
          <div class="modal-meta"><span>PROGRAMA — BLUEHOOK</span><span>LOCAL — LAS PALMAS DE GRAN CANARIA</span><span>ANO — 2026</span><span>ENTREGAS — BRANDING · KVS · OOH · POSTS</span></div>
          <div class="case-copy">
            <p><strong>Projeto desenvolvido no Bluehook para Las Palmas de Gran Canaria.</strong> <em>"¿En qué momento tener 18 se siente como tener 81?"</em> — De um lado, jovens presos no sofá entre bateria social zerada e 31 horas semanais de tela. Do outro, idosos cheios de vontade de viver o mundo, mas sem conexão. A pergunta que originou tudo foi simples: <strong>"¿Qué pasaría si los juntáramos?"</strong></p>
            <p><strong>Insight:</strong> A juventude não é uma faixa etária — é uma forma de vivê-la. Não é assistencialismo, <strong>é intercâmbio</strong>: você dá 1 hora da sua semana; Carmen (84 anos) te ensina a pintar enquanto aprende a fazer stories.</p>
          </div>
          <div class="case-hero"><img src="/assets/tercera-juventud/kv-contagiosa.webp" alt="KV Principal — La juventud es contagiosa"></div>
          <h3 class="case-label">01 / O PROBLEMA, ORIGEM &amp; STRATEGIC SPARK</h3>
          <div class="case-copy"><p><em>"La juventud es una forma de vivirla."</em> Ao cruzar o tempo perdido no algoritmo com histórias reais que não existem no Google, o projeto transforma 1 hora livre em encontro intergeracional.</p></div>
          <div class="case-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px">
            <figure style="margin:0"><img src="/assets/tercera-juventud/cover-bench.webp" alt="Contraste no banco da orla"><figcaption style="margin-top:8px;font-size:12px;color:#5d6471">A ponte entre duas gerações na orla de Las Palmas.</figcaption></figure>
            <figure style="margin:0"><img src="/assets/tercera-juventud/screentime-carmen.webp" alt="31h no celular vs 1h com Carmen"><figcaption style="margin-top:8px;font-size:12px;color:#5d6471">Screen Time Ads: "31h mirando el móvil · Tú das 1 hora. Ella, 84 años."</figcaption></figure>
          </div>
          <h3 class="case-label">02 / BRANDING &amp; IDENTIDADE VISUAL</h3>
          <div class="case-copy"><p><em>"Una nueva identidad para conectar dos generaciones."</em> Rebranding com símbolo de duas pessoas unidas em um círculo aberto, sistema tipográfico editorial e paleta inspirada no sol, no mar e na areia de Las Palmas.</p></div>
          <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin:12px 0 14px">
            <div style="background:#2658D3;color:#fff;border-radius:12px;padding:14px 12px;display:flex;flex-direction:column;justify-content:space-between;min-height:82px;box-shadow:0 4px 14px rgba(38,88,211,0.2)"><span style="font-size:11px;font-weight:700;letter-spacing:.04em;opacity:.88">AZUL ATLÂNTICO</span><span style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:600">#2658D3</span></div>
            <div style="background:#FCD404;color:#111827;border-radius:12px;padding:14px 12px;display:flex;flex-direction:column;justify-content:space-between;min-height:82px;box-shadow:0 4px 14px rgba(252,212,4,0.22)"><span style="font-size:11px;font-weight:700;letter-spacing:.04em;opacity:.82">AMARELO SOL</span><span style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:600">#FCD404</span></div>
            <div style="background:#FD8124;color:#fff;border-radius:12px;padding:14px 12px;display:flex;flex-direction:column;justify-content:space-between;min-height:82px;box-shadow:0 4px 14px rgba(253,129,36,0.22)"><span style="font-size:11px;font-weight:700;letter-spacing:.04em;opacity:.92">LARANJA CALIMA</span><span style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:600">#FD8124</span></div>
            <div style="background:#1C987D;color:#fff;border-radius:12px;padding:14px 12px;display:flex;flex-direction:column;justify-content:space-between;min-height:82px;box-shadow:0 4px 14px rgba(28,152,125,0.22)"><span style="font-size:11px;font-weight:700;letter-spacing:.04em;opacity:.92">VERDE PINO</span><span style="font-family:'JetBrains Mono',monospace;font-size:12px;font-weight:600">#1C987D</span></div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:0 0 16px">
            <div style="background:#f6f7fa;border:1px solid #e4e7ee;border-radius:12px;padding:14px 14px 12px"><div style="font-size:10px;font-weight:700;letter-spacing:.08em;color:#6b7280;text-transform:uppercase">Titulares · Barlow Condensed</div><div style="font-family:'Barlow Condensed',sans-serif;font-weight:700;font-size:24px;line-height:1.1;color:#111827;margin-top:6px">Aquí todos somos jóvenes.</div></div>
            <div style="background:#f6f7fa;border:1px solid #e4e7ee;border-radius:12px;padding:14px 14px 12px"><div style="font-size:10px;font-weight:700;letter-spacing:.08em;color:#6b7280;text-transform:uppercase">Corpo &amp; UI · Open Sans</div><div style="font-family:'Archivo',sans-serif;font-weight:500;font-size:14px;line-height:1.35;color:#1f2937;margin-top:8px">Leitura limpa para textos, manifestos e botões da campanha.</div></div>
            <div style="background:#f6f7fa;border:1px solid #e4e7ee;border-radius:12px;padding:14px 14px 12px"><div style="font-size:10px;font-weight:700;letter-spacing:.08em;color:#6b7280;text-transform:uppercase">Manuscrita · Kalam</div><div style="font-family:'Kalam',cursive;font-weight:700;font-size:18px;line-height:1.2;color:#2658D3;margin-top:6px">1 hora com Carmen, 84 anos.</div></div>
          </div>
          <div class="case-grid" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px">
            <figure style="margin:0"><img src="/assets/tercera-juventud/bento-bag.webp" alt="Boné e ecobag Tercera Juventud"><figcaption style="margin-top:8px;font-size:12px;color:#5d6471">Boné e ecobag — "Para jóvenes entre 18 y 81 años".</figcaption></figure>
            <figure style="margin:0"><img src="/assets/tercera-juventud/bento-camiseta.webp" alt="Camisetas Tercera Juventud"><figcaption style="margin-top:8px;font-size:12px;color:#5d6471">Vestuário oficial com grafismo de ondas concêntricas.</figcaption></figure>
          </div>
          <h3 class="case-label">03 / KEY VISUALS &amp; MÍDIA EXTERIOR (OOH)</h3>
          <div class="case-copy"><p><em>"La juventud se contagia."</em> Três KVs que mostram a troca real em cenas cotidianas — da orla ao skate — desdobrados em abrigos de ônibus e pontos urbanos.</p></div>
          <div class="case-grid" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px">
            <img src="/assets/tercera-juventud/kv-contagiosa.webp" alt="KV 01 — La juventud es contagiosa">
            <img src="/assets/tercera-juventud/kv-sentirse-joven.webp" alt="KV 02 — Ser joven es sentirse joven">
            <img src="/assets/tercera-juventud/kv-sigue-ahi.webp" alt="KV 03 — Tu juventud sigue ahí">
          </div>
          <div class="case-hero"><img src="/assets/tercera-juventud/ooh-marquesina.webp" alt="OOH Abrigo de ônibus — Entre 18 y 95 años"></div>
          <h3 class="case-label">04 / ATIVAÇÃO NO BAIRRO &amp; ECOSSISTEMA INSTAGRAM</h3>
          <div class="case-copy"><p><em>"¿Y para hablar con los mayores?"</em> A campanha transforma a clássica recomendação médica de sair e socializar em ação de rua: lambe-lambes pelo bairro e displays de balcão em padarias e farmácias. No Instagram, o ecossistema de posts convida os jovens a trocar o feed por encontros reais.</p></div>
          <div class="case-grid" style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px">
            <figure style="margin:0"><img src="/assets/tercera-juventud/rua-carmen.webp" alt="Lambe-lambe ¿Has visto a Carmen?" style="width:100%;aspect-ratio:4/3;object-fit:cover;object-position:center"><figcaption style="margin-top:8px;font-size:12px;color:#5d6471">Lambe-lambe de rua — "¿Has visto a Carmen?"</figcaption></figure>
            <figure style="margin:0"><img src="/assets/tercera-juventud/rua-padaria.webp" alt="Display de padaria" style="width:100%;aspect-ratio:4/3;object-fit:cover;object-position:center"><figcaption style="margin-top:8px;font-size:12px;color:#5d6471">PDV de bairro em padaria.</figcaption></figure>
            <figure style="margin:0"><img src="/assets/tercera-juventud/rua-farmacia.webp" alt="Display de farmácia" style="width:100%;aspect-ratio:4/3;object-fit:cover;object-position:center"><figcaption style="margin-top:8px;font-size:12px;color:#5d6471">PDV de bairro em farmácia.</figcaption></figure>
          </div>
          <div class="case-grid" style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-top:18px">
            <img src="/assets/tercera-juventud/post-01.webp" alt="Post 01 — Manifesto">
            <img src="/assets/tercera-juventud/post-03.webp" alt="Post 03 — Convite 1h/semana">
            <img src="/assets/tercera-juventud/post-06.webp" alt="Post 06 — Las Palmas">
            <img src="/assets/tercera-juventud/post-09.webp" alt="Post 09 — Carrossel Identidade">
            <img src="/assets/tercera-juventud/post-05.webp" alt="Post 05 — Las Palmas comparte">
            <img src="/assets/tercera-juventud/post-07.webp" alt="Post 07 — 18 a 95 anos">
            <img src="/assets/tercera-juventud/post-11.webp" alt="Post 11 — Última hora">
            <img src="/assets/tercera-juventud/post-13.webp" alt="Post 13 — Aquí todos somos jóvenes">
          </div>
        `;
        modal.classList.add('open');
      });
    }
    window.addEventListener('hashchange',()=>{ const hash=location.hash; if(hash==='#work')show('projects',false); else if(hash==='#contact'||hash==='#contato')show('contact',false); });
    const initial = location.hash.slice(1); if(initial==='faco')history.replaceState(null,'','#notes'); if(initial)show(({work:'projects',contact:'contact',contato:'contact',faco:'notes',notes:'notes',about:'about',photos:'photos'})[initial]||'projects',false);
    if(initial==='games')window.addEventListener('load',()=>document.dispatchEvent(new CustomEvent('portfolio:open-game')),{once:true});
    document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&!modal.classList.contains('open')&&!$('dialog[open]')&&!$('#easterOverlay.open'))desktop(); });
  } else {
    const main = $('main');
    if(!main) return;
    const isAbout = location.pathname.startsWith('/sobre');
    const title = isAbout ? 'Sobre mim' : $('h1')?.textContent?.trim() || document.title;
    const win = document.createElement('section'); win.className = 'detail-window';
    win.innerHTML = `<div class="detail-toolbar"><a class="detail-back" href="/#work">← Projetos</a><span>Portfólio Renan Damazio / ${title}</span></div><div class="detail-scroll"></div>`;
    main.before(win);
    const scroll = $('.detail-scroll',win);
    if(!isAbout) {
      const hero=$('section.hero'); if(hero)scroll.append(hero);
      const meta=$('.meta-wrap'); if(meta)scroll.append(meta);
      const chapters=$('.cnav'); if(chapters)scroll.append(chapters);
    }
    scroll.append(main);
    if(isAbout){ win.classList.add('about-window'); const side=document.createElement('aside');side.className='about-sidebar';side.innerHTML=`<div class="traffic-lights"><i></i><i></i><i></i></div><strong>Renan Damazio</strong><small>Diretor de Arte · São Paulo</small>${nav}`;win.prepend(side); const heading=$('main > h1');if(heading)heading.textContent='Sobre mim'; const portrait=$('#portrait');if(portrait)portrait.src='/assets/desktop/renan-original.jpg'; }
    $$('body > header, body > footer, .home-glitch-bg').forEach(el=>el.hidden=true);
    document.addEventListener('click',e=>{const a=e.target.closest('[data-desktop-action]');if(!a)return;const action=a.dataset.desktopAction;e.preventDefault();if(toolMessages[action]){toolDialog(action);return;}if(action==='contact')location.href='/#contact';else if(action==='about'||action==='tools')location.href='/sobre/';else if(action==='games')location.href='/#games';else location.href=action==='notes'?'/#faco':action==='photos'?'/#photos':'/#work';});
    decorateMedia(scroll);
    document.body.classList.toggle('desktop-about',isAbout);
  }
})();
