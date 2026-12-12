import { parseArgs } from 'node:util';

export function siteOptions(args = process.argv.slice(2)) {
  const { values } = parseArgs({
    args,
    options: {
      input: { type: 'string', default: 'examples/profile.example.json' },
      'output-dir': { type: 'string', default: 'dist' }
    },
    allowPositionals: false
  });
  for (const [key, value] of Object.entries(values)) {
    if (!value.trim()) throw new Error(`--${key} requires a non-empty path.`);
  }
  return { input: values.input, outputDirectory: values['output-dir'] };
}
