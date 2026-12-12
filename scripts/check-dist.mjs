#!/usr/bin/env node
import { siteOptions } from '../lib/cli.mjs';
import { verifySite } from '../lib/site.mjs';

try {
  const options = siteOptions();
  await verifySite(options);
  console.log(`Verified generated profile site in ${options.outputDirectory}`);
} catch (error) {
  console.error(`Generated site verification failed: ${error.message}`);
  process.exitCode = 1;
}
