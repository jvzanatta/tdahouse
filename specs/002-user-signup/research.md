# Research: User Signup

**Feature**: 002-user-signup | **Date**: 2026-05-08

---

## Decision 1: Backend scope

**Decision**: No new backend code required. The `POST /auth/register` endpoint, `RegisterDto`/`AuthResponse` shared types, and `useRegister` mobile hook are all already implemented.

**Rationale**: The feature was partially built as part of feature 001. The implementation is complete and functional.

**Alternatives considered**: Rebuilding from scratch — rejected because existing code is correct and passes linting/type checks.

---

## Decision 2: Expo Router route for signup

**Decision**: Create `mobile/app/signup.tsx`. Expo Router's file-based routing maps this file to the `/signup` route automatically.

**Rationale**: Consistent with how `login.tsx` is mapped to `/login`. No additional router configuration needed beyond registering a `Stack.Screen` in `_layout.tsx`.

**Alternatives considered**: Placing signup under `(auth)/signup.tsx` — rejected as it adds unnecessary route grouping for just two screens; the existing login is at the root level.

---

## Decision 3: AuthGuard update required

**Decision**: The `AuthGuard` in `mobile/app/_layout.tsx` must be updated to treat `/signup` as a public route, alongside `/login`.

**Rationale**: Currently `inAuthGroup` only checks `segments[0] === 'login'`. Without updating this:
- Unauthenticated users on `/signup` are redirected to `/login` immediately.
- Authenticated users who just registered (on `/signup`) are NOT redirected to `/(tabs)` because the guard only redirects authenticated users away from `login`.

**Fix**: Replace `segments[0] === 'login'` with `segments[0] === 'login' || segments[0] === 'signup'`.

---

## Decision 4: Post-signup navigation (revised)

**Decision**: `useRegister.onSuccess` must NOT auto-login the user. The signup screen navigates explicitly to `/login` via `router.replace('/login')` in the mutation's `onSuccess` callback. Login→home is handled automatically by the AuthGuard (unchanged).

**Rationale**: FR-011 (spec clarified 2026-05-08) requires the user be taken to the login screen after registration, not directly to home. Auto-login in `useRegister.onSuccess` would cause the AuthGuard to immediately redirect an authenticated user away from `/login` to `/(tabs)`, making the explicit redirect redundant and the intended two-step flow impossible. Removing auto-login keeps the two flows (register, login) cleanly separated.

**Implication for `useRegister`**: The `onSuccess` callback should be removed (or left empty). `setToken`, `saveUser`, and `queryClient.setQueryData` are not called on register — only on login.

**Implication for `signup.tsx`**: Pass `{ onSuccess: () => router.replace('/login') }` as the second argument to `register(dto, { onSuccess })`.

**Login→home (FR-013)**: Already correct — `useLogin.onSuccess` stores token+user → AuthGuard sees authenticated user on public route → redirects to `/(tabs)`. No code change needed.

---

## Decision 5: Password confirmation field

**Decision**: Confirm-password is validated client-side only. The `RegisterDto` only has `{email, password}` — the confirmation value is never sent to the server.

**Rationale**: Server-side confirmation adds no security value since the client controls the payload. Client-side mismatch detection is sufficient to prevent accidental typos.

---

## Decision 6: Validation timing

**Decision**: Validate on form submit only (not on each keystroke or on blur).

**Rationale**: Consistent with the existing login screen pattern which only surfaces errors after submission. Immediate per-keystroke validation on password fields feels intrusive for short fields.

**Alternatives considered**: Blur-based validation — deferred to a future UX polish pass; not required by the spec.
