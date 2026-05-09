# Research: Chore Groups

**Branch**: `005-chore-groups` | **Date**: 2026-05-08

## Decision 1: Swipe-to-reveal on Group Header

**Decision**: Use `Swipeable` from `react-native-gesture-handler` (already in `mobile/` deps at ~2.28.0) combined with `react-native-reanimated` (~4.1.1) for the group header swipe actions.

**Rationale**: Both libraries are already installed, so no new dependencies needed. `Swipeable` from RNGH is the idiomatic React Native approach for swipe-to-reveal and is performant on the native thread. Note: the existing `ChoreRow` uses long-press + `Alert.alert` — the group header uses a *different* pattern (swipe) per user choice. This is intentional and consistent with what was specified.

**Alternatives considered**:
- Long-press + Alert.alert (matches ChoreRow): rejected — user explicitly chose swipe
- `react-native-swipeable` third-party lib: rejected — RNGH already available and better-maintained
- Custom PanResponder: rejected — RNGH Swipeable is purpose-built and simpler

---

## Decision 2: TypeORM Compound Unique Constraint (name uniqueness per user)

**Decision**: Apply `@Unique(['userId', 'name'])` decorator on the `Group` entity class. Handle the resulting `QueryFailedError` (Postgres error code `23505`) in the service layer and translate to a `ConflictException`.

**Rationale**: TypeORM's `@Unique` decorator generates the correct compound unique index in the migration. The backend catches the DB constraint violation and returns HTTP 409 Conflict, which the frontend maps to a user-facing "Name already taken" message.

**Alternatives considered**:
- Application-level uniqueness check (SELECT before INSERT): rejected — race-condition-prone; DB constraint is the source of truth
- Unique index only in migration SQL (no entity decorator): rejected — loses the ORM's awareness of the constraint

---

## Decision 3: Collapse State Persistence

**Decision**: Store collapse state in a single `AsyncStorage` key (`group_collapse_state`) as a JSON-serialized `Record<string, boolean>` (groupId → isCollapsed). A missing key means all groups default to expanded.

**Rationale**: AsyncStorage is already in `mobile/` dependencies. A single key avoids key-space pollution. Per spec, this is device-local only (no cross-device sync in v1).

**Alternatives considered**:
- One AsyncStorage key per group (`group_collapsed_{id}`): rejected — many keys, harder to manage, same net cost
- Redux/Zustand store with persistence: rejected — YAGNI; TanStack Query is already the state layer; no new global store needed
- Backend-persisted collapse state: explicitly out of scope per spec

---

## Decision 4: Display Order for Groups

**Decision**: `displayOrder` is an `INTEGER` column on the `Group` entity, assigned as `MAX(displayOrder) + 1` (defaulting to `0` for the first group) within the same user's groups at insert time. Groups are returned by the API ordered ascending by `displayOrder`.

**Rationale**: Simple and correct for creation-order sequencing without a drag-to-reorder feature. The `GroupsService.create` method runs one `MAX` query to determine the next value. No gaps in ordering matter since drag-reorder is out of scope for v1.

**Alternatives considered**:
- Timestamp-based ordering (`createdAt`): viable but `displayOrder` makes future reordering easier to add without schema changes
- Array column on User entity: rejected — harder to query and filter individually

---

## Decision 5: Group Deletion — Chore Nullification

**Decision**: Declare `@ManyToOne(() => Group, { onDelete: 'SET NULL', nullable: true })` on `Chore.group`. When a `Group` is deleted, the DB sets `chore.groupId = NULL` (moving those chores to the personal section) without any application-layer loop.

**Rationale**: Database-level `ON DELETE SET NULL` is atomic and cannot be bypassed by concurrent requests. Simpler than application-level nullification.

**Alternatives considered**:
- Application-level `UPDATE chores SET group_id = NULL WHERE group_id = ?` before DELETE: rejected — not atomic, more code
- `onDelete: 'CASCADE'` (delete chores with group): rejected — destroys user data, spec requires moving to personal

---

## Decision 6: API Response Shape for Chore List

**Decision**: Extend `ChoreWithCompletion` in `shared/types/chore.ts` with `groupId: string | null`. The existing `GET /chores?date=` endpoint returns this field. A separate `GET /groups` endpoint returns the full ordered group list. The mobile client combines both to render the grouped list.

**Rationale**: Keeps endpoints single-responsibility. Groups are a separate resource; their full data (name, displayOrder) should be fetched via the groups endpoint. The chore list only needs `groupId` to slot chores into sections.

**Alternatives considered**:
- Embed group name in each chore in the chore list response: rejected — denormalized and duplicated on every chore in the group
- Single combined endpoint returning groups with chores nested: rejected — adds complexity, breaks single-responsibility, couples two resources
