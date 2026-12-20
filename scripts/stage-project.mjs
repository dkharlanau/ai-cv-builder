import fs from 'node:fs/promises';
import path from 'node:path';

const root = new URL('../', import.meta.url);
const output = path.resolve(process.argv[2] || 'dist');
const adoption = JSON.parse(await fs.readFile(new URL('.arwp/adoption.json', root), 'utf8'));
const demo = path.join(output, 'demo');
await fs.access(path.join(demo, 'index.html'));
await fs.mkdir(output, { recursive: true });
await Promise.all([
  fs.copyFile(new URL('pages/index.html', root), path.join(output, 'index.html')),
  fs.copyFile(path.join(demo, 'profile.json'), path.join(output, 'profile.json')),
  fs.copyFile(path.join(demo, 'profile.jsonld'), path.join(output, 'profile.jsonld')),
  fs.writeFile(path.join(output, '.nojekyll'), ''),
  fs.writeFile(path.join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${adoption.site_url}</loc></url>\n</urlset>\n`)
]);
console.log(`Staged project page and sitemap in ${output}`);
