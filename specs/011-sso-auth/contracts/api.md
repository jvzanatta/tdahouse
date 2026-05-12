# API Contracts: SSO Authentication (011-sso-auth)

Base path: `/api/v1`  
Auth: Bearer JWT (all endpoints except those marked `[public]`)

---

## New Endpoints

### POST /auth/sso/google `[public]`

Exchange a Google ID token for an app JWT. Creates a new user on first call; logs in an existing user on subsequent calls.

**Request**
```json
{
  "token": "<Google ID token>"
}
```

**Response 200** — sign-up or login success
```json
{
  "accessToken": "<app JWT>",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "displayName": "Jane Doe",
    "avatarUrl": "https://...",
    "authProvider": "google",
    "sortPreference": "CREATION_ORDER"
  }
}
```

**Response 409** — email already registered via different provider
```json
{
  "message": "Account already registered via facebook",
  "existingProvider": "facebook"
}
```

**Response 401** — invalid or expired Google token
```json
{ "message": "Invalid Google token" }
```

---

### POST /auth/sso/facebook `[public]`

Exchange a Facebook access token for an app JWT.

**Request**
```json
{
  "token": "<Facebook access token>"
}
```

**Response 200** — same shape as `/auth/sso/google` response 200, with `"authProvider": "facebook"`

**Response 409** — same shape as `/auth/sso/google` response 409

**Response 401**
```json
{ "message": "Invalid Facebook token" }
```

---

### POST /auth/sso/apple `[public]`

Exchange an Apple identity token for an app JWT.

**Request**
```json
{
  "token": "<Apple identity token>",
  "displayName": "Jane Doe",
  "email": "jane@privaterelay.appleid.com"
}
```
> `displayName` and `email` are optional — Apple only sends them on the very first sign-in. On subsequent sign-ins, the backend retrieves them from the stored user record.

**Response 200** — same shape as `/auth/sso/google` response 200, with `"authProvider": "apple"`

**Response 409** — same shape as `/auth/sso/google` response 409

**Response 401**
```json
{ "message": "Invalid Apple identity token" }
```

---

### GET /auth/me

Validate the current session and return the authenticated user's profile. Used by the mobile app for background session validation on launch.

**Request**: No body. Requires `Authorization: Bearer <token>` header.

**Response 200**
```json
{
  "id": "uuid",
  "email": "user@example.com",
  "displayName": "Jane Doe",
  "avatarUrl": "https://...",
  "authProvider": "google",
  "sortPreference": "CREATION_ORDER"
}
```

**Response 401** — token missing, expired, or invalid
```json
{ "message": "Unauthorized" }
```

---

## Modified Endpoints

### POST /auth/register `[public]` — no functional change

Remains email/password registration. The `passwordHash` column is now nullable in the DB, but this endpoint always sets it. No contract change.

### POST /auth/login `[public]` — no functional change

Remains email/password login. No contract change.

---

## Deprecated Endpoints (not removed in this feature)

None — existing endpoints remain available. The mobile app will stop calling `/auth/register` and `/auth/login` after this feature ships, but the endpoints remain for backward compatibility.

---

## Updated Shared Types

**File**: `shared/types/user.ts`

```typescript
export type AuthProvider = 'local' | 'google' | 'facebook' | 'apple';

// Existing type — MODIFIED (new fields added)
export interface UserProfile {
  id: string;
  email: string;
  displayName: string | null;   // NEW
  avatarUrl: string | null;     // NEW
  authProvider: AuthProvider;   // NEW
  sortPreference: SortPreference;
}

// New type
export interface SsoLoginDto {
  token: string;
  displayName?: string;
  email?: string;
}

// New type
export interface SsoConflictError {
  message: string;
  existingProvider: AuthProvider;
}
```

---

## Error Code Reference

| HTTP Status | Scenario |
|-------------|----------|
| 200 | Successful sign-up or login |
| 401 | Invalid/expired provider token; missing or expired app JWT |
| 409 | Email registered under a different SSO provider |
| 500 | Provider verification service unreachable (surface as generic error to client) |
