# Data Model: Activity History

**Feature**: `012-activity-history`
**Date**: 2026-05-11

---

## Modified Entity: `ChoreCompletion` (`chore_completions` table)

### Changes Required

| Column | Change | Detail |
|--------|--------|--------|
| `choreId` | Make nullable | `string \| null` — SET NULL when chore is deleted (was CASCADE) |
| `choreName` | ADD column | `VARCHAR(100)`, nullable (backfill from `chores.name`; null for pre-migration rows where chore deleted) |
| `completerName` | ADD column | `VARCHAR(100)`, nullable (backfill from `users.displayName ?? users.email`) |
| `createdAt` | ADD column | `TIMESTAMP WITH TIME ZONE`, `CreateDateColumn` — set once on INSERT; used for history ordering |
| Unique constraint | REPLACE | Remove class-level `@Unique(['choreId', 'date'])`; add partial DB index: `UNIQUE (choreId, date) WHERE choreId IS NOT NULL` |
| `onDelete` (choreId FK) | CHANGE | `CASCADE` → `SET NULL` |

### Full Updated Entity Shape

```typescript
// backend/src/completions/chore-completion.entity.ts (after migration)
ChoreCompletion {
  id: string;           // uuid PK
  choreId: string | null; // FK → chores.id, SET NULL on delete
  userId: string;       // FK → users.id, CASCADE on delete
  date: string;         // YYYY-MM-DD calendar day of completion
  completed: boolean;   // toggle state
  choreName: string | null;     // snapshot of chore.name at completion time
  completerName: string | null; // snapshot of user.displayName ?? user.email at completion time
  createdAt: Date;      // set once at INSERT (CreateDateColumn)
  recordedAt: Date;     // UpdateDateColumn — last toggle time (existing, unchanged)
}
```

### Migration Summary

File: `backend/src/migrations/<timestamp>-AddHistorySnapshots.ts`

1. `ALTER TABLE chore_completions ADD COLUMN "choreName" VARCHAR(100)` — nullable
2. `ALTER TABLE chore_completions ADD COLUMN "completerName" VARCHAR(100)` — nullable
3. `ALTER TABLE chore_completions ADD COLUMN "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()`
4. `UPDATE chore_completions cc SET "choreName" = c.name, "completerName" = COALESCE(u."displayName", u.email) FROM chores c, users u WHERE cc."choreId" = c.id AND cc."userId" = u.id` — best-effort backfill
5. `ALTER TABLE chore_completions ALTER COLUMN "choreId" DROP NOT NULL`
6. `ALTER TABLE chore_completions DROP CONSTRAINT IF EXISTS "UQ_chore_completions_choreId_date"`
7. `CREATE UNIQUE INDEX IF NOT EXISTS "IDX_chore_completions_choreId_date" ON chore_completions ("choreId", date) WHERE "choreId" IS NOT NULL`
8. `ALTER TABLE chore_completions DROP CONSTRAINT "<fk_choreId_cascade>"` + re-add with `ON DELETE SET NULL`

---

## New Shared Types: `shared/types/history.ts`

```typescript
export interface HistoryEntry {
  id: string;
  choreName: string;       // snapshot; falls back to 'Unknown chore' if null on display
  completedBy: string;     // snapshot of completer's name; falls back to 'Unknown' if null on display
  date: string;            // YYYY-MM-DD (calendar day)
  createdAt: string;       // ISO 8601 timestamp (for sorting and display of exact time)
}

export interface HistoryPage {
  items: HistoryEntry[];
  nextCursor: string | null; // opaque base64 cursor; null means no more pages
}

export interface HistoryQueryDto {
  cursor?: string; // opaque cursor from previous page
  limit?: number;  // default 20, max 50
}
```

---

## Unchanged Entities (referenced, not modified)

### `Chore` (`chores`)
- `id`, `userId`, `name`, `groupId`, `recurringDays`, `alarmTime`, `createdAt`, `updatedAt`
- No changes required.

### `User` (`users`)
- `id`, `email`, `displayName`, `authProvider`, `authProviderId`, `avatarUrl`, `passwordHash`, `sortPreference`
- No changes required.

### `UserGroup` (`user_group`)
- `id`, `userId`, `groupId`, `role`, `joinedAt`
- Used in history query to scope group completions. No changes required.

### `Group` (`groups`)
- `id`, `creatorId`, `name`, `displayOrder`, `createdAt`, `updatedAt`
- No changes required.

---

## History Query Logic

The `GET /completions/history` endpoint returns completions the requesting user is entitled to see:

```
Visible completions = 
  (cc.userId = requestingUserId)                     -- all of the user's own completions
  UNION
  (chore.groupId ∈ user's groups AND chore exists)  -- housemates' completions in shared groups
```

TypeORM query pattern:
```
SELECT cc FROM chore_completions cc
LEFT JOIN chores c ON c.id = cc.choreId
LEFT JOIN user_group ug ON ug.groupId = c.groupId AND ug.userId = :requestingUserId
WHERE cc.userId = :requestingUserId
   OR (c.groupId IS NOT NULL AND ug.id IS NOT NULL)
ORDER BY cc.createdAt DESC, cc.id DESC
LIMIT :limit + 1  -- fetch one extra to determine hasNextPage
```

Cursor is decoded from the `cursor` query param as base64 JSON `{ "createdAt": "<ISO>", "id": "<UUID>" }`.
When cursor is present, add: `AND (cc.createdAt, cc.id) < (:cursorCreatedAt, :cursorId)`.

`nextCursor` in the response is `null` when the fetched count ≤ `limit`.
