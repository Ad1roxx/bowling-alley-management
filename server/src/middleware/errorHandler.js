const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

// Express treats a middleware as an error handler only if it declares all four parameters.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = "Internal server error";
  let details = [];

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof mongoose.Error.ValidationError) {
    statusCode = 400;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
  } else if (err instanceof mongoose.Error.CastError) {
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = "Duplicate value";
    details = Object.keys(err.keyValue || {}).map((field) => ({
      field,
      message: `${field} "${err.keyValue[field]}" already exists`,
    }));
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    message = "Malformed JSON in request body";
  } else if (err.expose && err.status >= 400 && err.status < 500) {
    // Other client errors raised by Express's body parser, e.g. 413 body too large.
    statusCode = err.status;
    message = err.message;
  }

  // Log unexpected errors for us; the client only gets the generic message.
  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({ error: { message, details } });
}

module.exports = errorHandler;
