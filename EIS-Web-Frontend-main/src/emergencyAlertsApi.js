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
    throw new Error(payload.message || `Request failed with status ${response.status}`);
  }

  return payload;
}

export async function getEmergencyAlerts(status) {
  const query = status && status !== "ALL" ? `?status=${encodeURIComponent(status)}` : "";
  const payload = await request(`/api/emergency-alerts${query}`);
  return payload.alerts || payload.data?.alerts || [];
}

export async function updateEmergencyAlertStatus(id, status) {
  const payload = await request(`/api/emergency-alerts/${id}/status`, {
    method: "PUT",
    body: JSON.stringify({ status })
  });
  return payload.alert || payload.data?.alert;
}
