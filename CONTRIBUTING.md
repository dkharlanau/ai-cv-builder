# Development

The project is a dependency-free Node.js ESM static builder. Start with [AGENTS.md](AGENTS.md) when working through Codex. Product behavior and profile field semantics live in [README.md](README.md) and [the profile contract](docs/PROFILE-CONTRACT.md).

## Environment

Use Node 24 from `.nvmrc` with your existing version manager (`fnm use` or `nvm use`). Node 26 is also tested in CI. No API keys, Docker, database, global npm packages or network services are needed to build or test.

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
```

Keep `package-lock.json` committed even though there are no dependencies. `.editorconfig` defines two-space indentation and LF line endings. `npm run check` is a syntax and JSON check, not a formatter or a semantic linter.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run check` | Discover and check all `.mjs` and `.json` in maintained source directories; validate the example. |
| `npm test` | Run all unit and CLI integration tests using `node:test`. |
| `node --test tests/profile.test.mjs` | Target validation, projection and rendering. |
| `node --test tests/site.test.mjs` | Target CLI handling and representation consistency. |
| `node --test tests/pages.test.mjs tests/analytics.test.mjs` | Target publication staging, repeatability and consent behavior. |
| `npm run build` | Build the core HTML/JSON/JSON-LD into `dist/`. Does not remove unrelated output files. |
| `npm run check:dist` | Check the core artifact, including embedded JSON-LD and canonical/robots metadata. |
| `npm run build:pages` | Clean `dist/`, build, stage all Pages additions, then check the final artifact. |
| `npm run check:pages` | Check an already-built final Pages artifact. |
| `npm run verify` | Run source checks, all tests and `build:pages`; the same gate runs in CI and Pages. |
| `npm run clean` | Remove only this checkout's generated `dist/`. |

For a focused test by name, pass Node options before the test file:

```bash
node --test --test-name-pattern='embedded JSON-LD' tests/site.test.mjs
```

Tests create and remove their own OS temporary directories. They can run concurrently without touching the repository's `dist/`. Do not run multiple builds against the same output directory.

For longer runs, retain output locally and report its path:

```bash
mkdir -p .tmp
npm run verify > .tmp/verify.log 2>&1
```

## Source map

```text
examples/profile.example.json
  -> lib/profile.mjs: validateProfile
  -> scripts/build-site.mjs
       index.html        <- renderHtml, including embedded toJsonLd
       profile.json      <- source data
       profile.jsonld    <- toJsonLd
       .nojekyll
  -> scripts/stage-arwp.mjs       <- .arwp/adoption.json + docs/ai/site-profile.json
  -> scripts/inject-goose-proof-mark.mjs
  -> scripts/inject-portfolio-analytics.mjs
  -> scripts/check-pages.mjs      <- lib/site.mjs checks all profile representations
  -> GitHub Pages upload
```

`schema/profile.schema.json` documents the contract for editors and other consumers. The runtime uses the hand-written validator, so schema and code must be updated together. The builder performs no URL fetching or DNS checks; accepting a URL does not prove public accessibility or evidence quality.

ARWP, the Proof Mark and analytics are active publication integrations. The publisher profile is separate from the synthetic person profile. Their configuration and fork-specific adjustments are documented in [DEPLOYMENT.md](docs/DEPLOYMENT.md).

## Typical changes

For a profile field, use the repository skill [`cv-profile-change`](.agents/skills/cv-profile-change/SKILL.md). In Codex, a useful request is: “Используй $cv-profile-change: добавь необязательное поле …, сохрани совместимость с текущим примером и проверь все представления”.

For HTML or CSS, edit `renderHtml` in `lib/profile.mjs`, run the rendering tests and `npm run verify`, then open `dist/index.html` for a visual check. Keep evidence links and machine-readable representations accessible. The test suite validates generated content; it does not replace visual browser inspection.

For CLI or publication work, add regression coverage for the actual failure: invalid arguments, inconsistent representations, repeat staging, lost noindex or analytics without consent. Analytics tests execute the emitted JavaScript with a small browser API fixture; they do not contact Google Analytics.

For cleanup, check callers with `rg --hidden -g '!.git/**' -g '!dist/**'` before deleting. Generated files, dependency directories, local logs and secrets are ignored. Keep active examples, schemas, deployment sources and the lockfile.

## Troubleshooting and change review

- **Unsupported Node API:** check `node --version` and select `.nvmrc` before reinstalling anything.
- **Missing `dist/index.html`:** run `npm run build` for the core artifact or `npm run build:pages` for the publication artifact.
- **ARWP canonical mismatch:** compare `.arwp/adoption.json`, `docs/ai/site-profile.json` and the source profile. Preserve the deliberate noindex example exception; do not suppress the check.
- **Stale or duplicated output:** use `npm run build:pages`, which begins with a clean generated directory.
- **Custom source:** pass the same `--input` and `--output-dir` to both build and check commands; see [DEPLOYMENT.md](docs/DEPLOYMENT.md).

Before handing off a code change, run `npm run verify` and `git diff --check`, inspect the diff, and describe any contract or publication impact. CI exercises Node 24 and 26 on Linux. Local verification does not publish; a push to `main` triggers the Pages workflow.

The authoritative licensing terms are in [LICENSE](LICENSE). Keep package metadata and documentation consistent with that file.
