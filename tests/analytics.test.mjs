import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import { fixture, run } from './helpers/site.mjs';

async function browser(t, consent, storageUnavailable = false) {
  const site = await fixture(t);
  run('build-site.mjs', site.args);
  run('inject-portfolio-analytics.mjs', [site.outputDirectory]);
  const html = await fs.readFile(path.join(site.outputDirectory, 'index.html'), 'utf8');
  const requests = [];
  const storage = new Map(consent ? [['portfolio-analytics-consent-v1', consent]] : []);
  let bannerRemoved = false;
  const context = vm.createContext({
    window: {},
    document: {
      createElement: () => ({}),
      head: { appendChild: (script) => requests.push(script.src) },
      getElementById: () => bannerRemoved ? null : { remove: () => { bannerRemoved = true; } }
    },
    localStorage: {
      getItem: (key) => {
        if (storageUnavailable) throw new Error('Storage blocked');
        return storage.get(key) ?? null;
      },
      setItem: (key, value) => {
        if (storageUnavailable) throw new Error('Storage blocked');
        storage.set(key, value);
      }
    }
  });
  for (const [, script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) vm.runInContext(script, context);
  return { context, requests, storage, bannerRemoved: () => bannerRemoved };
}

test('analytics sends no request before consent; granting loads only once', async (t) => {
  const state = await browser(t);
  assert.deepEqual(state.requests, []);
  assert.equal(state.bannerRemoved(), false);
  state.context.window.portfolioAnalyticsConsent.grant();
  state.context.window.portfolioAnalyticsConsent.grant();
  assert.equal(state.requests.length, 1);
  assert.match(state.requests[0], /^https:\/\/www\.googletagmanager\.com\/gtag\/js\?id=G-/);
  assert.equal(state.storage.get('portfolio-analytics-consent-v1'), 'granted');
  assert.equal(state.bannerRemoved(), true);
});

test('denying analytics stores the choice without a request', async (t) => {
  const state = await browser(t);
  state.context.window.portfolioAnalyticsConsent.deny();
  assert.deepEqual(state.requests, []);
  assert.equal(state.storage.get('portfolio-analytics-consent-v1'), 'denied');
  assert.equal(state.bannerRemoved(), true);
});

for (const consent of ['granted', 'denied']) {
  test(`saved ${consent} consent is respected`, async (t) => {
    const state = await browser(t, consent);
    assert.equal(state.requests.length, consent === 'granted' ? 1 : 0);
    assert.equal(state.bannerRemoved(), true);
  });
}

test('blocked storage keeps analytics off until explicit consent', async (t) => {
  const state = await browser(t, undefined, true);
  assert.deepEqual(state.requests, []);
  state.context.window.portfolioAnalyticsConsent.grant();
  assert.equal(state.requests.length, 1);
});
