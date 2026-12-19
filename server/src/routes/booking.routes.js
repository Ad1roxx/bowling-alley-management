const express = require("express");
const {
  createBookingRules,
  listBookingsRules,
  bookingIdRules,
  updateBookingRules,
} = require("../middleware/validators/booking.validators");
const validate = require("../middleware/validate");
const {
  createBooking,
  listBookings,
  getBooking,
  updateBooking,
} = require("../controllers/booking.controller");

const router = express.Router();

router.get("/", listBookingsRules, validate, listBookings);
router.get("/:id", bookingIdRules, validate, getBooking);
router.post("/", createBookingRules, validate, createBooking);
router.patch("/:id", updateBookingRules, validate, updateBooking);

module.exports = router;
