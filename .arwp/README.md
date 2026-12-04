# Agent-Ready Web Profile adoption

Start with the repository's governing instructions and `.arwp/adoption.json`. This is a publisher-authored adoption contract, not a ranking certification.

Audience: People implementing a public professional-profile publishing pipeline. Useful action: Inspect the generator, its schema and the public sources for its authorship.

## Sources and publication

- Canonical publication: https://dkharlanau.github.io/ai-cv-builder/
- Profile source: `docs/ai/site-profile.json`; public location: `ai/site-profile.json` under the canonical site base.
- Authoritative site source: `docs/ai/project.jsonld` and `lib/project.mjs`.
- Published directory: `dist`.
- Build evidence: `scripts/build-site.mjs; .github/workflows/pages.yml`.
- Product claims are bounded by `README.md`; CLI or source availability does not imply a hosted agent endpoint.

## Editorial experiment

How does the generator keep a supplied public profile consistent across HTML, JSON and JSON-LD?

Reuse the existing intent owner before adding a page. Link the source code and describe the limits of the implementation in visible HTML. Keep comparison criteria symmetric; state where another approach is a better fit.

The tactic IDs in the adoption contract resolve against [the ARWP corpus](https://github.com/dkharlanau/agent-ready-web-profile/blob/main/knowledge/discoverability-corpus.json). New tactics require evidence and a measurable product consequence.

## Validation and baseline

Validate the profile against [the ARWP v0.1 schema](https://github.com/dkharlanau/agent-ready-web-profile/blob/main/schema/site-profile.schema.json). For generated project sites, run `node scripts/stage-arwp.mjs <published-directory>` after building; the Pages workflow stages the same profile and discovery link into its artifact.

Check the exact emitted JSON and HTML before release. After an authorized release, verify the canonical live URL, HTTP status, profile link and response body. Record crawl eligibility, index status, search clicks/impressions, useful-action completion and independent AI citation separately. Missing observations remain unavailable; no score is a ranking promise.

The project page publishes software metadata. A personal CV requires an explicit input file.
