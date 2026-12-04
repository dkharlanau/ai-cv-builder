import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { escapeHtml, toJsonLd, validateProfile } from './profile.mjs';
import { readProject } from './project.mjs';

export async function verifySite({ input, outputDirectory }) {
  const jsonLdFile = input ? 'profile.jsonld' : 'project.jsonld';
  const [html, jsonLdText, entries] = await Promise.all([
    fs.readFile(path.join(outputDirectory, 'index.html'), 'utf8'),
    fs.readFile(path.join(outputDirectory, jsonLdFile), 'utf8'),
    fs.readdir(outputDirectory)
  ]);
  assert.ok(entries.includes('.nojekyll'), 'site must include .nojekyll');
  const source = input ? JSON.parse(await fs.readFile(input, 'utf8')) : await readProject();
  let projection = source;
  if (input) {
    assert.deepEqual(validateProfile(source), [], 'source profile must remain valid');
    const published = JSON.parse(await fs.readFile(path.join(outputDirectory, 'profile.json'), 'utf8'));
    assert.deepEqual(published, source, 'published profile.json must match the source exactly');
    assert.ok(!entries.includes('project.jsonld'), 'profile output contains project metadata');
    assert.match(html, /href="\.\/profile\.json"/);
    projection = toJsonLd(source);
  } else {
    assert.ok(!entries.includes('profile.json') && !entries.includes('profile.jsonld'), 'project output contains personal profile files');
    assert.equal(source['@type'], 'SoftwareSourceCode');
    assert.equal(source.author['@type'], 'Person');
    assert.ok(html.includes(`<meta name="author" content="${escapeHtml(source.author.name)}">`), 'project author must match the source');
  }
  assert.deepEqual(JSON.parse(jsonLdText), projection, `published ${jsonLdFile} must match its source`);
  assert.ok(html.includes(`href="./${jsonLdFile}"`), `HTML must link to ${jsonLdFile}`);

  const canonicals = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"\s*>/g)];
  assert.deepEqual(canonicals.map((match) => match[1]), [escapeHtml(source.url)], 'HTML must have exactly one matching canonical URL');
  const robots = [...html.matchAll(/<meta\s+name="robots"\s+content="([^"]*)"\s*>/g)];
  const indexable = input ? source.review.indexable : true;
  assert.deepEqual(robots.map((match) => match[1]), [indexable ? 'index,follow' : 'noindex,follow'], 'HTML robots must match the source');

  const embedded = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(embedded.length, 1, 'HTML must embed exactly one JSON-LD document');
  assert.deepEqual(JSON.parse(embedded[0][1]), projection, `embedded JSON-LD must match ${jsonLdFile}`);
  return { source, html };
}
