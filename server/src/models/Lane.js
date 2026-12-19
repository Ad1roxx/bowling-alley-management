const mongoose = require("mongoose");

const LANE_STATUSES = ["available", "maintenance"];

const laneSchema = new mongoose.Schema(
  {
    // unique builds a DB index; duplicates fail with Mongo error 11000 (→ 409), not a validation error.
    number: {
      type: Number,
      required: [true, "Lane number is required"],
      unique: true,
      min: [1, "Lane number must be at least 1"],
    },
    name: {
      type: String,
      trim: true,
      maxlength: [50, "Lane name must be at most 50 characters"],
    },
    status: {
      type: String,
      enum: LANE_STATUSES,
      default: "available",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Lane", laneSchema);
module.exports.LANE_STATUSES = LANE_STATUSES;
