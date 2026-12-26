// Bundles src/ and three.js into public/app.js. `npm run watch` rebuilds as files change.
import { build, context } from 'esbuild';

const options = {
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  sourcemap: false,
  target: 'es2022',
  outfile: 'public/app.js',
  legalComments: 'none',
  banner: { js: '/* Includes three.js, MIT license: https://github.com/mrdoob/three.js/blob/dev/LICENSE */' },
};

if (process.argv.includes('--watch')) {
  await (await context(options)).watch();
} else {
  await build(options);
}
