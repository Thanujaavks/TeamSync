# TeamSync

A lightweight project & task tracking platform — full-stack technical assessment submission for CDAZZDEV.

## Architecture

| Layer | Technology |
|-------|-----------|
| Backend API | NestJS 10 + Prisma 5 + PostgreSQL |
| Web Frontend | Next.js 15 (App Router) + React 19 + Tailwind CSS v3 |
| Mobile | Expo SDK 52 (React Native) + Expo Router v4 |
| Auth | JWT (access + refresh tokens) |
| Database | PostgreSQL via Docker |

---

## Prerequisites

- [Docker Desktop](https://www.docker.com/products/docker-desktop) (for backend + database)
- [Node.js 20+](https://nodejs.org) + npm
- [Expo Go](https://expo.dev/go) app on your phone **or** Android Emulator / iOS Simulator

---

## Quick Start

### 1 — Backend (Docker)

```bash
cd backend
cp .env.example .env          # no changes needed for local dev
docker compose up --build     # builds API, starts PostgreSQL, runs seed
```

The API will be available at `http://localhost:3000`.  
Swagger docs: `http://localhost:3000/api/docs`

The Docker Compose file includes a seed service that waits for the API healthcheck to pass before populating demo data.

### 2 — Web Frontend

```bash
cd web
cp .env.local.example .env.local   # adjust NEXT_PUBLIC_API_URL if needed
npm install
npm run dev
```

Open [http://localhost:3001](http://localhost:3001) (or 3000 if API isn't running).

### 3 — Mobile (Expo)

```bash
cd mobile
cp .env.example .env
npm install
npx expo start
```

- **Android Emulator**: the app auto-detects `10.0.2.2:3000` when running in dev on Android.
- **Physical device / Expo Go**: set `EXPO_PUBLIC_API_URL=http://<YOUR_MACHINE_IP>:3000` in `.env`.
- **iOS Simulator**: `http://localhost:3000` works directly.

---

## Demo Credentials

| Email | Password | Role |
|-------|----------|------|
| admin@teamsync.dev | Password1! | ADMIN |
| manager@teamsync.dev | Password1! | MANAGER |
| alice@teamsync.dev | Password1! | MEMBER |
| bob@teamsync.dev | Password1! | MEMBER |

---

## JWT Storage Strategy

### Web

The **refresh token** is stored in an **httpOnly, Secure, SameSite=Strict cookie** (`ts_refresh`) set by a Next.js route handler acting as a BFF (Backend-For-Frontend). This cookie is never accessible to client-side JavaScript, protecting it from XSS attacks.

The **access token** (short-lived, 15 minutes) lives only in React state and a module-level variable in `src/lib/api.ts`. It is never written to `localStorage` or `sessionStorage`. On page reload, `AuthProvider` silently calls `/api/auth/refresh` to obtain a fresh access token from the httpOnly cookie.

This approach was chosen over `localStorage` because:
1. `localStorage` is accessible to any JS running on the page — a single XSS vulnerability would expose the token.
2. httpOnly cookies are immune to XSS; the browser sends them automatically and JS cannot read them.
3. The short-lived access token in memory minimises damage if it somehow leaks (15-minute window).

### Mobile

On mobile, `expo-secure-store` is used (iOS Keychain / Android Keystore). This is the mobile equivalent of an httpOnly cookie — the token is stored in hardware-backed secure storage and is never accessible outside the app sandbox.

---

## Running Tests (Backend)

```bash
cd backend
npm test
```

Covers 24 unit tests across `TasksService` (pagination, filtering, RBAC) and `RolesGuard`.

---

## Project Structure

```
TeamSync/
├── backend/          NestJS API
│   ├── prisma/       Schema, migrations, seed
│   ├── src/          Auth, Projects, Tasks modules
│   └── test/         Unit tests
├── web/              Next.js 15 web app
│   └── src/
│       ├── app/      Route handlers + pages
│       ├── components/
│       ├── providers/
│       └── lib/
└── mobile/           Expo React Native app
    ├── app/          Expo Router screens
    ├── services/     API, storage, notifications
    ├── store/        Zustand auth store
    └── hooks/
```

---

## Notes

- No real AWS resources or paid services are used. All infrastructure runs locally via Docker Compose.
- Real secrets must never be committed — `.env` and `.env.local` are gitignored. Only `.env.example` files are tracked.
- See `ARCHITECTURE.md` for the cloud deployment design (Part E).
- See `DATABASE.md` for the ERD and indexing rationale (Part D).
