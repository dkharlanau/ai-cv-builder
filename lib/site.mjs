import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { escapeHtml, toJsonLd, validateProfile } from './profile.mjs';

export async function verifySite({ input, outputDirectory }) {
  const [sourceText, html, profileText, jsonLdText] = await Promise.all([
    fs.readFile(input, 'utf8'),
    fs.readFile(path.join(outputDirectory, 'index.html'), 'utf8'),
    fs.readFile(path.join(outputDirectory, 'profile.json'), 'utf8'),
    fs.readFile(path.join(outputDirectory, 'profile.jsonld'), 'utf8'),
    fs.access(path.join(outputDirectory, '.nojekyll'))
  ]);

  const source = JSON.parse(sourceText);
  assert.deepEqual(validateProfile(source), [], 'source profile must remain valid');
  const projection = toJsonLd(source);
  assert.deepEqual(JSON.parse(profileText), source, 'published profile.json must match the source exactly');
  assert.deepEqual(JSON.parse(jsonLdText), projection, 'published profile.jsonld must match the conservative projection');

  const canonicals = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"\s*>/g)];
  assert.deepEqual(canonicals.map((match) => match[1]), [escapeHtml(source.url)], 'HTML must have exactly one matching canonical URL');
  const robots = [...html.matchAll(/<meta\s+name="robots"\s+content="([^"]*)"\s*>/g)];
  assert.deepEqual(robots.map((match) => match[1]), [source.review.indexable ? 'index,follow' : 'noindex,follow'], 'HTML robots must match the source');
  assert.match(html, /href="\.\/profile\.json"/);
  assert.match(html, /href="\.\/profile\.jsonld"/);

  const embedded = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.equal(embedded.length, 1, 'HTML must embed exactly one JSON-LD document');
  assert.deepEqual(JSON.parse(embedded[0][1]), projection, 'embedded JSON-LD must match profile.jsonld');
  return { source, html };
}
