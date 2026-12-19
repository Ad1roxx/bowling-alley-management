const express = require("express");
const { createLaneRules, laneIdRules } = require("../middleware/validators/lane.validators");
const validate = require("../middleware/validate");
const { listLanes, getLane, createLane } = require("../controllers/lane.controller");

const router = express.Router();

// Pattern: [validation rules] -> validate (stops with 400 if any failed) -> controller
router.get("/", listLanes);
router.get("/:id", laneIdRules, validate, getLane);
router.post("/", createLaneRules, validate, createLane);

module.exports = router;
