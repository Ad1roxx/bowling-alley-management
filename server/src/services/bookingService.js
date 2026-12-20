const Booking = require("../models/Booking");
const Lane = require("../models/Lane");
const AppError = require("../utils/AppError");
const { calculatePrice } = require("./pricing");

const OPENING_HOUR = 10;
const CLOSING_HOUR = 23;
const SLOT_MINUTES = 30;
const MIN_DURATION_MINUTES = 60;
const MAX_DURATION_MINUTES = 180;
const MINUTE_MS = 60 * 1000;

// "HH:MM" in server local time, matching how opening hours are checked.
function formatClock(date) {
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function checkDuration(start, end) {
  if (end <= start) {
    throw new AppError(400, "Invalid booking time", [
      { field: "end", message: "end must be after start" },
    ]);
  }
  const minutes = (end - start) / MINUTE_MS;
  if (minutes < MIN_DURATION_MINUTES || minutes > MAX_DURATION_MINUTES || minutes % SLOT_MINUTES !== 0) {
    throw new AppError(400, "Invalid booking duration", [
      { field: "end", message: "Duration must be 1 to 3 hours in 30-minute steps" },
    ]);
  }
}

// Server local time; the booking must also end on the day it starts.
function checkOpeningHours(start, end) {
  const opening = new Date(start);
  opening.setHours(OPENING_HOUR, 0, 0, 0);
  const closing = new Date(start);
  closing.setHours(CLOSING_HOUR, 0, 0, 0);

  if (start < opening || end > closing) {
    throw new AppError(400, "Outside opening hours", [
      { field: "start", message: `Bookings must be between ${OPENING_HOUR}:00 and ${CLOSING_HOUR}:00` },
    ]);
  }
}

async function createBooking({ lane: laneId, customerName, phone, players, start, end }) {
  const startDate = new Date(start);
  const endDate = new Date(end);

  checkDuration(startDate, endDate);
  checkOpeningHours(startDate, endDate);

  const lane = await Lane.findById(laneId);
  if (!lane) {
    throw new AppError(404, "Lane not found");
  }
  if (lane.status === "maintenance") {
    throw new AppError(409, `Lane ${lane.number} is under maintenance`);
  }

  // Overlap: existing.start < new.end AND existing.end > new.start (strict, so back-to-back is fine).
  const clash = await Booking.findOne({
    lane: lane._id,
    status: "confirmed",
    start: { $lt: endDate },
    end: { $gt: startDate },
  });
  if (clash) {
    throw new AppError(409, `Lane ${lane.number} is already booked for that time`, [
      {
        field: "start",
        message: `Overlaps a booking from ${formatClock(clash.start)} to ${formatClock(clash.end)}`,
        bookingId: clash._id,
        start: clash.start,
        end: clash.end,
      },
    ]);
  }

  // Not atomic with the check above: simultaneous requests could both pass (known limitation).
  return Booking.create({
    lane: lane._id,
    customerName,
    phone,
    players,
    start: startDate,
    end: endDate,
    price: calculatePrice(startDate, endDate),
  });
}

async function listBookings({ date, month, lane } = {}) {
  const filter = {};
  if (lane) {
    filter.lane = lane;
  }
  if (date) {
    const [year, month, day] = date.split("-").map(Number);
    filter.start = { $gte: new Date(year, month - 1, day), $lt: new Date(year, month - 1, day + 1) };
  } else if (month) {
    const [year, monthNumber] = month.split("-").map(Number);
    filter.start = { $gte: new Date(year, monthNumber - 1, 1), $lt: new Date(year, monthNumber, 1) };
  }
  return Booking.find(filter).sort({ start: 1 }).populate("lane", "number name");
}

async function getBookingById(id) {
  const booking = await Booking.findById(id).populate("lane", "number name");
  if (!booking) {
    throw new AppError(404, "Booking not found");
  }
  return booking;
}

async function cancelBooking(id) {
  const booking = await Booking.findById(id);
  if (!booking) {
    throw new AppError(404, "Booking not found");
  }
  if (booking.status === "cancelled") {
    throw new AppError(409, "Booking is already cancelled");
  }
  booking.status = "cancelled";
  await booking.save();
  return booking.populate("lane", "number name");
}

module.exports = { createBooking, listBookings, getBookingById, cancelBooking };
