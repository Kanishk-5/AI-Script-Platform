# AI Trainer Platform — ScriptAI & TrainIQ

AI-powered corporate training platform built with React, Express, and Anthropic Claude.

## Live Demo

- **ScriptAI by Colossyan** → https://ai-trainer-platform--j95162284.replit.app/scriptai/
- **TrainIQ** → https://ai-trainer-platform--j95162284.replit.app/

## Features

### ScriptAI by Colossyan
- **Script Generator** — AI-powered avatar-ready corporate training scripts
- **Quiz Generator** — Auto-generate MCQ / True-False / Mixed assessments with scoring
- **Emotion Tagger** — Sentence-level emotion and delivery cue analysis
- **Localization** — Cultural adaptation across 10 languages and regional variants
- **AI Review** — Quality scoring (clarity, engagement, readability) with suggestions

### TrainIQ
- **Live Script Generator** — Real-time streaming script generation via SSE
- **Instant Quiz Generator** — 5-question MCQ from any transcript
- **NLP Response Grader** — Free-text answer grading with score and feedback
- **Emotion-Aware Avatar** — AI trainer avatar with tone-based delivery
- **Policy Rewriter** — AI-powered policy document rewriting

## Tech Stack

- **Frontend** — React, Vite, TypeScript, Tailwind CSS
- **Backend** — Node.js, Express 5, TypeScript
- **AI** — Anthropic Claude (claude-sonnet-4-6)
- **Database** — PostgreSQL, Drizzle ORM
- **Monorepo** — pnpm workspaces

## Project Structure

```
├── artifacts/
│   ├── scriptai/        # ScriptAI frontend (React + Vite)
│   ├── trainiq/         # TrainIQ frontend (React + Vite)
│   └── api-server/      # Express API backend
├── lib/
│   ├── db/              # PostgreSQL schema + Drizzle ORM
│   └── api-spec/        # OpenAPI spec + codegen
```
