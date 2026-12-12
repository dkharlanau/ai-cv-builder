#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { siteOptions } from '../lib/cli.mjs';
import { escapeHtml } from '../lib/profile.mjs';
import { verifySite } from '../lib/site.mjs';

try {
  const options = siteOptions();
  const { html } = await verifySite(options);
  const root = new URL('../', import.meta.url);
  const adoption = JSON.parse(await fs.readFile(new URL('.arwp/adoption.json', root), 'utf8'));
  const publisher = JSON.parse(await fs.readFile(new URL(adoption.profile_source, root), 'utf8'));
  const staged = JSON.parse(await fs.readFile(path.join(options.outputDirectory, 'ai/site-profile.json'), 'utf8'));
  assert.equal(publisher.profileVersion, '0.1', 'ARWP profile version must remain supported');
  assert.equal(publisher.canonicalUrl, adoption.site_url, 'ARWP publisher identity must match adoption');
  assert.deepEqual(staged, publisher, 'staged ARWP profile must match its source');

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
