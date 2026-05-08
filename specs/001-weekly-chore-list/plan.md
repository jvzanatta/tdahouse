# Implementation Plan: Weekly Chore List

**Branch**: `001-weekly-chore-list` | **Date**: 2026-05-07 | **Spec**: [spec.md](./spec.md)
**Input**: Feature specification from `specs/001-weekly-chore-list/spec.md`

## Summary

A backend-first feature that introduces user-owned recurring chores with per-day completion
tracking. The frontend is an existing Expo/React Native app; this feature adds NestJS API
endpoints, a PostgreSQL schema, and the chore list UI screens wired to the API — all styled
with tokens from `DESIGN.md`.

## Technical Context

**Language/Version**: TypeScript 5.9 (strict mode) — frontend and backend
**Primary Dependencies**: React Native 0.81 + Expo 54, Expo Router 6, NestJS, TypeORM, TanStack Query
**Storage**: PostgreSQL 16 via TypeORM (backend only; no direct DB access from frontend)
**Testing**: Jest (unit + integration), Supertest (API integration); mobile e2e deferred
**Target Platform**: iOS 15+, Android 13+; backend on Node.js 20 LTS in Docker
**Project Type**: Mobile app (Expo) + REST API (NestJS), single repo with separate roots
**Performance Goals**: Day navigation < 2 s; completion toggle UI feedback < 1 s
**Constraints**: Touch targets ≥ 72 pt; 14-day forward navigation cap; design tokens from DESIGN.md

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.*

| Gate | Status | Notes |
|------|--------|-------|
| TypeScript strict in all tsconfig.json | ✅ Pass | Frontend already valid; backend tsconfig generated with strict |
| No `any` — use `unknown` with narrowing | ✅ Pass | ESLint rules enforced on both layers |
| Business logic NOT in UI components | ✅ Pass | NestJS services + React hooks/service layer on frontend |
| Shared types in one location | ✅ Pass | `shared/types/` imported by both layers via path aliases |
| Files ≤ 300 lines | ✅ Pass | NestJS split by module; components split by responsibility |
| Unit tests for service layer | ✅ Pass | Jest co-located with each NestJS service |
| Integration tests for all API endpoints | ✅ Pass | Supertest suite per controller |
| No speculative abstractions (YAGNI) | ✅ Pass | Explicit endpoints, no generic CRUD scaffolding |

## Project Structure

### Documentation (this feature)

```text
specs/001-weekly-chore-list/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── api.md           # REST API contract
└── tasks.md             # Phase 2 output (/speckit-tasks — not created here)
```

### Source Code Layout

```text
/ (repo root)                     — Expo/React Native frontend
├── app/
│   ├── (tabs)/
│   │   ├── _layout.tsx           — Tab bar (existing, to be updated)
│   │   └── index.tsx             — Home: daily chore list
│   ├── chore/
│   │   ├── create.tsx            — Create chore screen
│   │   └── [id]/edit.tsx         — Edit chore screen
│   └── _layout.tsx               — Root layout with auth guard
├── components/
│   ├── chores/
│   │   ├── chore-row.tsx         — List item: checkbox + long-press menu
│   │   ├── chore-list.tsx        — Day list with sort toggle header
│   │   └── day-navigator.tsx     — Prev/Next day controls + 14-day cap
│   └── ui/                       — Existing shared UI primitives
├── constants/
│   └── theme.ts                  — Updated with DESIGN.md color/spacing tokens
├── hooks/
│   ├── use-chores.ts             — TanStack Query: fetch, create, edit, delete, complete
│   └── use-auth.ts               — JWT token read/write via Expo SecureStore
├── services/
│   └── api.ts                    — Typed fetch wrapper (base URL, auth headers)
└── shared/                       — Shared TypeScript types (path-aliased)
    └── types/
        ├── chore.ts
        ├── completion.ts
        └── user.ts

backend/                          — NestJS API
├── src/
│   ├── auth/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   └── auth.module.ts
│   ├── chores/
│   │   ├── chores.controller.ts
│   │   ├── chores.service.ts
│   │   └── chores.module.ts
│   ├── completions/
│   │   ├── completions.controller.ts
│   │   ├── completions.service.ts
│   │   └── completions.module.ts
│   ├── users/
│   │   ├── users.service.ts
│   │   └── users.module.ts
│   ├── database/
│   │   └── database.module.ts    — TypeORM async config
│   └── main.ts
├── src/migrations/               — Generated TypeORM migrations
├── test/                         — Supertest integration tests
├── Dockerfile
├── tsconfig.json                 — strict: true
└── package.json

docker-compose.yml                — PostgreSQL 16 + backend service
```

**Structure Decision**: Frontend stays at repo root (existing Expo project). Backend added
under `backend/`. Shared types live in `shared/types/` at root and are referenced via
`@shared` path alias in both `tsconfig.json` files. No monorepo tooling (nx/turbo) — YAGNI.

## Complexity Tracking

> No constitution violations requiring justification.

---

## Post-Phase-1 Constitution Re-check

| Gate | Status | Notes |
|------|--------|-------|
| Shared types isolated in `shared/types/` | ✅ Pass | Both layers import from same path-aliased location |
| No business logic in UI components | ✅ Pass | API calls go through `hooks/` → `services/api.ts` |
| Architecture separation via versioned REST | ✅ Pass | `contracts/api.md` is the authoritative contract |
| Each NestJS module ≤ 300 lines | ✅ Pass | Auth, Chores, Completions, Users are separate modules |
