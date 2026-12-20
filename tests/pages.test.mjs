import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { example, fixture, run, stage } from './helpers/site.mjs';

async function buildPages(site) {
  run('build-site.mjs', ['--input', site.input, '--output-dir', path.join(site.outputDirectory, 'demo')]);
  run('stage-project.mjs', [site.outputDirectory]);
  stage(site.outputDirectory);
}

test('Pages keeps the project indexable and the synthetic demo noindex', async (t) => {
  const site = await fixture(t);
  await buildPages(site);
  run('check-pages.mjs', site.args);
  const home = await fs.readFile(path.join(site.outputDirectory, 'index.html'), 'utf8');
  const demo = await fs.readFile(path.join(site.outputDirectory, 'demo/index.html'), 'utf8');
  assert.match(home, /content="index,follow"/);
  assert.match(home, /href="https:\/\/dkharlanau\.github\.io\/ai-cv-builder\/"/);
  assert.match(demo, /content="noindex,follow"/);
  assert.match(demo, /Fictional example profile/);
  assert.match(demo, /illustrative, not proof of real work/);
  const evidence = await fs.readFile(path.join(site.outputDirectory, 'demo/evidence/index.html'), 'utf8');
  for (const skill of example.skills) {
    const fragment = new URL(skill.evidenceUrl).hash.slice(1);
    assert.ok(evidence.includes(`id="${fragment}"`));
    assert.ok(demo.includes(skill.evidenceUrl));
  }
  assert.match(evidence, /Fictional examples/);
  assert.match(evidence, /content="noindex,follow"/);
  assert.match(demo, /href="https:\/\/example\.com\/"/);
  stage(site.outputDirectory);
  assert.equal(await fs.readFile(path.join(site.outputDirectory, 'index.html'), 'utf8'), home);
  run('check-pages.mjs', site.args);
});

test('Pages verification rejects indexing the demo or including it in the sitemap', async (t) => {
  const site = await fixture(t);
  await buildPages(site);
  const demoPath = path.join(site.outputDirectory, 'demo/index.html');
  const demo = await fs.readFile(demoPath, 'utf8');
  await fs.writeFile(demoPath, demo.replace('noindex,follow', 'index,follow'));
  run('check-pages.mjs', site.args, 1);
  await fs.writeFile(demoPath, demo);
  const sitemapPath = path.join(site.outputDirectory, 'sitemap.xml');
  const sitemap = await fs.readFile(sitemapPath, 'utf8');
  await fs.writeFile(sitemapPath, sitemap.replace('</urlset>', '<url><loc>https://dkharlanau.github.io/ai-cv-builder/demo/</loc></url></urlset>'));
  assert.match(run('check-pages.mjs', site.args, 1).stderr, /sitemap/);
});

test('ARWP rejects an indexable foreign canonical without staging files', async (t) => {
  const profile = structuredClone(example);
  profile.review.indexable = true;
  const site = await fixture(t, profile);
  run('build-site.mjs', site.args);
  const file = path.join(site.outputDirectory, 'index.html');
  const before = await fs.readFile(file, 'utf8');
  assert.match(run('stage-arwp.mjs', [site.outputDirectory], 1).stderr, /canonical differs/);
  assert.equal(await fs.readFile(file, 'utf8'), before);
  await assert.rejects(fs.access(path.join(site.outputDirectory, 'ai/site-profile.json')), { code: 'ENOENT' });
});

test('Pages verification rejects missing integrations and modified publisher data', async (t) => {
  const site = await fixture(t);
  await buildPages(site);
  const file = path.join(site.outputDirectory, 'index.html');
  const html = await fs.readFile(file, 'utf8');
  for (const marker of ['id="arwp-profile-discovery"', 'data-goose-arwp-proof-mark="0.1"', '<!-- portfolio-consent-analytics -->']) {
    await fs.writeFile(file, html.replace(marker, ''));
    run('check-pages.mjs', site.args, 1);
  }
  await fs.writeFile(file, html);
  const publisherPath = path.join(site.outputDirectory, 'ai/site-profile.json');
  const publisher = JSON.parse(await fs.readFile(publisherPath, 'utf8'));
  publisher.canonicalUrl = 'https://example.com/wrong';
  await fs.writeFile(publisherPath, JSON.stringify(publisher));
  assert.match(run('check-pages.mjs', site.args, 1).stderr, /staged ARWP profile/);
});

test('analytics injection refuses an existing tag manager', async (t) => {
  const site = await fixture(t);
  run('build-site.mjs', site.args);
  const file = path.join(site.outputDirectory, 'index.html');
  const html = (await fs.readFile(file, 'utf8')).replace('</head>', '<script src="https://www.googletagmanager.com/gtm.js"></script></head>');
  await fs.writeFile(file, html);
  assert.match(run('inject-portfolio-analytics.mjs', [site.outputDirectory], 1).stderr, /Existing analytics/);
  assert.equal(await fs.readFile(file, 'utf8'), html);
});
