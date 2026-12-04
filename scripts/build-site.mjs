#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import { renderHtml, toJsonLd, validateProfile } from '../lib/profile.mjs';
import { readProject, renderProjectHtml } from '../lib/project.mjs';
import { siteOptions } from '../lib/cli.mjs';

try {
  const { input, outputDirectory } = siteOptions();
  const files = { '.nojekyll': '' };
  if (input) {
    const profile = JSON.parse(await fs.readFile(input, 'utf8'));
    const errors = validateProfile(profile);
    if (errors.length > 0) throw new Error(`Profile validation failed:\n${errors.map((error) => `- ${error}`).join('\n')}`);
    files['index.html'] = renderHtml(profile);
    files['profile.json'] = `${JSON.stringify(profile, null, 2)}\n`;
    files['profile.jsonld'] = `${JSON.stringify(toJsonLd(profile), null, 2)}\n`;
  } else {
    const project = await readProject();
    files['index.html'] = renderProjectHtml(project);
    files['project.jsonld'] = `${JSON.stringify(project, null, 2)}\n`;
  }

  await fs.mkdir(outputDirectory, { recursive: true });
  const entries = await fs.readdir(outputDirectory);
  const conflicting = input ? ['project.jsonld'] : ['profile.json', 'profile.jsonld'];
  if (conflicting.some((name) => entries.includes(name))) {
    throw new Error('Project and personal profile files need separate output directories. Use a fresh --output-dir or npm run clean for dist/.');
  }
  await Promise.all(Object.entries(files).map(([name, content]) => fs.writeFile(path.join(outputDirectory, name), content)));
  console.log(`Built ${input ? 'profile' : 'project'} site in ${outputDirectory}`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
