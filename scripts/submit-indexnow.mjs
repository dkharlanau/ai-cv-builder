#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

const url = 'https://dkharlanau.github.io/ai-cv-builder/';
const key = '31ff0ffa67bc49f3bca0a4a719e30fa2';
const keyLocation = `https://dkharlanau.github.io/${key}.txt`;

export async function submitIndexNow(request = fetch) {
  const options = { signal: AbortSignal.timeout(15000), redirect: 'error' };
  const [page, keyFile] = await Promise.all([request(url, options), request(keyLocation, options)]);
  if (!page.ok || !keyFile.ok) throw new Error(`Live page or key unavailable (page ${page.status}, key ${keyFile.status}).`);
  const [html, publishedKey] = await Promise.all([page.text(), keyFile.text()]);
  if (publishedKey.trim() !== key) throw new Error('Published IndexNow key does not match.');
  if (!html.includes('<meta name="robots" content="index,follow">') ||
      !html.includes(`<link rel="canonical" href="${url}">`) ||
      !html.includes('AI-Ready CV Builder — Publish a portable professional profile')) {
    throw new Error('The indexable project page is not yet live; no URL was submitted.');
  }
  const response = await request('https://api.indexnow.org/indexnow', {
    ...options,
    method: 'POST',
    headers: { 'content-type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'dkharlanau.github.io', key, keyLocation, urlList: [url] })
  });
  if (![200, 202].includes(response.status)) throw new Error(`IndexNow rejected the submission (HTTP ${response.status}): ${(await response.text()).slice(0, 500)}`);
  return response.status;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const status = await submitIndexNow();
    console.log(`IndexNow HTTP ${status}: ${status === 202 ? 'received; key validation pending' : 'received'}. Indexing is not guaranteed.`);
  } catch (error) {
    console.error(`IndexNow submission failed: ${error.message}`);
    process.exitCode = 1;
  }
}
