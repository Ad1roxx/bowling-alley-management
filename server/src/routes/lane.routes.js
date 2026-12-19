const express = require("express");
const {
  createLaneRules,
  updateLaneRules,
  laneIdRules,
} = require("../middleware/validators/lane.validators");
const validate = require("../middleware/validate");
const lanes = require("../controllers/lane.controller");

const router = express.Router();

router.get("/", lanes.listLanes);
router.get("/:id", laneIdRules, validate, lanes.getLane);
router.post("/", createLaneRules, validate, lanes.createLane);
router.patch("/:id", updateLaneRules, validate, lanes.updateLane);
router.delete("/:id", laneIdRules, validate, lanes.deleteLane);

module.exports = router;
