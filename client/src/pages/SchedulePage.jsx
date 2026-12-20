import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { bookingsApi, lanesApi } from "../api";
import ErrorMessage from "../components/ErrorMessage";
import MonthCalendar from "../components/MonthCalendar";
import { formatDate, formatTime, toDateInputValue, toMonthKey } from "../utils/dates";

function groupByLane(lanes, bookings) {
  const groups = lanes.map((lane) => ({
    lane,
    bookings: bookings.filter((b) => b.lane?._id === lane._id),
  }));
  return groups.filter((group) => group.bookings.length > 0);
}

function SchedulePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const date = searchParams.get("date") || toDateInputValue();
  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${date}#${reloadKey}`;

  // Loading is derived: we're loading until the stored result belongs to the current request.
  const [result, setResult] = useState({ key: null, lanes: [], bookings: [], error: null });
  const loading = result.key !== requestKey;

  const [cancellingId, setCancellingId] = useState(null);
  const [cancelError, setCancelError] = useState(null);

  // The calendar shows the selected date's month unless the user has paged to another month
  // while that date was selected.
  const [monthOverride, setMonthOverride] = useState({ forDate: null, month: null });
  const visibleMonth = monthOverride.forDate === date ? monthOverride.month : toMonthKey(date);

  // Bookings for the visible month, only used to put dots on days. Failures stay quiet:
  // the calendar still works without dots.
  const [monthResult, setMonthResult] = useState({ month: null, bookings: [] });

  useEffect(() => {
    let ignore = false;
    bookingsApi
      .list({ month: visibleMonth })
      .then((bookings) => {
        if (!ignore) setMonthResult({ month: visibleMonth, bookings });
      })
      .catch(() => {
        if (!ignore) setMonthResult({ month: visibleMonth, bookings: [] });
      });
    return () => {
      ignore = true;
    };
  }, [visibleMonth]);

  const markedDates = new Set(
    monthResult.month === visibleMonth
      ? monthResult.bookings
          .filter((b) => b.status === "confirmed")
          .map((b) => toDateInputValue(new Date(b.start)))
      : []
  );

  useEffect(() => {
    let ignore = false;
    Promise.all([lanesApi.list(), bookingsApi.list({ date })])
      .then(([lanes, bookings]) => {
        if (!ignore) setResult({ key: requestKey, lanes, bookings, error: null });
      })
      .catch((err) => {
        if (!ignore) setResult({ key: requestKey, lanes: [], bookings: [], error: err });
      });
    return () => {
      ignore = true;
    };
  }, [requestKey, date]);

  function handleSelectDate(key) {
    setCancelError(null);
    setSearchParams({ date: key });
  }

  function handleMonthChange(month) {
    setMonthOverride({ forDate: date, month });
  }

  async function handleCancel(booking) {
    const ok = window.confirm(
      `Cancel ${booking.customerName}'s booking from ${formatTime(booking.start)} to ${formatTime(booking.end)}?`
    );
    if (!ok) return;

    setCancellingId(booking._id);
    setCancelError(null);
    try {
      const updated = await bookingsApi.cancel(booking._id);
      setResult((current) => ({
        ...current,
        bookings: current.bookings.map((b) => (b._id === updated._id ? updated : b)),
      }));
      // Keep the calendar dots in step: a day loses its dot when its last booking is cancelled.
      setMonthResult((current) => ({
        ...current,
        bookings: current.bookings.map((b) => (b._id === updated._id ? updated : b)),
      }));
    } catch (err) {
      setCancelError(err);
    } finally {
      setCancellingId(null);
    }
  }

  const groups = groupByLane(result.lanes, result.bookings);

  return (
    <section>
      <h1>Schedule</h1>

      <div className="schedule-layout">
        <aside className="card calendar-card">
          <MonthCalendar
            month={visibleMonth}
            selected={date}
            markedDates={markedDates}
            onSelect={handleSelectDate}
            onMonthChange={handleMonthChange}
          />
        </aside>

        <div className="schedule-day">
          <div className="toolbar">
            <h2 className="day-title">{formatDate(`${date}T00:00`)}</h2>
            <Link className="button-link" to="/bookings/new">
              + New booking
            </Link>
          </div>
    
          <ErrorMessage error={cancelError} />
    
          {loading && <p className="muted">Loading bookings…</p>}
    
          {!loading && result.error && (
            <>
              <ErrorMessage error={result.error} />
              <button className="secondary" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </button>
            </>
          )}
    
          {!loading && !result.error && groups.length === 0 && (
            <p className="empty">No bookings on this day.</p>
          )}
    
          {!loading &&
            !result.error &&
            groups.map(({ lane, bookings }) => (
              <div className="card" key={lane._id}>
                <h2 style={{ marginTop: 0 }}>
                  Lane {lane.number}
                  {lane.name ? ` – ${lane.name}` : ""}{" "}
                  {lane.status === "maintenance" && <span className="badge badge-maintenance">maintenance</span>}
                </h2>
                <div className="table-scroll"><table>
                  <thead>
                    <tr>
                      <th>Time</th>
                      <th>Customer</th>
                      <th>Phone</th>
                      <th>Players</th>
                      <th>Price</th>
                      <th>Status</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => (
                      <tr key={booking._id} className={booking.status === "cancelled" ? "cancelled-row" : ""}>
                        <td className="nowrap">
                          {formatTime(booking.start)}–{formatTime(booking.end)}
                        </td>
                        <td>{booking.customerName}</td>
                        <td className="nowrap">{booking.phone}</td>
                        <td>{booking.players}</td>
                        <td>₹{booking.price}</td>
                        <td>
                          <span className={`badge badge-${booking.status}`}>{booking.status}</span>
                        </td>
                        <td>
                          {booking.status === "confirmed" && (
                            <button
                              className="danger"
                              disabled={cancellingId === booking._id}
                              onClick={() => handleCancel(booking)}
                            >
                              {cancellingId === booking._id ? "Cancelling…" : "Cancel"}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table></div>
              </div>
            ))}
        </div>
      </div>
    </section>
  );
}

export default SchedulePage;
