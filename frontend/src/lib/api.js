import axios from "axios";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
export const API = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API,
  withCredentials: true,
});

export default api;

// Helper to resolve image URL: external URL or backend storage path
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
