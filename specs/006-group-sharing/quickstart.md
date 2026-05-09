# Quickstart: Group Sharing Implementation

**Branch**: `006-group-sharing` | **Date**: 2026-05-09

## Prerequisites

- Docker running with the dev database: `docker-compose up -d`
- Backend: `cd backend && npm run start:dev`
- Mobile: `cd mobile && npx expo start`
- A Mailtrap account (free) OR use Ethereal auto-account for dev email testing.

## Implementation Order

Follow the task list in `tasks.md`. The critical path is:

```
Shared types → DB migration → Backend (entities → mail module → services → controllers) → Mobile (hooks → components → screens)
```

## Step 0: Install Email Dependency

```bash
cd backend
npm install @nestjs-modules/mailer nodemailer
npm install --save-dev @types/nodemailer
```

## Step 1: Environment Variables

Add to `backend/.env`:

```dotenv
MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=<your-mailtrap-user>
MAIL_PASS=<your-mailtrap-password>
MAIL_FROM="TDAHouse <noreply@tdahouse.app>"
APP_BASE_URL=http://localhost:3000
```

For Ethereal (zero-setup dev testing):
```typescript
// In MailModule, generate a test account:
const account = await nodemailer.createTestAccount();
// Then use account.smtp.host, account.smtp.port, account.user, account.pass
// nodemailer.getTestMessageUrl(info) returns the preview URL
```

## Key Files to Create

### Backend

| File | Purpose |
|---|---|
| `backend/src/groups/user-group.entity.ts` | N:N join table entity with `GroupRole` enum |
| `backend/src/invitations/group-invitation.entity.ts` | Invitation entity with `InviteStatus` enum |
| `backend/src/invitations/invitations.service.ts` | Send, accept, cancel, resend, expire logic |
| `backend/src/invitations/invitations.controller.ts` | `GET /invitations/:token/accept` (public) |
| `backend/src/mail/mail.module.ts` | `MailerModule.forRootAsync` config from `.env` |
| `backend/src/mail/mail.service.ts` | `sendInvitationEmail(to, inviterName, groupName, token)` |
| `backend/src/migrations/<ts>-GroupSharingRefactor.ts` | Schema migration (see data-model.md) |

### Shared Types

| File | Purpose |
|---|---|
| `shared/types/invitation.ts` | `GroupInvitation`, `SendInviteDto`, `InviteStatus` |
| `shared/types/group.ts` | Add `GroupMember`; rename `userId` → `creatorId` in `Group` |

### Mobile

| File | Purpose |
|---|---|
| `mobile/app/group/[id]/invite.tsx` | Invite form screen (email input + submit) |
| `mobile/hooks/use-invitations.ts` | `useSendInvite`, `useGroupInvitations`, `useCancelInvite`, `useResendInvite` hooks |

## Critical Patterns

### MailModule wiring (backend/src/mail/mail.module.ts)
```typescript
MailerModule.forRootAsync({
  useFactory: () => ({
    transport: {
      host: process.env.MAIL_HOST,
      port: Number(process.env.MAIL_PORT),
      secure: process.env.MAIL_SECURE === 'true',
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    },
    defaults: { from: process.env.MAIL_FROM },
  }),
})
```

### Token generation and storage (invitations.service.ts)
```typescript
import { randomBytes, createHash } from 'crypto';

const rawToken = randomBytes(32).toString('hex');
const tokenHash = createHash('sha256').update(rawToken).digest('hex');
// Store tokenHash in DB; send rawToken in email URL
```

### Membership guard pattern (groups.service.ts)
```typescript
async assertMember(userId: string, groupId: string): Promise<void> {
  const row = await this.userGroupRepo.findOne({ where: { userId, groupId } });
  if (!row) throw new ForbiddenException('Not a member of this group');
}
```

### Public accept endpoint (invitations.controller.ts)
```typescript
@Public()
@Get(':token/accept')
async accept(@Param('token') token: string, @Request() req: Request) {
  // hash token → look up DB → check expiry/status → accept or redirect
}
```

### Auto-accept on sign-up (auth.service.ts)
```typescript
// After saving new user:
await this.invitationsService.autoAcceptForEmail(saved.email, saved.id);
```

### TanStack Query polling for shared groups (use-chores.ts)
```typescript
useQuery({
  queryKey: ['chores', date],
  queryFn: () => get<ChoreWithCompletion[]>(`/chores?date=${date}`),
  refetchInterval: hasSharedGroups ? 5000 : false,
  refetchIntervalInBackground: false,
})
```

## Running the Migration

```bash
cd backend
npm run migration:run
```

Verify with:
```bash
docker exec -it <postgres-container> psql -U postgres -d tdahouse -c "\dt"
# Should show: users, groups, user_group, group_invitations, chores, chore_completions
```

## Testing Invite Flow Locally

1. Start backend + Mailtrap SMTP credentials in `.env`.
2. Register two users (User A and User B).
3. User A creates a group.
4. User A calls `POST /groups/:id/invitations` with User B's email.
5. Check Mailtrap inbox — click the accept link.
6. Verify User B now appears in `GET /groups/:id/members`.
7. User B calls `GET /groups` — shared group appears in list.
8. User B adds a chore to the group — verify User A sees it (after 5 s poll or manual refresh).
