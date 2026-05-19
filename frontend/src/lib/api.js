import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const TOKEN_KEY = "b2motors.token";

export function getToken() {
  try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
}
export function setToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {}
}

const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

// Attach bearer token as a fallback when httpOnly cookies are blocked
// (e.g. third-party cookie blocking inside iframes / preview windows).
api.interceptors.request.use((config) => {
  const t = getToken();
  if (t) {
    config.headers = config.headers || {};
    if (!config.headers.Authorization) {
      config.headers.Authorization = `Bearer ${t}`;
    }
  }
  return config;
});

// Global 401 handler.
let redirecting = false;
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || "";
    if (status === 401 && !url.endsWith("/auth/me")) {
      // Token is invalid — drop it and bounce admin pages to login.
      setToken(null);
      if (!redirecting && typeof window !== "undefined") {
        const path = window.location.pathname;
        if (path.startsWith("/admin") && path !== "/admin/login") {
          redirecting = true;
          window.location.replace("/admin/login");
        }
      }
    }
    return Promise.reject(error);
  }
);

export default api;

export function imgUrl(src) {
  if (!src) return "";
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("blob:") || src.startsWith("data:")) {
    return src;
  }
  return `${API}/files/${src}`;
}

export function formatPrice(value) {
  if (value == null) return "";
  return new Intl.NumberFormat("pt-PT", { style: "currency", currency: "EUR", maximumFractionDigits: 0 }).format(value);
}

export function formatKm(km) {
  if (km == null) return "";
  return new Intl.NumberFormat("pt-PT").format(km) + " km";
}
