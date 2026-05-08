# Data Model: Weekly Chore List

**Branch**: `001-weekly-chore-list` | **Date**: 2026-05-07

---

## Enums

### Weekday

```
enum Weekday {
  MONDAY
  TUESDAY
  WEDNESDAY
  THURSDAY
  FRIDAY
  SATURDAY
  SUNDAY
}
```

### SortPreference

```
enum SortPreference {
  CREATION_ORDER
  ALPHABETICAL
}
```

---

## Entities

### User

Represents an authenticated user who owns a set of chores.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PK, generated | |
| email | String | Unique, required | Lowercased on write |
| password_hash | String | Required | bcrypt, never returned in responses |
| sort_preference | SortPreference | Required, default: CREATION_ORDER | Synced per user |
| created_at | DateTime | Auto, immutable | |
| updated_at | DateTime | Auto-updated | |

**Relationships**: one User → many Chores, many ChoreCompletions.

---

### Chore

Represents a recurring household task owned by one user.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PK, generated | |
| user_id | UUID | FK → User.id, required | Cascade delete |
| name | String | Required, max 100 chars | Trimmed on write |
| recurring_days | Weekday[] | Required, min 1 element | PostgreSQL enum array |
| created_at | DateTime | Auto, immutable | Determines creation-order sort |
| updated_at | DateTime | Auto-updated | |

**Relationships**: one Chore → many ChoreCompletions (cascade delete on chore removal).

**Validation rules**:
- `name`: non-empty after trimming; max 100 characters.
- `recurring_days`: array length ≥ 1; all values must be valid `Weekday` enum members;
  duplicates are stripped on write.

**Query pattern** — chores for a given day:
```sql
SELECT * FROM "Chore"
WHERE user_id = $1
  AND recurring_days @> ARRAY[$2]::weekday[]
ORDER BY created_at ASC  -- or name ASC depending on sort_preference
```

---

### ChoreCompletion

Records whether a specific chore was completed on a specific calendar date.

| Field | Type | Constraints | Notes |
|-------|------|-------------|-------|
| id | UUID | PK, generated | |
| chore_id | UUID | FK → Chore.id, required | Cascade delete |
| user_id | UUID | FK → User.id, required | Denormalised for fast user-scoped queries |
| date | Date | Required | YYYY-MM-DD; provided by client's local clock |
| completed | Boolean | Required, default: true | false = explicitly marked undone |
| recorded_at | DateTime | Auto-updated on upsert | |

**Unique constraint**: `(chore_id, date)` — one record per chore per day.

**Upsert behaviour**: `PUT /chores/:id/completions/:date` always upserts on the unique
constraint; no separate create/delete endpoint.

**Relationships**: belongs to one Chore and one User.

---

## TypeORM Entities (authoritative)

```typescript
// src/users/user.entity.ts
import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn, OneToMany,
} from 'typeorm';
import { Chore } from '../chores/chore.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';

export enum SortPreference {
  CREATION_ORDER = 'CREATION_ORDER',
  ALPHABETICAL   = 'ALPHABETICAL',
}

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  passwordHash: string;

  @Column({
    type: 'enum',
    enum: SortPreference,
    default: SortPreference.CREATION_ORDER,
  })
  sortPreference: SortPreference;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @OneToMany(() => Chore, (chore) => chore.user)
  chores: Chore[];

  @OneToMany(() => ChoreCompletion, (c) => c.user)
  completions: ChoreCompletion[];
}
```

```typescript
// src/chores/chore.entity.ts
import {
  Entity, PrimaryGeneratedColumn, Column,
  CreateDateColumn, UpdateDateColumn,
  ManyToOne, OneToMany, JoinColumn,
} from 'typeorm';
import { User } from '../users/user.entity';
import { ChoreCompletion } from '../completions/chore-completion.entity';

export enum Weekday {
  MONDAY    = 'MONDAY',
  TUESDAY   = 'TUESDAY',
  WEDNESDAY = 'WEDNESDAY',
  THURSDAY  = 'THURSDAY',
  FRIDAY    = 'FRIDAY',
  SATURDAY  = 'SATURDAY',
  SUNDAY    = 'SUNDAY',
}

@Entity('chores')
export class Chore {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  userId: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'enum', enum: Weekday, array: true })
  recurringDays: Weekday[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @ManyToOne(() => User, (user) => user.chores, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @OneToMany(() => ChoreCompletion, (c) => c.chore)
  completions: ChoreCompletion[];
}
```

```typescript
// src/completions/chore-completion.entity.ts
import {
  Entity, PrimaryGeneratedColumn, Column,
  UpdateDateColumn, ManyToOne, JoinColumn, Unique,
} from 'typeorm';
import { Chore } from '../chores/chore.entity';
import { User } from '../users/user.entity';

@Entity('chore_completions')
@Unique(['choreId', 'date'])
export class ChoreCompletion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  choreId: string;

  @Column()
  userId: string;

  @Column({ type: 'date' })
  date: string; // stored as YYYY-MM-DD

  @Column({ default: true })
  completed: boolean;

  @UpdateDateColumn()
  recordedAt: Date;

  @ManyToOne(() => Chore, (chore) => chore.completions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'choreId' })
  chore: Chore;

  @ManyToOne(() => User, (user) => user.completions, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;
}
```

---

## State Transitions

### Chore Lifecycle

```
[Create] → active (appears on scheduled days every week)
         → [Edit name/days] → active (updated schedule applies going forward)
         → [Delete] → removed (future occurrences gone; past completions soft-preserved)
```

### ChoreCompletion Toggle

```
[no record] → PUT { completed: true }  → record created (done)
[done]      → PUT { completed: false } → record updated (undone)
[undone]    → PUT { completed: true }  → record updated (done)
```

---

## Shared TypeScript Types (`shared/types/`)

```typescript
// chore.ts
export type Weekday =
  | 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY'
  | 'FRIDAY' | 'SATURDAY' | 'SUNDAY';

export type SortPreference = 'CREATION_ORDER' | 'ALPHABETICAL';

export interface Chore {
  id: string;
  userId: string;
  name: string;
  recurringDays: Weekday[];
  createdAt: string; // ISO-8601
}

export interface ChoreWithCompletion extends Chore {
  completedOnDate: boolean; // computed for the queried date
}

export interface CreateChoreDto {
  name: string;         // max 100 chars, trimmed
  recurringDays: Weekday[]; // min 1
}

export interface UpdateChoreDto {
  name?: string;
  recurringDays?: Weekday[];
}

// completion.ts
export interface ChoreCompletion {
  choreId: string;
  date: string; // YYYY-MM-DD
  completed: boolean;
}

export interface UpsertCompletionDto {
  completed: boolean;
}

// user.ts
export interface UserProfile {
  id: string;
  email: string;
  sortPreference: SortPreference;
}

export interface UpdatePreferencesDto {
  sortPreference: SortPreference;
}

export interface LoginDto {
  email: string;
  password: string;
}

export interface AuthResponse {
  accessToken: string;
  user: UserProfile;
}
```
