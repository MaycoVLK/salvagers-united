// Mise en ligne (lancé par Vercel, voir vercel.json) : le site est copié dans dist/, scripts et styles compactés.
// Le dépôt reste lisible, rien n'est regroupé ni renommé : mêmes fichiers, mêmes noms globaux, environ 20 % de moins à télécharger.
// En local : node build.js, puis servir dist/. Un fichier impossible à compacter est copié tel quel.
const fs = require('fs'), path = require('path'), { transform } = require('esbuild');
const OUT = path.join(__dirname, 'dist');
const SKIP = new Set(['api', 'node_modules', 'dist', 'package.json', 'package-lock.json', 'vercel.json', 'build.js']
  .concat(fs.readFileSync(path.join(__dirname, '.vercelignore'), 'utf8').split(/\r?\n/).filter(Boolean)));
async function put(from, to) {
  const ext = path.extname(from).slice(1);
  if ((ext === 'js' || ext === 'css') && !from.includes(path.sep + 'vendor' + path.sep)) {
    try {
      const src = fs.readFileSync(from, 'utf8');
      const opt = ext === 'js' ? { loader: 'js', minify: true } : { loader: 'css', minifyWhitespace: true };
      const r = await transform(src, { ...opt, charset: 'utf8', legalComments: 'none' });
      fs.writeFileSync(to, r.code); return [src.length, r.code.length];
    } catch (e) { console.warn('copié tel quel :', path.basename(from), e.message); }
  }
  fs.copyFileSync(from, to); return [0, 0];
}
async function walk(dir, out, top) {
  fs.mkdirSync(out, { recursive: true }); let a = 0, b = 0;
  for (const f of fs.readdirSync(dir, { withFileTypes: true })) {
    if (f.name[0] === '.' || (top && SKIP.has(f.name))) continue;
    const from = path.join(dir, f.name), to = path.join(out, f.name), r = f.isDirectory() ? await walk(from, to) : await put(from, to);
    a += r[0]; b += r[1];
  }
  return [a, b];
}
fs.rmSync(OUT, { recursive: true, force: true });
walk(__dirname, OUT, true).then(r => console.log('scripts et styles :', Math.round(r[0] / 1024), 'Ko ->', Math.round(r[1] / 1024), 'Ko'));
