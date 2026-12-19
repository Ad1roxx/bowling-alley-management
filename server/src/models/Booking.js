const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    // A reference: stores only the Lane's _id. .populate("lane") can swap in the full lane later.
    lane: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lane",
      required: [true, "Lane is required"],
    },
    customerName: {
      type: String,
      required: [true, "Customer name is required"],
      trim: true,
      maxlength: [100, "Customer name must be at most 100 characters"],
    },
    players: {
      type: Number,
      required: [true, "Number of players is required"],
      min: [1, "At least 1 player"],
      max: [6, "At most 6 players"],
    },
    startTime: {
      type: Date,
      required: [true, "Start time is required"],
    },
    endTime: {
      type: Date,
      required: [true, "End time is required"],
      // Last line of defence; the request validator gives the friendlier message first.
      // `this` is the document being saved (works for create/save, not for update queries).
      validate: {
        validator(value) {
          return !this.startTime || value > this.startTime;
        },
        message: "End time must be after start time",
      },
    },
    status: {
      type: String,
      enum: ["booked", "cancelled"],
      default: "booked",
    },
  },
  { timestamps: true }
);

// The overlap check filters by lane and compares startTime, so index those together.
bookingSchema.index({ lane: 1, startTime: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
