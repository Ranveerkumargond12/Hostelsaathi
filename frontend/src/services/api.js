import axios from 'axios';

// A blank base URL keeps production requests on the current origin. Docker
// development can still set VITE_API_BASE_URL to the separately exposed PHP API.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/$/, '');

let csrfToken = '';

export const setCsrfToken = (token) => { csrfToken = token || ''; };

export const getAssetUrl = (path) => {
  if (!path) {
    return 'https://images.unsplash.com/photo-1555854877-bab0e564b8d5?w=800&q=80';
  }
  if (path.startsWith('http://') || path.startsWith('https://')) {
    return path;
  }
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

const api = axios.create({
  baseURL: `${API_BASE_URL}/api`,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const method = (config.method || '').toLowerCase();
  const isMutation = ['post', 'put', 'delete', 'patch'].includes(method);
  const isCsrfBootstrap = (config.url || '').includes('/auth/csrf.php');
  if (isMutation && !csrfToken && !isCsrfBootstrap) {
    const response = await axios.get(`${api.defaults.baseURL}/auth/csrf.php`, {
      withCredentials: true,
    });
    setCsrfToken(response.data?.csrf_token || '');
  }
  if (isMutation && csrfToken) {
    config.headers = config.headers || {};
    config.headers['X-CSRF-Token'] = csrfToken;
  }
  if (typeof FormData !== 'undefined' && config.data instanceof FormData) {
    // Keep the JSON default from transforming FormData; the browser must add
    // multipart/form-data with its generated boundary for PHP file uploads.
    if (typeof config.headers?.delete === 'function') {
      config.headers.delete('Content-Type');
    } else if (config.headers) {
      delete config.headers['Content-Type'];
      delete config.headers['content-type'];
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (response.data?.csrf_token) {
      setCsrfToken(response.data.csrf_token);
    }
    return response;
  },
  (error) => {
    if (error.response?.status === 401 && typeof window !== 'undefined') {
      const url = error.config?.url || '';
      const isAuthAction =
        url.includes('/auth/login.php') ||
        url.includes('/auth/register.php') ||
        url.includes('/auth/otp-verify.php') ||
        url.includes('/auth/change-password.php') ||
        url.includes('/auth/profile.php');
      if (!isAuthAction) {
        window.dispatchEvent(new CustomEvent('hs:unauthorized'));
      }
    }
    return Promise.reject(error);
  }
);

export default api;
