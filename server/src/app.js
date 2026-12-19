const express = require("express");
const cors = require("cors");

const healthRoutes = require("./routes/health.routes");
const laneRoutes = require("./routes/lane.routes");
const bookingRoutes = require("./routes/booking.routes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// 1. Let the React client (a different origin) call this API.
// Fallback matters: if CLIENT_URL is unset, origin would be undefined and the cors package would allow every site.
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));

// 2. Parse JSON request bodies into req.body.
app.use(express.json());

// 3. Routes.
app.use("/api/health", healthRoutes);
app.use("/api/lanes", laneRoutes);
app.use("/api/bookings", bookingRoutes);

// 4. Nothing matched: turn it into a 404 error.
app.use(notFound);

// 5. Every error ends up here. Must be registered LAST.
app.use(errorHandler);

// Export without calling listen(), so tests (Supertest) can use the app directly.
module.exports = app;
