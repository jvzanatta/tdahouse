# API Contract: Group Sharing & Collaborative Tasks

**Branch**: `006-group-sharing` | **Date**: 2026-05-09
**Base URL**: `http://localhost:3000` (dev) / production host TBD
**Auth**: All endpoints require `Authorization: Bearer <token>` unless marked `[PUBLIC]`.

---

## Modified Endpoints

### GET /groups

Returns all groups the authenticated user **belongs to** (as owner or member), ordered by `displayOrder` ascending.

> Previously returned only owned groups (`userId = me`). Now queries via `user_group`.

**Response 200**:
```json
[
  {
    "id": "uuid",
    "creatorId": "uuid",
    "name": "Casa",
    "displayOrder": 0,
    "createdAt": "2026-05-09T10:00:00.000Z",
    "updatedAt": "2026-05-09T10:00:00.000Z"
  }
]
```

> Note: `userId` field renamed to `creatorId` in the response shape.

---

## New Endpoints

### GET /groups/:id/members

List all members of the specified group. Caller must be a member.

**Response 200**:
```json
[
  {
    "userId": "uuid",
    "displayName": "victor",
    "role": "owner",
    "joinedAt": "2026-05-09T10:00:00.000Z"
  },
  {
    "userId": "uuid",
    "displayName": "joao",
    "role": "member",
    "joinedAt": "2026-05-09T11:00:00.000Z"
  }
]
```

> `displayName` is derived server-side as the part of the email address before `@`. Email addresses are **not** included in the response.

**Response 403**: Caller is not a member of this group.
**Response 404**: Group not found.

---

### POST /groups/:id/invitations

Send an invitation email to a new collaborator. Caller must be a member of the group (owner or regular member).

**Request body**:
```json
{ "email": "friend@example.com" }
```

**Validation**:
- `email`: required, valid email format, must not equal the caller's own email.
- Caller must be a member of `:id` (checked server-side).
- Invitee must not already be a member of this group.

**Response 201**:
```json
{
  "id": "uuid",
  "groupId": "uuid",
  "email": "friend@example.com",
  "status": "pending",
  "expiresAt": "2026-05-16T10:00:00.000Z",
  "createdAt": "2026-05-09T10:00:00.000Z"
}
```

**Response 400**: Invalid or missing email; or self-invite.
```json
{ "statusCode": 400, "message": "Cannot invite yourself" }
```

**Response 403**: Caller is not a member of this group.
**Response 409**: Invitee is already a member of this group.
```json
{ "statusCode": 409, "message": "User is already a member of this group" }
```

> Multiple pending invitations to the same email for the same group ARE allowed (FR-017). A second invite does not invalidate the first.

---

### GET /invitations/:token/accept `[PUBLIC]`

Accept a group invitation by token. This endpoint is public (no JWT required) to support the email link click.

**Path param**: `token` — the raw 64-char hex token from the invite email URL.

**Behaviour**:
- Hash the raw token (SHA-256) and look up the `group_invitations` row.
- If `status != 'pending'` or `expiresAt` has passed → return 410 Gone.
- If caller is already authenticated (JWT provided): immediately accept and return 200.
- If caller is NOT authenticated: redirect (`302`) to the mobile deep-link sign-up/login URL with `?inviteToken=<raw-token>` appended, so the app can complete sign-up and auto-apply the invite on registration.

**Response 200** (authenticated caller):
```json
{
  "groupId": "uuid",
  "groupName": "Casa"
}
```

**Response 302** (unauthenticated caller): `Location: tdahouse://auth/signup?inviteToken=<token>`

**Response 410**: Token already used, cancelled, or expired.
```json
{ "statusCode": 410, "message": "Invitation is no longer valid" }
```

**Response 404**: Token not found.

---

### GET /groups/:id/invitations

List all **pending** invitations for a group. Caller must be the group creator (owner).

**Response 200**:
```json
[
  {
    "id": "uuid",
    "groupId": "uuid",
    "email": "friend@example.com",
    "status": "pending",
    "expiresAt": "2026-05-16T10:00:00.000Z",
    "createdAt": "2026-05-09T10:00:00.000Z"
  }
]
```

**Response 403**: Caller is not the group owner.
**Response 404**: Group not found.

---

### DELETE /groups/:id/invitations/:invitationId

Cancel a pending invitation. Caller must be the group creator (owner).

**Response 204**: No content.
**Response 403**: Caller is not the group owner.
**Response 404**: Invitation not found or does not belong to this group.
**Response 409**: Invitation is not in `pending` state.

---

### POST /groups/:id/invitations/:invitationId/resend

Resend the invitation email for a pending invitation. Invalidates the old token, generates a new one, and sends a fresh email. Caller must be the group creator (owner).

**Response 200**:
```json
{
  "id": "uuid",
  "groupId": "uuid",
  "email": "friend@example.com",
  "status": "pending",
  "expiresAt": "2026-05-16T10:05:00.000Z",
  "createdAt": "2026-05-09T10:00:00.000Z"
}
```

**Response 403**: Caller is not the group owner.
**Response 404**: Invitation not found.
**Response 409**: Invitation is not in `pending` state.

---

### DELETE /groups/:id/members/me

Leave a group. Caller must be a non-owner member of the group.

**Response 204**: No content.
**Response 403**: Caller is not a member of this group, or caller is the group owner (owners cannot leave).
```json
{ "statusCode": 403, "message": "Group owner cannot leave the group" }
```
**Response 404**: Group not found.

---

## Environment Variables (new)

Add to `backend/.env` and `backend/.env.example`:

```dotenv
# Email (SMTP)
MAIL_HOST=smtp.mailtrap.io
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=<mailtrap-user>
MAIL_PASS=<mailtrap-password>
MAIL_FROM="TDAHouse <noreply@tdahouse.app>"

# App base URL (used in invite email links)
APP_BASE_URL=http://localhost:3000
```

---

## Invite Email

**Subject**: `<InviterDisplayName> invited you to join "<GroupName>" on TDAHouse`

**Body** (HTML, inline styles):
- Greeting with group name
- Accept button linking to `{APP_BASE_URL}/invitations/{token}/accept`
- Expiry notice: "This invitation expires in 7 days."
- Plain-text fallback with the raw URL.
