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
- Price is stored on every booking. Pricing rules (base and peak rates) are specified by tests;
  see [Known limitations](#known-limitations).

**Schedule**
- Pick a date and see that day's bookings grouped by lane, with a cancel button on each confirmed booking.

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
│   │   ├── services/           # business rules (bookingService.js, lane.service.js)
│   │   ├── middleware/         # validators, validate, notFound, errorHandler
│   │   └── utils/AppError.js   # error class that carries an HTTP status
│   ├── tests/                  # Jest + Supertest (API) and pricing unit tests
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── api.js              # fetch wrapper; turns the error shape into ApiError
│   │   ├── App.jsx             # nav + routes
│   │   ├── pages/              # LanesPage, NewBookingPage, SchedulePage
│   │   ├── components/         # ErrorMessage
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
npm test               # Supertest API tests (pricing suite excluded until pricing.js exists)
npm run test:pricing   # pricing unit tests for src/services/pricing.js
npm run check          # quick check that the server code loads
```

## 7. Screenshots

<!-- TODO (Aditya): take these screenshots, save them in docs/screenshots/, and replace each placeholder line with ![caption](docs/screenshots/<file>.png) -->

| Screen | File to add |
|---|---|
| Lanes page with one lane under maintenance | `docs/screenshots/lanes.png` |
| New Booking form | `docs/screenshots/new-booking.png` |
| New Booking showing a 409 overlap error | `docs/screenshots/booking-conflict.png` |
| Schedule for a day, bookings grouped by lane | `docs/screenshots/schedule.png` |
| Test run (`npm test`) passing | `docs/screenshots/tests.png` |

_Screenshots to be added._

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
  safe fallback) and why the fallback matters.

<!-- TODO (Aditya): docs/ai-log.md only covers Phase 1. Add entries for Phases 2–7 (lanes, bookings, pricing, UI, tests, README), then extend this section from them. -->

## 9. Specific tasks where Code0 was used

> From [`docs/ai-log.md`](docs/ai-log.md). The log currently has **2** entries; the brief asks for 3–5.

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
3. _TODO (Aditya): add from a new `docs/ai-log.md` entry._

## Known limitations

- **Pricing isn't wired in yet.** Every booking is saved with `price: 0`. `calculatePrice(start, end)`
  in `server/src/services/pricing.js` is specified by `server/tests/pricing.test.js`:
  - base rate 400/hour
  - peak rate 600/hour, Mon–Fri from 17:00 and all day Sat–Sun
  - each 30-minute slot priced at its own rate

  It is still to be implemented. Once its tests pass, the pricing suite is added back to `npm test`
  and booking creation stores the calculated price.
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
| GET | `/bookings` | `?date=YYYY-MM-DD&lane=<id>` (both optional) | 200 bookings sorted by start, lane populated | 400 |
| GET | `/bookings/:id` | — | 200 booking | 400, 404 |
| POST | `/bookings` | `{ lane, customerName, phone, players, start, end }` (`start`/`end` ISO 8601) | 201 booking | 400 invalid input, duration or hours; 404 lane; 409 maintenance or overlap |
| PATCH | `/bookings/:id/cancel` | — | 200 cancelled booking | 400, 404, 409 already cancelled |

Any other path returns 404. Malformed JSON returns 400, and an oversized body returns 413.
