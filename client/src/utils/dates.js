function pad(number) {
  return String(number).padStart(2, "0");
}

// "YYYY-MM-DD" in the browser's local time (toISOString would use UTC and can shift the day).
export function toDateInputValue(date = new Date()) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

// "YYYY-MM-DD" → a Date at local midnight (new Date("YYYY-MM-DD") would be UTC midnight).
export function fromDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// "YYYY-MM" for the month a "YYYY-MM-DD" key or Date falls in.
export function toMonthKey(value) {
  return (typeof value === "string" ? value : toDateInputValue(value)).slice(0, 7);
}

// "YYYY-MM" shifted by a number of months, e.g. ("2027-01", -1) → "2026-12".
export function addMonths(monthKey, amount) {
  const [year, month] = monthKey.split("-").map(Number);
  return toMonthKey(new Date(year, month - 1 + amount, 1));
}

// The 6 weeks (42 days, Monday first) a month calendar shows, including days from the
// months before and after so every row is complete.
export function monthGridDays(monthKey) {
  const [year, month] = monthKey.split("-").map(Number);
  const first = new Date(year, month - 1, 1);
  const daysBack = (first.getDay() + 6) % 7; // getDay(): 0 = Sunday, so Monday → 0 days back
  return Array.from({ length: 42 }, (_, i) => new Date(year, month - 1, 1 - daysBack + i));
}

export function formatMonth(monthKey) {
  return fromDateKey(`${monthKey}-01`).toLocaleDateString([], { month: "long", year: "numeric" });
}

export function formatTime(value) {
  return new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatDate(value) {
  return new Date(value).toLocaleDateString([], {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
