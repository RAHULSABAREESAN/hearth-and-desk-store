const BASE = import.meta.env.VITE_API_URL || "";
export const TOKEN_KEY = "shop_token";

export async function api(path, { method = "GET", body } = {}) {
  const token = localStorage.getItem(TOKEN_KEY);
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, {
      method,
      headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error("Can't reach the server. Check your connection and try again.");
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) window.dispatchEvent(new Event("auth:expired"));
    throw new Error(typeof data.detail === "string" ? data.detail : "Request failed.");
  }
  return data;
}

const fmt = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: import.meta.env.VITE_CURRENCY || "INR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export const money = (n) => fmt.format(n ?? 0);
