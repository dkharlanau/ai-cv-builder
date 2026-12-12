import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { example, fixture, root, run, stage } from './helpers/site.mjs';

const adoption = JSON.parse(await fs.readFile(path.join(root, '.arwp/adoption.json'), 'utf8'));

for (const canonical of [example.url, adoption.site_url]) {
  test(`Pages staging is repeatable and preserves profile identity: ${canonical}`, async (t) => {
    const profile = structuredClone(example);
    profile.url = canonical;
    profile.name = 'Alex & Morgan';
    profile.summary = 'Evidence & public work with literal $& text.';
    profile.review.indexable = canonical === adoption.site_url;
    const site = await fixture(t, profile);
    run('build-site.mjs', site.args);
    stage(site.outputDirectory);
    run('check-pages.mjs', site.args);
    const file = path.join(site.outputDirectory, 'index.html');
    const first = await fs.readFile(file, 'utf8');
    stage(site.outputDirectory);
    assert.equal(await fs.readFile(file, 'utf8'), first, 'staging twice must not duplicate or alter metadata');
    run('check-pages.mjs', site.args);
    if (canonical === adoption.site_url) {
      assert.match(first, /property="og:title" content="Alex &amp; Morgan/);
      assert.doesNotMatch(first, /&amp;amp;/);
      assert.match(first, /property="og:description" content="Evidence &amp; public work with literal \$&amp; text\."/);
    }
  });
}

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
  run('build-site.mjs', site.args);
  run('check-pages.mjs', site.args, 1);
  stage(site.outputDirectory);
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
