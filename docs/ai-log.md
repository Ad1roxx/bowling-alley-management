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
- **Outcome:** Phase 1 works and is committed as five commits, from "chore(server): scaffold package, env example, dependencies" onwards. Automated checks: the app loads, `npm test` exits 0, and the client build succeeds.

### 2026-12-19 — Phase 1 follow-up: CORS origin from configuration
*Drafted by Code0 from the session, at my request.*
- **Task:** Make the allowed CORS origin configurable instead of hard-coded.
- **What was asked / what Code0 suggested:** I noticed `CLIENT_URL` was missing from `.env.example` and asked whether the CORS origin had been left on a default. Code0 checked `app.js`. The origin was hard-coded to `http://localhost:5173`, not an open `cors()`. It pointed out that `process.env.CLIENT_URL` on its own would be risky: if the variable were unset, `origin` would be `undefined` and the cors package would allow every site.
- **What I independently verified or changed:** I specified the exact line, `cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" })`, and asked for a comment explaining the fallback. I added `CLIENT_URL=http://localhost:5173` to `.env.example` myself.
- **Outcome:** The origin comes from `.env` with a safe fallback. Included in the commit "feat(server): express app with health route and central error handler".

### 2026-12-19 — Phases 2–5: planning the booking rules and building the UI
*Drafted by Code0 from the session, at my request.*
- **Task:** Rebuild lanes and bookings to my newer spec, then build the React pages:
  - lane status and name
  - bookings with phone, players, 1–3 hour durations in 30-minute steps, opening hours 10:00–23:00, maintenance and overlap checks
  - the Lanes, New Booking and Schedule pages
- **What was asked / what Code0 suggested:** I pasted the spec and asked for all phases to be built together, with a commit per feature. Code0 asked which spec to follow and who should write the pricing logic, then submitted a plan in CodeZero.
  - **Overlap rule:** it put the rules in `services/bookingService.js` and used the overlap query `existing.start < new.end AND existing.end > new.start`. Strict comparisons let back-to-back bookings through.
  - **Race condition:** it flagged that check-then-insert can race and suggested listing that as a known limitation, not fixing it.
  - **UI:** it built an `api.js` wrapper that turns the server's error shape into an `ApiError`, plus loading, empty and error states on each page.
- **What I independently verified or changed:**
  - The first revised plan was filed under the old work item, whose title still described scoring and games. I noticed the panel showed the old plan, and it was resubmitted as a new work item.
  - I chose "tests only" for pricing at that point, so I could write `pricing.js` myself.
  - Later (20 Dec) I ran the app myself and went through the pages. On the Schedule page, the plain date box gave no hint of which days had bookings, so I asked for a marker on booked days and a bowling-style look. That became the month calendar with booking dots and the retro theme.
- **Outcome:** Commits "feat(bookings): phone, price, duration and opening-hours rules, cancel endpoint", and "feat(client): api wrapper, routing and layout" through "feat(client): schedule page with cancel". The client lint is clean and the build succeeds.

### 2026-12-19 — Phase 6: API tests against Atlas, and a test run that "hung"
*Drafted by Code0 from the session, at my request.*
- **Task:** Supertest workflows for lanes and bookings against a separate test database.
- **What was asked / what Code0 suggested:** Code0 wrote `tests/helpers/testDb.js`. It reads `MONGO_URI_TEST`, refuses to run if that equals `MONGO_URI` or if the database name lacks "test", and clears the collections before every test. It also wrote about 38 API tests.
- **What I independently verified or changed:**
  - I asked what the `MONGO_URI_TEST` line should be, and added it to my `.env`, pointing at a separate Atlas database.
  - The first run failed with `MongooseServerSelectionError`, so I added my IP to the Atlas Network Access list.
  - On the next run the terminal sat there with no output, so I asked Code0 to "check if the tests are even running". It found that all 38 tests had passed. The clean-up step called `dropDatabase`, which my Atlas user isn't allowed to do. That error skipped the disconnect, so the open connection kept Jest from exiting.
  - The fix was to empty the collections instead, and to always disconnect in a `finally` block.
- **Outcome:** 38 passed and Jest exits normally (commit "test(api): supertest workflows for lanes and bookings").

### 2026-12-19 — Endpoint consistency review
*Drafted by Code0 from the session, at my request.*
- **Task:** Review every endpoint for a consistent error shape and correct status codes.
- **What was asked / what Code0 suggested:** Code0 found two problems:
  1. A request body over the 100 KB JSON limit came back as **500**, not **413**, because the error handler didn't recognise Express's body-parser errors.
  2. The booking overlap 409 had `details` without the `field` and `message` that every other error uses, so the form couldn't show it next to the Start time input.

  It fixed both and added a test for each.
- **What I independently verified or changed:** I approved this review as part of the Phase 6 plan. Each fix has its own regression test ("rejects a body over the size limit with 413, not 500", and the overlap test that checks for `field: "start"` and the message), and both run on every `npm test`.
- **Outcome:** 39 tests passed (commit "fix(api): consistent error details and 4xx body-parser errors").

### 2026-12-19 — Pricing: tests first, then `calculatePrice`
*Drafted by Code0 from the session, at my request.*
- **Task:** Price each booking at ₹400/hour, or ₹600/hour on weekdays from 17:00 and all weekend, with each 30-minute slot priced at its own rate.
- **What was asked / what Code0 suggested:**
  - Code0 first wrote 19 Jest tests as the specification. They cover the edge cases: starting exactly at 17:00 is peak, ending exactly at 17:00 is not, and both Saturday and Sunday are peak. They also cover invalid input that must throw.
  - At first I planned to write `pricing.js` myself. Later I asked Code0 to write it. It loops over the booking in 30-minute steps and charges each slot at the rate in force when that slot starts.
  - It then wired `calculatePrice` into `createBooking`, added the pricing tests back into `npm test`, added an API test (16:00–18:00 on a weekday costs 400 + 600), and showed prices in the UI.
- **What I independently verified or changed:** I set the order of the work: first get all 19 tests passing with `npm run test:pricing`. Only then take pricing out of the ignore list in `npm test`, and replace `price: 0` in `createBooking` with `calculatePrice(startDate, endDate)`. That way the tests had to pass before the code could affect real bookings.
- **Outcome:** All 19 pricing tests passed on the first run, and `npm test` now runs 59 tests (commits "feat(pricing): …", "feat(bookings): store calculated price …" and "feat(client): show booking prices").

### 2026-12-19 — README and screenshots
*Drafted by Code0 from the session, at my request.*
- **Task:** Write the README (the 9 sections from the brief, plus known limitations and an API table) and take the screenshots.
- **What was asked / what Code0 suggested:**
  - I told Code0 to build the AI sections only from this log, and to tell me if it had fewer than 3 entries rather than invent any. It had 2, so it left visible TODOs and reported that.
  - **App screenshots:** Code0 didn't use my running app or my real database. It started a second copy of the app on other ports, pointed at the test database, added fictional demo bookings, and drove headless Edge to capture the pages.
  - **Test screenshot:** it is laid out from Jest's real JSON results, because Jest only prints per-test lines in an interactive terminal.
- **What I independently verified or changed:**
  - The brief wasn't in the repo, so I pasted its 9 README sections myself, and the README follows them in order.
  - I checked the repository on GitHub and saw that none of the commits were there yet. They had only been made locally, so I had them pushed.
  - On GitHub I then spotted commits that changed zero files. I had them removed from the history, so every commit in the repo contains real work.
- **Outcome:** `README.md` and `docs/screenshots/*.png`.
