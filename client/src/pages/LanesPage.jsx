import { useEffect, useState } from "react";
import { lanesApi } from "../api";
import ErrorMessage from "../components/ErrorMessage";

const emptyForm = { number: "", name: "" };

function LanesPage() {
  const [lanes, setLanes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState(null);

  const [busyLaneId, setBusyLaneId] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    // Ignore a response that arrives after the page has moved on (unmount or a newer reload).
    let ignore = false;
    lanesApi
      .list()
      .then((data) => {
        if (!ignore) setLanes(data);
      })
      .catch((err) => {
        if (!ignore) setLoadError(err);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [reloadKey]);

  function reload() {
    setLoading(true);
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
  }

  async function handleAdd(event) {
    event.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      const lane = { number: Number(form.number) };
      if (form.name.trim()) lane.name = form.name.trim();
      await lanesApi.create(lane);
      setForm(emptyForm);
      reload();
    } catch (err) {
      setFormError(err);
    } finally {
      setSaving(false);
    }
  }

  async function toggleMaintenance(lane) {
    const status = lane.status === "maintenance" ? "available" : "maintenance";
    setBusyLaneId(lane._id);
    setActionError(null);
    try {
      const updated = await lanesApi.update(lane._id, { status });
      setLanes(lanes.map((l) => (l._id === updated._id ? updated : l)));
    } catch (err) {
      setActionError(err);
    } finally {
      setBusyLaneId(null);
    }
  }

  return (
    <section>
      <h1>Lanes</h1>

      <form className="card" onSubmit={handleAdd}>
        <h2 style={{ margin: 0 }}>Add a lane</h2>
        <div className="form-row">
          <label>
            Lane number
            <input
              name="number"
              type="number"
              min="1"
              step="1"
              required
              value={form.number}
              onChange={handleChange}
            />
          </label>
          <label>
            Name (optional)
            <input name="name" maxLength={50} value={form.name} onChange={handleChange} />
          </label>
        </div>
        <ErrorMessage error={formError} />
        <div>
          <button type="submit" disabled={saving}>
            {saving ? "Adding…" : "Add lane"}
          </button>
        </div>
      </form>

      <h2>All lanes</h2>
      <ErrorMessage error={actionError} />

      {loading && <p className="muted">Loading lanes…</p>}

      {!loading && loadError && (
        <>
          <ErrorMessage error={loadError} />
          <button className="secondary" onClick={reload}>
            Try again
          </button>
        </>
      )}

      {!loading && !loadError && lanes.length === 0 && (
        <p className="empty">No lanes yet. Add your first lane above.</p>
      )}

      {!loading && !loadError && lanes.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Lane</th>
              <th>Name</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {lanes.map((lane) => (
              <tr key={lane._id}>
                <td>#{lane.number}</td>
                <td>{lane.name || <span className="muted">—</span>}</td>
                <td>
                  <span className={`badge badge-${lane.status}`}>{lane.status}</span>
                </td>
                <td>
                  <button
                    className="secondary"
                    disabled={busyLaneId === lane._id}
                    onClick={() => toggleMaintenance(lane)}
                  >
                    {lane.status === "maintenance" ? "Mark available" : "Set maintenance"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

export default LanesPage;
