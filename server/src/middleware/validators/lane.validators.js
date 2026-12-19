const { body, param } = require("express-validator");

// POST /api/lanes
const createLaneRules = [
  body("number")
    .exists()
    .withMessage("number is required")
    .bail()
    .isInt({ min: 1 })
    .withMessage("number must be an integer of at least 1")
    .toInt(),
];

// Any route with :id
const laneIdRules = [param("id").isMongoId().withMessage("id must be a valid lane id")];

module.exports = { createLaneRules, laneIdRules };
