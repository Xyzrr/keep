---
title: "Local dev and Render deploy runbook"
tags: [runbook, deploy, render]
keywords: [bun, db:migrate, trigger.dev, render.yaml]
created: 2026-03-02
updated: 2026-03-02
source: "render.yaml"
---

# Summary

Keep runs locally with Bun and deploys to Render as a Bun web service, with Trigger.dev handling async artifact processing.

# Details

- Local setup:
- `bun install`
- `bun run db:migrate`
- `bun run dev`
- Full validation suite:
- `bun run check` (TypeScript + tests)
- Trigger.dev task ops:
- `bun run trigger:dev`
- `bun run trigger:deploy`
- MCP server:
- `bun run mcp`
- Render start command in `/Users/johnqian/Development/keep/render.yaml`:
- `bun run db:migrate && bun run start`

# Implications / How to use

- Production DB schema updates are coupled to startup migration command.
- If startup fails, check migration state and required env vars first.

# References

- `/Users/johnqian/Development/keep/render.yaml`
- `/Users/johnqian/Development/keep/README.md`
- `/Users/johnqian/Development/keep/package.json`
