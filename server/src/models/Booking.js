const mongoose = require("mongoose");

const BOOKING_STATUSES = ["confirmed", "cancelled"];

const bookingSchema = new mongoose.Schema(
  {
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
    phone: {
      type: String,
      required: [true, "Phone is required"],
      trim: true,
    },
    players: {
      type: Number,
      required: [true, "Number of players is required"],
      min: [1, "At least 1 player"],
      max: [6, "At most 6 players"],
    },
    start: {
      type: Date,
      required: [true, "Start is required"],
    },
    end: {
      type: Date,
      required: [true, "End is required"],
      validate: {
        // `this` is the document being saved, so this works for create/save only.
        validator(value) {
          return !this.start || value > this.start;
        },
        message: "End must be after start",
      },
    },
    status: {
      type: String,
      enum: BOOKING_STATUSES,
      default: "confirmed",
    },
    price: {
      type: Number,
      default: 0,
      min: [0, "Price cannot be negative"],
    },
  },
  { timestamps: true }
);

bookingSchema.index({ lane: 1, start: 1 });

module.exports = mongoose.model("Booking", bookingSchema);
module.exports.BOOKING_STATUSES = BOOKING_STATUSES;
