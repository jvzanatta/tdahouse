# Data Model: Group Sharing & Collaborative Tasks

**Branch**: `006-group-sharing` | **Date**: 2026-05-09

## Overview

This feature converts the group–user relationship from 1:N (one user owns many groups) to N:N (a group can have many members; a user can belong to many groups). A new `group_invitations` table manages the invite lifecycle. The `groups` table is refactored: `userId` (owner FK) is renamed to `creatorId` and a `user_group` join table replaces the direct ownership link for membership queries.

---

## Modified Entities

### `groups` table — CHANGED

```
groups
├── id           uuid PK DEFAULT uuid_generate_v4()
├── creatorId    uuid NOT NULL  ← renamed from userId; FK → users(id) ON DELETE CASCADE
├── name         varchar(50) NOT NULL
├── displayOrder integer NOT NULL DEFAULT 0
├── createdAt    TIMESTAMP DEFAULT now()
└── updatedAt    TIMESTAMP DEFAULT now()

Constraints:
  UNIQUE (creatorId, name)   ← renamed from UQ_group_user_name
  FK FK_groups_creatorId → users(id) ON DELETE CASCADE
```

**TypeORM Entity changes**:
- `userId` property → `creatorId`
- `@ManyToOne(() => User)` relation target remains `User` but uses column name `creatorId`
- Remove `@Unique(['userId', 'name'])` → replace with `@Unique(['creatorId', 'name'])`
- Add `@ManyToMany(() => User, (user) => user.groups, { through: UserGroup })` OR use `@OneToMany(() => UserGroup)` (see below)
- Remove direct `@OneToMany` shortcut — membership is now via `UserGroup`

**Impact on existing queries**:
- `GroupsService.findAll(userId)` → change to query via `UserGroup` join
- `GroupsService.findOwned(userId, groupId)` → kept for rename/delete (only creator can rename/delete)
- `ChoresService.findByDate(userId, date)` → extend WHERE clause to include chores belonging to groups where `userId` is a member via `user_group`
- `CompletionsService.toggle(userId, choreId, date)` → extend access check to allow any group member to toggle

---

### `users` table — MINOR CHANGE

No schema change. Display name concept: `email` is used as display name for now (first part before `@`). No new column — the spec says "display names" and the current `User` entity has only `email`. Deriving display name from email is handled in the API response mapper. 

**Future**: add a `displayName` column when user profile management is built.

---

## New Entities

### `user_group` — NEW join table

```
user_group
├── id        uuid PK DEFAULT uuid_generate_v4()
├── userId    uuid NOT NULL  FK → users(id) ON DELETE CASCADE
├── groupId   uuid NOT NULL  FK → groups(id) ON DELETE CASCADE
├── role      enum('owner', 'member') NOT NULL DEFAULT 'member'
├── joinedAt  TIMESTAMP NOT NULL DEFAULT now()

Constraints:
  UNIQUE (userId, groupId)   ← one row per user-group pair
  FK FK_user_group_userId → users(id) ON DELETE CASCADE
  FK FK_user_group_groupId → groups(id) ON DELETE CASCADE
  INDEX on (groupId)         ← fast member lookups
```

**TypeORM Entity**:
```typescript
@Entity('user_group')
@Unique(['userId', 'groupId'])
export class UserGroup {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() userId!: string;
  @Column() groupId!: string;
  @Column({ type: 'enum', enum: GroupRole, default: GroupRole.MEMBER }) role!: GroupRole;
  @CreateDateColumn() joinedAt!: Date;

  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'userId' }) user!: User;
  @ManyToOne(() => Group, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'groupId' }) group!: Group;
}

export enum GroupRole { OWNER = 'owner', MEMBER = 'member' }
```

**Lifecycle rules**:
- Row inserted with `role = 'owner'` when a group is created.
- Row inserted with `role = 'member'` when an invitation is accepted.
- Row deleted when a member leaves (`DELETE /groups/:id/members/me`).
- Cascade: row deleted automatically when the parent `user` or `group` is deleted (ON DELETE CASCADE).

---

### `group_invitations` — NEW table

```
group_invitations
├── id              uuid PK DEFAULT uuid_generate_v4()
├── groupId         uuid NOT NULL  FK → groups(id) ON DELETE CASCADE
├── invitedByUserId uuid NOT NULL  FK → users(id) ON DELETE CASCADE
├── email           varchar(255) NOT NULL  ← invitee email (lowercased)
├── tokenHash       varchar(64) NOT NULL UNIQUE  ← SHA-256 hex of raw token
├── status          enum('pending','accepted','cancelled','expired') NOT NULL DEFAULT 'pending'
├── expiresAt       TIMESTAMP NOT NULL  ← createdAt + 7 days
├── createdAt       TIMESTAMP DEFAULT now()
└── updatedAt       TIMESTAMP DEFAULT now()

Constraints:
  FK FK_invitations_groupId → groups(id) ON DELETE CASCADE
  FK FK_invitations_invitedByUserId → users(id) ON DELETE CASCADE
  UNIQUE (tokenHash)
  INDEX on (email, status)   ← fast lookup on register auto-accept
```

**TypeORM Entity**:
```typescript
@Entity('group_invitations')
export class GroupInvitation {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column() groupId!: string;
  @Column() invitedByUserId!: string;
  @Column({ length: 255 }) email!: string;
  @Column({ length: 64, unique: true }) tokenHash!: string;
  @Column({ type: 'enum', enum: InviteStatus, default: InviteStatus.PENDING }) status!: InviteStatus;
  @Column({ type: 'timestamp' }) expiresAt!: Date;
  @CreateDateColumn() createdAt!: Date;
  @UpdateDateColumn() updatedAt!: Date;

  @ManyToOne(() => Group, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'groupId' }) group!: Group;
  @ManyToOne(() => User, { onDelete: 'CASCADE' }) @JoinColumn({ name: 'invitedByUserId' }) invitedBy!: User;
}

export enum InviteStatus { PENDING = 'pending', ACCEPTED = 'accepted', CANCELLED = 'cancelled', EXPIRED = 'expired' }
```

**Lifecycle rules**:
- `status = 'pending'` on creation; `expiresAt = now() + 7 days`.
- `status = 'accepted'` + `UserGroup` row inserted when invitee clicks accept.
- `status = 'cancelled'` when owner cancels via API.
- `status = 'expired'` set lazily when a `pending` token is looked up after `expiresAt` (no background job needed for MVP).
- All outstanding `pending` invites for `(email, groupId)` are set to `'accepted'`/invalidated when one of them is accepted (prevents duplicate membership from multiple pending links).
- On new user sign-up: all `pending` invites matching the new `email` are auto-accepted.

---

## Migration

**File**: `backend/src/migrations/<timestamp>-GroupSharingRefactor.ts`

Steps (up):
1. Add `creatorId` uuid column to `groups` (nullable initially).
2. `UPDATE groups SET "creatorId" = "userId"` — copy existing owner FK.
3. Set `creatorId` NOT NULL.
4. Add FK `FK_groups_creatorId → users(id) ON DELETE CASCADE`.
5. Drop old FK `FK_groups_userId`.
6. Drop `userId` column from `groups`.
7. Rename constraint `UQ_group_user_name` → `UQ_group_creator_name` (drop + recreate).
8. Create `user_group` table with constraints.
9. Seed `user_group`: `INSERT INTO user_group (id, "userId", "groupId", role, "joinedAt") SELECT uuid_generate_v4(), g."creatorId", g.id, 'owner', g."createdAt" FROM groups g`.
10. Create `group_invitations` table with constraints.

Steps (down): reverse in reverse order.

---

## Shared Types Changes

### `shared/types/group.ts` — UPDATED

```typescript
// existing interfaces kept; add:
export interface GroupMember {
  userId: string;
  displayName: string;   // derived from email: part before '@'
  role: 'owner' | 'member';
  joinedAt: string;
}

export interface Group {
  id: string;
  creatorId: string;     // renamed from userId
  name: string;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}
```

### `shared/types/invitation.ts` — NEW

```typescript
export type InviteStatus = 'pending' | 'accepted' | 'cancelled' | 'expired';

export interface GroupInvitation {
  id: string;
  groupId: string;
  email: string;
  status: InviteStatus;
  expiresAt: string;
  createdAt: string;
}

export interface SendInviteDto {
  email: string;
}
```
