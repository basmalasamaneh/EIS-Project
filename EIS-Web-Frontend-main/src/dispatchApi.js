const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:4000").replace(/\/$/, "");

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok || payload.success === false) {
    throw new Error(payload.error || payload.message || `Request failed with status ${response.status}`);
  }

  return payload;
}

export async function getPendingDispatch() {
  const payload = await request("/api/dispatch/pending");
  return payload.data || [];
}

export async function updateDispatchStatus(reportId, status) {
  const payload = await request(`/api/dispatch/${reportId}/status`, {
    method: "PUT",
    body: JSON.stringify({ status })
  });
  return payload.data;
}

export async function assignUnitToDispatch(reportId, unitId, unitType) {
  const payload = await request(`/api/dispatch/reports/${reportId}/assign-unit`, {
    method: "POST",
    body: JSON.stringify({ unitId, unitType })
  });
  // Return full payload so caller can read payload.telegram.sent
  return payload;
}
