# Data Model: SSO Authentication (011-sso-auth)

## Changes to Existing Entities

### User (modified)

**File**: `backend/src/users/user.entity.ts`

| Field | Before | After | Notes |
|-------|--------|-------|-------|
| `passwordHash` | `string` (required) | `string \| null` (nullable) | SSO users have no password |
| `authProvider` | — | `AuthProvider` enum, default `'local'` | New column |
| `authProviderId` | — | `string \| null` | Provider's user ID (sub/id claim). New column. |
| `displayName` | — | `string \| null` | From provider on sign-up. New column. |
| `avatarUrl` | — | `string \| null` | Profile picture URL from provider. New column. |

**Enum** (new, defined in entity file):
```
AuthProvider = 'local' | 'google' | 'facebook' | 'apple'
```

**Constraints**:
- `email` remains `UNIQUE` (existing constraint, unchanged)
- `(authProvider, authProviderId)` composite `UNIQUE` index (new) — prevents duplicate provider accounts
- `authProviderId` is null for `'local'` users

**State transitions**:
```
[new SSO user]  → authProvider=google/facebook/apple, authProviderId=<sub>, passwordHash=null
[existing local user] → authProvider=local, authProviderId=null, passwordHash=<hash>
```

No migration of existing users to SSO — local users remain local. SSO and local accounts coexist.

---

## New Shared Types

**File**: `shared/types/user.ts` (additions)

```typescript
export type AuthProvider = 'local' | 'google' | 'facebook' | 'apple';

export interface SsoLoginDto {
  token: string;        // ID token (Google/Apple) or access token (Facebook)
  displayName?: string; // Apple sends only on first auth
  email?: string;       // Apple sends only on first auth
}

export interface SsoConflictError {
  message: string;
  existingProvider: AuthProvider;
}
```

**Modified**: `UserProfile`

```typescript
export interface UserProfile {
  id: string;
  email: string;
  displayName: string | null;  // NEW
  avatarUrl: string | null;    // NEW
  authProvider: AuthProvider;  // NEW
  sortPreference: SortPreference;
}
```

---

## Database Migration

**Migration file**: `backend/src/migrations/<timestamp>-AddSsoAuth.ts`

**Operations** (in order, all within one migration):

1. Add `authProvider` column (enum type, default `'local'`, NOT NULL)
2. Add `authProviderId` column (varchar, nullable)
3. Add `displayName` column (varchar, nullable)
4. Add `avatarUrl` column (varchar, nullable)
5. Alter `passwordHash` column to allow NULL
6. Create composite unique index on `(authProvider, authProviderId)` WHERE `authProviderId IS NOT NULL`

**Down migration** (reverse order):
1. Drop composite unique index
2. Restore `passwordHash` NOT NULL constraint (requires backfill — down migration is destructive for SSO users; acceptable for development)
3. Drop `avatarUrl`, `displayName`, `authProviderId`, `authProvider` columns

---

## Session Entity (no change)

Sessions are represented as stateless JWTs — no session table exists or is needed. The only change is the JWT expiry (`JWT_EXPIRY` env var: `7d` → `30d`).

---

## Relationships (unchanged)

- `User` → `Chore` (OneToMany) — unchanged
- `User` → `ChoreCompletion` (OneToMany) — unchanged
- `User` → `UserGroup` — unchanged
- `User` → `GroupInvitation` — unchanged
