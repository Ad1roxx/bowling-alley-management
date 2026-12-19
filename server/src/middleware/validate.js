const { validationResult } = require("express-validator");
const AppError = require("../utils/AppError");

// The rule chains only record problems on req; this decides whether to stop with a 400.
function validate(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }
  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new AppError(400, "Validation failed", details));
}

module.exports = validate;
