const AppError = require("../utils/AppError");

// Runs only if no route above it matched the request.
// It doesn't respond itself; it hands a 404 error to the error handler.
function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
