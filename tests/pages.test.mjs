import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import { fixture, root, run, stage } from './helpers/site.mjs';

const adoption = JSON.parse(await fs.readFile(path.join(root, '.arwp/adoption.json'), 'utf8'));

test('the default Pages build publishes the software and its author with no personal profile files', async (t) => {
  const site = await fixture(t);
  run('build-site.mjs', site.projectArgs);
  stage(site.outputDirectory);
  run('check-dist.mjs', site.projectArgs);
  const names = await fs.readdir(site.outputDirectory);
  assert.deepEqual(names.sort(), ['.nojekyll', 'ai', 'index.html', 'project.jsonld']);
  const file = path.join(site.outputDirectory, 'index.html');
  const first = await fs.readFile(file, 'utf8');
  const project = JSON.parse(await fs.readFile(path.join(site.outputDirectory, 'project.jsonld'), 'utf8'));
  assert.equal(project['@type'], 'SoftwareSourceCode');
  assert.equal(project.author['@type'], 'Person');
  assert.equal(project.url, adoption.site_url);
  assert.ok(first.includes(`<meta name="author" content="${project.author.name}">`));
  assert.ok(first.includes(`property="og:url" content="${project.url}"`));
  assert.match(first, /name="robots" content="index,follow"/);
  stage(site.outputDirectory);
  assert.equal(await fs.readFile(file, 'utf8'), first);
  await fs.copyFile(site.input, path.join(site.outputDirectory, 'profile.json'));
  assert.match(run('check-dist.mjs', site.projectArgs, 1).stderr, /personal profile files/);
});

test('switching build types preserves files in the previous output directory', async (t) => {
  const site = await fixture(t);
  run('build-site.mjs', site.args);
  assert.match(run('build-site.mjs', site.projectArgs, 1).stderr, /separate output directories/);
  run('check-dist.mjs', site.args);
  const projectArgs = ['--output-dir', path.join(site.directory, 'project')];
  run('build-site.mjs', projectArgs);
  assert.match(run('build-site.mjs', ['--input', site.input, ...projectArgs], 1).stderr, /separate output directories/);
  run('check-dist.mjs', projectArgs);
});
