# API Contract: User Signup

**Feature**: 002-user-signup | **Date**: 2026-05-08  
**Base URL**: `http://localhost:3000/api/v1` (dev)  
**Content-Type**: `application/json`

---

## POST /auth/register

Create a new user account. **Already implemented.**

**Auth**: None required (public endpoint, decorated with `@Public()`).

**Request body**:
```json
{
  "email": "user@example.com",
  "password": "minimum8chars"
}
```

| Field      | Type   | Required | Constraints              |
|------------|--------|----------|--------------------------|
| `email`    | string | Yes      | Valid email format       |
| `password` | string | Yes      | Minimum 8 characters     |

**Response 201 — Created**:
```json
{
  "accessToken": "<jwt>",
  "user": {
    "id": "uuid",
    "email": "user@example.com",
    "sortPreference": "CREATION_ORDER"
  }
}
```

**Error responses**:

| Status | Condition |
|--------|-----------|
| `400 Bad Request` | Email format invalid or password too short |
| `409 Conflict` | Email already registered |
| `500 Internal Server Error` | Unexpected server error |

**Notes**:
- Email is normalized to lowercase server-side.
- The response includes a signed JWT and the user profile. The mobile client discards the token on the registration path — the user is redirected to the login screen and must authenticate explicitly (FR-011). The token returned here is intentionally unused by the client.
- The `password` field in the request is the raw (plain-text) password; confirmation is validated client-side and never sent.
