// src/utils/publicApi.js
//
// Axios client for the public guest-checkout API (/api/public/checkout/*).
// Unlike utils/api.js this never redirects to /login on a 401 — a stale
// token just means the request proceeds as a guest (optionalCheckoutUser
// on the backend never rejects it).
import axios from "axios";
import API from "./api";

const publicApi = axios.create({
  baseURL: `${API.defaults.baseURL}/public/checkout`,
});

publicApi.interceptors.request.use((config) => {
  try {
    const token = localStorage.getItem("token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  } catch {
    // localStorage unavailable (private mode, SSR, etc.) — proceed as guest.
  }
  return config;
});

// Uploaded files (e.g. "/uploads/banners/x.png") are served by the API host,
// not the website — resolve relative paths against it.
const API_ORIGIN = new URL(API.defaults.baseURL).origin;
export const assetUrl = (path) =>
  !path || /^https?:\/\//.test(path) ? path : `${API_ORIGIN}${path.startsWith("/") ? "" : "/"}${path}`;

export const fetchCatalog =() => publicApi.get("/catalog").then((r) => r.data);

export const fetchPackage = (id) =>
  publicApi.get(`/catalog/packages/${id}`).then((r) => r.data);

export const validateCheckoutCoupon = (payload) =>
  publicApi.post("/coupon/validate", payload).then((r) => r.data);

export const createCheckoutOrder = (payload) =>
  publicApi.post("/order", payload).then((r) => r.data);

export const verifyCheckoutPayment = (payload) =>
  publicApi.post("/verify", payload).then((r) => r.data);

export const fetchOrderStatus = (orderId) =>
  publicApi.get(`/status/${orderId}`).then((r) => r.data);

export default publicApi;
