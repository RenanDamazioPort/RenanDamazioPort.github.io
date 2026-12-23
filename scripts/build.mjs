// Build do site: TypeScript + CSS -> /dist (minificado).
// Depois do build, troca o ?v= de cada arquivo de /dist nas páginas pelo hash do conteúdo,
// assim o navegador nunca mistura HTML novo com CSS/JS antigo em cache.
// Uso: npm run build  |  npm run watch
import * as esbuild from 'esbuild';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const watch = process.argv.includes('--watch');
const common = { bundle: true, minify: true, sourcemap: false, logLevel: 'info', legalComments: 'none' };

const builds = [
  {
    ...common,
    entryPoints: { app: 'src/ts/main.ts' },
    outdir: 'dist',
    format: 'esm',
    target: ['es2020'],
    // o avatar 3D (three.js) vira um arquivo separado, baixado só quando aparece
    splitting: true,
    chunkNames: 'chunks/[name]-[hash]',
  },
  {
    ...common,
    entryPoints: { base: 'src/css/bundle-base.css', home: 'src/css/home.css', case: 'src/css/case.css' },
    outdir: 'dist',
    // imagens referenciadas no CSS continuam como caminhos do site
    external: ['/assets/*'],
  },
];

const PAGES = ['index.html', 'sobre', 'nubank', 'tercera-juventud', 'verao-premiado', 'vans-rpg', 'keune', 'adote-um-nivel-avancado', 'ia-3d'];

function stampVersions() {
  const hashes = {};
  for (const f of readdirSync('dist')) {
    if (!statSync(join('dist', f)).isFile()) continue; // pula dist/chunks
    hashes[f] = createHash('sha1').update(readFileSync(join('dist', f))).digest('hex').slice(0, 8);
  }
  for (const p of PAGES) {
    const file = statSync(p).isDirectory() ? join(p, 'index.html') : p;
    const html = readFileSync(file, 'utf8');
    const next = html.replace(/\/dist\/([\w.-]+)\?v=[\w]+/g, (m, name) => (hashes[name] ? `/dist/${name}?v=${hashes[name]}` : m));
    if (next !== html) writeFileSync(file, next);
  }
  console.log('versões:', hashes);
}

if (watch) {
  for (const b of builds) await (await esbuild.context(b)).watch();
} else {
  await Promise.all(builds.map((b) => esbuild.build(b)));
  stampVersions();
}
