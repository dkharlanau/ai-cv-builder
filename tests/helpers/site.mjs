import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('../../', import.meta.url));
export const example = JSON.parse(await fs.readFile(path.join(root, 'examples/profile.example.json'), 'utf8'));

export function run(script, args = [], expectedStatus = 0) {
  const result = spawnSync(process.execPath, [path.join(root, 'scripts', script), ...args], {
    cwd: root,
    encoding: 'utf8',
    timeout: 10_000
  });
  assert.equal(result.status, expectedStatus, `${script}: ${result.error?.message || result.stderr || result.stdout}`);
  return result;
}

export async function fixture(t, profile = example) {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'ai-cv-builder-'));
  t.after(() => fs.rm(directory, { recursive: true, force: true }));
  const input = path.join(directory, 'input.json');
  const outputDirectory = path.join(directory, 'site');
  await fs.writeFile(input, JSON.stringify(profile));
  const args = ['--input', input, '--output-dir', outputDirectory];
  return { directory, input, outputDirectory, args };
}

export function stage(outputDirectory) {
  for (const script of ['stage-arwp.mjs', 'inject-goose-proof-mark.mjs', 'inject-portfolio-analytics.mjs']) {
    run(script, [outputDirectory]);
  }
}
