import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { bookingsApi, lanesApi } from "../api";
import ErrorMessage from "../components/ErrorMessage";
import { formatTime, toDateInputValue } from "../utils/dates";

const DURATIONS = [60, 90, 120, 150, 180];

function durationLabel(minutes) {
  const hours = minutes / 60;
  return `${hours} hour${hours === 1 ? "" : "s"}`;
}

const initialForm = {
  lane: "",
  date: toDateInputValue(),
  startTime: "18:00",
  duration: "60",
  players: "2",
  customerName: "",
  phone: "",
};

function NewBookingPage() {
  const [lanes, setLanes] = useState([]);
  const [lanesLoading, setLanesLoading] = useState(true);
  const [lanesError, setLanesError] = useState(null);

  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    let ignore = false;
    lanesApi
      .list()
      .then((data) => {
        if (ignore) return;
        const available = data.filter((lane) => lane.status === "available");
        setLanes(available);
        if (available.length > 0) {
          setForm((current) => ({ ...current, lane: current.lane || available[0]._id }));
        }
      })
      .catch((err) => {
        if (!ignore) setLanesError(err);
      })
      .finally(() => {
        if (!ignore) setLanesLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  // The server reports problems per field; show each one next to its input as well.
  function fieldError(field) {
    const detail = error?.details?.find((d) => d.field === field);
    return detail ? <span className="field-error">{detail.message}</span> : null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setCreated(null);

    // Local date + time typed by the user → an exact moment, sent as ISO (UTC) text.
    const start = new Date(`${form.date}T${form.startTime}`);
    const end = new Date(start.getTime() + Number(form.duration) * 60 * 1000);

    try {
      const booking = await bookingsApi.create({
        lane: form.lane,
        customerName: form.customerName,
        phone: form.phone,
        players: Number(form.players),
        start: start.toISOString(),
        end: end.toISOString(),
      });
      setCreated(booking);
      setForm({ ...form, customerName: "", phone: "" });
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section>
      <h1>New booking</h1>

      {lanesLoading && <p className="muted">Loading lanes…</p>}
      {!lanesLoading && lanesError && <ErrorMessage error={lanesError} />}
      {!lanesLoading && !lanesError && lanes.length === 0 && (
        <p className="empty">
          No lanes are available to book. <Link to="/">Add a lane or end its maintenance</Link> first.
        </p>
      )}

      {!lanesLoading && !lanesError && lanes.length > 0 && (
        <form className="card" onSubmit={handleSubmit}>
          <div className="form-row">
            <label>
              Lane
              <select name="lane" value={form.lane} onChange={handleChange} required>
                {lanes.map((lane) => (
                  <option key={lane._id} value={lane._id}>
                    Lane {lane.number}
                    {lane.name ? ` – ${lane.name}` : ""}
                  </option>
                ))}
              </select>
              {fieldError("lane")}
            </label>
            <label>
              Date
              <input name="date" type="date" value={form.date} onChange={handleChange} required />
            </label>
            <label>
              Start time
              <input
                name="startTime"
                type="time"
                value={form.startTime}
                onChange={handleChange}
                required
              />
              {fieldError("start")}
            </label>
            <label>
              Duration
              <select name="duration" value={form.duration} onChange={handleChange}>
                {DURATIONS.map((minutes) => (
                  <option key={minutes} value={minutes}>
                    {durationLabel(minutes)}
                  </option>
                ))}
              </select>
              {fieldError("end")}
            </label>
          </div>

          <div className="form-row">
            <label>
              Players
              <select name="players" value={form.players} onChange={handleChange}>
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
              {fieldError("players")}
            </label>
            <label>
              Customer name
              <input
                name="customerName"
                maxLength={100}
                value={form.customerName}
                onChange={handleChange}
                required
              />
              {fieldError("customerName")}
            </label>
            <label>
              Phone
              <input
                name="phone"
                type="tel"
                placeholder="+91 98765 43210"
                value={form.phone}
                onChange={handleChange}
                required
              />
              {fieldError("phone")}
            </label>
          </div>

          <p className="muted" style={{ margin: 0 }}>
            Open 10:00–23:00. Bookings last 1 to 3 hours in 30-minute steps. ₹400/hour, ₹600/hour
            on weekdays from 17:00 and all weekend.
          </p>

          <ErrorMessage error={error} />

          {created && (
            <div className="alert alert-success">
              Booked lane {lanes.find((l) => l._id === created.lane)?.number ?? ""} from{" "}
              {formatTime(created.start)} to {formatTime(created.end)} for ₹{created.price}.{" "}
              <Link to={`/schedule?date=${form.date}`}>View the schedule for that day</Link>
            </div>
          )}

          <div>
            <button type="submit" disabled={saving}>
              {saving ? "Booking…" : "Book lane"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

export default NewBookingPage;
