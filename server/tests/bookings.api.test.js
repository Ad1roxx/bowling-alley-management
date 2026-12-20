const request = require("supertest");
const app = require("../src/app");
const testDb = require("./helpers/testDb");

beforeAll(testDb.connect);
beforeEach(testDb.clear);
afterAll(testDb.disconnect);

// January 2027 in local time (the server checks opening hours in local time). Tue 5, Wed 6.
function at(day, hour, minute = 0) {
  return new Date(2027, 0, day, hour, minute).toISOString();
}

async function createLane(number = 1, extra = {}) {
  const res = await request(app).post("/api/lanes").send({ number, ...extra });
  expect(res.status).toBe(201);
  return res.body;
}

function bookingBody(lane, overrides = {}) {
  return {
    lane: lane._id,
    customerName: "Asha",
    phone: "+91 98765-43210",
    players: 4,
    start: at(5, 18),
    end: at(5, 19),
    ...overrides,
  };
}

function book(body) {
  return request(app).post("/api/bookings").send(body);
}

function expectErrorShape(res, status) {
  expect(res.status).toBe(status);
  expect(res.body).toEqual({
    error: { message: expect.any(String), details: expect.any(Array) },
  });
}

describe("creating bookings", () => {
  test("creates a confirmed, priced booking with a normalised phone", async () => {
    const lane = await createLane();

    const res = await book(bookingBody(lane));

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      lane: lane._id,
      customerName: "Asha",
      phone: "+919876543210",
      players: 4,
      status: "confirmed",
      price: 600, // Tue 18:00-19:00 is one peak hour
      start: at(5, 18),
      end: at(5, 19),
    });
  });

  test("prices a booking that crosses 17:00 slot by slot", async () => {
    const lane = await createLane();

    const res = await book(bookingBody(lane, { start: at(5, 16), end: at(5, 18) }));

    expect(res.status).toBe(201);
    expect(res.body.price).toBe(400 + 600);
  });

  test("rejects an overlapping booking on the same lane with 409", async () => {
    const lane = await createLane();
    await book(bookingBody(lane));

    const res = await book(bookingBody(lane, { start: at(5, 18, 30), end: at(5, 19, 30) }));

    expectErrorShape(res, 409);
    expect(res.body.error.details[0]).toMatchObject({
      field: "start",
      message: "Overlaps a booking from 18:00 to 19:00",
      start: at(5, 18),
      end: at(5, 19),
    });
  });

  test("rejects a booking that wraps around an existing one with 409", async () => {
    const lane = await createLane();
    await book(bookingBody(lane, { start: at(5, 18), end: at(5, 19) }));

    expectErrorShape(await book(bookingBody(lane, { start: at(5, 17, 30), end: at(5, 19, 30) })), 409);
  });

  test("allows back-to-back bookings", async () => {
    const lane = await createLane();
    await book(bookingBody(lane));

    const res = await book(bookingBody(lane, { start: at(5, 19), end: at(5, 20) }));

    expect(res.status).toBe(201);
  });

  test("allows the same time on a different lane", async () => {
    const laneOne = await createLane(1);
    const laneTwo = await createLane(2);
    await book(bookingBody(laneOne));

    expect((await book(bookingBody(laneTwo))).status).toBe(201);
  });

  test("rejects a lane under maintenance with 409", async () => {
    const lane = await createLane(1, { status: "maintenance" });

    const res = await book(bookingBody(lane));

    expectErrorShape(res, 409);
    expect(res.body.error.message).toMatch(/maintenance/i);
  });

  test("returns 404 for a lane that doesn't exist", async () => {
    const res = await book(bookingBody({ _id: "000000000000000000000000" }));
    expectErrorShape(res, 404);
  });
});

describe("booking time rules", () => {
  test.each([
    ["before opening", at(5, 9), at(5, 10)],
    ["past closing", at(5, 22, 30), at(5, 23, 30)],
    ["ending after 23:00 by half an hour", at(5, 21, 30), at(5, 23, 30)],
  ])("rejects a booking %s with 400", async (_label, start, end) => {
    const lane = await createLane();
    const res = await book(bookingBody(lane, { start, end }));

    expectErrorShape(res, 400);
    expect(res.body.error.message).toMatch(/opening hours/i);
  });

  test("accepts a booking that ends exactly at closing time", async () => {
    const lane = await createLane();
    expect((await book(bookingBody(lane, { start: at(5, 21), end: at(5, 23) }))).status).toBe(201);
  });

  test.each([
    ["shorter than 1 hour", at(5, 18), at(5, 18, 30)],
    ["longer than 3 hours", at(5, 12), at(5, 15, 30)],
    ["not a 30-minute step", at(5, 18), at(5, 19, 15)],
    ["ending before it starts", at(5, 19), at(5, 18)],
  ])("rejects a duration %s with 400", async (_label, start, end) => {
    const lane = await createLane();
    expectErrorShape(await book(bookingBody(lane, { start, end })), 400);
  });
});

describe("request validation", () => {
  test("lists every invalid field", async () => {
    const lane = await createLane();

    const res = await book(
      bookingBody(lane, { customerName: "", phone: "12", players: 7, start: "tomorrow" })
    );

    expectErrorShape(res, 400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(
      expect.arrayContaining(["customerName", "phone", "players", "start"])
    );
  });
});

describe("cancelling", () => {
  test("cancel frees the slot for a new booking; cancelling twice is 409", async () => {
    const lane = await createLane();
    const first = (await book(bookingBody(lane))).body;

    const cancelled = await request(app).patch(`/api/bookings/${first._id}/cancel`);
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.status).toBe("cancelled");

    expect((await book(bookingBody(lane))).status).toBe(201);
    expectErrorShape(await request(app).patch(`/api/bookings/${first._id}/cancel`), 409);
  });

  test("returns 400 for a malformed id and 404 for a missing booking", async () => {
    expectErrorShape(await request(app).patch("/api/bookings/abc/cancel"), 400);
    expectErrorShape(await request(app).patch("/api/bookings/000000000000000000000000/cancel"), 404);
  });
});

describe("schedule and lookup", () => {
  test("lists a day's bookings in time order with the lane populated", async () => {
    const laneOne = await createLane(1, { name: "Party lane" });
    const laneTwo = await createLane(2);
    await book(bookingBody(laneOne, { start: at(5, 20), end: at(5, 21) }));
    await book(bookingBody(laneTwo, { start: at(5, 12), end: at(5, 13) }));
    await book(bookingBody(laneOne, { start: at(6, 12), end: at(6, 13) }));

    const res = await request(app).get("/api/bookings?date=2027-01-05");

    expect(res.status).toBe(200);
    expect(res.body.map((b) => b.start)).toEqual([at(5, 12), at(5, 20)]);
    expect(res.body[1].lane).toMatchObject({ number: 1, name: "Party lane" });
  });

  test("filters by lane", async () => {
    const laneOne = await createLane(1);
    const laneTwo = await createLane(2);
    await book(bookingBody(laneOne));
    await book(bookingBody(laneTwo));

    const res = await request(app).get(`/api/bookings?date=2027-01-05&lane=${laneTwo._id}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].lane._id).toBe(laneTwo._id);
  });

  test("lists a whole month's bookings in time order", async () => {
    const lane = await createLane();
    await book(bookingBody(lane, { start: at(6, 12), end: at(6, 13) }));
    await book(bookingBody(lane, { start: at(5, 20), end: at(5, 21) }));
    await book(bookingBody(lane, { start: new Date(2027, 1, 1, 12).toISOString(), end: new Date(2027, 1, 1, 13).toISOString() }));
    await book(bookingBody(lane, { start: new Date(2026, 11, 31, 12).toISOString(), end: new Date(2026, 11, 31, 13).toISOString() }));

    const res = await request(app).get("/api/bookings?month=2027-01");

    expect(res.status).toBe(200);
    expect(res.body.map((b) => b.start)).toEqual([at(5, 20), at(6, 12)]);
  });

  test("rejects a malformed month, or date and month together, with 400", async () => {
    expectErrorShape(await request(app).get("/api/bookings?month=2027-13"), 400);
    expectErrorShape(await request(app).get("/api/bookings?month=2027-1"), 400);
    const both = await request(app).get("/api/bookings?date=2027-01-05&month=2027-01");
    expectErrorShape(both, 400);
    expect(both.body.error.details[0].field).toBe("month");
  });

  test("rejects a badly formatted date with 400", async () => {
    expectErrorShape(await request(app).get("/api/bookings?date=05-01-2027"), 400);
    expectErrorShape(await request(app).get("/api/bookings?date=2027-02-30"), 400);
  });

  test("gets one booking by id, 404 when missing", async () => {
    const lane = await createLane();
    const booking = (await book(bookingBody(lane))).body;

    const res = await request(app).get(`/api/bookings/${booking._id}`);
    expect(res.status).toBe(200);
    expect(res.body.lane.number).toBe(1);

    expectErrorShape(await request(app).get("/api/bookings/000000000000000000000000"), 404);
  });
});
