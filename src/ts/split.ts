import { $$ } from './env';

/**
 * Quebra o texto em palavras (ou letras) dentro de máscaras para o reveal.
 * Mantém <br>, <strong>, <em> etc. e expõe o texto original para leitores de tela.
 */
export function splitText(root: ParentNode = document) {
  $$('[data-split]', root).forEach((el) => {
    if (el.dataset.splitDone) return;
    el.dataset.splitDone = '1';
    const mode = el.dataset.split === 'chars' ? 'chars' : 'words';
    const label = el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    let i = Number(el.dataset.splitStart ?? 0);

    const walk = (node: Node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const frag = document.createDocumentFragment();
          const parts = (child.textContent ?? '').split(/(\s+)/);
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(' '); return; }
            const units = mode === 'chars' ? Array.from(part) : [part];
            const word = document.createElement('span');
            word.className = mode === 'chars' ? 'wc' : 'w';
            word.setAttribute('aria-hidden', 'true');
            units.forEach((u) => {
              const inner = document.createElement('i');
              inner.textContent = u;
              inner.style.setProperty('--i', String(i++));
              if (mode === 'chars') {
                const mask = document.createElement('span');
                mask.className = 'w';
                mask.append(inner);
                word.append(mask);
              } else word.append(inner);
            });
            frag.append(word);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === Node.ELEMENT_NODE && (child as Element).tagName !== 'BR') {
          walk(child);
        }
      });
    };
    walk(el);
    const sr = document.createElement('span');
    sr.className = 'sr-only';
    sr.textContent = label;
    el.append(sr);
  });
}
