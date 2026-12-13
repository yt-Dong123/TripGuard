import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const root = new URL('..', import.meta.url);
const read = file => readFile(new URL(file, root), 'utf8');
const assets = {};
for (const name of ['index.html', 'styles.css', 'features.css', 'glass.css', 'adapter.js', 'app.js']) {
  assets[`/${name}`] = await read(`dist/${name}`);
}
for (const name of ['styles.css', 'features.css', 'glass.css', 'adapter.js', 'app.js']) {
  const hash = createHash('sha256').update(assets[`/${name}`]).digest('hex').slice(0, 10);
  assets['/index.html'] = assets['/index.html'].replace(`/${name}"`, `/${name}?v=${hash}"`);
}
const hero = await readFile(new URL('dist/assets/hangzhou-hero.webp', root));
assets['/styles.css'] = assets['/styles.css'].replace('/assets/hangzhou-hero.webp', `data:image/webp;base64,${hero.toString('base64')}`);
for (const name of ['hangzhou-hero.webp','hangzhou-garden.webp','northeast-snow.webp','beijing-palace.webp','guilin-river.webp','jiuzhaigou-lake.webp','shanghai-bund.webp','dali-erhai.webp']) {
  const photo = await readFile(new URL(`dist/assets/${name}`, root));
  assets['/features.css'] = assets['/features.css'].replaceAll(`/assets/${name}`, `data:image/webp;base64,${photo.toString('base64')}`);
}
const source = await read('worker/index.js');
const output = source.replace('__TRIPGUARD_ASSETS__', JSON.stringify(assets));
const directory = new URL('dist/server/', root);
await mkdir(directory, { recursive: true });
await writeFile(new URL('index.js', directory), output);
console.log('TripGuard Worker built');
