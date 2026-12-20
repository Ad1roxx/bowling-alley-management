# Bowling Alley Manager

## 1. Project name and description

**Bowling Alley Manager** is a small MERN web app for the front desk of a bowling alley. Staff can
manage lanes (including taking a lane out of service for maintenance), book a lane for a time slot,
and see the day's schedule. The server enforces the booking rules: opening hours, booking length,
lanes under maintenance, and no double-booking of a lane.

Built as a take-home assessment for the Software Developer Intern role at Frigga Cloud.

## 2. Features and functionality

**Lanes**
- List lanes, sorted by lane number.
- Add a lane with a unique positive number and an optional name.
- Toggle a lane between `available` and `maintenance`.
- Rename or delete a lane through the API. A lane that still has confirmed bookings can't be deleted.

**Bookings**
- Book a lane with customer name, phone, number of players (1–6), start time and duration.
- Rules checked on the server, in this order:
  1. The end is after the start, and the duration is 1–3 hours in 30-minute steps.
  2. The booking is within opening hours, 10:00–23:00 (server local time).
  3. The lane exists and is not under maintenance.
  4. It doesn't overlap another confirmed booking on the same lane. Back-to-back bookings are allowed.
- Cancel a booking. Cancelled bookings no longer block their slot.
- **Pricing:** each booking stores its price. The rates are ₹400/hour, or ₹600/hour on weekdays
  from 17:00 and all day Saturday and Sunday. Each 30-minute slot is charged at the rate in force when
  it starts, so a weekday booking from 16:00 to 18:00 costs ₹400 + ₹600. The pricing is a pure function
  (`server/src/services/pricing.js`) with its own unit tests.

**Schedule**
- A month calendar marks every day that has confirmed bookings with a dot. Click a day to see its
  bookings grouped by lane, with prices and a cancel button on each confirmed booking. Cancelling a
  day's last booking removes its dot.

**Look and feel**
- A retro bowling-alley theme: navy header with a bowling-pin logo, a wood-lane stripe, cherry-red
  and cream colours, and chunky rounded buttons. Plain CSS, no UI library.

**Errors and validation**
- Every request body, query and id is validated before it reaches the business logic.
- Every error has the same JSON shape:
  `{ "error": { "message": "...", "details": [{ "field": "...", "message": "..." }] } }`.
- Status codes:
  - **400** for invalid input or a malformed id
  - **404** when something doesn't exist
  - **409** for conflicts: a duplicate lane number, an overlapping booking, a lane under
    maintenance, or something already cancelled
  - **500** only for unexpected errors
- The UI shows the server's message and per-field errors next to the form.
- Every page has loading, empty and error states.

## 3. Technologies used

| Layer | Technology |
|---|---|
| Database | MongoDB (local or MongoDB Atlas) with **Mongoose** 9 |
| Server | **Node.js** 22 + **Express** 5, express-validator, cors, dotenv |
| Client | **React** 19 + **Vite** 8, react-router-dom 7, plain CSS (no UI library) |
| Tests | **Jest** 30 + **Supertest** 7 |
| Tooling | oxlint (client lint), `node --watch` (server reload) |
| AI tools | **Code0** (CodeZero VS Code extension) |

## 4. Application architecture

### Folder structure

```
├── server/
│   ├── src/
│   │   ├── app.js              # builds the Express app: middleware order, routes, error handler (no listen)
│   │   ├── server.js           # loads .env, connects to MongoDB, then listens
│   │   ├── config/db.js        # MongoDB connection
│   │   ├── models/             # Mongoose schemas: Lane, Booking
│   │   ├── routes/             # thin routers: URL + method → validators → controller
│   │   ├── controllers/        # read req, call a service, send res
│   │   ├── services/           # business rules (bookingService.js, lane.service.js, pricing.js)
│   │   ├── middleware/         # validators, validate, notFound, errorHandler
│   │   └── utils/AppError.js   # error class that carries an HTTP status
│   ├── tests/                  # Jest + Supertest (API) and pricing unit tests
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── api.js              # fetch wrapper; turns the error shape into ApiError
│   │   ├── App.jsx             # nav + routes
│   │   ├── pages/              # LanesPage, NewBookingPage, SchedulePage
│   │   ├── components/         # ErrorMessage, MonthCalendar, PinLogo
│   │   └── utils/dates.js      # local date/time helpers
│   └── .env.example
└── docs/ai-log.md              # AI usage log
```

### Request flow

```
Browser (React page)
   │  api.js → fetch("http://localhost:4000/api/bookings", { method: "POST", body })
   ▼
Express app (app.js)
   cors → express.json → router (/api/bookings)
        → validation rules (express-validator) → validate  ──(400)──┐
        → controller → service (business rules) → Mongoose model → MongoDB
   ◄── res.json(...) 200/201/204                                    │
                                                                    ▼
   any thrown error (AppError, Mongoose, duplicate key, bad JSON) → errorHandler
        → { "error": { "message", "details" } } with 400/404/409/500
```

- **Routes** only map URLs to middleware.
- **Controllers** only translate HTTP.
- **Services** hold the rules and never touch `req` or `res`. They throw `AppError(status, message, details)`.
- **Express 5** forwards rejected promises from async controllers to the error handler, so there's no try/catch in controllers.
- `app.js` exports the app without listening, so Supertest can test it directly.

## 5. Setup and installation

**Prerequisites:** Node.js 18+ (developed on 22), npm, and a MongoDB database: either a local
MongoDB server or a MongoDB Atlas cluster with your IP on the Atlas Network Access list.

```powershell
git clone <repository-url>
cd <repository-folder>

# Server
cd server
npm install
Copy-Item .env.example .env      # then edit .env (see below)

# Client
cd ..\client
npm install
# optional: Copy-Item .env.example .env.local   to point the client at another API URL
```

**`server/.env`**

| Key | Example | Purpose |
|---|---|---|
| `PORT` | `4000` | API port |
| `MONGO_URI` | `mongodb://127.0.0.1:27017/bowling-app` | App database (local or Atlas connection string) |
| `MONGO_URI_TEST` | `mongodb://127.0.0.1:27017/bowling-app-test` | **Separate** database for tests. Tests empty it, and refuse to run if it equals `MONGO_URI` or its name doesn't contain "test". |
| `CLIENT_URL` | `http://localhost:5173` | Origin allowed by CORS |

**`client/.env.local`** (optional): `VITE_API_URL=http://localhost:4000` (this is also the default).

## 6. How to run

**Server** (from `server/`):
```powershell
npm run dev      # starts on http://localhost:4000 and restarts on file changes
npm start        # same, without watching
```
Check it at http://localhost:4000/api/health; it should return `{"status":"ok","db":"connected"}`.

**Client** (from `client/`):
```powershell
npm run dev      # http://localhost:5173
npm run build    # production build in client/dist
npm run lint
```

**Tests** (from `server/`; needs the `MONGO_URI_TEST` database to be reachable):
```powershell
npm test               # all tests: Supertest API tests + pricing unit tests (61)
npm run test:pricing   # only the pricing unit tests (no database needed)
npm run check          # quick check that the server code loads
```

## 7. Screenshots

The screenshots use fictional demo data in January 2027.

**Lanes:** add a lane, and switch a lane between available and maintenance (lane 3 is under maintenance).

![Lanes page](docs/screenshots/lanes.png)

**New Booking:** only available lanes are offered; durations are 1–3 hours in 30-minute steps.

![New Booking form](docs/screenshots/new-booking.png)

**Overlap rejected (409):** lane 1 is already booked from 17:00 to 19:00. The server's message is
shown in the error box and also under the Start time field.

![Booking conflict](docs/screenshots/booking-conflict.png)

**Schedule:** red dots in the calendar mark the days with confirmed bookings (the 20th has only a
cancelled booking, so no dot). On the right, the selected day's bookings, grouped by lane, with
prices. A cancelled booking is struck through, and its slot is free again.

![Schedule](docs/screenshots/schedule.png)

**Tests:** 61 tests across the API (Supertest) and pricing (unit) suites.

![Test run](docs/screenshots/tests.png)

## 8. AI development experience: how I used Code0

> Based only on the entries in [`docs/ai-log.md`](docs/ai-log.md).

I used **Code0** (the CodeZero VS Code extension) as a planning and building
partner, while making the decisions and checking the results myself:

- **Planning before code.** For the scaffold, I asked Code0 to explain the structure before writing
  anything. It proposed the `app.js` / `server.js` split (so Supertest can import the app without a
  running server), Express 5 for automatic async error forwarding, an `AppError` class with a central
  error handler returning one JSON error shape, and `node --watch` instead of nodemon. It then wrote a
  five-task plan in CodeZero, which I reviewed and approved before it built anything.
- **Making my own choices.** Code0 recommended a Vite proxy for API calls. I chose the `cors`
  package instead.
- **Debugging with it.** When `npm --prefix client install` failed with ENOENT (npm looked for
  `package.json` in the repo root), I let Code0 run `npm install` from inside `client/` instead.
- **Verifying, not trusting.** I created `server/.env` myself and ran the manual checks: health 200
  with the DB connected, an unknown route 404 in the error shape, malformed JSON 400, no CORS errors
  in the browser, and the server refusing to start without `MONGO_URI` or a reachable database.
- **Catching what the AI missed.** I noticed `CLIENT_URL` was missing from `.env.example`, which
  showed the CORS origin was hard-coded. I specified the exact fix (an environment variable with a
  safe fallback) and why the fallback matters. Later, I noticed the CodeZero panel was still showing
  the old plan, and had the new plan resubmitted.
- **Debugging a test run together.** Against MongoDB Atlas, the first run failed until I added my IP
  to the Network Access list. The next run seemed to hang, so I asked Code0 to check whether the tests
  were running at all. All of them had passed, but the clean-up step tried `dropDatabase`, which my
  Atlas user isn't allowed to do, and the open connection kept Jest from exiting.
- **Reviewing, not just generating.** A consistency review of every endpoint found an oversized body
  returning 500 instead of 413, and an overlap error missing its `field`. Both were fixed with tests.
- **Tests first.** The pricing rules were written as 19 Jest tests before any pricing code existed,
  including the boundary cases at 17:00 and on weekends. The implementation was then written to pass
  them.

## 9. Specific tasks where Code0 was used

> From [`docs/ai-log.md`](docs/ai-log.md), which has the full entries.

1. **Scaffolding the server and client (Phase 1).**
   - **Asked:** an explanation of the structure first, then a plan.
   - **Code0 suggested:** the folder layout, the `app.js`/`server.js` split, Express 5, the central
     error handler, and a five-task CodeZero plan.
   - **I verified or changed:** I chose `cors` over the suggested Vite proxy, and ran every manual check myself.
   - **Outcome:** five commits; the app loads, `npm test` exits 0, and the client builds.
2. **Making the CORS origin configurable (Phase 1 follow-up).**
   - **I noticed:** `CLIENT_URL` was missing from `.env.example`.
   - **Code0 found:** the origin was hard-coded, and `process.env.CLIENT_URL` on its own would make
     the cors package allow every site whenever the variable was unset.
   - **I specified:** `cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" })` with an
     explanatory comment, and I added the key to `.env.example` myself.
3. **Debugging an API test run that "hung" against Atlas (Phase 6).**
   - **Code0 suggested:** `testDb.js`, which uses a separate test database (it refuses to run against
     the real one) and clears the collections before every test.
   - **I verified or changed:** I added `MONGO_URI_TEST` and whitelisted my IP. When the run seemed
     stuck, I asked Code0 to check whether the tests were running at all.
   - **Code0 found:** all 38 tests had passed, but `dropDatabase` wasn't allowed for my Atlas user.
     That skipped the disconnect, so Jest never exited.
   - **Outcome:** collections are emptied instead, and the disconnect always runs in `finally`.
4. **Endpoint consistency review (Phase 6).**
   - **Code0 found:** a body over the size limit returned **500** instead of **413**, and the overlap
     409's details had no `field` or `message`.
   - **Outcome:** both fixed, each with a regression test; 39 tests passed.
5. **Pricing, tests first (Phase 4).**
   - **Code0 wrote:** 19 tests as the specification, with the 17:00 and weekend boundaries and invalid
     input. Then, at my request, `calculatePrice`, which prices each 30-minute slot at the rate in
     force when it starts.
   - **Outcome:** all 19 tests passed; the price is now stored on every booking and shown in the UI;
     `npm test` runs 59 tests.

## Known limitations

- **Double-booking race:** the overlap check and the insert are two separate database operations, so
  two requests at exactly the same moment could both succeed. Fixing this needs a transaction or a
  locking pattern.
- **Time zones:** opening hours and the `?date=` filter use the **server's local time**, and the
  client sends times from the browser's local time. This is correct when both run in the same time
  zone, but not across time zones.
- **No "must be in the future" rule:** bookings in the past are accepted.
- **Limited editing:** bookings can only be cancelled, not edited. A lane's number can't be changed.
  A lane can only be deleted once it has no confirmed bookings; its cancelled bookings then point at
  a missing lane and are hidden from the schedule.
- **Out of scope:** authentication, roles, payments, deployment, and real-time updates.
- **Tests need a real MongoDB** (local or Atlas) for `MONGO_URI_TEST`; there's no in-memory database.

## API endpoints

Base URL: `http://localhost:4000/api`. Errors are always `{ "error": { "message", "details" } }`.

| Method | Path | Body / query | Success | Errors |
|---|---|---|---|---|
| GET | `/health` | — | 200 `{ status, db }` | — |
| GET | `/lanes` | — | 200 lanes sorted by number | — |
| GET | `/lanes/:id` | — | 200 lane | 400 malformed id, 404 |
| POST | `/lanes` | `{ number, name?, status? }` | 201 lane | 400, 409 duplicate number |
| PATCH | `/lanes/:id` | `{ name?, status? }` (at least one) | 200 lane | 400, 404 |
| DELETE | `/lanes/:id` | — | 204 | 400, 404, 409 has confirmed bookings |
| GET | `/bookings` | `?date=YYYY-MM-DD` **or** `?month=YYYY-MM`, plus `&lane=<id>` (all optional) | 200 bookings sorted by start, lane populated | 400 (also when both `date` and `month` are given) |
| GET | `/bookings/:id` | — | 200 booking | 400, 404 |
| POST | `/bookings` | `{ lane, customerName, phone, players, start, end }` (`start`/`end` ISO 8601) | 201 booking | 400 invalid input, duration or hours; 404 lane; 409 maintenance or overlap |
| PATCH | `/bookings/:id/cancel` | — | 200 cancelled booking | 400, 404, 409 already cancelled |

Any other path returns 404. Malformed JSON returns 400, and an oversized body returns 413.
