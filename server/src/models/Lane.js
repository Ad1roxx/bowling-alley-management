const mongoose = require("mongoose");

const laneSchema = new mongoose.Schema(
  {
    // unique: true creates a unique INDEX in MongoDB. It is not a validator:
    // a duplicate is rejected by the database with error code 11000 (mapped to 409).
    number: {
      type: Number,
      required: [true, "Lane number is required"],
      unique: true,
      min: [1, "Lane number must be at least 1"],
    },
    // Lets a lane be taken out of service later without deleting its bookings.
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

module.exports = mongoose.model("Lane", laneSchema);
