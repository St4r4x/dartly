// Construit le site dans dist/ : npm run build:web
// L'adresse vient de WEB_BASE, /dartly par défaut comme sur GitHub Pages.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const OUT = 'dist';
const BASE = process.env.WEB_BASE ?? '/dartly';

execFileSync('npx', ['expo', 'export', '--platform', 'web', '--output-dir', OUT, '--clear'], {
  stdio: 'inherit',
  env: { ...process.env, WEB_BASE: BASE },
});

// Expo place ses scripts sous BASE, mais laisse telles quelles les adresses écrites dans public/index.html.
const index = join(OUT, 'index.html');
const page = readFileSync(index, 'utf8').replaceAll(/(["'(])\/(?=(?:manifest\.json|icons\/|sw\.js|["']))/g, `$1${BASE}/`);
writeFileSync(index, page);
// GitHub Pages sert cette page pour les adresses qui ne sont pas des fichiers, comme /dartly/progress.
copyFileSync(index, join(OUT, '404.html'));

// Le nom de ces fichiers change avec leur contenu : la liste suffit à reconnaître une version.
const files = readdirSync(OUT, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => relative(OUT, join(entry.parentPath, entry.name)).split(sep).join('/'))
  .filter((name) => name.startsWith('_expo/') || name.startsWith('assets/'))
  .sort()
  // Même écriture que dans un navigateur, qui garde les crochets de [id].js : le cache compare les adresses telles quelles.
  .map((name) => new URL(`${BASE}/${name}`, 'https://site').pathname);
const version = createHash('sha256').update(page).update(files.join()).digest('hex').slice(0, 12);

const values = { __PAGE__: page, __FILES__: files, __VERSION__: version };
const worker = readFileSync(new URL('service-worker.js', import.meta.url), 'utf8')
  .replace(/^\/\* global .*\n/, '')
  .replaceAll(/__(PAGE|FILES|VERSION)__/g, (name) => JSON.stringify(values[name]));
writeFileSync(join(OUT, 'sw.js'), worker);
console.log(`Site prêt dans ${OUT}/ : version ${version}, ${files.length} fichiers gardés hors ligne.`);
