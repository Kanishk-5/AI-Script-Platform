# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **AI**: Anthropic Claude (via Replit AI Integrations)

## Artifacts

### TrainIQ (react-vite, at `/`)
Real-time AI-powered corporate training platform for the Colossyan case study.

**4 Features:**
1. **Live Script Generator** — Streams a 2-minute corporate training script via SSE using Claude
2. **Instant Quiz Generator** — Generates 5 MCQ questions from any pasted transcript
3. **Live NLP Response Grader** — Grades free-text answers with score, feedback, missing points, suggestion
4. **Streaming Avatar Script** — AI trainer avatar speaks in Professional/Empathetic/Energetic tones via SSE

**API Routes (all under `/api/trainiq/`):**
- `POST /generate-script` — SSE stream
- `POST /generate-quiz` — JSON response
- `POST /grade-response` — JSON response
- `POST /avatar-speak` — SSE stream

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
