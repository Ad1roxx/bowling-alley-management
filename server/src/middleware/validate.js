const { validationResult } = require("express-validator");
const AppError = require("../utils/AppError");

// Runs AFTER the express-validator rules in a route, e.g.
//   router.post("/", createLaneRules, validate, createLane);
// The rules only record problems on `req`; this middleware reads them and decides.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const details = result.array().map((e) => ({
    field: e.path,
    message: e.msg,
  }));
  next(new AppError(400, "Validation failed", details));
}

module.exports = validate;
