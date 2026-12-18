const mongoose = require("mongoose");

// readyState: 0 = disconnected, 1 = connected, 2 = connecting, 3 = disconnecting
function getHealth(req, res) {
  const dbConnected = mongoose.connection.readyState === 1;
  res.json({
    status: "ok",
    db: dbConnected ? "connected" : "disconnected",
  });
}

module.exports = { getHealth };
