---
name: cv-profile-change
description: Change the AI-Ready CV Builder profile contract, validation or HTML/JSON-LD mappings while preserving consistent public representations. Use for adding or changing profile fields and fixing representation drift in this repository.
---

# Change a profile representation

Read the repository [AGENTS.md](../../../AGENTS.md) and the affected parts of [the profile contract](../../../docs/PROFILE-CONTRACT.md). This project has two different identities: the person's profile and the ARWP publisher description. A change to one does not automatically apply to the other.

## Trace the field

Locate its definition in `schema/profile.schema.json`, validation in `lib/profile.mjs`, example in `examples/profile.example.json`, and use in `renderHtml` / `toJsonLd`. The schema is documentation for consumers; the hand-written validator is what executes at runtime.

For a new field, decide from the request whether it is optional, its limits and unknown-field behavior, and whether it belongs in HTML, source JSON, JSON-LD, or several of these. Keep existing valid profiles working unless a breaking contract change is explicitly requested. Do not invent a Schema.org mapping or turn a user's claim into a verified credential; consult the primary specification if a new mapping is needed.

## Make the change coherent

- Update the schema, runtime validator and field semantics together. Keep schema versioning explicit when compatibility changes.
- Keep `profile.json` faithful to the source. Add JSON-LD output only through `toJsonLd`, so both copies use the same projection.
- Escape text and attributes through `escapeHtml`; preserve the `<` escaping inside the JSON-LD script. Try a realistic string with quotes, `&` and `</script>` when changing rendering.
- Keep the example synthetic and `review.indexable: false`. Leave private or unsupported fields outside the public contract.

## Verify the behavior

Add focused tests to `tests/profile.test.mjs` for accepted/rejected values and any new mapping. Use `tests/site.test.mjs` when the change affects generated files or CLI behavior; `tests/helpers/site.mjs` supplies temporary directories and command assertions.

Run the affected test file first, then `npm run verify`. If a failure concerns publisher identity or staging, read [deployment guidance](../../../docs/DEPLOYMENT.md) and the Pages tests before changing the exception for the synthetic demo. For visible layout changes, inspect the built HTML in a browser.

Report the resulting field behavior, compatibility impact and executed checks. Generated `dist/` is disposable; keep the source change as the deliverable.
