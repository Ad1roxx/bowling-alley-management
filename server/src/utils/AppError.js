// An error we throw on purpose, carrying the HTTP status the client should get.
// Example: throw new AppError(409, "Lane is already booked for that time");
class AppError extends Error {
  constructor(statusCode, message, details = []) {
    super(message);
    this.name = "AppError";
    this.statusCode = statusCode;
    this.details = details;
  }
}

module.exports = AppError;
