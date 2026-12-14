// Build do site: TypeScript + CSS -> /dist (minificado).
// Uso: npm run build  |  npm run watch
import * as esbuild from 'esbuild';

const watch = process.argv.includes('--watch');
const common = { bundle: true, minify: true, sourcemap: false, logLevel: 'info', legalComments: 'none' };

const builds = [
  {
    ...common,
    entryPoints: { app: 'src/ts/main.ts' },
    outdir: 'dist',
    format: 'esm',
    target: ['es2020'],
  },
  {
    ...common,
    entryPoints: { base: 'src/css/bundle-base.css', home: 'src/css/home.css', case: 'src/css/case.css' },
    outdir: 'dist',
    // imagens referenciadas no CSS continuam como caminhos do site
    external: ['/assets/*'],
  },
];

if (watch) {
  for (const b of builds) await (await esbuild.context(b)).watch();
} else {
  await Promise.all(builds.map((b) => esbuild.build(b)));
}
