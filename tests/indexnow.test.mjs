import assert from 'node:assert/strict';
import test from 'node:test';
import { submitIndexNow } from '../scripts/submit-indexnow.mjs';

const key = '31ff0ffa67bc49f3bca0a4a719e30fa2';
const home = 'https://dkharlanau.github.io/ai-cv-builder/';
const html = `<title>AI-Ready CV Builder — Publish a portable professional profile</title><meta name="robots" content="index,follow"><link rel="canonical" href="${home}">`;

test('IndexNow sends only the live indexable project URL', async () => {
  let payload;
  const request = async (url, options) => {
    if (url === home) return new Response(html);
    if (url.endsWith(`${key}.txt`)) return new Response(key);
    payload = JSON.parse(options.body);
    return new Response(null, { status: 202 });
  };
  assert.equal(await submitIndexNow(request), 202);
  assert.deepEqual(payload.urlList, [home]);
  assert.equal(payload.keyLocation, `https://dkharlanau.github.io/${key}.txt`);
});

test('IndexNow refuses to submit while the old noindex demo is live', async () => {
  let posted = false;
  const request = async (url, options) => {
    if (options.method === 'POST') posted = true;
    return new Response(url === home ? '<meta name="robots" content="noindex,follow">' : key);
  };
  await assert.rejects(submitIndexNow(request), /not yet live/);
  assert.equal(posted, false);
});
