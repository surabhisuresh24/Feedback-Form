// frontend/src/subadmin/api.js

// ==========================
// Base API
// ==========================
// Example: VITE_API_URL = http://127.0.0.1:8000/api
export const API = (import.meta?.env?.VITE_API_URL || "/api").replace(/\/+$/, "");



// ==========================
// Storage keys
// ==========================
const ACCESS_KEY = "subadmin_access";
const REFRESH_KEY = "subadmin_refresh";

// ==========================
// Token helpers
// ==========================
export const getAccess = () => localStorage.getItem(ACCESS_KEY);
export const getRefresh = () => localStorage.getItem(REFRESH_KEY);

export const setTokens = ({ access, refresh }) => {
  if (access) localStorage.setItem(ACCESS_KEY, access);
  if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
};

export const clearTokens = () => {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
};

export const redirectToLogin = () => {
  // Adjust if your sub-admin login route differs
  window.location.href = "/sub-admin/login";
};

export function logout() {
  clearTokens();
  redirectToLogin();
}

// ==========================
// Small utilities
// ==========================
const isFormData = (b) =>
  typeof FormData !== "undefined" && b instanceof FormData;

async function safeText(res) {
  try {
    return await res.text();
  } catch {
    return "";
  }
}

function tryParseJson(s) {
  try {
    return JSON.parse(s);
  } catch {
    return null;
  }
}

/**
 * Build query strings safely:
 * buildQuery({ a: 1, b: "x" }) -> "?a=1&b=x"
 */
export function buildQuery(params = {}) {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== null && v !== ""
  );
  return entries.length
    ? `?${new URLSearchParams(entries).toString()}`
    : "";
}

function makeHeaders(opts = {}, { includeAuth = true } = {}) {
  const h = new Headers(opts.headers || {});
  const hasBody = opts.body !== undefined && opts.body !== null;

  if (hasBody && !isFormData(opts.body) && !h.has("Content-Type")) {
    h.set("Content-Type", "application/json");
  }
  if (includeAuth) {
    const t = getAccess();
    if (t) h.set("Authorization", `Bearer ${t}`);
  }
  return h;
}

function errorFrom(text, json, fallback = "Request failed") {
  return (
    (json && (json.detail || json.error || json.message || JSON.stringify(json))) ||
    text ||
    fallback
  );
}

// ==========================
// Auth flows
// ==========================
export async function login(username, password) {
  const r = await fetch(`${API}/auth/token/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const text = await safeText(r);
  if (!r.ok) throw new Error(text || "Invalid credentials");

  const data = tryParseJson(text) || {};
  setTokens(data); // expects { access, refresh }
  return data;
}

async function refreshAccess() {
  const refresh = getRefresh();
  if (!refresh) return false;

  const r = await fetch(`${API}/auth/token/refresh/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh }),
  });
  if (!r.ok) return false;

  const data = await r.json();
  if (data?.access) localStorage.setItem(ACCESS_KEY, data.access);
  return !!data?.access;
}

// ==========================
// Authenticated fetch wrappers (Sub-Admin)
// ==========================
export async function authFetch(path, opts = {}) {
  const url = `${API}${path}`;
  let res = await fetch(url, { ...opts, headers: makeHeaders(opts, { includeAuth: true }) });

  if (res.status === 401) {
    const ok = await refreshAccess();
    if (!ok) {
      clearTokens();
      redirectToLogin();
      throw new Error("unauthorized");
    }
    res = await fetch(url, { ...opts, headers: makeHeaders(opts, { includeAuth: true }) });
    if (res.status === 401) {
      clearTokens();
      redirectToLogin();
      throw new Error("unauthorized");
    }
  }
  return res;
}

export async function authFetchJson(path, opts = {}) {
  const res = await authFetch(path, opts);
  const text = await safeText(res);
  const json = text ? tryParseJson(text) : null;
  if (!res.ok) throw new Error(errorFrom(text, json));
  return json;
}

// Convenience JSON methods
export const authGetJson = (path) => authFetchJson(path, { method: "GET" });
export const authPostJson = (path, body) =>
  authFetchJson(path, { method: "POST", body: JSON.stringify(body ?? {}) });
export const authPatchJson = (path, body) =>
  authFetchJson(path, { method: "PATCH", body: JSON.stringify(body ?? {}) });
export const authDeleteJson = (path) =>
  authFetchJson(path, { method: "DELETE" });

// Authenticated file download (CSV, Excel, etc.)
export async function downloadBlob(path, filename) {
  const res = await authFetch(path, { method: "GET" });
  if (!res.ok) {
    const msg = await safeText(res);
    throw new Error(msg || "Download failed");
  }
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "download";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

// ==========================
// Public (no-auth) helpers for website forms
// ==========================
// IMPORTANT: These DO NOT attach Authorization headers.
export async function publicFetch(path, opts = {}) {
  const headers = makeHeaders(opts, { includeAuth: false });
  return fetch(`${API}${path}`, { ...opts, headers });
}

export async function publicFetchJson(path, opts = {}) {
  const res = await publicFetch(path, opts);
  const text = await safeText(res);
  const json = text ? tryParseJson(text) : null;
  if (!res.ok) throw new Error(errorFrom(text, json));
  return json;
}

export const publicGetJson = (path) =>
  publicFetchJson(path, { method: "GET" });

export const publicPostJson = (path, payload) =>
  publicFetchJson(path, {
    method: "POST",
    body: isFormData(payload) ? payload : JSON.stringify(payload ?? {}),
  });

export const publicPatchJson = (path, payload) =>
  publicFetchJson(path, {
    method: "PATCH",
    body: isFormData(payload) ? payload : JSON.stringify(payload ?? {}),
  });
