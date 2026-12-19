const Lane = require("../models/Lane");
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

// A duplicate number is NOT checked here: the unique index rejects it (error 11000),
// and the error handler turns that into a 409. Checking first would also race.
async function createLane({ number }) {
  return Lane.create({ number });
}

module.exports = { listLanes, getLaneById, createLane };
