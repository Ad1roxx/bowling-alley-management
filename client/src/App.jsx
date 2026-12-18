import { useEffect, useState } from "react";
import { API_URL } from "./api";
import "./App.css";

function App() {
  const [health, setHealth] = useState(null); // e.g. { status: "ok", db: "connected" }
  const [error, setError] = useState(null);

  // Runs once after the first render: ask the API whether it (and the DB) is up.
  useEffect(() => {
    fetch(`${API_URL}/health`)
      .then((res) => {
        if (!res.ok) throw new Error(`API responded with ${res.status}`);
        return res.json();
      })
      .then(setHealth)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className="container">
      <h1>Bowling Alley Manager</h1>
      <h2>API health</h2>
      {error && <p className="bad">Could not reach the API: {error}</p>}
      {!error && !health && <p>Checking…</p>}
      {health && (
        <ul>
          <li>
            Server: <strong className="good">{health.status}</strong>
          </li>
          <li>
            Database:{" "}
            <strong className={health.db === "connected" ? "good" : "bad"}>
              {health.db}
            </strong>
          </li>
        </ul>
      )}
    </main>
  );
}

export default App;
