import { addMonths, formatMonth, monthGridDays, toDateInputValue, toMonthKey } from "../utils/dates";

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function MonthCalendar({ month, selected, markedDates, onSelect, onMonthChange }) {
  const today = toDateInputValue();

  return (
    <div className="calendar">
      <div className="calendar-header">
        <button
          type="button"
          className="calendar-nav"
          aria-label="Previous month"
          onClick={() => onMonthChange(addMonths(month, -1))}
        >
          ‹
        </button>
        <span className="calendar-title" aria-live="polite">
          {formatMonth(month)}
        </span>
        <button
          type="button"
          className="calendar-nav"
          aria-label="Next month"
          onClick={() => onMonthChange(addMonths(month, 1))}
        >
          ›
        </button>
      </div>

      <div className="calendar-grid">
        {WEEKDAYS.map((day) => (
          <span key={day} className="calendar-weekday">
            {day}
          </span>
        ))}

        {monthGridDays(month).map((day) => {
          const key = toDateInputValue(day);
          const hasBookings = markedDates.has(key);
          const classes = ["calendar-day"];
          if (toMonthKey(day) !== month) classes.push("outside");
          if (key === today) classes.push("today");
          if (key === selected) classes.push("selected");

          return (
            <button
              type="button"
              key={key}
              className={classes.join(" ")}
              aria-pressed={key === selected}
              aria-label={`${day.toDateString()}${hasBookings ? ", has bookings" : ""}`}
              onClick={() => onSelect(key)}
            >
              {day.getDate()}
              {hasBookings && <span className="calendar-dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      <div className="calendar-footer">
        <span className="calendar-legend">
          <span className="calendar-dot" aria-hidden="true" /> has bookings
        </span>
        <button type="button" className="secondary small" onClick={() => onSelect(today)}>
          Today
        </button>
      </div>
    </div>
  );
}

export default MonthCalendar;
