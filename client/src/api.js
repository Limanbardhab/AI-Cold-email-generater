// async function request(url, options) {
//   const res = await fetch(url, {
//     headers: { "Content-Type": "application/json" },
//     ...options,
//   });
//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) throw new Error(data.error || "Request failed");
//   return data;
// }

const BASE = import.meta.env.VITE_API_URL || "";

async function request(path, options) {
  const res = await fetch(BASE + path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
} ;

export const generateEmail = (payload) =>
  request("/api/emails/generate", { method: "POST", body: JSON.stringify(payload) });

export const fetchHistory = () => request("/api/emails");

export const saveEdit = (id, { subject, body }) =>
  request(`/api/emails/${id}`, { method: "PATCH", body: JSON.stringify({ subject, body }) });

export const deleteEmail = (id) => request(`/api/emails/${id}`, { method: "DELETE" });
