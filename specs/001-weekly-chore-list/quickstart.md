# Quickstart: Weekly Chore List

**Branch**: `001-weekly-chore-list`

## Prerequisites

- Node.js 20 LTS
- npm 10+
- Docker Desktop (for PostgreSQL + backend)
- Xcode (iOS Simulator) or Android Studio (Android Emulator)

---

## 1. Clone and install

```bash
git clone <repo-url>
cd tdahouse
git checkout 001-weekly-chore-list

# Install frontend dependencies (repo root)
npm install

# Install backend dependencies
cd backend && npm install && cd ..
```

---

## 2. Start the backend + database

```bash
# From repo root — starts PostgreSQL 16 + NestJS API
docker compose up -d

# First-time only: run database migrations
docker compose exec backend npm run migration:run
```

Backend API: `http://localhost:3000/api/v1`

---

## 3. Start the Expo frontend

```bash
# From repo root
npx expo start
```

- Press `i` for iOS Simulator
- Press `a` for Android Emulator
- Scan the QR code with Expo Go for a physical device

---

## 4. Create a test account

```bash
curl -X POST http://localhost:3000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'
```

---

## 5. Common development commands

| Task | Command |
|------|---------|
| Start frontend | `npx expo start` |
| Start backend only | `docker compose up backend` |
| Start DB only | `docker compose up db` |
| Run backend tests | `cd backend && npm test` |
| Run backend e2e tests | `cd backend && npm run test:e2e` |
| Type-check frontend | `npx tsc --noEmit` |
| Type-check backend | `cd backend && npx tsc --noEmit` |
| Lint frontend | `npm run lint` |
| Lint backend | `cd backend && npm run lint` |
| Generate migration | `docker compose exec backend npm run migration:generate -- src/migrations/<Name>` |
| Run migrations | `docker compose exec backend npm run migration:run` |
| Revert last migration | `docker compose exec backend npm run migration:revert` |
| Reset DB | `docker compose down -v && docker compose up -d && docker compose exec backend npm run migration:run` |
| Stop all services | `docker compose down` |
| Stop + remove volumes | `docker compose down -v` |

---

## 6. Environment variables

Backend reads from `backend/.env` (not committed). Create from the example:

```bash
cp backend/.env.example backend/.env
```

```env
# backend/.env.example
DATABASE_URL="postgresql://postgres:postgres@db:5432/tdahouse"
JWT_SECRET="change-me-in-production"
JWT_EXPIRY="7d"
PORT=3000
```

Frontend reads from `.env.local` at repo root:

```env
# .env.local
EXPO_PUBLIC_API_BASE_URL=http://localhost:3000/api/v1
```

---

## 7. Validation checklist

Run these to confirm the feature is working end-to-end:

- [ ] Register a new account via `POST /auth/register`
- [ ] Login returns a JWT
- [ ] `GET /chores?date=<today>` returns an empty array (no chores yet)
- [ ] Create "Laundry" recurring on Monday and Thursday
- [ ] Navigate to the next Monday in the app — "Laundry" appears
- [ ] Navigate to Tuesday — "Laundry" does not appear
- [ ] Mark "Laundry" as done on Monday — checkbox state updates immediately
- [ ] Sign out and sign back in — "Laundry" still appears as done on that Monday
- [ ] Sort toggle switches between creation order and alphabetical
- [ ] Forward navigation is disabled after 14 days from today
