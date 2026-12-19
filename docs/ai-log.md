# AI usage log

How the Code0 extension in VS Code was used while building this project.
Each entry is written from what actually happened.

## Entry template

### <date> — <task>
- **Task:**
- **What was asked / what Code0 suggested:**
- **What I independently verified or changed:**
- **Outcome:**

---

## Entries

<!-- Add entries below, newest last. -->

### 2026-12-18 — Phase 1: scaffold server and client
*Drafted by Code0 from the session, at my request.*
- **Task:** Set up the Express + MongoDB server and the React (Vite) client, with a health route, a Mongo connection and a central error handler. Port 4000, database `bowling-app`.
- **What was asked / what Code0 suggested:** I asked for an explanation of the structure before any code was written. Code0 proposed:
  - splitting `app.js` (builds and exports the app) from `server.js` (connects to Mongo, then listens), so Supertest can use the app without a running server
  - Express 5, so errors from async handlers reach the error handler without try/catch
  - an `AppError` class plus `notFound` and `errorHandler` middleware that always return `{ error: { message, details } }`
  - `node --watch` instead of nodemon, and `127.0.0.1` instead of `localhost` in the Mongo URI

  It recommended a Vite proxy for API calls. It then wrote a five-task plan in CodeZero, which I approved, and built it.
- **What I independently verified or changed:**
  - I chose the `cors` package instead of the recommended Vite proxy.
  - When `npm --prefix client install` failed with ENOENT (npm looked for `package.json` in the repo root), I let Code0 run `npm install` from inside `client/` instead.
  - I created `server/.env` from `.env.example` myself.
  - I ran the manual checks:
    - `/api/health` returned 200 with the DB connected
    - an unknown route returned 404 in the error shape
    - malformed JSON returned 400
    - the client page loaded with no CORS error
    - the server refused to start without `MONGO_URI` or without a reachable Mongo
- **Outcome:** Phase 1 works and is committed as five commits (`0721420` to `d8da780`). Automated checks: the app loads, `npm test` exits 0, and the client build succeeds.

### 2026-12-19 — Phase 1 follow-up: CORS origin from configuration
*Drafted by Code0 from the session, at my request.*
- **Task:** Make the allowed CORS origin configurable instead of hard-coded.
- **What was asked / what Code0 suggested:** I noticed `CLIENT_URL` was missing from `.env.example` and asked whether the CORS origin had been left on a default. Code0 checked `app.js`. The origin was hard-coded to `http://localhost:5173`, not an open `cors()`. It pointed out that `process.env.CLIENT_URL` on its own would be risky: if the variable were unset, `origin` would be `undefined` and the cors package would allow every site.
- **What I independently verified or changed:** I specified the exact line, `cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" })`, and asked for a comment explaining the fallback. I added `CLIENT_URL=http://localhost:5173` to `.env.example` myself.
- **Outcome:** The origin comes from `.env` with a safe fallback. Included in commit `4c7fbae`.
