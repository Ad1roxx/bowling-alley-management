const laneService = require("../services/lane.service");

async function listLanes(req, res) {
  res.json(await laneService.listLanes());
}

async function getLane(req, res) {
  res.json(await laneService.getLaneById(req.params.id));
}

async function createLane(req, res) {
  const { number, name, status } = req.body;
  const lane = await laneService.createLane({ number, name, status });
  res.status(201).json(lane);
}

async function updateLane(req, res) {
  const { name, status } = req.body;
  res.json(await laneService.updateLane(req.params.id, { name, status }));
}

async function deleteLane(req, res) {
  await laneService.deleteLane(req.params.id);
  res.status(204).end();
}

module.exports = { listLanes, getLane, createLane, updateLane, deleteLane };
