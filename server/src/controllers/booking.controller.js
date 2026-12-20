const bookingService = require("../services/bookingService");

async function createBooking(req, res) {
  const { lane, customerName, phone, players, start, end } = req.body;
  const booking = await bookingService.createBooking({
    lane,
    customerName,
    phone,
    players,
    start,
    end,
  });
  res.status(201).json(booking);
}

async function listBookings(req, res) {
  const { date, month, lane } = req.query;
  res.json(await bookingService.listBookings({ date, month, lane }));
}

async function getBooking(req, res) {
  res.json(await bookingService.getBookingById(req.params.id));
}

async function cancelBooking(req, res) {
  res.json(await bookingService.cancelBooking(req.params.id));
}

module.exports = { createBooking, listBookings, getBooking, cancelBooking };
