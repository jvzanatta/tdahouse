# Research: Weekly Chore List

**Branch**: `001-weekly-chore-list` | **Date**: 2026-05-07

---

## Decision 1: ORM — TypeORM

**Decision**: Use TypeORM as the ORM for PostgreSQL access in the NestJS backend.

**Rationale**: TypeORM is the ORM showcased in the official NestJS documentation and has
deep first-class integration (`@nestjs/typeorm`). Entity classes are declared with decorators
alongside the domain code, making schema and logic co-located. The migration system
(`typeorm migration:generate` / `migration:run`) is version-controlled and deterministic.
TypeScript strict compliance is maintained by using explicit column types and avoiding the
`any`-typed query builder patterns.

**Alternatives considered**:
- Prisma: Excellent type safety and DX but requires a separate `schema.prisma` file and a
  `PrismaService` wrapper; less idiomatic in NestJS's decorator-driven style.
- Drizzle: Strong type safety but smaller NestJS ecosystem; not worth the adoption risk.

---

## Decision 2: Auth — JWT via Passport.js + NestJS AuthGuard

**Decision**: Implement JWT authentication using `@nestjs/passport` with
`passport-jwt` strategy. Tokens signed with HS256, 7-day expiry.

**Rationale**: Standard NestJS pattern with minimal boilerplate. `JwtAuthGuard` applied as
a default global guard means all routes are protected by default; opt-out for `/auth/login`
and `/auth/register`. Refresh token flow is deferred (out of scope for this feature).

**Alternatives considered**:
- Session-based auth: requires sticky sessions or Redis; overkill for a mobile API.
- Supabase Auth / Auth0: valid but introduces external dependency and reduces backend
  ownership; YAGNI for a personal app at this scale.

---

## Decision 3: Frontend server state — TanStack Query (React Query)

**Decision**: Use TanStack Query v5 for all server state (chore list, create, edit, delete,
completions). Local UI state (sort preference, current date) managed with React `useState`.

**Rationale**: TanStack Query handles caching, background re-fetch, optimistic updates, and
loading/error states out of the box. Optimistic updates for the completion toggle (Q2/SC-007)
are trivial to implement. No need for a global state manager (Zustand/Redux) at this feature
scope — constitution principle V (Simplicity).

**Alternatives considered**:
- SWR: Similar capability but smaller ecosystem and less ergonomic mutations.
- Redux Toolkit Query: Overkill; adds significant boilerplate for a personal app.

---

## Decision 4: rpx → React Native StyleSheet units

**Decision**: Treat DESIGN.md `rpx` values directly as React Native StyleSheet numbers (pt).

**Rationale**: DESIGN.md originates from a WeChat mini-program context where rpx = 0.5 physical
pixel on a 750rpx-wide canvas. React Native uses density-independent points (dp/pt) where
1 pt = 1 dp. For a visual design system, mapping 1 rpx → 1 StyleSheet unit is the simplest
and most readable convention; the resulting sizes are appropriate for mobile (e.g., 72 pt
touch targets ≥ the 44 pt iOS HIG minimum). Font sizes will be halved where they look
oversized at 1:1 (e.g., 72rpx display → 36 pt in StyleSheet).

**Conversion table**:

| DESIGN.md | StyleSheet value | Usage |
|-----------|-----------------|-------|
| 8rpx | 8 | xs spacing |
| 16rpx | 16 | sm spacing |
| 24rpx | 24 | md spacing |
| 32rpx | 32 | lg spacing |
| 48rpx | 48 | xl spacing |
| 72rpx | 72 | touch target min height |
| 8rpx radius | 8 | sm border radius |
| 16rpx radius | 16 | md border radius |
| 24rpx radius | 24 | lg border radius |
| 32rpx radius | 32 | xl border radius |
| 999rpx radius | 9999 | pill / round |
| 48rpx font | 24 | h1 (halved) |
| 36rpx font | 18 | h2 (halved) |
| 32rpx font | 16 | h3 (halved) |
| 28rpx font | 14 | body (halved) |
| 24rpx font | 12 | sm (halved) |
| 20rpx font | 10 | xs (halved) |

**Alternatives considered**:
- Using `Dimensions` to scale by screen width: more accurate to rpx intent but adds dynamic
  calculations throughout; unnecessary given the simpler mapping produces valid sizes.

---

## Decision 5: Recurring days storage — PostgreSQL enum array

**Decision**: Store `recurring_days` as a PostgreSQL array of a `Weekday` enum
(`MONDAY`, `TUESDAY`, …, `SUNDAY`) in the Chore table.

**Rationale**: Native PostgreSQL array + enum is type-safe, compact, and queryable without
JSON parsing. 

**Alternatives considered**:
- Bitmask integer (bit per day): compact but illegible; debugging and migrations are painful.
- Separate `chore_days` junction table: normalised but adds a join for every chore fetch;
  the data cardinality is too low to justify it (max 7 rows per chore).
- JSONB column: flexible but untyped;

---

## Decision 6: Sort preference storage — user table column

**Decision**: Store `sort_preference` as an enum column on the `users` table
(`CREATION_ORDER` | `ALPHABETICAL`), defaulting to `CREATION_ORDER`.

**Rationale**: The sort preference is a per-user setting that must sync across devices
(Q4 clarification). Placing it on the user record avoids a separate settings table (YAGNI).
Frontend reads it once on login via `GET /users/me` and caches it locally; writes it back
on toggle via `PATCH /users/me`.

---

## Decision 7: Completion record upsert — one row per (chore, date)

**Decision**: `ChoreCompletion` records are upserted on `(chore_id, date)` with a `completed`
boolean. Toggling calls `PUT /chores/:id/completions/:date` with `{ completed: true/false }`.

**Rationale**: A single row per chore-per-date prevents duplicates and makes toggling
idempotent. An upsert (`CREATE OR REPLACE`) avoids race conditions on rapid taps.

---

## Decision 8: Docker setup — docker-compose for local dev only

**Decision**: `docker-compose.yml` at repo root runs PostgreSQL 16 and the NestJS backend
as services. The Expo frontend runs natively (not in Docker) via `npx expo start`.

**Rationale**: Expo development requires native toolchains (Metro, iOS Simulator, Android
emulator) that don't benefit from containerisation. The backend and DB are self-contained
and benefit from Docker for consistent local environments.
