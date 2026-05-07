# P2W OS — Playing-to-Win Strategy Coach

A web app that turns Lafley & Martin's *Playing to Win* into a living workspace:
the **Choice Cascade**, **What-Would-Have-To-Be-True hypotheses**, **skeptic-led tests**,
and an **AI coach** powered by Claude Sonnet 4.6 with the framework cached as system context.

## Stack

- **Next.js 14** App Router · **TypeScript** · **Tailwind**
- **Prisma** + **SQLite** (swap to Postgres in prod)
- **NextAuth (Auth.js v5)** — email/password credentials
- **@anthropic-ai/sdk** — Claude Sonnet 4.6 with prompt caching of `docs/framework.md`

## Quickstart

```bash
cp .env.example .env.local            # set ANTHROPIC_API_KEY + NEXTAUTH_SECRET
npm install
npm run db:push                       # creates prisma/dev.db
npm run dev                           # http://localhost:3000
```

Generate a NextAuth secret:

```bash
openssl rand -base64 32
```

## Data model (high-level)

- `Strategy` → 5 `CascadeChoice` rows (one per box: ASPIRATION, WHERE_TO_PLAY, HOW_TO_WIN, CAPABILITIES, MGMT_SYSTEMS)
- `Hypothesis` (tagged 1 of 7 RE categories: SEGMENTS, STRUCTURE, CHANNELS, END_CUSTOMERS, CAPABILITIES, COSTS, REACTION) with a `worry` 1–5
- `Test` (level: GUERRILLA / SMALL_SCALE / DEFINITIVE) with a skeptic owner and a standard of proof
- `CoachThread` + `CoachMessage` — multi-turn conversations, scoped per strategy

## How the coach uses the framework

`src/lib/claude.ts` builds a 2-block system prompt with `cache_control: ephemeral`:

1. The coach persona (forces trade-offs, demands cost-vs-differentiation, etc.)
2. The full `docs/framework.md` reference

On every turn, the API route also injects a fresh **live strategy context** (cascade state +
top hypotheses) as a regular non-cached system block. Cached blocks give big cost savings on
the framework reference; the live block keeps the coach in sync with edits.

## Source material

Place additional sources in `docs/sources/` (PDF, Markdown, .txt). Future enhancement:
embed and retrieve relevant excerpts per coach turn.

## Scripts

- `npm run dev` — local dev
- `npm run build` — production build (runs prisma generate first)
- `npm run typecheck` — strict TS check
- `npm run db:studio` — open Prisma Studio
