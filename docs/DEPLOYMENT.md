# Deploying the project or a personal profile

The default GitHub Pages build publishes the software project at `https://dkharlanau.github.io/ai-cv-builder/`. Its HTML embeds the same software and author metadata as `project.jsonld`.

## 1. Prepare the source

To build a personal profile, create a file using the [profile contract](PROFILE-CONTRACT.md).

- set `id` to a stable public identifier, commonly the canonical profile URL plus `#person`;
- set `url` to the exact HTTPS URL where `index.html` will be published;
- keep only public, inspectable identity and evidence links;
- remove confidential clients, internal project details and private contact data;
- leave `review.indexable` as `false` until the canonical deployment is live and reviewed.

For a GitHub project site, the canonical URL normally includes the repository path:

```text
https://ACCOUNT.github.io/REPOSITORY/
```

## 2. Build and verify

```bash
npm ci
npm run verify
```

`verify` validates the source, runs the test suite, rebuilds `dist/`, and confirms that the generated HTML, source JSON and JSON-LD agree. A successful build does not verify identity, employment or the relevance of an evidence link.

To build a personal profile, pass its path explicitly to both commands and use a separate output directory.

```bash
node scripts/build-site.mjs --input path/to/profile.json --output-dir public
node scripts/check-dist.mjs --input path/to/profile.json --output-dir public
```

## 3. Publish

The included Pages workflow deploys `dist/` from `main`. In a fork, enable GitHub Pages with **GitHub Actions** as the source. The workflow runs the same `npm run verify` gate before uploading the site.

After deployment, inspect the public project files.

```text
/
/project.jsonld
/ai/site-profile.json
```

The embedded JSON-LD must match the standalone project document. The former personal profile paths should return 404.

## 4. Review before indexing

Confirm that canonical and evidence URLs return the intended public resources, then update `review.lastReviewed`. Set `review.indexable` to `true` only for the canonical deployment and only when search indexing is wanted. Keep profile previews `noindex,follow`. The default software project page permits indexing with its own canonical URL.

## Optional discovery metadata

[Agent-Ready Web Profile](https://github.com/dkharlanau/agent-ready-web-profile) describes the project publisher. For a fork, update `.arwp/adoption.json` and `docs/ai/site-profile.json` to the correct canonical URL and public sources. For a project fork, also update `docs/ai/project.jsonld`. For a personal deployment, pass the same reviewed `--input` to the build and artifact checks and configure your own publisher metadata.
