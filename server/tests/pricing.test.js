// Tests for Aditya's src/services/pricing.js (not written yet).
// Run with: npm run test:pricing   (npm test skips this file until pricing.js exists)
const { calculatePrice, BASE_RATE, PEAK_RATE } = require("../src/services/pricing");

// January 2027: Mon 4, Tue 5, Wed 6, Thu 7, Fri 8, Sat 9, Sun 10. Local time, like the server.
function at(day, hour, minute = 0) {
  return new Date(2027, 0, day, hour, minute);
}

describe("rates", () => {
  test("are named constants: 400 base, 600 peak (per hour)", () => {
    expect(BASE_RATE).toBe(400);
    expect(PEAK_RATE).toBe(600);
  });
});

describe("normal weekday (before 17:00)", () => {
  test("Tue 10:00-12:00 is 2 base hours", () => {
    expect(calculatePrice(at(5, 10), at(5, 12))).toBe(800);
  });

  test("minimum booking: Mon 10:00-11:00 is 1 base hour", () => {
    expect(calculatePrice(at(4, 10), at(4, 11))).toBe(400);
  });

  test("half hours count: Thu 10:00-11:30 is 1.5 base hours", () => {
    expect(calculatePrice(at(7, 10), at(7, 11, 30))).toBe(600);
  });
});

describe("weekday peak (from 17:00)", () => {
  test("Tue 18:00-19:30 is 1.5 peak hours", () => {
    expect(calculatePrice(at(5, 18), at(5, 19, 30))).toBe(900);
  });

  test("starting exactly at 17:00 is all peak: Thu 17:00-18:00", () => {
    expect(calculatePrice(at(7, 17), at(7, 18))).toBe(600);
  });
});

describe("weekend (peak all day)", () => {
  test("Sat 11:00-13:00 is 2 peak hours", () => {
    expect(calculatePrice(at(9, 11), at(9, 13))).toBe(1200);
  });

  test("Sun 10:00-11:00 is 1 peak hour", () => {
    expect(calculatePrice(at(10, 10), at(10, 11))).toBe(600);
  });
});

describe("crossing 17:00 on a weekday", () => {
  test("Wed 16:00-18:00 is 1 base hour + 1 peak hour", () => {
    expect(calculatePrice(at(6, 16), at(6, 18))).toBe(400 + 600);
  });

  test("Wed 16:30-17:30 is half base + half peak", () => {
    expect(calculatePrice(at(6, 16, 30), at(6, 17, 30))).toBe(200 + 300);
  });

  test("Fri 15:00-18:00 is 2 base hours + 1 peak hour", () => {
    expect(calculatePrice(at(8, 15), at(8, 18))).toBe(800 + 600);
  });

  test("ending exactly at 17:00 has no peak: Wed 15:00-17:00", () => {
    expect(calculatePrice(at(6, 15), at(6, 17))).toBe(800);
  });
});

describe("invalid input throws", () => {
  test("end before start", () => {
    expect(() => calculatePrice(at(5, 12), at(5, 10))).toThrow();
  });

  test("end equal to start", () => {
    expect(() => calculatePrice(at(5, 10), at(5, 10))).toThrow();
  });

  test("invalid Date", () => {
    expect(() => calculatePrice(new Date("not a date"), at(5, 11))).toThrow();
  });

  test("not a Date at all", () => {
    expect(() => calculatePrice("2027-01-05T10:00", "2027-01-05T11:00")).toThrow();
  });

  test("shorter than 1 hour", () => {
    expect(() => calculatePrice(at(5, 10), at(5, 10, 30))).toThrow();
  });

  test("longer than 3 hours", () => {
    expect(() => calculatePrice(at(5, 10), at(5, 13, 30))).toThrow();
  });

  test("not a 30-minute step", () => {
    expect(() => calculatePrice(at(5, 10), at(5, 11, 15))).toThrow();
  });
});
