const express = require("express");
const cors = require("cors");

const healthRoutes = require("./routes/health.routes");
const laneRoutes = require("./routes/lane.routes");
const bookingRoutes = require("./routes/booking.routes");
const notFound = require("./middleware/notFound");
const errorHandler = require("./middleware/errorHandler");

const app = express();

// Keep the fallback: an undefined origin makes the cors package allow every site.
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json());

app.use("/api/health", healthRoutes);
app.use("/api/lanes", laneRoutes);
app.use("/api/bookings", bookingRoutes);

app.use(notFound);
// Must stay last: Express only reaches it after every route above.
app.use(errorHandler);

// No listen() here, so Supertest can use the app without opening a port.
module.exports = app;
