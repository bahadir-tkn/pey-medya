// Pey Medya efekt paketi: dev/src/fx.js -> assets/js/fx.js
// Kullanım: npm run build  (izleme modu: npm run watch)
import * as esbuild from 'esbuild';

const options = {
  entryPoints: ['src/fx.js'],
  outfile: '../assets/js/fx.js',
  bundle: true,
  format: 'esm',
  minify: true,
  target: ['es2020', 'safari15'],
  legalComments: 'eof',
  logLevel: 'info',
};

if (process.argv.includes('--watch')) {
  const ctx = await esbuild.context(options);
  await ctx.watch();
} else {
  await esbuild.build(options);
}
