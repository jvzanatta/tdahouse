# Quickstart: User Signup

**Feature**: 002-user-signup | **Date**: 2026-05-08

---

## Prerequisites

- Docker running with backend stack (`cd backend && docker-compose up -d`)
- Mobile dependencies installed (`cd mobile && npm install`)
- Backend running on `http://localhost:3000`

---

## Run the app

```bash
cd mobile
npx expo start
```

Press `i` for iOS simulator or `a` for Android emulator.

---

## Test the signup flow

1. Open the app. If already logged in, log out from the profile menu.
2. On the login screen, tap **"Don't have an account? Sign up"** below the sign-in button.
3. Enter a new email address and a password (minimum 8 characters).
4. Re-enter the password in the confirm-password field.
5. Tap **Sign Up**.
6. You should be redirected to the login screen.
7. Enter the same email and password you just registered with and tap **Sign In**.
8. You should land on the home (chores) screen.

---

## Test validation

- Submit with an invalid email → inline error appears, no request sent.
- Submit with a password shorter than 8 characters → inline error appears, no request sent.
- Submit with mismatched password/confirm-password → inline error appears, no request sent.
- Submit with an already-registered email → server returns 409, inline error "Email already registered" shown.

---

## Return to login

From the signup screen, tap **"Already have an account? Log in"** to go back.

---

## Backend endpoint (manual test)

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

Expected response:
```json
{
  "accessToken": "...",
  "user": { "id": "...", "email": "test@example.com", "sortPreference": "CREATION_ORDER" }
}
```
