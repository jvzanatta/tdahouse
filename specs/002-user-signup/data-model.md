# Data Model: User Signup

**Feature**: 002-user-signup | **Date**: 2026-05-08

No new entities are introduced by this feature. The `User` entity was defined in feature 001 and is already migrated.

---

## Existing Entity: User

| Field           | Type      | Constraints                        | Notes                              |
|-----------------|-----------|------------------------------------|------------------------------------|
| `id`            | UUID      | PK, generated                      |                                    |
| `email`         | string    | UNIQUE, NOT NULL, lowercased       | Normalised to lowercase on write   |
| `passwordHash`  | string    | NOT NULL                           | bcrypt hash, never returned to client |
| `sortPreference`| enum      | DEFAULT `CREATION_ORDER`           | `CREATION_ORDER` \| `ALPHABETICAL` |
| `createdAt`     | timestamp | auto-set on insert                 |                                    |
| `updatedAt`     | timestamp | auto-set on update                 |                                    |

**Uniqueness rule**: `email` must be unique (enforced at DB level and application level).

**Registration invariants**:
- Email is normalized to lowercase before insert.
- Password is hashed with bcrypt (cost factor 10) before persisting.
- Plain-text password is never stored or logged.

---

## Shared Types (no changes)

`shared/types/user.ts` already exports `RegisterDto`, `AuthResponse`, and `UserProfile` — no additions needed for this feature.
