// Pey Medya efekt paketi: dev/src/fx.js -> assets/js/fx/fx.js
// 3D sahne (three.js) ayrı bir parçaya bölünür ve sayfa açıldıktan sonra yüklenir.
// Kullanım: npm run build  (izleme modu: npm run watch)
import * as esbuild from 'esbuild';
import fs from 'node:fs';

const outdir = '../assets/js/fx';

const options = {
  entryPoints: ['src/fx.js'],
  outdir,
  bundle: true,
  splitting: true,
  format: 'esm',
  minify: true,
  target: ['es2020', 'safari15'],
  chunkNames: 'parca-[hash]',
  legalComments: 'eof',
  logLevel: 'info',
};

if (process.argv.includes('--watch')) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  fs.rmSync(outdir, { recursive: true, force: true });
  await esbuild.build(options);
}
