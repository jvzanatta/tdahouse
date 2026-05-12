# Research: SSO Authentication (011-sso-auth)

## 1. Mobile SSO Libraries

### Decision: expo-auth-session + expo-apple-authentication

**Rationale**: Both packages are part of the Expo ecosystem, already vendored via the Expo SDK, and avoid native linking complexity. They are the canonical choice for React Native / Expo apps.

**Alternatives considered**:
- `react-native-google-signin`: requires native linking, not Expo-managed — rejected (constitution: prefer managed dependencies).
- `react-native-fbsdk-next`: same issue — requires native linking — rejected.
- Universal third-party SDK (e.g., Auth0, Firebase Auth): introduces a heavy dependency for something achievable natively — rejected (constitution: YAGNI).

**Package assignments**:

| Provider | Mobile Package | Notes |
|----------|---------------|-------|
| Google   | `expo-auth-session` + `expo-auth-session/providers/google` | Already in mobile's package.json |
| Facebook | `expo-auth-session` + `expo-auth-session/providers/facebook` | Already in mobile's package.json |
| Apple    | `expo-apple-authentication` (new install) | Native Apple Sign In; iOS only |

`expo-web-browser` is already installed (required by expo-auth-session for the OAuth redirect).

---

## 2. Backend Token Verification Strategy

### Decision: Server-side token verification per provider

**Rationale**: The mobile app obtains a provider-issued token (ID token or access token) and sends it to the backend. The backend verifies the token's authenticity before issuing an app JWT. This is the correct security posture — the backend never trusts client-supplied user data without verification.

**Per-provider verification approach**:

| Provider | Token Type | Verification Method |
|----------|-----------|---------------------|
| Google   | ID token (JWT) | `google-auth-library`: `OAuth2Client.verifyIdToken()` against Google's JWKS. Returns verified claims (sub, email, name, picture). |
| Apple    | Identity token (JWT) | Verify signature against Apple's JWKS (`https://appleid.apple.com/auth/keys`) using `jwks-rsa` + `jsonwebtoken`, or `apple-signin-auth` npm package. Returns claims: sub, email (may be relay). |
| Facebook | Access token (opaque) | `GET https://graph.facebook.com/me?access_token={token}&fields=id,email,name,picture` — Facebook Graph API returns user info directly. No JWT verification needed. |

**New backend dependencies**:
- `google-auth-library` — Google ID token verification
- `apple-signin-auth` — Apple identity token verification (wraps JWKS + jsonwebtoken)
- No additional package for Facebook (plain `fetch`/`node-fetch`)

**Alternatives considered**:
- Firebase Authentication: handles all three providers in one SDK. Rejected — adds Firebase dependency, vendor lock-in, and cost surface for a personal app.
- Manual JWKS verification for all providers: more control but requires maintaining key rotation logic. Rejected — `google-auth-library` and `apple-signin-auth` handle this correctly.

---

## 3. Database Migration Strategy

### Decision: Additive migration — make passwordHash nullable, add SSO columns

**Rationale**: Existing email/password users must continue to work. The cleanest approach is to make `passwordHash` nullable and add new SSO-specific columns with defaults.

**New columns on `users` table**:

| Column | Type | Nullable | Default | Notes |
|--------|------|----------|---------|-------|
| `authProvider` | enum ('local','google','facebook','apple') | No | `'local'` | Preserves backward compat for existing users |
| `authProviderId` | varchar | Yes | null | Provider's user ID (sub/id claim) |
| `displayName` | varchar | Yes | null | Display name from provider |
| `avatarUrl` | varchar | Yes | null | Profile picture URL from provider |

**`passwordHash` change**: `@Column() passwordHash!: string` → `@Column({ nullable: true }) passwordHash!: string | null`

**Unique constraint**: `authProvider` + `authProviderId` must be unique together (composite unique index), to prevent duplicate accounts from the same provider. Email uniqueness is maintained at the existing column level.

**Alternatives considered**:
- Separate `sso_accounts` table (linked to users): clean separation but over-engineered for single-provider-per-user constraint. Rejected (constitution: YAGNI — account merging is out of scope).

---

## 4. Session Duration & Background Validation

### Decision: Extend JWT to 30 days; add GET /auth/me for background validation

**Rationale**: Spec requires 30-day session persistence (SC-004). The clarified behavior is to show the home screen immediately using the local token, then validate in the background.

**Implementation**:
- Change `JWT_EXPIRY` default from `7d` to `30d`
- Add `GET /auth/me` endpoint (protected by `JwtAuthGuard`) returning the current user's profile
- Frontend calls `/auth/me` silently on app launch after showing the home screen; on 401, clears the local token and redirects to login

**Impact on existing sessions**: Existing 7-day tokens remain valid until expiry. New tokens issued after this change will be 30-day tokens. No forced re-login needed.

**Alternatives considered**:
- Refresh token pattern (short-lived access + long-lived refresh): more secure but significantly more complex. Rejected for this MVP (constitution: YAGNI; personal household app has low security risk profile).
- Re-validate on every API call: already happens implicitly via JwtAuthGuard on every protected endpoint.

---

## 5. Cross-Provider Email Conflict Resolution

### Decision: Block with named-provider error (confirmed in clarifications, Option A)

**Implementation**:
- On `POST /auth/sso/{provider}`: query `users` by email. If found and `authProvider` differs → return HTTP 409 `{ message: 'Account already exists via {provider}', existingProvider: '{provider}' }`.
- On `POST /auth/sso/{provider}`: if found and `authProvider` matches → log in (update `displayName`/`avatarUrl` if changed; issue new JWT).
- On `POST /auth/sso/{provider}`: if not found → create new user.

---

## 6. Apple "Hide My Email" Handling

### Decision: Store relay email as-is; do not require real email

**Rationale**: Apple relay emails (e.g., `xyz@privaterelay.appleid.com`) are valid unique identifiers for the user. The app does not send emails to users, so the relay address causes no functional issue.

**Caveat**: Apple only sends the email on the *first* authentication. Subsequent Apple sign-ins do not re-send the email. The app must store it on first sign-up and rely on `authProviderId` (the `sub` claim) for all future logins.

---

## 7. Expo Configuration Requirements

### Google OAuth
- Create an OAuth 2.0 client in Google Cloud Console (application type: iOS, Android)
- Add `googleServicesFile` (iOS: `GoogleService-Info.plist`) and `google-services.json` (Android) via `app.json` plugins
- The `expo-auth-session` Google provider requires the Expo scheme: `scheme` must be set in `app.json`

### Apple Sign In
- Add `expo-apple-authentication` to `mobile/` (`npx expo install expo-apple-authentication`)
- Enable "Sign In with Apple" capability in Apple Developer Portal for the app's bundle ID
- Add `usesAppleSignIn: true` to `app.json` under `ios` plugin config

### Facebook OAuth
- Create a Facebook App in the Meta Developer Console
- Configure iOS and Android OAuth redirect URIs using the Expo scheme

### Backend environment variables (new)
```
GOOGLE_CLIENT_ID=          # iOS/Android OAuth client ID from Google Cloud Console
FACEBOOK_APP_ID=           # Meta App ID
FACEBOOK_APP_SECRET=       # Meta App Secret (for token verification)
APPLE_BUNDLE_ID=           # iOS bundle identifier (e.g., com.example.tdahouse)
```

---

## 8. Existing Login Screen Adaptation

The existing `mobile/app/login.tsx` implements email/password login. This screen must be **replaced** (not extended) with an SSO-only welcome screen. The existing `useLogin()` and `useRegister()` hooks in `use-auth.ts` will be deprecated and replaced by SSO-specific hooks.

The `AuthGuard` in `_layout.tsx` requires no changes — it already routes based on `useCurrentUser()` which reads from SecureStore.

The existing `app/signup.tsx` screen is redundant once SSO is the only auth method and should be removed (or hidden by removing its Stack.Screen entry).
