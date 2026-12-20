const BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message, status, details = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

async function request(path, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    // fetch only rejects when the server can't be reached at all.
    throw new ApiError("Could not reach the server. Is it running?", 0);
  }

  if (res.status === 204) {
    return null;
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(
      data?.error?.message || `Request failed (${res.status})`,
      res.status,
      data?.error?.details || []
    );
  }
  return data;
}

function withQuery(path, params) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) query.set(key, value);
  });
  const text = query.toString();
  return text ? `${path}?${text}` : path;
}

export const lanesApi = {
  list: () => request("/lanes"),
  create: (lane) => request("/lanes", { method: "POST", body: lane }),
  update: (id, changes) => request(`/lanes/${id}`, { method: "PATCH", body: changes }),
  remove: (id) => request(`/lanes/${id}`, { method: "DELETE" }),
};

export const bookingsApi = {
  list: ({ date, month, lane } = {}) => request(withQuery("/bookings", { date, month, lane })),
  get: (id) => request(`/bookings/${id}`),
  create: (booking) => request("/bookings", { method: "POST", body: booking }),
  cancel: (id) => request(`/bookings/${id}/cancel`, { method: "PATCH" }),
};
