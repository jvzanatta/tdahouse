# Data Model: Chore Groups

**Branch**: `005-chore-groups` | **Date**: 2026-05-08

## New Entity: Group

**Table**: `groups`

| Column | Type | Constraints | Notes |
|---|---|---|---|
| id | uuid | PK, generated | `PRIMARY KEY DEFAULT gen_random_uuid()` |
| userId | uuid | NOT NULL, FK → users.id CASCADE DELETE | Scopes group to owner |
| name | varchar(50) | NOT NULL | Display name |
| displayOrder | integer | NOT NULL, DEFAULT 0 | Creation-order position; ascending sort |
| createdAt | timestamptz | NOT NULL, DEFAULT NOW() | Managed by TypeORM |
| updatedAt | timestamptz | NOT NULL, DEFAULT NOW() | Managed by TypeORM |

**Constraints**:
- `UNIQUE (userId, name)` — group names must be unique per user
- `FOREIGN KEY (userId) REFERENCES users(id) ON DELETE CASCADE` — deleting a user removes all their groups

**Relations**:
- `Group` →  `User` : ManyToOne (many groups belong to one user)
- `Group` → `Chore` : OneToMany (one group has many chores; chores nullable FK)

---

## Modified Entity: Chore

**Table**: `chores` (existing)

**Added columns**:

| Column | Type | Constraints | Notes |
|---|---|---|---|
| groupId | uuid | NULLABLE, FK → groups.id SET NULL ON DELETE | Null = personal (ungrouped) |

**New relation**:
- `Chore` → `Group` : ManyToOne, nullable, `onDelete: 'SET NULL'`

**Unchanged columns**: id, userId, name, recurringDays, createdAt, updatedAt, user, completions

---

## Modified Shared Type: ChoreWithCompletion

File: `shared/types/chore.ts`

Added field: `groupId: string | null`

---

## New Shared Types

File: `shared/types/group.ts` (new)

```typescript
export interface Group {
  id: string;
  userId: string;
  name: string;
  displayOrder: number;
  createdAt: string; // ISO-8601
  updatedAt: string; // ISO-8601
}

export interface CreateGroupDto {
  name: string;
}

export interface UpdateGroupDto {
  name: string;
}
```

---

## Entity Relationship Diagram

```
User (1) ──────< Group (N)
  │                │
  └──────< Chore (N) >── [optional] Group
```

- One user has many groups
- One user has many chores
- One chore optionally belongs to one group (groupId nullable)
- Deleting a user cascades to delete their groups and chores
- Deleting a group sets groupId = NULL on all its chores (moves them to personal)

---

## Migration Plan

**Migration file**: `backend/src/migrations/<timestamp>-AddChoreGroups.ts`

Steps (in order, within one transaction):
1. Create `groups` table with all columns and constraints
2. Add `groupId` nullable column to `chores` table
3. Add FK constraint `chores.groupId → groups.id ON DELETE SET NULL`
4. Add compound unique index `UQ_group_user_name` on `(userId, name)` in groups
