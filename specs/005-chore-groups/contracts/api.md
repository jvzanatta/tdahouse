# API Contract: Chore Groups

**Branch**: `005-chore-groups` | **Date**: 2026-05-08  
**Base URL**: `/api/v1`  
**Auth**: All endpoints require `Authorization: Bearer <token>` (JWT)

---

## New Endpoints

### GET /groups

List all groups for the authenticated user, ordered by `displayOrder` ascending.

**Response 200**:
```json
[
  {
    "id": "uuid",
    "userId": "uuid",
    "name": "Casa",
    "displayOrder": 0,
    "createdAt": "2026-05-08T10:00:00.000Z",
    "updatedAt": "2026-05-08T10:00:00.000Z"
  }
]
```

**Response 401**: Unauthorized (missing/invalid token)

---

### POST /groups

Create a new group for the authenticated user.

**Request body**:
```json
{ "name": "Trabalho" }
```

**Validation**:
- `name`: required, string, 1–50 characters

**Response 201**:
```json
{
  "id": "uuid",
  "userId": "uuid",
  "name": "Trabalho",
  "displayOrder": 1,
  "createdAt": "2026-05-08T10:01:00.000Z",
  "updatedAt": "2026-05-08T10:01:00.000Z"
}
```

**Response 400**: Validation error (empty name, name too long)
```json
{ "statusCode": 400, "message": ["name must be between 1 and 50 characters"] }
```

**Response 409**: Duplicate name
```json
{ "statusCode": 409, "message": "A group named \"Trabalho\" already exists." }
```

**Response 401**: Unauthorized

---

### PATCH /groups/:id

Rename an existing group. Only the owner can rename their own group.

**Request body**:
```json
{ "name": "Trabalho (novo)" }
```

**Validation**:
- `name`: required, string, 1–50 characters

**Response 200**:
```json
{
  "id": "uuid",
  "userId": "uuid",
  "name": "Trabalho (novo)",
  "displayOrder": 1,
  "createdAt": "2026-05-08T10:01:00.000Z",
  "updatedAt": "2026-05-08T10:05:00.000Z"
}
```

**Response 400**: Validation error
**Response 404**: Group not found or not owned by user
**Response 409**: Duplicate name
**Response 401**: Unauthorized

---

### DELETE /groups/:id

Delete a group. All chores in this group are moved to the personal section (their `groupId` is set to `null` via DB-level `ON DELETE SET NULL`).

**Response 204**: No content

**Response 404**: Group not found or not owned by user
**Response 401**: Unauthorized

---

## Modified Endpoints

### GET /chores?date=YYYY-MM-DD

**Changed**: Response objects now include `groupId`.

**Response 200** (updated shape):
```json
[
  {
    "id": "uuid",
    "userId": "uuid",
    "name": "Lavar louça",
    "recurringDays": ["MONDAY", "WEDNESDAY"],
    "groupId": "uuid-or-null",
    "completedOnDate": false,
    "createdAt": "2026-05-01T00:00:00.000Z"
  }
]
```

---

### POST /chores

**Changed**: Accepts optional `groupId` field.

**Request body** (updated):
```json
{
  "name": "Lavar louça",
  "recurringDays": ["MONDAY"],
  "groupId": "uuid-or-null"
}
```

**Validation**:
- `groupId`: optional, must be a valid UUID that belongs to the authenticated user, or `null`

**Response 400**: If `groupId` references a group not owned by user
```json
{ "statusCode": 400, "message": "Group not found." }
```

---

### PATCH /chores/:id

**Changed**: Accepts optional `groupId` field (can be set to `null` to move to personal).

**Request body** (updated):
```json
{
  "groupId": "uuid-or-null"
}
```

Same validation and error semantics as POST /chores.
