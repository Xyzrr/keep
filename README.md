# Keep

Keep is a Bun + TypeScript memory assistant for John Qian. It stores relationship context and artifact-derived intelligence to help:

- generate ideas for adding value to people in the network
- suggest relevant context while drafting replies to messages

## Stack

- Runtime + web server: Bun + Hono
- Database: Neon Postgres + pgvector
- ORM/migrations: Drizzle
- File storage: Cloudflare R2 (S3-compatible)
- Background AI jobs: Trigger.dev
- AI: OpenAI embeddings + analysis extraction
- AI agent interface: MCP server in TypeScript

## Core data model

- `entities`: minimal invariant profile data (`kind`, `displayName`, `howWeMet`, meeting date range) + social links
- `artifacts`: raw notes and uploaded files
- `observations`: compact single-idea notes derived from artifacts with pgvector embedding

Additional linkage tables support entity references, observation-entity mapping, and suggested entities.

## Routes

- `/crm` read-only entity table
- `/artifacts` upload/list artifacts
- `/artifacts/:id` processing state + derived metadata and observations

## Environment

Copy `.env.example` to `.env` and fill values.

## Local development

```bash
bun install
bun run db:migrate
bun run dev
```

## Validation

```bash
bun run check
```

## MCP server

Run MCP server over stdio:

```bash
bun run mcp
```

Tools exposed:

- `list_entities`
- `get_entity_context`
- `search_observations`

## Trigger.dev

Task definition lives in `src/trigger/process-artifact.ts`.

- Run Trigger locally: `bun run trigger:dev`
- Deploy Trigger tasks: `bun run trigger:deploy`

When an artifact is uploaded in `/artifacts`, Keep queues `process-artifact` via Trigger.dev.

## Deploy on Render

`render.yaml` is included for a Bun web service.

- Build: `bun install --frozen-lockfile`
- Start: `bun run db:migrate && bun run start`

Set all env vars from `.env.example` in Render.
