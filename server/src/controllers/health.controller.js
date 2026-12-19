const mongoose = require("mongoose");

function getHealth(req, res) {
  // readyState 1 means connected.
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({ status: "ok", db: dbConnected ? "connected" : "disconnected" });
}

module.exports = { getHealth };
