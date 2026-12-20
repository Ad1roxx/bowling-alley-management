const { body, param, query } = require("express-validator");

const createBookingRules = [
  body("lane").isMongoId().withMessage("lane must be a valid lane id"),

  body("customerName")
    .isString()
    .withMessage("customerName must be a string")
    .bail()
    .trim()
    .notEmpty()
    .withMessage("customerName is required")
    .isLength({ max: 100 })
    .withMessage("customerName must be at most 100 characters"),

  body("phone")
    .isString()
    .withMessage("phone is required")
    .bail()
    .customSanitizer((value) => value.replace(/[\s-]/g, ""))
    .matches(/^\+?\d{7,15}$/)
    .withMessage("phone must be 7 to 15 digits, optionally starting with +"),

  body("players")
    .isInt({ min: 1, max: 6 })
    .withMessage("players must be an integer from 1 to 6")
    .toInt(),

  body("start")
    .isISO8601()
    .withMessage("start must be an ISO 8601 date-time, e.g. 2027-01-05T18:00:00+05:30"),

  body("end")
    .isISO8601()
    .withMessage("end must be an ISO 8601 date-time"),
];

// Validate only, no sanitizers: Express 5 doesn't let req.query be overwritten.
const listBookingsRules = [
  query("date")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("date must look like YYYY-MM-DD")
    .bail()
    .isISO8601({ strict: true })
    .withMessage("date must be a real calendar date"),
  query("month")
    .optional()
    .matches(/^\d{4}-(0[1-9]|1[0-2])$/)
    .withMessage("month must look like YYYY-MM")
    .bail()
    .custom((value, { req }) => req.query.date === undefined)
    .withMessage("use either date or month, not both"),
  query("lane").optional().isMongoId().withMessage("lane must be a valid lane id"),
];

const bookingIdRules = [param("id").isMongoId().withMessage("id must be a valid booking id")];

module.exports = { createBookingRules, listBookingsRules, bookingIdRules };
