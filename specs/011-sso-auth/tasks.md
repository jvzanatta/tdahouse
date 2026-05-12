# Tasks: SSO Authentication

**Input**: Design documents from `specs/011-sso-auth/`
**Prerequisites**: plan.md ✅ spec.md ✅ research.md ✅ data-model.md ✅ contracts/api.md ✅ quickstart.md ✅

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no unresolved dependencies)
- **[Story]**: Which user story this task belongs to (US1–US4)
- Exact file paths included in every description

---

## Phase 1: Setup

**Purpose**: Install new dependencies and configure project environment for SSO.

- [X] T001 Add `google-auth-library` and `apple-signin-auth` to `backend/package.json` and install
- [X] T002 Add `expo-apple-authentication` to `mobile/package.json` via `npx expo install expo-apple-authentication`
- [X] T003 Update `mobile/app.json`: add `scheme: "tdahouse"`, `ios.usesAppleSignIn: true`, `ios.googleServicesFile`, `android.googleServicesFile`, and `"expo-apple-authentication"` plugin entry
- [X] T004 Update `backend/.env.example`: add `GOOGLE_CLIENT_ID`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `APPLE_BUNDLE_ID`, and change `JWT_EXPIRY` default comment to `30d`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Schema changes, shared types, and provider verification strategies that MUST be complete before any user story can be implemented.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T005 Update `shared/types/user.ts`: add `AuthProvider` type, `SsoLoginDto` interface, `SsoConflictError` interface; update `UserProfile` to include `displayName`, `avatarUrl`, `authProvider` fields
- [X] T006 Update `backend/src/users/user.entity.ts`: make `passwordHash` column nullable (`string | null`); add `authProvider` (enum column, default `'local'`), `authProviderId` (nullable varchar), `displayName` (nullable varchar), `avatarUrl` (nullable varchar); add `AuthProvider` enum
- [X] T007 Generate TypeORM migration: run `npm run migration:generate -- -n AddSsoAuth` in `backend/`; review generated file in `backend/src/migrations/`; add composite unique index on `(authProvider, authProviderId) WHERE authProviderId IS NOT NULL`
- [X] T008 Update `JWT_EXPIRY` default in `backend/src/auth/auth.module.ts` from `'7d'` to `'30d'`
- [X] T009 [P] Create `backend/src/auth/sso/google.strategy.ts`: export `verifyGoogleToken(token: string, clientId: string): Promise<{ sub: string; email: string; name: string; picture: string }>` using `google-auth-library` `OAuth2Client.verifyIdToken()`
- [X] T010 [P] Create `backend/src/auth/sso/facebook.strategy.ts`: export `verifyFacebookToken(token: string): Promise<{ id: string; email: string; name: string; picture: string }>` via `fetch` to Facebook Graph API `/me?fields=id,email,name,picture`
- [X] T011 [P] Create `backend/src/auth/sso/apple.strategy.ts`: export `verifyAppleToken(token: string, bundleId: string): Promise<{ sub: string; email: string | undefined }>` using `apple-signin-auth`

**Checkpoint**: Foundation ready — provider strategies verified, schema migration generated, shared types updated.

---

## Phase 3: User Stories 1 & 2 — SSO Sign-Up & Login (Priority: P1) 🎯 MVP

**Goal**: Any user (new or returning) can authenticate via Google, Facebook, or Apple and reach the home screen. The same backend endpoint handles both sign-up (creates account) and login (returns existing account) based on whether the email is already registered.

**Independent Test**: Fresh install → tap any SSO button → complete provider auth → verify home screen reached and a JWT is stored in SecureStore. Then force-close, reopen, tap same provider → verify the same account is returned (no duplicate created).

### Backend — Service & Controller

- [X] T012 Add `ssoLogin(provider: AuthProvider, verifiedClaims: SsoVerifiedClaims): Promise<AuthResponse>` to `backend/src/auth/auth.service.ts`: query User by email; if not found → create; if found with matching provider → return JWT; if found with different provider → throw 409 `ConflictException` with `existingProvider`
- [X] T013 Update `buildAuthResponse()` in `backend/src/auth/auth.service.ts` to include `displayName`, `avatarUrl`, `authProvider` in the returned `UserProfile`
- [X] T014 Add `POST /auth/sso/google`, `POST /auth/sso/facebook`, `POST /auth/sso/apple` endpoints to `backend/src/auth/auth.controller.ts`: each marked `@Public()`, accepts `SsoLoginDto`, calls the appropriate strategy then `ssoLogin()`; returns `AuthResponse` or throws 401/409
- [X] T015 Register `google-auth-library` and `apple-signin-auth` providers in `backend/src/auth/auth.module.ts`; inject `GOOGLE_CLIENT_ID`, `FACEBOOK_APP_ID`/`FACEBOOK_APP_SECRET`, `APPLE_BUNDLE_ID` from `ConfigService` or `process.env`

### Backend — Tests

- [X] T016 [P] Unit tests for `backend/src/auth/sso/google.strategy.ts` in `backend/src/auth/sso/google.strategy.spec.ts`: mock `OAuth2Client`; test valid token → parsed claims; test invalid token → throws
- [X] T017 [P] Unit tests for `backend/src/auth/sso/facebook.strategy.ts` in `backend/src/auth/sso/facebook.strategy.spec.ts`: mock `fetch`; test valid response → parsed claims; test Graph API error → throws
- [X] T018 [P] Unit tests for `backend/src/auth/sso/apple.strategy.ts` in `backend/src/auth/sso/apple.strategy.spec.ts`: mock `apple-signin-auth`; test valid token → parsed claims; test invalid token → throws
- [X] T019 Unit tests for `AuthService.ssoLogin()` in `backend/src/auth/auth.service.spec.ts`: mock user repo and strategies; cover: new user creation, existing same-provider login, 409 cross-provider conflict
- [X] T020 [P] Integration tests for all three SSO endpoints in `backend/src/auth/auth.controller.spec.ts`: mock all three strategies; test 200 (new user), 200 (existing user), 401 (invalid token), 409 (cross-provider conflict) for each provider

### Mobile — Service, Hooks & Screen

- [X] T021 Create `mobile/services/sso.ts`: export `signInWithGoogle()`, `signInWithFacebook()`, `signInWithApple()` — each initiates the provider OAuth flow (expo-auth-session or expo-apple-authentication) and calls the corresponding backend `POST /auth/sso/{provider}` endpoint; returns `AuthResponse`
- [X] T022 Add `useGoogleLogin()`, `useFacebookLogin()`, `useAppleLogin()` mutation hooks to `mobile/hooks/use-auth.ts`: each calls the appropriate function from `sso.ts`, then on success calls `setToken()`, `saveUser()`, and updates the React Query cache (same pattern as existing `useLogin`)
- [X] T023 Replace `mobile/app/login.tsx` with SSO-only welcome screen: three pill buttons ("Continue with Google", "Continue with Facebook", "Continue with Apple") using DESIGN.md tokens; wire to the three new hooks; show loading state during auth; show user-friendly error on failure
- [X] T024 [P] Unit tests for `mobile/services/sso.ts` in `mobile/services/sso.test.ts`: mock `expo-auth-session`, `expo-apple-authentication`, and the API `post()` function; test each provider's happy path and error path
- [X] T025 [P] Unit tests for new SSO hooks in `mobile/hooks/use-auth.test.ts`: mock `sso.ts` functions and Storage; test token/user persistence on success; test error propagation

**Checkpoint**: User Stories 1 & 2 are fully functional. New users can sign up and returning users can log in via all three providers. Cross-provider conflict shows a clear message.

---

## Phase 4: User Story 3 — Sign Out (Priority: P2)

**Goal**: A logged-in user can sign out from a settings or profile location, clearing their local session and returning to the login screen.

**Independent Test**: Log in via any SSO provider → find the Sign Out button → tap it → verify login screen is shown → reopen app → verify login screen persists (not home screen).

- [X] T026 Verify `useLogout()` in `mobile/hooks/use-auth.ts` correctly clears `auth_token` and `auth_user` from SecureStore, clears the React Query cache, and returns to the login screen via `router.replace('/login')` (add redirect if not already present)
- [X] T027 Add "Sign Out" button to the user-accessible settings location within the app (identify the appropriate screen from `mobile/app/(tabs)/` — e.g., explore tab or new profile tab); wire to `useLogout()`

**Checkpoint**: User Story 3 functional. Sign out clears local session; app shows login screen after sign-out and after relaunch.

---

## Phase 5: User Story 4 — Session Persistence (Priority: P2)

**Goal**: A logged-in user who closes and reopens the app is taken directly to the home screen. The session is validated in the background; if invalid, the user is redirected to login.

**Independent Test**: Log in via SSO → force-close → reopen → verify home screen appears immediately (no login prompt). Manually expire or delete the JWT → force-close → reopen → verify redirect to login screen occurs within a few seconds.

### Backend

- [X] T028 Add `GET /auth/me` endpoint to `backend/src/auth/auth.controller.ts`: protected by default `JwtAuthGuard`; fetches and returns full `UserProfile` from DB (including new `displayName`, `avatarUrl`, `authProvider` fields); returns 401 on invalid/expired token
- [X] T029 Integration test for `GET /auth/me` in `backend/src/auth/auth.controller.spec.ts`: valid JWT → 200 with full profile; missing/expired JWT → 401

### Mobile

- [X] T030 Add `useValidateSession()` hook to `mobile/hooks/use-auth.ts`: calls `GET /auth/me` silently; on 401, calls `clearToken()`, `clearUser()`, sets React Query user to null (triggering `AuthGuard` redirect to login)
- [X] T031 Integrate `useValidateSession()` into `AuthGuard` in `mobile/app/_layout.tsx`: fire background validation after the home screen is shown to the authenticated user (do not block rendering; redirect on invalidation)
- [X] T032 Unit test for `useValidateSession()` in `mobile/hooks/use-auth.test.ts`: mock `GET /auth/me`; test that 401 response clears storage and query cache; test that 200 response leaves state unchanged

**Checkpoint**: All four user stories are fully functional and independently testable.

---

## Phase 6: Polish & Cleanup

**Purpose**: Remove dead code introduced when SSO replaced email/password auth; validate end-to-end.

- [X] T033 Remove `mobile/app/signup.tsx` and remove its `Stack.Screen name="signup"` entry from `mobile/app/_layout.tsx`
- [ ] T034 [P] Remove or archive `useLogin()` and `useRegister()` from `mobile/hooks/use-auth.ts` (no longer called from any screen; keeping them would be dead code per constitution)
- [X] T035 [P] Update `backend/src/users/users.service.ts` and any callers that reference `user.passwordHash` to handle the nullable type without TypeScript errors
- [ ] T036 Run the full quickstart.md validation: sign up with each provider, verify cross-provider conflict message, sign out, confirm session persistence, confirm background redirect on expired token

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1; T009–T011 can run in parallel after T005–T006; BLOCKS all user story phases
- **Phase 3 (US1 & US2)**: Requires Phase 2 complete; backend and mobile tracks can run in parallel
- **Phase 4 (US3)**: Requires Phase 3 complete (needs working auth session to sign out of)
- **Phase 5 (US4)**: Requires Phase 3 complete; backend (T028) and mobile (T030–T032) can run in parallel
- **Phase 6 (Polish)**: Requires Phases 3–5 complete

### User Story Dependencies

- **US1 & US2 (Phase 3, P1)**: Starts after Phase 2 — no dependency on US3/US4
- **US3 (Phase 4, P2)**: Depends on working login (US1/US2) — cannot test sign-out without an active session
- **US4 (Phase 5, P2)**: Depends on working login (US1/US2) — cannot test session persistence without a session

### Within Phase 3

- T009–T011 (strategies) must complete before T012 (ssoLogin orchestrator)
- T012 must complete before T013, T014, T015
- T016–T018 (strategy tests) can run in parallel with T009–T011
- T021 (sso.ts service) must complete before T022 (hooks)
- T022 must complete before T023 (login screen)
- T023 must complete before T024, T025

---

## Parallel Opportunities

```bash
# Phase 2 — run in parallel after T005-T008:
T009  Create backend/src/auth/sso/google.strategy.ts
T010  Create backend/src/auth/sso/facebook.strategy.ts
T011  Create backend/src/auth/sso/apple.strategy.ts

# Phase 3 — backend tests can start alongside strategies:
T016  google.strategy.spec.ts
T017  facebook.strategy.spec.ts
T018  apple.strategy.spec.ts

# Phase 3 — mobile tests can start alongside implementation:
T024  mobile/services/sso.test.ts
T025  mobile/hooks/use-auth.test.ts
```

---

## Implementation Strategy

### MVP (User Stories 1 & 2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundational (CRITICAL — blocks all stories)
3. Complete Phase 3: US1 & US2 backend → backend tests → mobile service → mobile hooks → mobile screen
4. **STOP and VALIDATE**: Sign up + log in working via all three providers
5. Ship MVP if needed — sign-out via app restart is a workaround until US3 ships

### Incremental Delivery

1. Phase 1 + 2 → Foundation ready
2. Phase 3 → SSO sign-up & login (MVP)
3. Phase 4 → Sign-out UX
4. Phase 5 → Background session validation
5. Phase 6 → Dead code cleanup

---

## Notes

- `[P]` tasks touch different files and have no pending dependencies — safe to run concurrently
- Apple Sign In testing requires a real iOS device or Simulator with signed-in Apple ID; all other providers work in Simulator
- The `authProvider` + `authProviderId` composite unique index prevents duplicate provider accounts; enforce at DB level AND in `ssoLogin()` service logic
- `UserProfile` is a shared type — after T005, both backend and mobile must be recompiled to pick up the new fields; TypeScript strict mode will surface any missed usages
- `useLogout()` already exists and handles local-only clear — US3 is primarily a UI placement task (T026–T027)
- JWT_EXPIRY change (T008) affects ALL existing sessions; next token issued will be 30d
