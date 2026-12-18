const express = require("express");
const { getHealth } = require("../controllers/health.controller");

const router = express.Router();

// Mounted at /api/health in app.js, so "/" here means GET /api/health.
router.get("/", getHealth);

module.exports = router;
