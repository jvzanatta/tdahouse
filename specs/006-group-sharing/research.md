# Research: Group Sharing & Collaborative Tasks

**Branch**: `006-group-sharing` | **Date**: 2026-05-09

## Decision 1: NestJS Email Library

**Decision**: Use `@nestjs-modules/mailer` v2 with the `nodemailer` transport.

**Rationale**: `@nestjs-modules/mailer` is the idiomatic NestJS approach — it integrates with the NestJS DI container (injectable `MailerService`), supports inline HTML and Handlebars/Pug template engines, and wraps nodemailer so all existing SMTP/SES/Mailgun transports work. It requires two packages: `@nestjs-modules/mailer` and `nodemailer` (plus `@types/nodemailer` for dev). In development, point it at Mailtrap or an Ethereal auto-account (created via `nodemailer.createTestAccount()`); in production, swap the SMTP credentials in `.env`.

**Alternatives considered**:
- Raw `nodemailer` without the NestJS wrapper: technically simpler but loses DI integration and template support.
- `@sendgrid/mail` or `@mailchimp/mailchimp_transactional`: provider-specific SDKs; lock in a vendor.
- `resend` Node SDK: modern but niche; less community precedent with NestJS.

**Install command**:
```bash
cd backend && npm install @nestjs-modules/mailer nodemailer
npm install --save-dev @types/nodemailer
```

---

## Decision 2: Invite Token Generation

**Decision**: Generate tokens using `crypto.randomBytes(32).toString('hex')` — a 64-character hex string stored in the `group_invitations` table.

**Rationale**: 32 random bytes = 256 bits of entropy, far exceeding the security margin for a time-limited single-use link. Node's built-in `crypto` module requires no extra dependency. Tokens are stored hashed (SHA-256) in the DB so a DB compromise does not expose valid links; only the raw token in the email URL is usable.

**Alternatives considered**:
- UUID v4: only 122 bits of entropy — sufficient but slightly weaker; harder to distinguish from primary-key UUIDs in code.
- JWT-signed invite token: self-contained but cannot be easily revoked without a revocation list; DB lookup is simpler for status management.
- Short numeric code (6 digits): far too weak for email-delivered links.

---

## Decision 3: DB Migration Strategy (1:N → N:N)

**Decision**: Single migration that:
1. Adds `creatorId` (uuid, NOT NULL) to `groups` — initially populated from `userId`.
2. Seeds `user_group` from existing `groups` rows (`role = 'owner'`).
3. Drops the FK constraint and `userId` column from `groups`.
4. Updates the unique constraint from `(userId, name)` → `(creatorId, name)` (group names unique per creator).
5. Creates `group_invitations` table.

**Rationale**: A single migration keeps the rollback surface small. Seeding `user_group` from existing data preserves all existing owner relationships without data loss. The `(creatorId, name)` unique constraint is retained to prevent a creator from accidentally naming two groups identically.

**Alternatives considered**:
- Keep `userId` as an alias for `creatorId`: avoids rename but confuses the N:N intent; rejected for clarity.
- Two separate migrations (schema + data): more atomic but unnecessary complexity for a dev-stage DB.

---

## Decision 4: Shared Task State — Polling vs WebSockets

**Decision**: TanStack Query `refetchInterval: 5000` (5 seconds) when a group has more than one member, via the existing `useChoresForDate` hook.

**Rationale**: SC-003 requires "all other members see the updated state within 5 seconds." A 5 s polling interval satisfies this without WebSocket infrastructure (no socket.io, no NestJS `@nestjs/websockets`, no client socket library). The household-app scale (a few users per group) makes polling completely viable. The refetch only fires when the app is in the foreground (`refetchIntervalInBackground: false`), minimising battery/data usage.

**Alternatives considered**:
- WebSocket push (socket.io / NestJS WS gateway): satisfies SC-003 in sub-second, but is significant infrastructure overhead for a household app; deferred until measured need.
- Server-Sent Events: simpler than WebSockets but still requires a persistent connection; same infrastructure concern.
- Manual pull-to-refresh only: fails SC-006 ("without requiring a manual page refresh").

---

## Decision 5: Authorization for Invite Endpoint

**Decision**: Any member of the group (owner or regular member) can send invitations. Authorization check: caller's user ID must exist in `user_group` for the target `groupId`.

**Rationale**: The user explicitly specified "make sure the user sending an invitation has access rights to the group (is the owner or is already a part of the group)." This overrides the spec's initial assumption that "only the original group creator (owner) can invite." The implementation is a simple `user_group` lookup — no role distinction needed for the invite authorization.

**Note**: The spec Assumption section will reflect this correction: any member may invite.

---

## Decision 6: Accept Invite — New vs Existing User

**Decision**: The accept endpoint (`GET /invitations/:token/accept`) is `@Public()`. It looks up the token (unhashed → hash → DB lookup). If the user is already authenticated (JWT present in header), accept immediately. If not, return a `302 Redirect` to the app's sign-up/login deep link with the token embedded as a query param, so the mobile app can complete registration and then POST back to accept.

For newly registered users: `AuthService.register` queries `group_invitations` for any `pending` invitations matching the new user's email and auto-accepts them, inserting `user_group` rows.

**Rationale**: Smooth mobile flow without requiring the user to re-click the invite link after sign-up.

**Alternatives considered**:
- Require re-click after sign-up: simpler backend but poor UX (clarification Q5 answer was: auto-apply).
- Store token in app's AsyncStorage during sign-up flow: fragile; works only if the user stays in the same device session.

---

## Decision 7: Email Template Approach

**Decision**: Inline HTML string within `MailService.sendInvitationEmail` — no Handlebars/Pug template files.

**Rationale**: The invite email has one template with three variables (`inviterName`, `groupName`, `acceptUrl`). A standalone template engine adds build steps and file management; an inline string is simpler and fully testable. A basic responsive HTML email using inline styles is sufficient for a household app.

**Alternatives considered**:
- Handlebars templates (`@nestjs-modules/mailer` supports via `HandlebarsAdapter`): good for multiple complex templates; YAGNI for one template.
