const { body, param, query } = require("express-validator");

// POST /api/bookings
const createBookingRules = [
  body("laneId").isMongoId().withMessage("laneId must be a valid lane id"),

  body("customerName")
    .isString()
    .withMessage("customerName must be a string")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("customerName is required")
    .isLength({ max: 100 })
    .withMessage("customerName must be at most 100 characters"),

  body("players")
    .isInt({ min: 1, max: 6 })
    .withMessage("players must be an integer from 1 to 6")
    .toInt(),

  body("startTime")
    .isISO8601()
    .withMessage("startTime must be an ISO 8601 date, e.g. 2026-12-20T18:00:00+05:30")
    .bail()
    .custom((value) => new Date(value) > new Date())
    .withMessage("startTime must be in the future"),

  body("endTime")
    .isISO8601()
    .withMessage("endTime must be an ISO 8601 date")
    .bail()
    // A custom check can read other fields through req: this compares two fields.
    .custom((value, { req }) => new Date(value) > new Date(req.body.startTime))
    .withMessage("endTime must be after startTime"),
];

// GET /api/bookings?laneId=...&date=YYYY-MM-DD  (both optional)
// No sanitizers here: in Express 5, req.query can't be overwritten, so we only validate.
const listBookingsRules = [
  query("laneId").optional().isMongoId().withMessage("laneId must be a valid lane id"),
  query("date")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("date must look like YYYY-MM-DD")
    .bail()
    .isISO8601({ strict: true })
    .withMessage("date must be a real calendar date"),
];

// Any route with :id
const bookingIdRules = [param("id").isMongoId().withMessage("id must be a valid booking id")];

// PATCH /api/bookings/:id — cancelling is the only change allowed for now.
const updateBookingRules = [
  ...bookingIdRules,
  body("status").equals("cancelled").withMessage('status must be "cancelled"'),
];

module.exports = { createBookingRules, listBookingsRules, bookingIdRules, updateBookingRules };
