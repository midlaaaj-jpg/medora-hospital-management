import axios from 'axios';
import { getStoredToken } from '../utils/storage';

const RAW_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/';

// Ensure baseURL always ends with a single trailing slash so relative paths
// like "accounts/login/" resolve cleanly against it.
const API_BASE_URL = RAW_BASE_URL.endsWith('/')
  ? RAW_BASE_URL
  : `${RAW_BASE_URL}/`;

let onUnauthorizedCallback = null;

export function setUnauthorizedHandler(callback) {
  onUnauthorizedCallback = callback;
}

const axiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request interceptor: attach DRF TokenAuthentication header (never JWT/Bearer)
axiosInstance.interceptors.request.use(
  (config) => {
    const token = getStoredToken();
    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Token ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: handle 401 session expiry without logging out on 403
axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url || '';

    const isAuthAttempt =
      requestUrl.includes('accounts/login/') ||
      requestUrl.includes('accounts/register/');

    if (status === 401 && !isAuthAttempt) {
      // Invalid or expired token — notify AuthContext to clear session
      if (onUnauthorizedCallback) {
        onUnauthorizedCallback();
      }
    }

    // Important: never log out authenticated users on 403 permission errors.
    // Callers handle 403, validation (400), and network errors via parseApiError.
    return Promise.reject(error);
  }
);

export default axiosInstance;
