const bookingService = require("../services/booking.service");

async function createBooking(req, res) {
  const { laneId, customerName, players, startTime, endTime } = req.body;
  const booking = await bookingService.createBooking({
    laneId,
    customerName,
    players,
    startTime,
    endTime,
  });
  res.status(201).json(booking);
}

async function listBookings(req, res) {
  const { laneId, date } = req.query;
  const bookings = await bookingService.listBookings({ laneId, date });
  res.json(bookings);
}

async function getBooking(req, res) {
  const booking = await bookingService.getBookingById(req.params.id);
  res.json(booking);
}

async function updateBooking(req, res) {
  // Validation guarantees req.body.status === "cancelled".
  const booking = await bookingService.cancelBooking(req.params.id);
  res.json(booking);
}

module.exports = { createBooking, listBookings, getBooking, updateBooking };
