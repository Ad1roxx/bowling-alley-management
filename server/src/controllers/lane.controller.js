const laneService = require("../services/lane.service");

// Controllers only translate HTTP <-> service calls. Errors thrown by the service
// (or rejected promises) go straight to the error handler: Express 5 forwards them.

async function listLanes(req, res) {
  const lanes = await laneService.listLanes();
  res.json(lanes);
}

async function getLane(req, res) {
  const lane = await laneService.getLaneById(req.params.id);
  res.json(lane);
}

async function createLane(req, res) {
  const lane = await laneService.createLane({ number: req.body.number });
  res.status(201).json(lane);
}

module.exports = { listLanes, getLane, createLane };
