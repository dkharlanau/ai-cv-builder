# Deploying a profile

The Pages artifact has an indexable project page at `https://dkharlanau.github.io/ai-cv-builder/` and a synthetic, noindex demonstration at `/ai-cv-builder/demo/`. The fictional person profile retains its `https://example.com/` canonical; publisher metadata describes the project page.

## Local artifact

Use Node 24 from `.nvmrc`:

```bash
npm ci --ignore-scripts --no-audit --no-fund
npm run verify
```

`verify` runs source checks and tests, deletes the generated `dist/`, builds the profile, applies all publisher additions, then verifies the final artifact. `npm run build:pages` repeats only the clean build, staging and artifact checks. Neither command deploys anything or contacts the analytics service.

The order is defined once in `package.json`:

1. Build the profile under `demo/`, then stage the project homepage, root `.nojekyll`, sitemap and legacy root copies of the profile JSON files.
2. Stage `docs/ai/site-profile.json` as `ai/site-profile.json` and add its discovery link.
3. Add the Goose ARWP Proof Mark with partial scope.
4. Add the existing consent-aware portfolio analytics.
5. Verify the person representations, publisher data, discovery link and single instances of the additions.

The default example retains `noindex,follow` and its example.com canonical. The demo has a visible fictional-profile notice and links to noindex illustrative work samples under `demo/evidence/`. The example evidence URLs point to this project deployment; forks should replace them. The homepage canonical matches the publisher metadata. The `local_only` release state does not prevent the GitHub workflow from running. The Pages check requires the example to remain noindex.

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

- The Pages pipeline is tailored to this project and always requires its demo to remain noindex. For a real profile, use the core build and `check:dist`, adapt the workflow, and keep the reference example for tests.
- Update `.arwp/adoption.json` and `docs/ai/site-profile.json` together: publisher identity, canonical URL, public source links and release state must describe the fork. Update `pages/index.html` and the sitemap accordingly, or use a separate profile-only workflow.
- Review the owner-specific favicon and site name in `scripts/stage-arwp.mjs`.
- Set your own `measurementId` in `scripts/inject-portfolio-analytics.mjs`, or deliberately remove the analytics stage and its corresponding checks/tests. The current ID belongs to the existing portfolio. The loader runs only after new or previously saved consent.
- Keep or deliberately remove the Proof Mark stage and corresponding checks. The current mark says partial scope; it does not certify the person or guarantee discoverability.

For portable output without these integrations, use the core build and `check:dist`, and adapt the workflow to upload that checked artifact.

## Publish and inspect

`.github/workflows/pages.yml` runs `npm run verify` and uploads `dist/` on a push to `main` or a manual workflow dispatch. `.github/workflows/ci.yml` runs the same verification for pull requests and main pushes on Node 24 and 26. In a fork, choose GitHub Actions as the Pages source.

After an authorized deployment, inspect these public resources:

```text
/
/demo/
/demo/profile.json
/demo/profile.jsonld
/demo/evidence/
/sitemap.xml
/ai/site-profile.json
```

Check the project page is indexable with its own canonical, the demo remains noindex with its example.com canonical, the demo HTML's embedded JSON-LD equals the standalone file, and discovery points to the publisher. Root profile JSON URLs are retained as copies for existing links. Confirm the evidence links work without privileged access. Local verification checks generated content, not live HTTP status, DNS, identity, indexing or claims.

Update `review.lastReviewed` after reviewing the actual public profile. Set `review.indexable: true` only when indexing is wanted for that canonical deployment. Keep examples and previews noindex.

The ARWP adoption file also retains publisher-maintained editorial and measurement metadata. It is not a substitute for runtime checks, and missing search or citation observations are not proof of ranking or recommendations.

## Search Console and IndexNow

The sitemap contains only the indexable project homepage. The host-level `robots.txt` belongs to the separate root site; a project-subdirectory `robots.txt` would not apply. After deployment, add and verify the URL-prefix property `https://dkharlanau.github.io/ai-cv-builder/` in [Google Search Console](https://search.google.com/search-console), or use a verified parent property. The homepage includes the HTML verification tag offered to the current owner account; after deployment, select HTML tag and verify ownership. Keep that tag published to retain verification. Forks must replace it with their own verification method. Submit `https://dkharlanau.github.io/ai-cv-builder/sitemap.xml`, then use URL Inspection to test the homepage and request indexing. Inspect `/demo/` separately to confirm its noindex. Search Console access and verification are not configured by this repository.

After the indexable homepage is deployed and changed, notify IndexNow once:

```bash
node scripts/submit-indexnow.mjs
```

The command checks the live homepage's indexability and canonical, and verifies the existing host-level key before submitting only the project URL. It does not submit the demo. The key is hosted by the separate root site, so this command depends on that file remaining available; forks must supply their own host and key. HTTP 200 means received, and 202 means received with key validation pending; neither promises crawling or indexing. There is no automatic submission on every build.
