---
title: "Relationship intelligence extraction shape"
tags: [conventions, ai, schema]
keywords: [artifact-analysis, observations, suggested-entities, response-hints, relationship-ideas]
created: 2026-03-02
updated: 2026-03-02
source: "src/lib/artifact-analysis.ts"
---

# Summary

Artifact analysis output is normalized into a strict JSON shape so downstream DB writes and MCP retrieval remain stable.

# Details

- Parser entrypoint: `parseArtifactAnalysis` in `/Users/johnqian/Development/keep/src/lib/artifact-analysis.ts`.
- Required extraction arrays:
- `observations`: one compact idea per row.
- `referencedEntities`: existing entity candidates with confidence.
- `suggestedEntities`: not-yet-present entities worth adding.
- Metadata fields included for direct user value:
- `relationshipIdeas`: concrete ways to add value to contacts.
- `responseHints`: context snippets useful for drafting replies.
- Normalization rules:
- social platform canonicalization (e.g., Twitter -> `x`).
- dedupe `referencedEntities` by slug.
- dedupe `suggestedEntities` by `(kind, lower(name))`.

# Implications / How to use

- Any future extraction prompt changes should preserve this shape, then update parser + tests first.
- Add parser tests before changing normalization behavior.

# References

- `/Users/johnqian/Development/keep/src/lib/artifact-analysis.ts`
- `/Users/johnqian/Development/keep/tests/artifact-analysis.test.ts`
