const request = require("supertest");
const app = require("../src/app");
const testDb = require("./helpers/testDb");

beforeAll(testDb.connect);
beforeEach(testDb.clear);
afterAll(testDb.disconnect);

function expectErrorShape(res, status) {
  expect(res.status).toBe(status);
  expect(res.body).toEqual({
    error: { message: expect.any(String), details: expect.any(Array) },
  });
}

describe("POST /api/lanes", () => {
  test("creates a lane with status available by default", async () => {
    const res = await request(app).post("/api/lanes").send({ number: 1, name: "Party lane" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ number: 1, name: "Party lane", status: "available" });
    expect(res.body._id).toBeDefined();
  });

  test("rejects a duplicate lane number with 409", async () => {
    await request(app).post("/api/lanes").send({ number: 1 });
    const res = await request(app).post("/api/lanes").send({ number: 1 });

    expectErrorShape(res, 409);
    expect(res.body.error.details[0].field).toBe("number");
  });

  test.each([[0], [-2], [2.5], ["abc"]])("rejects number %p with 400", async (number) => {
    const res = await request(app).post("/api/lanes").send({ number });

    expectErrorShape(res, 400);
    expect(res.body.error.details.map((d) => d.field)).toContain("number");
  });

  test("rejects an unknown status with 400", async () => {
    const res = await request(app).post("/api/lanes").send({ number: 2, status: "broken" });
    expectErrorShape(res, 400);
  });

  test("rejects a body over the size limit with 413, not 500", async () => {
    const res = await request(app)
      .post("/api/lanes")
      .send({ number: 1, name: "x".repeat(200 * 1024) });
    expectErrorShape(res, 413);
  });

  test("rejects malformed JSON with 400", async () => {
    const res = await request(app)
      .post("/api/lanes")
      .set("Content-Type", "application/json")
      .send("{bad");
    expectErrorShape(res, 400);
  });
});

describe("GET /api/lanes", () => {
  test("lists lanes sorted by number", async () => {
    await request(app).post("/api/lanes").send({ number: 3 });
    await request(app).post("/api/lanes").send({ number: 1 });
    await request(app).post("/api/lanes").send({ number: 2 });

    const res = await request(app).get("/api/lanes");

    expect(res.status).toBe(200);
    expect(res.body.map((lane) => lane.number)).toEqual([1, 2, 3]);
  });

  test("returns 400 for a malformed id and 404 for a missing lane", async () => {
    expectErrorShape(await request(app).get("/api/lanes/abc"), 400);
    expectErrorShape(await request(app).get("/api/lanes/000000000000000000000000"), 404);
  });
});

describe("PATCH /api/lanes/:id", () => {
  test("updates status and name but never the number", async () => {
    const lane = (await request(app).post("/api/lanes").send({ number: 4 })).body;

    const res = await request(app)
      .patch(`/api/lanes/${lane._id}`)
      .send({ status: "maintenance", name: "VIP", number: 99 });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ number: 4, name: "VIP", status: "maintenance" });
  });

  test("rejects an empty update with 400", async () => {
    const lane = (await request(app).post("/api/lanes").send({ number: 5 })).body;
    expectErrorShape(await request(app).patch(`/api/lanes/${lane._id}`).send({}), 400);
  });

  test("returns 404 for a missing lane", async () => {
    const res = await request(app)
      .patch("/api/lanes/000000000000000000000000")
      .send({ status: "maintenance" });
    expectErrorShape(res, 404);
  });
});

describe("DELETE /api/lanes/:id", () => {
  test("deletes a lane without bookings (204)", async () => {
    const lane = (await request(app).post("/api/lanes").send({ number: 6 })).body;

    const res = await request(app).delete(`/api/lanes/${lane._id}`);

    expect(res.status).toBe(204);
    expectErrorShape(await request(app).get(`/api/lanes/${lane._id}`), 404);
  });

  test("refuses to delete a lane with a confirmed booking (409)", async () => {
    const lane = (await request(app).post("/api/lanes").send({ number: 7 })).body;
    const booked = await request(app)
      .post("/api/bookings")
      .send({
        lane: lane._id,
        customerName: "Asha",
        phone: "9876543210",
        players: 2,
        start: new Date(2027, 0, 5, 18, 0).toISOString(),
        end: new Date(2027, 0, 5, 19, 0).toISOString(),
      });
    expect(booked.status).toBe(201);

    expectErrorShape(await request(app).delete(`/api/lanes/${lane._id}`), 409);
  });
});

describe("unknown routes", () => {
  test("return 404 in the error shape", async () => {
    expectErrorShape(await request(app).get("/api/nope"), 404);
  });
});
