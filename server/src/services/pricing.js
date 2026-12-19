const BASE_RATE = 400;
const PEAK_RATE = 600;
const PEAK_START_HOUR = 17;
const SLOT_MINUTES = 30;
const MIN_DURATION_MINUTES = 60;
const MAX_DURATION_MINUTES = 180;
const MINUTE_MS = 60 * 1000;

function isValidDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

// Weekends are peak all day; weekdays from 17:00. Server local time, like opening hours.
function isPeak(slotStart) {
  const day = slotStart.getDay();
  if (day === 0 || day === 6) return true;
  return slotStart.getHours() >= PEAK_START_HOUR;
}

// Each 30-minute slot is charged at the rate in force when that slot starts.
function calculatePrice(start, end) {
  if (!isValidDate(start) || !isValidDate(end)) {
    throw new TypeError("start and end must be valid Date objects");
  }

  const minutes = (end - start) / MINUTE_MS;
  if (minutes <= 0) {
    throw new RangeError("end must be after start");
  }
  if (minutes < MIN_DURATION_MINUTES || minutes > MAX_DURATION_MINUTES || minutes % SLOT_MINUTES !== 0) {
    throw new RangeError("Duration must be 1 to 3 hours in 30-minute steps");
  }

  let total = 0;
  for (let time = start.getTime(); time < end.getTime(); time += SLOT_MINUTES * MINUTE_MS) {
    const hourlyRate = isPeak(new Date(time)) ? PEAK_RATE : BASE_RATE;
    total += (hourlyRate * SLOT_MINUTES) / 60;
  }
  return total;
}

module.exports = { calculatePrice, BASE_RATE, PEAK_RATE };
