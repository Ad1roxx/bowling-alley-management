const Lane = require("../models/Lane");
const Booking = require("../models/Booking");
const AppError = require("../utils/AppError");

async function listLanes() {
  return Lane.find().sort({ number: 1 });
}

async function getLaneById(id) {
  const lane = await Lane.findById(id);
  if (!lane) {
    throw new AppError(404, "Lane not found");
  }
  return lane;
}

// No duplicate check here: the unique index rejects it (11000 → 409) without a race.
async function createLane({ number, name, status }) {
  return Lane.create({ number, name, status });
}

async function updateLane(id, { name, status }) {
  const lane = await getLaneById(id);
  if (name !== undefined) lane.name = name;
  if (status !== undefined) lane.status = status;
  return lane.save();
}

async function deleteLane(id) {
  const lane = await getLaneById(id);
  const hasActiveBookings = await Booking.exists({ lane: lane._id, status: { $ne: "cancelled" } });
  if (hasActiveBookings) {
    throw new AppError(409, `Lane ${lane.number} still has active bookings`);
  }
  await lane.deleteOne();
}

module.exports = { listLanes, getLaneById, createLane, updateLane, deleteLane };
