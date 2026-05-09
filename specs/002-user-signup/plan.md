# Implementation Plan: User Signup

**Branch**: `002-user-signup` | **Date**: 2026-05-08 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/002-user-signup/spec.md`

## Summary

Add a signup screen accessible from the login screen, backed by the already-implemented `POST /auth/register` endpoint. The primary deliverable is the mobile signup screen UI. A spec clarification (2026-05-08) changed the post-signup destination from home to the login screen, requiring `useRegister` to not auto-login and `signup.tsx` to navigate explicitly to `/login` on success. Post-login redirect to home is already handled correctly by the existing AuthGuard + `useLogin` pattern.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode, `strict: true` in both tsconfig files)
**Primary Dependencies**: React Native + Expo (expo-router), @tanstack/react-query, expo-secure-store, NestJS (backend, already running)
**Storage**: PostgreSQL via TypeORM — no schema changes; `User` entity is already migrated
**Testing**: Jest (backend unit + e2e), manual smoke test on device/simulator (frontend)
**Target Platform**: iOS + Android (Expo managed workflow)
**Project Type**: mobile-app + API
**Performance Goals**: Signup form submission → login screen transition < 500ms perceived latency
**Constraints**: TypeScript strict mode; files ≤ 300 lines; no business logic in UI components
**Scale/Scope**: Household app (~10 users); no load concerns

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| TypeScript strict mode | ✅ Pass | All files already use strict; changes stay within existing strict context |
| Architecture separation | ✅ Pass | Navigation logic in screen component; auth state management in hook layer; no business logic leaks into UI |
| Files ≤ 300 lines | ✅ Pass | `signup.tsx` ~186 lines, `use-auth.ts` ~85 lines, `_layout.tsx` ~44 lines — all well under limit |
| Tests required | ✅ Pass | Backend unit tests exist and are sufficient; post-signup navigation is covered by manual E2E; no new service-layer logic introduced |
| YAGNI | ✅ Pass | Minimal two-line change to `useRegister` + one-line change to `signup.tsx`; no new abstractions |

No violations to document.

## Project Structure

### Documentation (this feature)

```text
specs/002-user-signup/
├── plan.md              ← this file
├── research.md          ← Decision 4 revised for new redirect behavior
├── data-model.md        ← no changes (User entity unchanged)
├── quickstart.md        ← updated test flow (signup → login → home)
├── contracts/
│   └── api.md           ← updated Notes section
└── tasks.md             ← new tasks T009, T010 added
```

### Source Code (repository root)

```text
mobile/
├── app/
│   ├── _layout.tsx          (AuthGuard — already correct, no change)
│   ├── login.tsx             (already correct, no change)
│   └── signup.tsx            [T010] add router.replace('/login') on success
└── hooks/
    └── use-auth.ts           [T009] remove auto-login from useRegister.onSuccess

backend/                      (no changes — POST /auth/register already implemented)
shared/types/                 (no changes — RegisterDto, AuthResponse already defined)
```

**Structure Decision**: Mobile-only changes. Backend and shared types are untouched. The entire changeset for the redirect behavior is two files: `use-auth.ts` and `signup.tsx`.

## Implementation Notes

### What was done in the prior plan cycle (all complete)

- AuthGuard updated: `/signup` is a public route alongside `/login` ✓
- `signup.tsx` created: email + password + confirm-password form, validation, error display, loading state ✓
- Signup link added to `login.tsx` ✓
- Return-to-login link added to `signup.tsx` ✓
- Backend unit tests for register/login ✓
- TypeScript and ESLint checks passing ✓

### What changes due to spec clarification (FR-011 + FR-013)

**T009 — `mobile/hooks/use-auth.ts`**: Remove `onSuccess` body from `useRegister`. The `queryClient` import can stay (used by `useLogin` and `useLogout`), but `setToken`, `saveUser`, and `setQueryData` must not be called on register completion.

**T010 — `mobile/app/signup.tsx`**: Change the `register(dto)` call to `register(dto, { onSuccess: () => router.replace('/login') })`. The `router` import is already present.

**Why no change to `_layout.tsx` or `login.tsx`**: The AuthGuard's logic (`user && inPublicRoute → /(tabs)`) already implements FR-013 correctly. When `useLogin.onSuccess` stores the user, the guard redirects to `/(tabs)` automatically.

## Complexity Tracking

> No violations.
