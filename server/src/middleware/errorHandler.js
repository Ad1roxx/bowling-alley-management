const mongoose = require("mongoose");
const AppError = require("../utils/AppError");

// Express recognises an error handler by its FOUR parameters.
// Keep `next` in the signature even though it isn't used.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = 500;
  let message = "Internal server error";
  let details = [];

  if (err instanceof AppError) {
    // Errors we threw on purpose already know their status.
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
  } else if (err instanceof mongoose.Error.ValidationError) {
    // A document failed its Mongoose schema rules (e.g. a required field is missing).
    statusCode = 400;
    message = "Validation failed";
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err instanceof mongoose.Error.CastError) {
    // A value couldn't be converted, e.g. "abc" used as an ObjectId.
    statusCode = 400;
    message = `Invalid value for ${err.path}`;
  } else if (err.code === 11000) {
    // MongoDB duplicate key: a unique index (e.g. lane number) already has this value.
    statusCode = 409;
    message = "Duplicate value";
    details = Object.keys(err.keyValue || {}).map((field) => ({
      field,
      message: `${field} "${err.keyValue[field]}" already exists`,
    }));
  } else if (err.type === "entity.parse.failed") {
    // express.json() couldn't parse the request body.
    statusCode = 400;
    message = "Malformed JSON in request body";
  }

  // Unexpected errors: log the full error for us, but send only a generic message to the client.
  if (statusCode === 500) {
    console.error(err);
  }

  res.status(statusCode).json({ error: { message, details } });
}

module.exports = errorHandler;
