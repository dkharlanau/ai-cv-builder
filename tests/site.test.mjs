import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { example, fixture, run } from './helpers/site.mjs';

for (const indexable of [false, true]) {
  test(`build and check agree for indexable=${indexable} with HTML-sensitive data`, async (t) => {
    const profile = structuredClone(example);
    profile.url = 'https://example.com/profile?a=1&b=2';
    profile.name = 'Alex </script><script>alert("x")</script> & Morgan';
    profile.review.indexable = indexable;
    const site = await fixture(t, profile);
    run('build-site.mjs', [`--input=${site.input}`, `--output-dir=${site.outputDirectory}`]);
    run('check-dist.mjs', site.args);
    assert.deepEqual(JSON.parse(await fs.readFile(path.join(site.outputDirectory, 'profile.json'), 'utf8')), profile);
  });
}

test('invalid profile cannot create or overwrite a site', async (t) => {
  const profile = structuredClone(example);
  profile.review.publicDataOnly = false;
  const site = await fixture(t, profile);
  assert.match(run('build-site.mjs', site.args, 1).stderr, /publicDataOnly/);
  await assert.rejects(fs.access(site.outputDirectory), { code: 'ENOENT' });
});

test('malformed JSON and missing files fail with actionable errors', async (t) => {
  const site = await fixture(t);
  await fs.writeFile(site.input, '{broken');
  assert.match(run('build-site.mjs', site.args, 1).stderr, /JSON/);
  assert.match(run('validate-profile.mjs', [site.input], 1).stderr, /Unable to validate/);
  await fs.unlink(site.input);
  assert.match(run('build-site.mjs', site.args, 1).stderr, /ENOENT/);
});

for (const args of [['--input'], ['--output-dir='], ['--typo', 'dist'], ['unexpected.json']]) {
  test(`CLI rejects invalid arguments: ${args.join(' ')}`, () => {
    for (const script of ['build-site.mjs', 'check-dist.mjs', 'check-pages.mjs']) {
      assert.ok(run(script, args, 1).stderr.trim());
    }
  });
}

for (const filename of ['profile.json', 'profile.jsonld']) {
  test(`verification rejects stale ${filename}`, async (t) => {
    const site = await fixture(t);
    run('build-site.mjs', site.args);
    const file = path.join(site.outputDirectory, filename);
    const json = JSON.parse(await fs.readFile(file, 'utf8'));
    json.name = 'Stale identity';
    await fs.writeFile(file, JSON.stringify(json));
    assert.match(run('check-dist.mjs', site.args, 1).stderr, /must match/);
  });
}

test('verification rejects mismatched embedded JSON-LD', async (t) => {
  const site = await fixture(t);
  run('build-site.mjs', site.args);
  const file = path.join(site.outputDirectory, 'index.html');
  const html = await fs.readFile(file, 'utf8');
  await fs.writeFile(file, html.replace('"name":"Alex Morgan"', '"name":"Stale identity"'));
  assert.match(run('check-dist.mjs', site.args, 1).stderr, /embedded JSON-LD/);
});

test('verification rejects duplicate canonical, robots and embedded JSON-LD', async (t) => {
  const site = await fixture(t);
  run('build-site.mjs', site.args);
  const file = path.join(site.outputDirectory, 'index.html');
  const html = await fs.readFile(file, 'utf8');
  for (const tag of [
    '<link rel="canonical" href="https://example.com/">',
    '<meta name="robots" content="index,follow">',
    '<script type="application/ld+json">{}</script>'
  ]) {
    await fs.writeFile(file, html.replace('</head>', `${tag}</head>`));
    run('check-dist.mjs', site.args, 1);
  }
});
