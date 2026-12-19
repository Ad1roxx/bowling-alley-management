const { body, param } = require("express-validator");
const { LANE_STATUSES } = require("../../models/Lane");

const nameRule = body("name")
  .optional()
  .isString()
  .withMessage("name must be a string")
  .bail()
  .trim()
  .isLength({ max: 50 })
  .withMessage("name must be at most 50 characters");

const statusRule = body("status")
  .optional()
  .isIn(LANE_STATUSES)
  .withMessage(`status must be one of: ${LANE_STATUSES.join(", ")}`);

const laneIdRules = [param("id").isMongoId().withMessage("id must be a valid lane id")];

const createLaneRules = [
  body("number")
    .exists()
    .withMessage("number is required")
    .bail()
    .isInt({ min: 1 })
    .withMessage("number must be a positive integer")
    .toInt(),
  nameRule,
  statusRule,
];

const updateLaneRules = [
  ...laneIdRules,
  body()
    .custom((value) => value && (value.name !== undefined || value.status !== undefined))
    .withMessage("Provide name and/or status to update"),
  nameRule,
  statusRule,
];

module.exports = { createLaneRules, updateLaneRules, laneIdRules };
