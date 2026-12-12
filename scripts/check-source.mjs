#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const directories = ['lib', 'scripts', 'tests', 'schema', 'examples', 'docs', '.arwp'];
const files = ['package.json', 'package-lock.json'];

for (const directory of directories) {
  const entries = await fs.readdir(path.join(root, directory), { recursive: true, withFileTypes: true });
  for (const entry of entries) {
    if (entry.isFile() && /\.(mjs|json)$/.test(entry.name)) {
      files.push(path.relative(root, path.join(entry.parentPath, entry.name)));
    }
  }
}

let failures = 0;
for (const file of files.sort()) {
  const absolute = path.join(root, file);
  if (file.endsWith('.mjs')) {
    const result = spawnSync(process.execPath, ['--check', absolute], { encoding: 'utf8' });
    if (result.status !== 0) {
      console.error(result.error?.message || result.stderr || `Syntax check failed: ${file}`);
      failures += 1;
    }
  } else {
    try {
      JSON.parse(await fs.readFile(absolute, 'utf8'));
    } catch (error) {
      console.error(`${file}: ${error.message}`);
      failures += 1;
    }
  }
}
console.log(`Checked syntax of ${files.length} JavaScript/JSON files; failures=${failures}`);
process.exitCode = failures ? 1 : 0;
