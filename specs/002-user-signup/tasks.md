# Tasks: User Signup

**Input**: Design documents from `specs/002-user-signup/`
**Prerequisites**: plan.md ✓, spec.md ✓, research.md ✓, data-model.md ✓, contracts/api.md ✓

**Scope note**: Most implementation was completed in the prior cycle. Tasks T001–T007 are done. T008 (manual E2E) was never run. T009 and T010 are new — required by the spec clarification (2026-05-08) changing post-signup destination from home to login screen.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no incomplete dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: No new project structure required — existing auth infrastructure is already in place.

*No setup tasks — existing infrastructure is sufficient.*

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: AuthGuard must treat `/signup` as a public route. **Blocks US1 and US2 entirely.**

**⚠️ CRITICAL**: User story work cannot begin until T001 is complete.

- [x] T001 Update AuthGuard in `mobile/app/_layout.tsx`: `inPublicRoute` condition covers both `login` and `signup`; `<Stack.Screen name="signup">` registered

**Checkpoint**: Unauthenticated users reach `/signup` without redirect; authenticated users on `/signup` or `/login` are redirected to `/(tabs)`.

---

## Phase 3: User Story 1 — Register New Account (Priority: P1) 🎯 MVP

**Goal**: A new user navigates from login → signup, fills in the form, is redirected to the login screen, logs in, and lands on the home screen as an authenticated user.

**Independent Test**: Open app logged out → tap "Don't have an account? Sign up" → complete form with fresh email → confirm redirect to login screen → log in → confirm home screen.

### Implementation for User Story 1

- [x] T002 [P] [US1] Create `mobile/app/signup.tsx`: email + password + confirm-password inputs, submit-time validation (email regex, ≥8 chars, passwords match), `useRegister` mutation call, inline error display, ActivityIndicator + disabled button while pending
- [x] T003 [P] [US1] Add "Don't have an account? Sign up" link below Sign In button in `mobile/app/login.tsx` — calls `router.push('/signup')`
- [x] T004 [P] [US1] Add integration tests in `backend/src/auth/auth.service.spec.ts`: (a) successful registration returns `accessToken` + user profile, (b) duplicate email throws `ConflictException`, (c) `passwordHash` stored not plain password
- [x] T009 [P] [US1] Remove `onSuccess` body from `useRegister` in `mobile/hooks/use-auth.ts`: delete the `setToken`, `saveUser`, and `queryClient.setQueryData` calls so registration no longer auto-logs in the user
- [x] T010 [US1] Update `mobile/app/signup.tsx`: change `register(dto)` to `register(dto, { onSuccess: () => router.replace('/login') })` so successful registration navigates explicitly to the login screen

**Checkpoint**: After T009 + T010, the full User Story 1 flow works: signup → login screen → log in → home screen. FR-011 and FR-013 both satisfied.

---

## Phase 4: User Story 2 — Return to Login (Priority: P2)

**Goal**: A user on the signup screen can tap a link to return to the login screen.

**Independent Test**: From the signup screen, tap "Already have an account? Log in" — confirm navigation returns to the login screen.

### Implementation for User Story 2

- [x] T005 [US2] Add "Already have an account? Log in" `TouchableOpacity` link at bottom of `mobile/app/signup.tsx` — calls `router.back()`

**Checkpoint**: Round-trip navigation login ↔ signup is functional.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Type safety, linting, and end-to-end validation.

- [x] T006 [P] Run TypeScript type-check in `mobile/` (`npx tsc --noEmit`) — zero errors ✓ confirmed this cycle
- [x] T007 [P] Run ESLint on changed files (`mobile/app/signup.tsx`, `mobile/app/login.tsx`, `mobile/app/_layout.tsx`, `mobile/hooks/use-auth.ts`) — zero warnings/errors ✓ fixed unescaped apostrophe in `login.tsx`
- [ ] T008 Manual end-to-end validation following all steps in `specs/002-user-signup/quickstart.md`: happy path (signup → login → home), all validation error cases, duplicate email, return-to-login

---

## Dependencies & Execution Order

### Phase Dependencies

- **Foundational (Phase 2)**: No dependencies — start immediately
- **US1 (Phase 3)**: Depends on T001
- **US2 (Phase 4)**: Depends on T002 (signup.tsx must exist)
- **Polish (Phase 5)**: Depends on all implementation tasks complete

### User Story Dependencies

- **US1 (P1)**: Depends only on T001 — T009 and T010 are the remaining work
- **US2 (P2)**: Already complete (T005 done)

### Within User Story 1 (remaining work)

- T009 and T010 are in different files — run in parallel
- T010 logically follows T009 (removes auto-login, then adds explicit navigation), but they touch different parts of `signup.tsx` and can be executed back-to-back

### Parallel Opportunities

- T009 (`use-auth.ts`) + T010 (`signup.tsx`) can be done simultaneously
- T006 + T007 can run simultaneously (read-only checks, after T009/T010)

---

## Parallel Example: Remaining Work

```bash
# T009 and T010 can launch in parallel:
Task T009: "Remove onSuccess body from useRegister in mobile/hooks/use-auth.ts"
Task T010: "Add router.replace('/login') to register() call in mobile/app/signup.tsx"

# Then in parallel:
Task T006: "npx tsc --noEmit in mobile/"
Task T007: "eslint on changed files"

# Finally:
Task T008: "Manual E2E per quickstart.md"
```

---

## Implementation Strategy

### Remaining MVP Delivery

1. T009 + T010 in parallel (Phase 3 completion)
2. T006 + T007 in parallel (type + lint checks)
3. T008 manual E2E validation
4. **DONE**: Full feature delivered

### Full Task Sequence (all tasks)

T001 → T002/T003/T004 (parallel) → T005 → T009/T010 (parallel) → T006/T007 (parallel) → T008

---

## Notes

- [P] tasks = different files, no blocking dependencies between them
- [Story] label maps each task to its user story for traceability
- T009 is the critical change: without it, the AuthGuard overrides any explicit `/login` navigation because `setQueryData` marks the user as authenticated, causing an immediate redirect to `/(tabs)`
- T010 without T009 would have no visible effect — always fix T009 first or simultaneously
- FR-013 (login → home) requires no code change — `useLogin.onSuccess` + AuthGuard already implement this correctly
