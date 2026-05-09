# Tasks: Group Sharing & Collaborative Tasks

**Input**: Design documents from `specs/006-group-sharing/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/api.md ✅, quickstart.md ✅

**Tests**: Unit tests for all service-layer functions; integration tests for all new API endpoints (constitution mandate).

**Organization**: Tasks grouped by user story for independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Parallelizable — different files, no incomplete dependencies
- **[Story]**: US1 = Share via Email Invite, US2 = Collaborative Tasks, US3 = Manage Pending Invites

---

## Phase 1: Setup (Install & Configure)

**Purpose**: Install the email library and wire environment variables before any new code is written.

- [x] T001 Install `@nestjs-modules/mailer` and `nodemailer` dependencies in `backend/` (`npm install @nestjs-modules/mailer nodemailer` + `npm install --save-dev @types/nodemailer`)
- [x] T002 [P] Add email and app-URL environment variables to `backend/.env` and `backend/.env.example` (`MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM`, `APP_BASE_URL`)

**Checkpoint**: `backend/package.json` includes mailer deps; `.env.example` documents all new keys.

---

## Phase 2: Foundation (Blocking Prerequisites)

**Purpose**: Shared types, new entities, DB migration, and mail infrastructure that ALL user stories depend on. No US work can begin until this phase is complete.

**⚠️ CRITICAL**: Complete every task in this phase before starting Phase 3+.

- [x] T003 [P] Create `shared/types/invitation.ts` — define `InviteStatus` union, `GroupInvitation`, and `SendInviteDto` interfaces per data-model.md
- [x] T004 [P] Update `shared/types/group.ts` — rename `Group.userId` → `Group.creatorId`; add `GroupMember` interface (`userId`, `displayName`, `role`, `joinedAt`)
- [x] T005 [P] Create `backend/src/groups/user-group.entity.ts` — `UserGroup` TypeORM entity and `GroupRole` enum (`owner` | `member`) per data-model.md
- [x] T006 [P] Create `backend/src/invitations/group-invitation.entity.ts` — `GroupInvitation` TypeORM entity and `InviteStatus` enum per data-model.md
- [x] T007 Update `backend/src/groups/group.entity.ts` — rename `userId` column to `creatorId`; update `@ManyToOne` JoinColumn name; update `@Unique` decorator to `['creatorId', 'name']`; add `@OneToMany(() => UserGroup)` relation (depends on T005)
- [x] T008 Update `backend/src/database/data-source.ts` — add `UserGroup` and `GroupInvitation` to the entities array (depends on T005, T006)
- [x] T009 Create `backend/src/migrations/<timestamp>-GroupSharingRefactor.ts` — hand-written migration implementing all steps in data-model.md: add `creatorId` column, copy from `userId`, set NOT NULL, add FK, drop old FK + column, recreate unique constraint as `(creatorId, name)`, create `user_group` table, seed `user_group` from existing groups, create `group_invitations` table (depends on T007, T008)
- [x] T010 [P] Create `backend/src/mail/mail.module.ts` — `MailerModule.forRootAsync` reading SMTP config from `process.env`; export for use by other modules
- [x] T011 Create `backend/src/mail/mail.service.ts` — injectable `MailService` with `sendInvitationEmail(to, inviterDisplayName, groupName, rawToken)` using inline HTML template per contracts/api.md (depends on T010)

**Checkpoint**: `shared/types/` types compile; all entities defined; migration file written and runs clean (`npm run migration:run` in `backend/`); `MailService` injectable.

---

## Phase 3: User Story 1 — Share a Group via Email Invite (Priority: P1) 🎯 MVP

**Goal**: A group member types an email, an invite is sent, the recipient clicks the link, accepts, and the group appears on their home page. New users who sign up with an invited email are auto-accepted.

**Independent Test**: Register two accounts (A and B). A creates a group. A calls `POST /groups/:id/invitations` with B's email. Check Mailtrap for the email. Click the accept link while logged in as B. Call `GET /groups` as B — the shared group must appear. Call `GET /groups/:id/members` — both A and B must appear.

### Implementation

- [x] T012 [P] [US1] Create `backend/src/invitations/invitations.service.ts` — `InvitationsService` with `sendInvite(callerUserId, groupId, dto)`, `acceptByToken(rawToken, acceptingUserId?)`, and `autoAcceptForEmail(email, newUserId)` methods; token is `crypto.randomBytes(32).toString('hex')` stored as SHA-256 hash; `expiresAt = now + 7 days`; inserts `UserGroup` row on accept
- [x] T013 [P] [US1] Update `backend/src/groups/groups.service.ts` — rewrite `findAll(userId)` to query via `user_group` JOIN; add `assertMember(userId, groupId): Promise<void>` (throws `ForbiddenException` if not a member); update `create()` to also insert a `user_group` row with `role = 'owner'` after group save; update `findOwned` to use `creatorId` column name
- [x] T014 [US1] Create `backend/src/invitations/invitations.controller.ts` — `@Public()` `GET /invitations/:token/accept` endpoint: hash token, look up invitation, check expiry/status; if authenticated accept and return `{ groupId, groupName }`; if unauthenticated return 302 redirect to `tdahouse://auth/signup?inviteToken=<token>` (depends on T012)
- [x] T015 [US1] Create `backend/src/invitations/invitations.module.ts` — wire `InvitationsService`, `InvitationsController`, import `TypeOrmModule.forFeature([GroupInvitation, UserGroup, Group, User])`, import `MailModule`; export `InvitationsService` (depends on T012, T014)
- [x] T016 [US1] Update `backend/src/groups/groups.controller.ts` — add `POST /groups/:id/invitations` handler: calls `groupsService.assertMember()` then delegates to `invitationsService.sendInvite()`; return 201 with `GroupInvitation` response shape (depends on T013, T015)
- [x] T017 [US1] Update `backend/src/groups/groups.module.ts` — add `UserGroup` to `TypeOrmModule.forFeature`; import `InvitationsModule`; import `MailModule` (depends on T015)
- [x] T018 [US1] Update `backend/src/auth/auth.service.ts` — after saving a new user in `register()`, call `invitationsService.autoAcceptForEmail(saved.email, saved.id)` to auto-join any pending invited groups (depends on T012, T015)
- [x] T019 [US1] Update `backend/src/app.module.ts` — import `MailModule` and `InvitationsModule` (depends on T015, T010)
- [x] T020 [P] [US1] Create `mobile/hooks/use-invitations.ts` — `useSendInvite(groupId)` mutation hook calling `POST /groups/:id/invitations`
- [x] T021 [P] [US1] Update `mobile/components/chores/group-header.tsx` — add "Invite" icon/button that navigates to `mobile/app/group/[id]/invite.tsx`
- [x] T022 [US1] Create `mobile/app/group/[id]/invite.tsx` — invite form screen: `TextInput` for email, submit calls `useSendInvite`, shows validation errors; styled per `DESIGN.md` (depends on T020, T021)

### Tests for User Story 1

- [x] T023 [P] [US1] Create `backend/src/invitations/invitations.service.spec.ts` — unit tests: `sendInvite` stores hashed token, `acceptByToken` inserts `UserGroup` row and marks invite accepted, expired/cancelled tokens return 410, self-invite returns 400, duplicate membership returns 409
- [x] T024 [P] [US1] Update `backend/src/groups/groups.service.spec.ts` — update existing tests for `creatorId` rename; add test that `findAll` returns groups via `user_group` JOIN; add test that `create` inserts a `user_group` owner row

**Checkpoint**: US1 end-to-end invite flow works. `POST /groups/:id/invitations` → email sent → `GET /invitations/:token/accept` → B appears in `GET /groups` response.

---

## Phase 4: User Story 2 — Collaborate on Tasks Within a Shared Group (Priority: P2)

**Goal**: All group members can see the group's chores, add new chores, and toggle completion. Task state changes are visible to other members within 5 seconds (polling).

**Independent Test**: With two accounts both in the same group (from US1), toggle a chore completion as User B. Wait up to 5 seconds. Verify User A's home screen reflects the checked state without a manual refresh.

### Implementation

- [x] T025 [US2] Update `backend/src/chores/chores.service.ts` — extend `findByDate(userId, date)` query: return chores where `chore.userId = userId` OR `chore.groupId IN (SELECT groupId FROM user_group WHERE userId = :userId)` using a LEFT JOIN; deduplicate results
- [x] T026 [P] [US2] Update `backend/src/completions/completions.service.ts` — change the authorization check in `toggle(userId, choreId, date)` to allow any member of the chore's group (not just the chore owner) to toggle completion; fetch the chore's `groupId` and confirm caller is a member via `user_group`
- [x] T027 [P] [US2] Update `backend/src/groups/groups.service.ts` — add `getMembers(callerUserId, groupId): Promise<GroupMember[]>` (assert caller is a member, then return `user_group` joined with `users`; derive `displayName` from email prefix); add `leaveGroup(userId, groupId): Promise<void>` (assert caller is a non-owner member, delete `user_group` row)
- [x] T028 [US2] Update `backend/src/groups/groups.controller.ts` — add `GET /groups/:id/members` (returns `GroupMember[]`) and `DELETE /groups/:id/members/me` (204, owner gets 403) (depends on T027)
- [x] T029 [P] [US2] Update `mobile/hooks/use-groups.ts` — add `useGroupMembers(groupId)` query hook calling `GET /groups/:id/members`
- [x] T030 [US2] Update `mobile/hooks/use-chores.ts` — add `refetchInterval: 5000` and `refetchIntervalInBackground: false` to `useChoresForDate` when `hasSharedGroups` flag is true; derive flag from `useGroups()` result by checking if any group has `creatorId !== currentUserId`

### Tests for User Story 2

- [x] T031 [P] [US2] Update `backend/src/chores/chores.service.spec.ts` — add tests: group-member sees chores in shared group; non-member cannot see group chores; own chores (no group) still returned
- [x] T032 [P] [US2] Update `backend/src/completions/completions.service.spec.ts` — add tests: group member can toggle completion on a group chore owned by another user; non-member cannot toggle

**Checkpoint**: US2 collaboration works. Both members see the same chores list. Toggling on one device updates the state within 5 s on the other (polling).

---

## Phase 5: User Story 3 — Re-invite and Manage Pending Invites (Priority: P3)

**Goal**: The group owner can view all pending invitations, cancel any, and resend any (rotating the token and sending a fresh email).

**Independent Test**: Owner sends an invite. Calls `GET /groups/:id/invitations` — sees it as pending. Calls `DELETE /groups/:id/invitations/:invId` — invitation removed. Clicks the original accept link — receives 410 Gone.

### Implementation

- [x] T033 [P] [US3] Update `backend/src/invitations/invitations.service.ts` — add `listPending(groupId, callerUserId)` (asserts caller is group creator), `cancelInvitation(groupId, invId, callerUserId)` (sets status to cancelled, asserts pending), `resendInvitation(groupId, invId, callerUserId)` (rotates token, resets expiry, resends email)
- [x] T034 [US3] Update `backend/src/groups/groups.controller.ts` — add `GET /groups/:id/invitations` (owner only, returns pending list), `DELETE /groups/:id/invitations/:invitationId` (204), `POST /groups/:id/invitations/:invitationId/resend` (200 with updated invitation) (depends on T033)
- [x] T035 [P] [US3] Update `mobile/hooks/use-invitations.ts` — add `useGroupInvitations(groupId)` query hook and `useCancelInvite(groupId)`, `useResendInvite(groupId)` mutation hooks
- [x] T036 [US3] Update `mobile/app/group/[id]/invite.tsx` — add pending invites section below the invite form: list each pending invite with email, expiry, cancel and resend actions (depends on T035)

### Tests for User Story 3

- [x] T037 [P] [US3] Update `backend/src/invitations/invitations.service.spec.ts` — add tests: cancel sets status to cancelled; resend rotates token and marks old accepted; non-owner cannot list/cancel/resend; accepted invite cannot be resent (409)

**Checkpoint**: All three user stories independently functional. Owner can view and manage pending invites from the invite screen.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Type safety verification, consumer-side adaptation to the `creatorId` rename, and end-to-end smoke test.

- [x] T038 [P] Audit `mobile/app/(tabs)/index.tsx`, `mobile/app/chore/create.tsx`, and `mobile/app/chore/[id]/edit.tsx` for any references to `group.userId` and update them to `group.creatorId`
- [x] T039 [P] Audit `mobile/hooks/use-groups.ts` response mapping — update any reference to `Group.userId` to `Group.creatorId`
- [x] T040 [P] Run `tsc --noEmit` in `backend/` and `mobile/` — resolve any type errors introduced by the `userId → creatorId` rename or new entity types
- [ ] T041 Run the full invite flow from `quickstart.md` end-to-end: create two users, share a group, accept invite, verify shared chore visibility and completion sync

---

## Dependencies & Execution Order

### Phase Dependencies

```
Phase 1 (Setup) → Phase 2 (Foundation) → Phase 3 (US1) → Phase 4 (US2) → Phase 5 (US3) → Phase 6 (Polish)
```

- **Phase 1**: No dependencies — start immediately.
- **Phase 2**: Depends on Phase 1 completion — **BLOCKS all user stories**.
- **Phase 3 (US1)**: Depends on Phase 2. Can start as soon as Foundation is done.
- **Phase 4 (US2)**: Depends on Phase 2 and Phase 3 (needs `user_group` populated by US1 flows to test).
- **Phase 5 (US3)**: Depends on Phase 3 (extends `InvitationsService` and controller).
- **Phase 6 (Polish)**: Depends on all story phases.

### Within-Phase Dependencies (key)

| Task | Depends On |
|---|---|
| T007 (update group.entity) | T005 (UserGroup entity) |
| T008 (data-source.ts) | T005, T006 |
| T009 (migration) | T007, T008 |
| T011 (MailService) | T010 (MailModule) |
| T014 (InvitationsController) | T012 (InvitationsService) |
| T015 (InvitationsModule) | T012, T014 |
| T016 (groups.controller POST invite) | T013, T015 |
| T017 (groups.module.ts) | T015 |
| T018 (auth.service register) | T012, T015 |
| T019 (app.module.ts) | T015, T010 |
| T022 (invite screen) | T020, T021 |
| T028 (members + leave endpoints) | T027 |
| T034 (US3 controller additions) | T033 |
| T036 (invite screen US3 additions) | T035 |

### Parallel Opportunities

Within Phase 2: T003, T004, T005, T006, T010 can all run simultaneously (different files, no deps on each other).

Within Phase 3: T012 and T013 can start simultaneously. T020 and T021 can start simultaneously. T023 and T024 can start simultaneously.

Within Phase 4: T026, T027, T029 can run simultaneously. T031 and T032 can run simultaneously.

Within Phase 5: T033 and T035 can start simultaneously.

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete Phase 1: Setup (T001–T002)
2. Complete Phase 2: Foundation (T003–T011) — **run migration before Phase 3**
3. Complete Phase 3: US1 (T012–T024)
4. **STOP and VALIDATE**: Two accounts can share a group via email invite end-to-end
5. Demo / deploy if ready

### Incremental Delivery

1. Phase 1+2 → Foundation ready
2. Phase 3 → Email invite MVP (SC-001, SC-002, SC-004)
3. Phase 4 → Shared task state (SC-003, SC-005, SC-006)
4. Phase 5 → Invite management (FR-013)
5. Phase 6 → Polish + type safety

---

## Notes

- [P] tasks touch different files — safe to work in parallel
- Run `npm run migration:run` in `backend/` after completing T009
- The `creatorId` rename affects `groups.service.ts`, `groups.controller.ts`, all tests referencing `group.userId`, and mobile Group type consumers — audit carefully in Polish phase
- Each story's checkpoint must be validated before starting the next story
- Commit after each task or logical group; never commit broken builds to the branch
