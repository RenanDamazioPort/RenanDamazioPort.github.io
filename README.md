# Renan Damazio · Portfólio

Portfólio pessoal de Renan Damazio, diretor de arte em São Paulo. Publicado pelo GitHub Pages a partir do branch `main` (domínio em `CNAME`).

## Como o site é montado

- **HTML estático** em cada pasta (`/`, `/sobre/`, `/nubank/`, `/tercera-juventud/`, `/verao-premiado/`, `/vans-rpg/`, `/keune/`, `/adote-um-nivel-avancado/`, `/ia-3d/`).
- **TypeScript** em `src/ts/` e **CSS** em `src/css/`, compilados pelo esbuild para `dist/` (minificado). O `dist/` vai para o repositório porque o GitHub Pages serve os arquivos como estão.
  - `dist/app.js`: um único script para todas as páginas (rolagem suave, cursor, transição entre páginas, preloader, animações de entrada, lightbox).
  - `dist/base.css`: tokens, menu, rodapé, cursor e transições.
  - `dist/home.css` e `dist/case.css`: estilos da home e a camada comum dos cases.
- **Casca compartilhada**: menu, menu de celular, cortina, "próximo projeto" e rodapé dos cases são aplicados por `scripts/apply-shell.py`, entre os marcadores `<!--shell:...-->`. Não edite esses trechos à mão: mude o script e rode de novo.

## Comandos

```bash
npm install          # uma vez
npm run build        # compila src/ -> dist/
npm run watch        # recompila a cada alteração
npm run typecheck    # checa os tipos do TypeScript
python3 scripts/apply-shell.py   # reaplica menu/rodapé nos cases
```

O `npm run build` troca o `?v=` dos links de `/dist` pelo hash de cada arquivo, então o navegador sempre baixa a versão nova. Se rodar `apply-shell.py`, rode o build depois.

## Atributos de animação

| Atributo | Efeito |
| --- | --- |
| `data-split` / `data-split="chars"` | texto entra palavra por palavra (ou letra por letra) |
| `data-reveal` | sobe e aparece ao entrar na tela (`--d` define o atraso) |
| `data-clip` | imagem abre de dentro para fora |
| `data-parallax=".1"` | parallax leve |
| `data-scrub` | palavras acendem conforme a rolagem |
| `data-count="54"` | número conta até o valor |
| `data-cursor="Ver case"` | cursor vira etiqueta no hover |
| `data-nav="light"` | menu fica escuro sobre a seção clara |
