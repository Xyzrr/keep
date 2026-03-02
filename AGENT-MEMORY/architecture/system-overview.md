---
title: "Keep system overview"
tags: [architecture, keep, dataflow]
keywords: [bun, hono, drizzle, neon, r2, trigger.dev, mcp]
created: 2026-03-02
updated: 2026-03-02
source: "README.md"
---

# Summary

Keep is a Bun + TypeScript relationship-memory app with a read-only CRM UI, artifact ingestion, AI-derived observations, and an MCP server for agent access.

# Details

- Runtime/server: Bun + Hono (`/Users/johnqian/Development/keep/src/index.ts`).
- Data store: Neon Postgres via Drizzle (`/Users/johnqian/Development/keep/src/db/schema.ts`).
- File storage: Cloudflare R2 (`/Users/johnqian/Development/keep/src/lib/r2.ts`).
- Async processing: Trigger.dev task `process-artifact` (`/Users/johnqian/Development/keep/src/trigger/process-artifact.ts`).
- AI extraction + embeddings: OpenAI chat + embeddings (`/Users/johnqian/Development/keep/src/lib/artifact-agent.ts`).
- Agent interface: MCP stdio server with tools for entity/context/semantic observation retrieval (`/Users/johnqian/Development/keep/src/mcp/server.ts`).
- Primary views:
- `/crm`: read-only entity table.
- `/artifacts`: upload/list artifacts.
- `/artifacts/:id`: processing state + derived metadata.

# Implications / How to use

- All observations must originate from artifacts; no manual write path for observations exists in web UI.
- MCP is the primary interaction model for AI agents; web UI is an operator-facing complement.
- Background processing failures are surfaced by `artifacts.status = failed` and `agent_error`.

# References

- `/Users/johnqian/Development/keep/README.md`
- `/Users/johnqian/Development/keep/src/db/schema.ts`
- `/Users/johnqian/Development/keep/src/lib/artifact-agent.ts`
- `/Users/johnqian/Development/keep/src/mcp/server.ts`
