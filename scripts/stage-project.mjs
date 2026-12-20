import fs from 'node:fs/promises';
import path from 'node:path';

const root = new URL('../', import.meta.url);
const output = path.resolve(process.argv[2] || 'dist');
const adoption = JSON.parse(await fs.readFile(new URL('.arwp/adoption.json', root), 'utf8'));
const demo = path.join(output, 'demo');
const demoPath = path.join(demo, 'index.html');
let demoHtml = await fs.readFile(demoPath, 'utf8');
const notice = `<aside aria-label="About this example" data-synthetic-demo-notice style="margin:0 0 2rem;padding:1rem 1.15rem;border:1px solid #7eaa98;border-radius:.5rem;background:#e8f4ec;color:#173a2b;line-height:1.5"><strong>Fictional example profile.</strong> Alex Morgan, the organization and experience are invented for this demonstration. The linked work samples are illustrative, not proof of real work. <a href="../" style="color:#075b42">About this project</a></aside>`;
if (!demoHtml.includes('data-synthetic-demo-notice')) {
  if (!demoHtml.includes('  <main>')) throw new Error('Demo is missing its main element');
  demoHtml = demoHtml.replace('  <main>', `  <main>\n    ${notice}`);
}
await fs.mkdir(output, { recursive: true });
await fs.mkdir(path.join(demo, 'evidence'), { recursive: true });
await Promise.all([
  fs.copyFile(new URL('pages/index.html', root), path.join(output, 'index.html')),
  fs.copyFile(new URL('pages/demo-evidence.html', root), path.join(demo, 'evidence/index.html')),
  fs.writeFile(demoPath, demoHtml),
  fs.copyFile(path.join(demo, 'profile.json'), path.join(output, 'profile.json')),
  fs.copyFile(path.join(demo, 'profile.jsonld'), path.join(output, 'profile.jsonld')),
  fs.writeFile(path.join(output, '.nojekyll'), ''),
  fs.writeFile(path.join(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${adoption.site_url}</loc></url>\n</urlset>\n`)
]);
console.log(`Staged project page and sitemap in ${output}`);
