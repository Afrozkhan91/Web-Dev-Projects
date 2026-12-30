import { context } from 'esbuild';
import { mkdir, copyFile } from 'node:fs/promises';

await mkdir('dist', {recursive:true});
await copyFile('src/index.html', 'dist/index.html');
const serve = process.argv.includes('--serve');
const build = await context({
  entryPoints: ['src/main.jsx'], bundle: true, outfile: 'dist/app.js',
  minify: !serve, jsx: 'automatic', define: {'process.env.NODE_ENV': '"production"'}
});
if (serve) {
  const {port} = await build.serve({servedir:'dist',host:'127.0.0.1',port:8000});
  console.log('Inkcheck at http://127.0.0.1:' + port);
} else {
  try { await build.rebuild(); } finally { await build.dispose(); }
}
