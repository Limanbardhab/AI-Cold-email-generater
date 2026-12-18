// async function request(url, options) {
//   const res = await fetch(url, {
//     headers: { "Content-Type": "application/json" },
//     ...options,
//   });
//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) throw new Error(data.error || "Request failed");
//   return data;
// }
//--------------------------------------------------------

// const BASE = import.meta.env.VITE_API_URL || "";

// async function request(path, options) {
//   const res = await fetch(BASE + path, {
//     headers: { "Content-Type": "application/json" },
//     ...options,
//   });
//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) throw new Error(data.error || "Request failed");
//   return data;
// } ;

// export const generateEmail = (payload) =>
//   request("/api/emails/generate", { method: "POST", body: JSON.stringify(payload) });

// export const fetchHistory = () => request("/api/emails");

// export const saveEdit = (id, { subject, body }) =>
//   request(`/api/emails/${id}`, { method: "PATCH", body: JSON.stringify({ subject, body }) });

// export const deleteEmail = (id) => request(`/api/emails/${id}`, { method: "DELETE" });
//-----------------------------------------------------------

const BASE = import.meta.env.VITE_API_URL || "";

export const getToken = () => localStorage.getItem("token");
export const getUser = () => {
  try { return JSON.parse(localStorage.getItem("user")); } catch { return null; }
};
export function saveSession({ token, user }) {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
}
export function clearSession() {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
}

async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && token) {
    clearSession();
    window.location.reload();
  }
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

export const register = (p) => request("/api/auth/register", { method: "POST", body: JSON.stringify(p) });
export const login = (p) => request("/api/auth/login", { method: "POST", body: JSON.stringify(p) });

export const generateEmail = (payload) =>
  request("/api/emails/generate", { method: "POST", body: JSON.stringify(payload) });
export const fetchHistory = () => request("/api/emails");
export const saveEdit = (id, { subject, body }) =>
  request(`/api/emails/${id}`, { method: "PATCH", body: JSON.stringify({ subject, body }) });
export const deleteEmail = (id) => request(`/api/emails/${id}`, { method: "DELETE" });