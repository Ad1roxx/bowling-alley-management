const Booking = require("../models/Booking");
const Lane = require("../models/Lane");
const AppError = require("../utils/AppError");

async function createBooking({ laneId, customerName, players, startTime, endTime }) {
  const start = new Date(startTime);
  const end = new Date(endTime);

  const lane = await Lane.findById(laneId);
  if (!lane) {
    throw new AppError(404, "Lane not found");
  }
  if (lane.status === "maintenance") {
    throw new AppError(409, `Lane ${lane.number} is under maintenance`);
  }

  // Two time ranges overlap exactly when each starts before the other ends:
  //   existing.start < new.end  AND  existing.end > new.start
  // Strict < and > mean back-to-back bookings (one ends 19:00, next starts 19:00) are allowed.
  // Cancelled bookings are ignored, so their slot can be booked again.
  const clash = await Booking.findOne({
    lane: lane._id,
    status: "booked",
    startTime: { $lt: end },
    endTime: { $gt: start },
  });
  if (clash) {
    throw new AppError(409, `Lane ${lane.number} is already booked for that time`, [
      {
        bookingId: clash._id,
        startTime: clash.startTime,
        endTime: clash.endTime,
      },
    ]);
  }

  // Known limitation: check-then-create is not atomic. Two requests at the same instant
  // could both pass the check. Acceptable for this app; noted in the README.
  return Booking.create({ lane: lane._id, customerName, players, startTime: start, endTime: end });
}

async function listBookings({ laneId, date } = {}) {
  const filter = {};
  if (laneId) {
    filter.lane = laneId;
  }
  if (date) {
    // Bookings that START on that day, using UTC day boundaries.
    const dayStart = new Date(`${date}T00:00:00.000Z`);
    const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    filter.startTime = { $gte: dayStart, $lt: dayEnd };
  }
  // populate replaces the lane id with { _id, number } from the lanes collection.
  return Booking.find(filter).sort({ startTime: 1 }).populate("lane", "number");
}

async function getBookingById(id) {
  const booking = await Booking.findById(id).populate("lane", "number");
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
  // The overlap check only looks at status "booked", so this frees the slot.
  booking.status = "cancelled";
  await booking.save();
  return booking.populate("lane", "number");
}

module.exports = { createBooking, listBookings, getBookingById, cancelBooking };
