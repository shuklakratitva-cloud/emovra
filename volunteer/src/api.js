// Same backend as emovra.pages.dev. Set VITE_API_URL at build time to point elsewhere.
export const API_BASE = import.meta.env.VITE_API_URL || "https://emovra.onrender.com/api";

const TOKEN_KEY = "emovra_vol_token";
const USER_KEY = "emovra_vol_user";

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}
export function getUser() {
  try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; }
}
export function saveSession(token, user) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch { /* private mode: session lasts only this tab */ }
}
export function clearSession() {
  try { localStorage.removeItem(TOKEN_KEY); localStorage.removeItem(USER_KEY); } catch { /* nothing stored */ }
}

export class ApiError extends Error {
  constructor(message, status, data) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

/**
 * Calls the Emovra API. Pass `form` (a FormData) for uploads, or `body` for JSON.
 * A 401 means the login ran out: the session is cleared and the page reloads to sign-in.
 */
export async function api(path, { method = "GET", body, form, raw } = {}) {
  const headers = {};
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: form || (body !== undefined ? JSON.stringify(body) : undefined),
    });
  } catch {
    throw new ApiError("Can't reach Emovra right now. Check your internet and try again.", 0);
  }

  if (res.status === 401 && token) {
    clearSession();
    window.location.reload();
    throw new ApiError("Your login ran out. Please sign in again.", 401);
  }
  if (raw) {
    if (!res.ok) throw new ApiError("Could not load that file.", res.status);
    return res;
  }

  let data = null;
  try { data = await res.json(); } catch { /* empty body */ }
  if (!res.ok) {
    const msg = data?.msg || data?.error || data?.message || "Something went wrong. Try again.";
    throw new ApiError(msg, res.status, data);
  }
  return data;
}
