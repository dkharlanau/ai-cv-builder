#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { siteOptions } from '../lib/cli.mjs';
import { escapeHtml } from '../lib/profile.mjs';
import { verifySite } from '../lib/site.mjs';

try {
  const options = siteOptions();
  const { html: demo, source } = await verifySite({ ...options, outputDirectory: path.join(options.outputDirectory, 'demo') });
  assert.equal(source.review.indexable, false, 'the synthetic demo must remain noindex');
  const html = await fs.readFile(path.join(options.outputDirectory, 'index.html'), 'utf8');
  const root = new URL('../', import.meta.url);
  const adoption = JSON.parse(await fs.readFile(new URL('.arwp/adoption.json', root), 'utf8'));
  const publisher = JSON.parse(await fs.readFile(new URL(adoption.profile_source, root), 'utf8'));
  const staged = JSON.parse(await fs.readFile(path.join(options.outputDirectory, 'ai/site-profile.json'), 'utf8'));
  assert.equal(publisher.profileVersion, '0.1', 'ARWP profile version must remain supported');
  assert.equal(publisher.canonicalUrl, adoption.site_url, 'ARWP publisher identity must match adoption');
  assert.deepEqual(staged, publisher, 'staged ARWP profile must match its source');

  assert.match(html, /<meta name="robots" content="index,follow">/, 'project page must be indexable');
  assert.match(html, /<meta name="google-site-verification" content="[^"]+">/, 'project page must include Search Console verification');
  assert.equal([...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]*)"\s*>/g)].map((match) => match[1]).join(''), escapeHtml(publisher.canonicalUrl), 'project canonical must match publisher');
  assert.match(html, /href="\.\/demo\/"/, 'project page must link to the demo');
  assert.equal(demo.match(/data-synthetic-demo-notice/g)?.length, 1, 'demo must identify the fictional profile exactly once');
  const evidence = await fs.readFile(path.join(options.outputDirectory, 'demo/evidence/index.html'), 'utf8');
  assert.match(evidence, /<meta name="robots" content="noindex,follow">/, 'fictional evidence must remain noindex');
  for (const skill of source.skills) {
    const target = new URL(skill.evidenceUrl);
    assert.equal(`${target.origin}${target.pathname}`, new URL('demo/evidence/', publisher.canonicalUrl).href, 'demo skill must link to the staged sample');
    assert.ok(target.hash && evidence.includes(`id="${target.hash.slice(1)}"`), 'each demo skill must have a matching sample section');
  }
  assert.doesNotMatch(html, /schema\.org\/.*Person|<script type="application\/ld\+json">/, 'project page must not identify the fictional person');
  assert.equal(demo.match(/<!-- portfolio-consent-analytics -->/g)?.length, 1, 'demo must have one analytics block');
  for (const name of ['profile.json', 'profile.jsonld']) {
    assert.equal(await fs.readFile(path.join(options.outputDirectory, name), 'utf8'), await fs.readFile(path.join(options.outputDirectory, 'demo', name), 'utf8'), `legacy ${name} must match demo`);
  }
  await fs.access(path.join(options.outputDirectory, '.nojekyll'));
  const sitemap = await fs.readFile(path.join(options.outputDirectory, 'sitemap.xml'), 'utf8');
  const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
  assert.deepEqual(locations, [publisher.canonicalUrl], 'sitemap must contain only the indexable project page');

  const discovery = [...html.matchAll(/<link\b[^>]*\bid="arwp-profile-discovery"[^>]*>/g)];
  assert.equal(discovery.length, 1, 'HTML must have exactly one ARWP discovery link');
  assert.ok(discovery[0][0].includes(`href="${escapeHtml(new URL('ai/site-profile.json', publisher.canonicalUrl).href)}"`), 'ARWP discovery URL must match the publisher');
  assert.equal(html.match(/data-goose-arwp-proof-mark="0.1"/g)?.length, 1, 'HTML must have exactly one Proof Mark');
  assert.match(html, /data-arwp-coverage="partial"/);
  assert.equal(html.match(/<!-- portfolio-consent-analytics -->/g)?.length, 1, 'HTML must have exactly one analytics block');
  assert.equal(html.match(/googletagmanager\.com\/gtag\/js/g)?.length, 1, 'HTML must have exactly one consent-gated analytics loader');
  assert.equal(html.match(/id="portfolio-analytics-consent"/g)?.length, 1, 'HTML must have exactly one consent banner');
  console.log(`Verified final Pages artifact in ${options.outputDirectory}`);
} catch (error) {
  console.error(`Pages verification failed: ${error.message}`);
  process.exitCode = 1;
}
