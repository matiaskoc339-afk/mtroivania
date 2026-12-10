import { build } from 'esbuild';
import { readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import { basename, dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(project, 'dist', 'assets');
const mime = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
};
const data = async (file) =>
  'data:' +
  mime[extname(file)] +
  ';base64,' +
  (await readFile(join(root, file))).toString('base64');
const files = await readdir(root);
const artwork = {};
for (const file of files.filter((x) =>
  ['.png', '.svg', '.webp'].includes(extname(x))
))
  artwork[file] = await data(file);
const cssName = files.find((f) => f.endsWith('.css'));
let css = await readFile(join(root, cssName), 'utf8');
for (const original of new Set(
  [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1])
)) {
  const file = basename(original.replaceAll('"', '').replaceAll("'", ''));
  if (!files.includes(file)) continue;
  css = css.replaceAll(original, artwork[file] ?? (await data(file)));
}
const bundle = await build({
  entryPoints: [join(project, 'src/main.ts')],
  bundle: true,
  write: false,
  format: 'iife',
  minify: true,
  legalComments: 'inline',
  loader: { '.css': 'empty' },
  target: 'es2022',
});
const js = bundle.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const template = await readFile(join(project, 'index.html'), 'utf8');
const licenseRoot = join(project, 'docs', 'licencias');
const licenseText = (
  await Promise.all(
    (await readdir(licenseRoot)).map((file) =>
      readFile(join(licenseRoot, file), 'utf8')
    )
  )
).join('\n\n');
const html = template
  .replace('./assets/sigil.svg', artwork['sigil.svg'])
  .replace(
    '</head>',
    () =>
      '<style>' +
      css +
      '</style><script type="text/plain" id="licencias">' +
      licenseText.replace(/<\/script/gi, '<\\/script') +
      '</script></head>'
  )
  .replace(
    /<script type="module"[^>]+><\/script>/,
    () =>
      '<script>window.mortisArtwork=' +
      JSON.stringify(artwork) +
      '</script><script>' +
      js +
      '</script>'
  );
const target = resolve(
  process.argv[2] ?? join(project, 'dist', 'HELL-MORTIS.html')
);
await mkdir(dirname(target), { recursive: true });
await writeFile(target, html);
console.log(
  'Edición portátil creada · ' +
    (Buffer.byteLength(html) / 1024 / 1024).toFixed(1) +
    ' MiB'
);
