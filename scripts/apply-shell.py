"""Aplica a "casca" compartilhada (menu, cortina, rodapé, próximo projeto) nas páginas de case.

Uso: python3 scripts/apply-shell.py
Idempotente: pode rodar de novo depois de mudar os parciais abaixo.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
V = "0"  # o npm run build troca pelo hash de cada arquivo; rode o build depois deste script

CASES = [
    # slug, título no menu, imagem de capa, rótulo do cliente
    ("nubank", "Juros-Jitsu", "/assets/thumbs/chip-nubank.webp", "Nubank"),
    ("tercera-juventud", "Tercera Juventud", "/assets/thumbs/chip-tj.webp", "Bluehook"),
    ("verao-premiado", "Verão Premiado", "/assets/thumbs/chip-verao.webp", "Febrafar"),
    ("vans-rpg", "Off the Map", "/assets/thumbs/chip-vans.webp", "Vans"),
    ("keune", "Keune Black Friday", "/assets/thumbs/chip-keune.webp", "Keune"),
    ("adote-um-nivel-avancado", "Adote um Nível Avançado", "/assets/thumbs/chip-fortnite.webp", "Fortnite × Pedigree"),
]

HEAD = f"""<!--shell:head-->
<script>(function(r){{r.classList.add('js');try{{if(!sessionStorage.getItem('rd-v'))r.classList.add('first-visit');if(sessionStorage.getItem('rd-t'))r.classList.add('is-arriving')}}catch(e){{}}}})(document.documentElement)</script>
<meta name="theme-color" content="#0a0a09">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="preload" as="style" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..100,400..900&amp;family=JetBrains+Mono:wght@400;500;600&amp;display=swap" onload="this.onload=null;this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..100,400..900&amp;family=JetBrains+Mono:wght@400;500;600&amp;display=swap"></noscript>
<link rel="stylesheet" href="/dist/base.css?v={V}">
<link rel="stylesheet" href="/dist/case.css?v={V}">
<script type="module" src="/dist/app.js?v={V}"></script>
<!--/shell:head-->"""


def nav(current: str) -> str:
    about = ' aria-current="page"' if current == "sobre" else ""
    return f"""<!--shell:nav-->
<a class="skip" href="#main">Pular para o conteúdo</a>
<div class="curtain" aria-hidden="true"><span></span></div>
<div class="progress-bar" aria-hidden="true"></div>
<header class="site-nav">
  <a class="sn-brand" href="/" data-title="Renan Damazio" aria-label="Renan Damazio, página inicial"><i aria-hidden="true"></i>Renan Damazio</a>
  <nav class="sn-links" aria-label="Menu principal">
    <a class="roll" href="/#trabalhos"><span data-text="Trabalhos">Trabalhos</span></a>
    <a class="roll" href="/sobre/" data-title="Sobre"{about}><span data-text="Sobre">Sobre</span></a>
    <a class="roll" href="#contato"><span data-text="Contato">Contato</span></a>
  </nav>
  <div class="sn-meta"><span class="time-wrap"><time data-clock>SP --:--</time></span><a class="roll" href="/#trabalhos"><span data-text="Ver todos">← Todos os trabalhos</span></a><button class="sn-menu mono" type="button" aria-expanded="false" aria-controls="menu-panel"><span>Menu</span></button></div>
</header>
<div class="menu-panel" id="menu-panel" hidden>
  <nav aria-label="Menu">
    <a href="/#trabalhos"><span class="mono">01</span>Trabalhos</a>
    <a href="/#servicos"><span class="mono">02</span>Serviços</a>
    <a href="/sobre/" data-title="Sobre"><span class="mono">03</span>Sobre</a>
    <a href="/#contato"><span class="mono">04</span>Contato</a>
  </nav>
  <div class="mp-foot mono"><a href="https://wa.me/5511994064761" target="_blank" rel="noopener">WhatsApp ↗</a><a href="https://www.linkedin.com/in/reenandamazio/" target="_blank" rel="noopener">LinkedIn ↗</a><a href="https://www.instagram.com/nan.damazio/" target="_blank" rel="noopener">Instagram ↗</a></div>
</div>
<span id="top"></span>
<!--/shell:nav-->"""


def next_block(slug: str) -> str:
    i = [c[0] for c in CASES].index(slug)
    n = CASES[(i + 1) % len(CASES)]
    return f"""<a class="case-next" href="/{n[0]}/" data-title="{n[1]}" data-cursor="Próximo">
  <span class="cn-top mono"><span>Próximo projeto</span><span>{n[3]}</span></span>
  <span class="cn-title">{n[1]} →</span>
  <span class="cn-media" aria-hidden="true"><img src="{n[2]}" alt="" loading="lazy" data-no-zoom></span>
</a>"""


FOOTER = """<footer class="site-footer" id="contato">
  <div class="f-grid">
    <div><b>Contato</b><a href="mailto:reenandamazio@live.com">E-mail</a><a href="https://wa.me/5511994064761" target="_blank" rel="noopener">WhatsApp</a></div>
    <div><b>Redes</b><a href="https://www.linkedin.com/in/reenandamazio/" target="_blank" rel="noopener">LinkedIn</a><a href="https://www.instagram.com/nan.damazio/" target="_blank" rel="noopener">Instagram</a></div>
    <div><b>Navegação</b><a href="/#trabalhos">Trabalhos</a><a href="/sobre/">Sobre</a></div>
    <div><b>Base</b><span>São Paulo, SP</span><time data-clock>SP --:--</time></div>
  </div>
  <span class="wordmark" aria-hidden="true">Renan Damazio</span>
  <div class="f-base"><span>© 2026 Renan Damazio · Diretor de arte</span><a class="to-top" href="#top">Voltar ao topo ↑</a></div>
</footer>"""


def shell_footer(slug: str | None) -> str:
    nxt = next_block(slug) if slug else ""
    return f"<!--shell:footer-->\n{nxt}\n{FOOTER}\n<!--/shell:footer-->"


def strip_shell(html: str) -> str:
    return re.sub(r"<!--shell:(\w+)-->.*?<!--/shell:\1-->\n?", "", html, flags=re.S)


def apply(path: Path, slug: str | None, current: str = "", body_class: str = "") -> None:
    html = strip_shell(path.read_text())
    # cabeçalho antigo, CRT antigo e fontes antigas saem (agora vêm de /dist)
    html = re.sub(r'<header class="top">.*?</header>\n?', "", html, flags=re.S)
    html = re.sub(r'<link rel="stylesheet" href="/crt\.css[^"]*">\n?', "", html)
    html = re.sub(r'<script src="/crt-video\.js[^"]*" defer></script>', "", html)
    html = re.sub(r'<link href="https://fonts\.googleapis\.com/css2\?family=Archivo[^"]*" rel="stylesheet">\n?', "", html)
    html = re.sub(r'<div class="next">.*?</div>\n?', "", html, flags=re.S)
    html = re.sub(r'<footer class="prox">.*?</footer>\n?', "", html, flags=re.S)
    html = html.replace('href="/#work"', 'href="/#trabalhos"')

    html = re.sub(r"(<title>.*?</title>)", lambda m: m.group(1) + "\n" + HEAD, html, count=1, flags=re.S)
    cls = f' class="{body_class}"' if body_class else ""
    html = re.sub(r"<body[^>]*>", f'<body data-page="{current or "case"}"{cls}>\n' + nav(current), html, count=1)
    html = re.sub(r"<main(?![^>]*id=)([^>]*)>", r'<main id="main"\1>', html, count=1)
    html = html.replace("</main>", "</main>\n" + shell_footer(slug), 1)
    html = re.sub(r"\n{3,}", "\n\n", html)
    path.write_text(html)
    print("ok", path.relative_to(ROOT))


if __name__ == "__main__":
    for slug, *_ in CASES:
        p = ROOT / slug / "index.html"
        if p.exists():
            apply(p, slug, body_class="" if slug == "vans-rpg" else "case-pad")
    sobre = ROOT / "sobre" / "index.html"
    if sobre.exists():
        apply(sobre, None, current="sobre", body_class="case-pad")
