# Research: Activity History

**Feature**: `012-activity-history`
**Date**: 2026-05-11

---

## Decision 1: Pagination Strategy

**Decision**: Cursor-based pagination (opaque base64 cursor encoding `{createdAt, id}`)

**Rationale**: Offset pagination skips or duplicates items when new completions arrive while the user is mid-scroll (e.g., "page 2 offset 20" shifts if page 1 gained a row). A cursor anchored to the last seen `(createdAt, id)` is stable regardless of concurrent inserts. The `id` tiebreaker handles completions recorded within the same millisecond. Base64 encoding keeps the cursor opaque so the client is decoupled from the sort columns.

**Alternatives considered**:
- **Offset pagination**: Simpler but violates FR-009 (no duplicates/skips on concurrent inserts). Rejected.
- **Keyset on `id` alone**: UUID v4 has no time ordering; sort by UUID alone is meaningless. Rejected.
- **Keyset on `recordedAt` alone**: `recordedAt` is an `UpdateDateColumn` — it changes every time a completion is toggled. Unstable for ordering. Rejected in favour of adding a dedicated `createdAt` column.

---

## Decision 2: Stable Creation Timestamp

**Decision**: Add a `createdAt: Date` (`CreateDateColumn`) to `chore_completions`.

**Rationale**: The existing `recordedAt` is `UpdateDateColumn` — it reflects the last toggle (complete → incomplete → complete), not the original insertion time. History ordering must be stable and insertion-anchored. A separate `createdAt` set once at INSERT is the clean solution.

**Alternatives considered**:
- Reuse `recordedAt` for ordering: Changes on every update; produces jumpy history on re-completions. Rejected.
- Use `date` column for ordering: `date` is a calendar day string (YYYY-MM-DD), not precise enough within a day. Rejected as sole sort key.

---

## Decision 3: choreName & completerName Snapshots

**Decision**: Add `choreName VARCHAR(100)` and `completerName VARCHAR(100)` columns to `chore_completions`. Populate at upsert time (INSERT path only — updates to the `completed` flag do not re-snapshot). Columns are nullable to accommodate existing rows (best-effort backfill via JOIN in migration).

**Rationale**: The spec requires completions to survive chore deletion with their name intact (FR-011). Storing a snapshot at write time is the only approach that guarantees this without complex soft-delete schemes.

**Alternatives considered**:
- Join to `chores` at query time: Name disappears when chore is deleted. Rejected.
- Soft-delete chores: Scope creep; would require changes across all chore endpoints. Rejected (YAGNI).
- Store only `chore.id` and handle nulls: Already the current state; history shows nothing useful on deletion. Rejected.

---

## Decision 4: choreId Nullability & onDelete Behaviour

**Decision**: Make `choreId` nullable on `chore_completions`. Change `onDelete: 'CASCADE'` to `onDelete: 'SET NULL'`. Replace the `@Unique(['choreId', 'date'])` class-level constraint with a partial unique index `UNIQUE (choreId, date) WHERE choreId IS NOT NULL` (enforces the business rule for active chores while allowing multiple orphaned rows).

**Rationale**: Currently `onDelete: 'CASCADE'` deletes completion records when their chore is deleted, making history for deleted chores impossible. Setting the FK to NULL on chore deletion preserves the completion row; the `choreName` snapshot provides the display value.

**Alternatives considered**:
- Keep CASCADE: History disappears on chore deletion. Contradicts spec. Rejected.
- Soft-delete chores: Out of scope. Rejected.
- Copy name then keep CASCADE: Records still deleted on cascade — name snapshot in the deleted row helps nothing. Rejected.

---

## Decision 5: History Query Scope (Group-Aware)

**Decision**: The history endpoint returns completions where:
1. `cc.userId = requestingUserId` (all of the user's own completions, including for deleted chores)
2. OR the completion's chore belongs to a group the requesting user is a member of (housemates' completions visible)

TypeORM query uses a LEFT JOIN to `chores` and a LEFT JOIN to `user_group` (filtered by `userId`).

**Rationale**: Users want to see what their whole household did, not just themselves. The `user_group` join table already encodes group membership. Personal chores (groupId IS NULL) remain private to the owner.

**Alternatives considered**:
- Individual only: Contradicts the clarified spec. Rejected.
- All completions globally: No access control. Rejected.

---

## Decision 6: React Native List Component

**Decision**: Use React Native's built-in `FlatList` with `onEndReached` + `onEndReachedThreshold={0.3}`.

**Rationale**: For a personal household app the list will rarely exceed a few hundred items in a session (first page = 20, most users scroll a few pages). `FlatList` is sufficient and requires no additional dependency. `FlashList` (Shopify) would add a dependency for marginal gain (YAGNI).

**Alternatives considered**:
- `ScrollView` with all items: Unbounded memory; incompatible with infinite scroll. Rejected.
- `FlashList`: Better perf for very long lists; not justified at this scale. Deferred.

---

## Decision 7: TanStack Query Infinite Query Pattern

**Decision**: Use `useInfiniteQuery` from `@tanstack/react-query` v5. Each page is fetched with `getNextPageParam` returning the `nextCursor` from the last loaded page. `null` cursor = all pages loaded.

**Rationale**: `useInfiniteQuery` is the idiomatic TanStack Query v5 pattern for paginated lists. It manages caching, deduplication, and background refetch automatically. The existing project already uses TanStack Query v5.

**Alternatives considered**:
- Manual pagination with `useState`: Requires manual cache management. Rejected.
- Relay-style connections: Overkill for REST. Rejected.

---

## Decision 8: Date Grouping — Client-Side

**Decision**: Date grouping (inserting `DateSeparator` components between entries from different calendar days) is performed on the mobile client after fetching each page, NOT on the server.

**Rationale**: The server returns flat, time-ordered entries. Grouping on the client avoids a bespoke server response format and keeps the API simple. The client already has the user's local timezone and can format dates ("Today", "Yesterday", formatted date) without server involvement.

**Alternatives considered**:
- Server-side grouping (nested structure): Complicates the API contract; requires the server to know the client's timezone. Rejected.
- Separate server-side date buckets endpoint: Overengineering. Rejected.

---

## Decision 9: Migration Backfill Strategy

**Decision**: The migration adds `choreName` and `completerName` as nullable columns and performs a best-effort `UPDATE ... FROM chores JOIN users` to populate existing rows. Rows where the chore or user has already been deleted are left NULL (acceptable; these are old records predating the snapshot requirement).

**Rationale**: Requiring all existing records to have non-null snapshots would fail for already-deleted chores. Making them nullable avoids a blocking migration failure; the display layer falls back to "Unknown" if null.

**Alternatives considered**:
- NOT NULL with DEFAULT '': Misleading display ("" is not a chore name). Rejected.
- NOT NULL — migration must succeed for all rows: Fails if any referenced chore/user was cascade-deleted before this migration. Rejected.
