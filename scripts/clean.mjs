#!/usr/bin/env node
import fs from 'node:fs/promises';

// Only this repository's generated directory; never accept arbitrary paths.
await fs.rm(new URL('../dist/', import.meta.url), { recursive: true, force: true });
console.log('Removed generated dist/');
