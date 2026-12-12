# Deploying a profile

This repository publishes a synthetic, noindex demonstration. The person profile uses `https://example.com/`; the publisher metadata describes `https://dkharlanau.github.io/ai-cv-builder/`. These identities deliberately differ.

## Local artifact

Use Node 24 from `.nvmrc`:

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
```

`verify` runs source checks and tests, deletes the generated `dist/`, builds the profile, applies all publisher additions, then verifies the final artifact. `npm run build:pages` repeats only the clean build, staging and artifact checks. Neither command deploys anything or contacts the analytics service.

The order is defined once in `package.json`:

1. Build `index.html`, `profile.json`, `profile.jsonld` and `.nojekyll`.
2. Stage `docs/ai/site-profile.json` as `ai/site-profile.json` and add its discovery link.
3. Add the Goose ARWP Proof Mark with partial scope.
4. Add the existing consent-aware portfolio analytics.
5. Verify the person representations, publisher data, discovery link and single instances of the additions.

The default example retains `noindex,follow` and its example.com canonical. In `.arwp/adoption.json`, `release_state: local_only` permits this synthetic noindex exception; it does not prevent the GitHub workflow from running. An indexable person profile must have the same canonical URL as the publisher for ARWP staging to succeed.

## Prepare a real profile or fork

Copy `examples/profile.example.json` and edit the copy:

- Set `id` to a stable public identifier, commonly the canonical URL plus `#person`.
- Set `url` to the exact HTTPS page URL. A GitHub project site normally includes the repository path: `https://ACCOUNT.github.io/REPOSITORY/`.
- Use public identity and evidence links; omit private contacts, confidential clients and internal project details.
- Keep `review.indexable: false` until the canonical deployment and public claims have been reviewed.

Build and check a custom core profile with identical arguments:

```bash
node scripts/build-site.mjs --input path/to/profile.json --output-dir .tmp/profile-preview
node scripts/check-dist.mjs --input path/to/profile.json --output-dir .tmp/profile-preview
```

The core builder writes only its four files and does not clean a custom output directory. Use a fresh directory to avoid carrying old artifacts into a deployment. `npm run clean` only removes this repository's `dist/`.

To adopt the full Pages pipeline in a fork:

- Update the source input in the `build` command and the `--input` passed to `check:dist` / `check:pages` in `package.json`. Keep the reference example for tests.
- Update `.arwp/adoption.json` and `docs/ai/site-profile.json` together: publisher identity, canonical URL, public source links and release state must describe the fork. For a real profile, replace `local_only` with a state describing your publication; this removes the synthetic mismatch exception.
- Review the owner-specific favicon and site name in `scripts/stage-arwp.mjs`.
- Set your own `measurementId` in `scripts/inject-portfolio-analytics.mjs`, or deliberately remove the analytics stage and its corresponding checks/tests. The current ID belongs to the existing portfolio. The loader runs only after new or previously saved consent.
- Keep or deliberately remove the Proof Mark stage and corresponding checks. The current mark says partial scope; it does not certify the person or guarantee discoverability.

For portable output without these integrations, use the core build and `check:dist`, and adapt the workflow to upload that checked artifact.

## Publish and inspect

`.github/workflows/pages.yml` runs `npm run verify` and uploads `dist/` on a push to `main` or a manual workflow dispatch. `.github/workflows/ci.yml` runs the same verification for pull requests and main pushes on Node 24 and 26. In a fork, choose GitHub Actions as the Pages source.

After an authorized deployment, inspect these public resources:

```text
/
/profile.json
/profile.jsonld
/ai/site-profile.json
```

Check that the HTML's embedded JSON-LD equals the standalone file, that canonical and robots metadata still match the input, and that discovery points to the intended publisher. Confirm the evidence links work without privileged access. Local verification checks generated content, not live HTTP status, DNS, identity, indexing or claims.

Update `review.lastReviewed` after reviewing the actual public profile. Set `review.indexable: true` only when indexing is wanted for that canonical deployment. Keep examples and previews noindex.

The ARWP adoption file also retains publisher-maintained editorial and measurement metadata. It is not a substitute for runtime checks, and missing search or citation observations are not proof of ranking or recommendations.
