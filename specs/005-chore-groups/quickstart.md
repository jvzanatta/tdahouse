# Quickstart: Chore Groups Implementation

**Branch**: `005-chore-groups` | **Date**: 2026-05-08

## Prerequisites

- Docker running with the dev database: `docker-compose up -d`
- Backend: `cd backend && npm run start:dev`
- Mobile: `cd mobile && npx expo start`

## Implementation Order

Follow the task list in `tasks.md`. The critical path is:

```
Shared types → DB migration → Backend (entity → service → controller) → Mobile (hook → components → screens)
```

## Key Files to Create

### Backend

| File | Purpose |
|---|---|
| `backend/src/groups/group.entity.ts` | TypeORM entity |
| `backend/src/groups/groups.service.ts` | Business logic (CRUD + displayOrder) |
| `backend/src/groups/groups.controller.ts` | REST endpoints |
| `backend/src/groups/groups.module.ts` | NestJS module wiring |
| `backend/src/migrations/<ts>-AddChoreGroups.ts` | DB migration |

### Shared Types

| File | Purpose |
|---|---|
| `shared/types/group.ts` | `Group`, `CreateGroupDto`, `UpdateGroupDto` interfaces |
| `shared/types/chore.ts` | Add `groupId: string \| null` to `ChoreWithCompletion` |

### Mobile

| File | Purpose |
|---|---|
| `mobile/hooks/use-groups.ts` | TanStack Query hooks for groups CRUD |
| `mobile/components/chores/group-header.tsx` | Swipeable group section header |
| `mobile/components/chores/group-section.tsx` | Collapsible section wrapper |
| `mobile/components/chores/chore-list.tsx` | Update to render grouped sections |
| `mobile/app/group/create.tsx` | Create group screen |
| `mobile/app/(tabs)/index.tsx` | Add "New Group" button |
| `mobile/app/chore/create.tsx` | Add group picker |
| `mobile/app/chore/[id]/edit.tsx` | Add group picker |
| `mobile/services/groups-storage.ts` | AsyncStorage collapse state helpers |

## Critical Patterns

### Compound unique constraint (Backend)
```typescript
@Entity('groups')
@Unique(['userId', 'name'])
export class Group { ... }
```

### Handling duplicate name error (Backend service)
```typescript
try {
  return await this.groupsRepo.save(group);
} catch (e) {
  if (e instanceof QueryFailedError && (e as { code?: string }).code === '23505') {
    throw new ConflictException(`A group named "${dto.name}" already exists.`);
  }
  throw e;
}
```

### Display order on create (Backend service)
```typescript
const { max } = await this.groupsRepo
  .createQueryBuilder('g')
  .select('MAX(g.displayOrder)', 'max')
  .where('g.userId = :userId', { userId })
  .getRawOne<{ max: number | null }>();
group.displayOrder = (max ?? -1) + 1;
```

### Collapse state (Mobile)
```typescript
// mobile/services/groups-storage.ts
const STORAGE_KEY = 'group_collapse_state';

export async function getCollapseState(): Promise<Record<string, boolean>> {
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  return raw ? (JSON.parse(raw) as Record<string, boolean>) : {};
}

export async function setGroupCollapsed(groupId: string, collapsed: boolean): Promise<void> {
  const state = await getCollapseState();
  state[groupId] = collapsed;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}
```

### Swipeable group header (Mobile)
```typescript
import { Swipeable } from 'react-native-gesture-handler';
// Render right actions: Rename | Delete buttons
```

## Running Tests

```bash
# Backend unit + integration tests
cd backend && npm test

# Type-check shared types
cd mobile && npx tsc --noEmit
cd backend && npx tsc --noEmit
```
