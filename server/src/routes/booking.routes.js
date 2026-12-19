const express = require("express");
const {
  createBookingRules,
  listBookingsRules,
  bookingIdRules,
} = require("../middleware/validators/booking.validators");
const validate = require("../middleware/validate");
const bookings = require("../controllers/booking.controller");

const router = express.Router();

router.get("/", listBookingsRules, validate, bookings.listBookings);
router.get("/:id", bookingIdRules, validate, bookings.getBooking);
router.post("/", createBookingRules, validate, bookings.createBooking);
router.patch("/:id/cancel", bookingIdRules, validate, bookings.cancelBooking);

module.exports = router;
